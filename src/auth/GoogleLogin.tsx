import { useEffect, useRef, useState } from "react";
import { useAuth } from "./AuthContext";
import { loadGoogleIdentity } from "./google";
import "./auth.css";

export default function GoogleLogin() {
  const { session, busy, error, logoutFailed, login, logout } = useAuth();
  const button = useRef<HTMLDivElement>(null);
  const [loadError, setLoadError] = useState("");
  const [ready, setReady] = useState(false);
  const [retry, setRetry] = useState(0);
  const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;
  const configured = Boolean(clientId && !clientId.startsWith("YOUR_"));

  useEffect(() => {
    if (session || !configured) return;
    let active = true;
    setLoadError("");
    setReady(false);
    void loadGoogleIdentity().then((google) => {
      if (!active || !button.current) return;
      google.initialize({ client_id: clientId!, callback: ({ credential }) => {
        void login(credential);
      }, auto_select: false, ux_mode: "popup" });
      button.current.replaceChildren();
      google.renderButton(button.current, { type: "standard", theme: "outline", size: "medium", text: "signin_with", locale: "ko" });
      setReady(true);
    }).catch((cause: unknown) => {
      if (active) setLoadError(cause instanceof Error ? cause.message : "Google 로그인 연결에 실패했습니다.");
    });
    return () => { active = false; };
  }, [clientId, configured, session, login, retry]);

  if (session) return (
    <div className="auth-user">
      <span className="auth-user__name">{session.user.name}님</span>
      <button type="button" className="auth-button" disabled={busy} onClick={() => void logout()}>로그아웃</button>
      {error && <span className="auth-error" role="alert">{error}</span>}
    </div>
  );

  return (
    <div className="auth-login" aria-busy={busy}>
      {configured ? <>
        <div ref={button} className={busy ? "auth-google auth-google--busy" : "auth-google"} />
        {(!ready || busy) && !loadError && <span role="status">{busy ? "로그인 중…" : "로그인 불러오는 중…"}</span>}
      </> : <button className="auth-button" type="button" disabled>로그인 준비 중</button>}
      {(error || loadError) && <div className="auth-error" role="alert">
        {loadError || error}
        {loadError && <button type="button" onClick={() => setRetry((value) => value + 1)}>다시 시도</button>}
        {logoutFailed && <button type="button" disabled={busy} onClick={() => void logout()}>로그아웃 다시 시도</button>}
      </div>}
    </div>
  );
}
