import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { ApiError, apiRequest, exchangeGoogleToken, refreshSession, endSession, sessionOperation, type AuthSession } from "./api";

interface AuthContextValue {
  session: AuthSession | null;
  busy: boolean;
  error: string;
  logoutFailed: boolean;
  login: (credential: string) => Promise<void>;
  logout: () => Promise<void>;
  request: <T>(path: string, options?: RequestInit) => Promise<T>;
}
const AuthContext = createContext<AuthContextValue | null>(null);
const RENEW_INTERVAL = 60_000;
const EXPIRED = "로그인이 만료되었습니다. 다시 로그인해 주세요.";
const COOKIE_UNAVAILABLE = "로그인 유지 쿠키를 확인할 수 없습니다. 사이트 쿠키를 허용한 뒤 다시 로그인해 주세요.";

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<AuthSession | null>(null);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState("");
  const [logoutFailed, setLogoutFailed] = useState(false);
  const current = useRef<AuthSession | null>(null);
  const generation = useRef(0);
  const pending = useRef(false);
  const renewal = useRef<Promise<AuthSession> | null>(null);
  const lastActivity = useRef(Date.now());
  const lastRenewal = useRef(0);
  const lastAttempt = useRef(0);
  const cookieMissing = useRef(false);
  const channel = useRef<BroadcastChannel | null>(null);

  const accept = useCallback((value: AuthSession) => {
    current.current = value; setSession(value); setError("");
    lastRenewal.current = Date.now();
    lastAttempt.current = Date.now();
    cookieMissing.current = false;
  }, []);
  const clear = useCallback((message = "") => {
    generation.current++; renewal.current = null;
    current.current = null; setSession(null); setError(message);
  }, []);
  const deadline = useCallback((value: AuthSession) => Math.min(
    lastActivity.current + value.idleTimeoutSeconds * 1000,
    Date.parse(value.sessionExpiresAt), Date.parse(value.sessionAbsoluteExpiresAt),
  ), []);

  const logout = useCallback(async () => {
    clear(); pending.current = true; setBusy(true); setLogoutFailed(false);
    channel.current?.postMessage({ type: "logout" });
    window.google?.accounts.id.disableAutoSelect();
    const attempt = generation.current;
    try { await sessionOperation(endSession); }
    catch {
      if (attempt === generation.current) {
        setLogoutFailed(true);
        setError("서버 로그아웃을 완료하지 못했습니다. 연결을 확인하고 다시 시도해 주세요.");
      }
    } finally {
      if (attempt === generation.current) { pending.current = false; setBusy(false); }
    }
  }, [clear]);

  const login = useCallback(async (credential: string) => {
    if (pending.current) return;
    pending.current = true;
    const attempt = ++generation.current;
    setBusy(true); setError(""); setLogoutFailed(false);
    try {
      const result = await sessionOperation(() => exchangeGoogleToken(credential));
      if (attempt === generation.current) {
        lastActivity.current = Date.now(); accept(result);
      }
    } catch (cause) {
      if (attempt === generation.current) setError(cause instanceof ApiError ? cause.message : "서버에 연결하지 못했습니다. 잠시 후 다시 시도해 주세요.");
    } finally {
      if (attempt === generation.current) { pending.current = false; setBusy(false); }
    }
  }, [accept]);

  const renew = useCallback((): Promise<AuthSession> => {
    if (renewal.current) return renewal.current;
    const attempt = generation.current;
    lastAttempt.current = Date.now();
    const operation = sessionOperation(refreshSession).then(result => {
      if (attempt !== generation.current) throw new ApiError(401, EXPIRED);
      accept(result);
      return result;
    }).catch(cause => {
      if (attempt === generation.current) {
        if (cause instanceof ApiError && cause.status === 401 && cause.code === "SESSION_COOKIE_MISSING") {
          // A blocked cookie does not revoke an otherwise valid in-memory access token.
          cookieMissing.current = true;
          if (!current.current || Date.now() >= Date.parse(current.current.expiresAt)) clear(COOKIE_UNAVAILABLE);
          else setError(COOKIE_UNAVAILABLE);
        }
        else if (cause instanceof ApiError && cause.status === 401) clear(EXPIRED);
        else setError("로그인 갱신에 실패했습니다. 연결이 복구되면 다시 시도합니다.");
      }
      throw cause;
    }).finally(() => { if (renewal.current === operation) renewal.current = null; });
    renewal.current = operation;
    return operation;
  }, [accept, clear]);

  // Restore from the HttpOnly cookie; tokens never enter browser storage.
  useEffect(() => {
    let active = true;
    const attempt = generation.current;
    void sessionOperation(refreshSession).then(result => {
      if (active && attempt === generation.current) {
        lastActivity.current = Date.now(); accept(result);
      }
    }).catch(cause => {
      if (active && attempt === generation.current && !(cause instanceof ApiError && cause.status === 401)) {
        setError("로그인 상태를 복원하지 못했습니다. 연결을 확인하거나 다시 로그인해 주세요.");
      }
    }).finally(() => { if (active && attempt === generation.current) setBusy(false); });
    return () => { active = false; };
  }, [accept]);

  useEffect(() => {
    if (typeof BroadcastChannel === "undefined") return;
    const connection = new BroadcastChannel("potpolio-session");
    channel.current = connection;
    connection.onmessage = event => {
      if (event.data?.type === "logout") {
        clear(); pending.current = false; setBusy(false);
      }
    };
    return () => { connection.close(); channel.current = null; };
  }, [clear]);

  useEffect(() => {
    const expireIfIdle = () => {
      const value = current.current;
      if (!value) return true;
      if (cookieMissing.current && Date.now() >= Date.parse(value.expiresAt)) { clear(COOKIE_UNAVAILABLE); return true; }
      if (Date.now() >= deadline(value)) { clear(EXPIRED); return true; }
      return false;
    };
    const tick = () => {
      if (expireIfIdle() || document.visibilityState !== "visible") return;
      const now = Date.now();
      // A visible but untouched tab must not renew forever.
      if (lastActivity.current > lastRenewal.current && now - lastAttempt.current >= RENEW_INTERVAL) {
        void renew().catch(() => undefined);
      }
    };
    const activity = () => {
      if (document.visibilityState !== "visible" || expireIfIdle()) return;
      lastActivity.current = Date.now();
      tick();
    };
    const events = ["pointerdown", "pointermove", "keydown", "scroll", "touchstart"] as const;
    events.forEach(event => window.addEventListener(event, activity, { passive: true }));
    const visibility = () => { if (document.visibilityState === "visible") activity(); };
    document.addEventListener("visibilitychange", visibility);
    const timer = window.setInterval(tick, 15_000);
    return () => {
      clearInterval(timer);
      events.forEach(event => window.removeEventListener(event, activity));
      document.removeEventListener("visibilitychange", visibility);
    };
  }, [clear, deadline, renew]);

  const request = useCallback(async <T,>(path: string, options?: RequestInit): Promise<T> => {
    let value = current.current;
    if (!value || Date.now() >= deadline(value)) {
      clear(EXPIRED); throw new ApiError(401, "로그인이 필요합니다.");
    }
    lastActivity.current = Date.now();
    const attempt = generation.current;
    if (Date.parse(value.expiresAt) <= Date.now() + 60_000) value = await renew();
    if (attempt !== generation.current) throw new ApiError(401, EXPIRED);
    try { return await apiRequest<T>(path, options, value.accessToken); }
    catch (cause) {
      if (!(cause instanceof ApiError) || cause.status !== 401 || attempt !== generation.current) throw cause;
      value = await renew();
      if (attempt !== generation.current) throw new ApiError(401, EXPIRED);
      try { return await apiRequest<T>(path, options, value.accessToken); }
      catch (retryError) {
        if (retryError instanceof ApiError && retryError.status === 401 && attempt === generation.current) clear(EXPIRED);
        throw retryError;
      }
    }
  }, [clear, deadline, renew]);

  return <AuthContext.Provider value={{ session, busy, error, logoutFailed, login, logout, request }}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const auth = useContext(AuthContext);
  if (!auth) throw new Error("AuthProvider가 필요합니다.");
  return auth;
}
