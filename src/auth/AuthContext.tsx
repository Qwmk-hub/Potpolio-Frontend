import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { ApiError, apiRequest, exchangeGoogleToken, type AuthSession } from "./api";

interface AuthContextValue {
  session: AuthSession | null;
  busy: boolean;
  error: string;
  login: (credential: string) => Promise<void>;
  logout: () => void;
  request: <T>(path: string, options?: RequestInit) => Promise<T>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<AuthSession | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const generation = useRef(0);
  const pending = useRef(false);

  const logout = useCallback(() => {
    generation.current += 1;
    pending.current = false;
    setSession(null);
    setBusy(false);
    setError("");
    window.google?.accounts.id.disableAutoSelect();
  }, []);

  const login = useCallback(async (credential: string) => {
    if (pending.current) return;
    pending.current = true;
    const attempt = ++generation.current;
    setBusy(true);
    setError("");
    try {
      const result = await exchangeGoogleToken(credential);
      if (attempt === generation.current) setSession(result);
    } catch (cause) {
      if (attempt === generation.current) {
        setError(cause instanceof ApiError ? cause.message : "서버에 연결하지 못했습니다. 잠시 후 다시 시도해 주세요.");
      }
    } finally {
      if (attempt === generation.current) {
        pending.current = false;
        setBusy(false);
      }
    }
  }, []);

  useEffect(() => {
    if (!session) return;
    const expire = () => {
      logout();
      setError("로그인이 만료되었습니다. 다시 로그인해 주세요.");
    };
    const checkExpiry = () => {
      if (Date.now() >= Date.parse(session.expiresAt)) expire();
    };
    const timer = window.setTimeout(expire, Math.max(0, Date.parse(session.expiresAt) - Date.now()));
    document.addEventListener("visibilitychange", checkExpiry);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", checkExpiry);
    };
  }, [session, logout]);

  const request = useCallback(async <T,>(path: string, options?: RequestInit): Promise<T> => {
    if (!session || Date.parse(session.expiresAt) <= Date.now()) {
      logout();
      throw new ApiError(401, "로그인이 필요합니다.");
    }
    const attempt = generation.current;
    try {
      return await apiRequest<T>(path, options, session.accessToken);
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 401 && attempt === generation.current) logout();
      throw cause;
    }
  }, [session, logout]);

  return <AuthContext.Provider value={{ session, busy, error, login, logout, request }}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const auth = useContext(AuthContext);
  if (!auth) throw new Error("AuthProvider가 필요합니다.");
  return auth;
}
