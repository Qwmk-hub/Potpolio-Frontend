import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AuthProvider, useAuth } from "../src/auth/AuthContext";
import { ApiError } from "../src/auth/api";

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
let auth: ReturnType<typeof useAuth>;
let root: Root;
let host: HTMLDivElement;
const fetchMock = vi.fn();
function Probe() { auth = useAuth(); return <span>{auth.session?.user.name ?? "signed out"}</span>; }
function session() {
  return { accessToken: "app-jwt", tokenType: "Bearer", expiresAt: new Date(Date.now() + 900_000).toISOString(),
    sessionExpiresAt: new Date(Date.now() + 1_800_000).toISOString(),
    sessionAbsoluteExpiresAt: new Date(Date.now() + 43_200_000).toISOString(), idleTimeoutSeconds: 1800,
    user: { id: "google-sub", email: "test@example.com", name: "Tester", role: "VISITOR" } };
}
function response(body: unknown, status = 200) { return { ok: status < 400, status, json: async () => body }; }
async function login() {
  fetchMock.mockResolvedValueOnce(response(session()));
  await act(async () => auth.login("google-id-token"));
}
async function activity() { await act(async () => { window.dispatchEvent(new Event("scroll")); }); }
async function advance(ms: number) { await act(async () => { await vi.advanceTimersByTimeAsync(ms); }); }

beforeEach(async () => {
  vi.useFakeTimers(); vi.setSystemTime(new Date("2026-12-08T09:00:00Z"));
  fetchMock.mockReset(); fetchMock.mockResolvedValue(response({}, 401));
  vi.stubGlobal("fetch", fetchMock);
  host = document.createElement("div"); document.body.append(host); root = createRoot(host);
  await act(async () => root.render(<AuthProvider><Probe /></AuthProvider>));
  fetchMock.mockClear();
});
afterEach(async () => {
  await act(async () => root.unmount()); host.remove(); vi.useRealTimers(); vi.unstubAllGlobals();
});

describe("Cookie-backed login session", () => {
  it("uses cookies only for session endpoints and keeps access tokens out of browser storage", async () => {
    const storage = vi.spyOn(Storage.prototype, "setItem");
    await login();
    expect(host.textContent).toBe("Tester");
    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toMatch(/\/api\/auth\/google$/);
    expect(JSON.parse(options.body)).toEqual({ credential: "google-id-token" });
    expect(options.credentials).toBe("include");
    expect(options.headers.get("X-Session-Request")).toBe("true");
    expect(options.headers.get("Authorization")).toBeNull();
    fetchMock.mockResolvedValueOnce(response(session().user));
    await act(async () => { await auth.request("/api/auth/me"); });
    expect(fetchMock.mock.calls[1][1].headers.get("Authorization")).toBe("Bearer app-jwt");
    expect(fetchMock.mock.calls[1][1].credentials).toBe("omit");
    expect(storage).not.toHaveBeenCalled();
    fetchMock.mockResolvedValueOnce(response({ loggedOut: true }));
    await act(async () => auth.logout());
    expect(host.textContent).toBe("signed out");
    expect(fetchMock.mock.calls[2][0]).toMatch(/\/api\/auth\/logout$/);
  });

  it("restores an existing session after remount without a Google login", async () => {
    await act(async () => root.unmount()); root = createRoot(host);
    fetchMock.mockResolvedValueOnce(response(session()));
    await act(async () => root.render(<AuthProvider><Probe /></AuthProvider>));
    expect(auth.session?.user.name).toBe("Tester"); expect(auth.busy).toBe(false);
    expect(fetchMock.mock.calls[0][0]).toMatch(/\/api\/auth\/refresh$/);
    expect(fetchMock.mock.calls[0][1].credentials).toBe("include");
  });

  it("does not renew an untouched tab and expires after 30 minutes, not the access token's 15 minutes", async () => {
    await login(); await advance(900_000);
    expect(auth.session).not.toBeNull();
    await advance(900_000); expect(auth.session).toBeNull(); expect(auth.error).toContain("만료");
    await act(async () => { await expect(auth.request("/api/auth/me")).rejects.toBeInstanceOf(ApiError); });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("keeps an actively used page logged in past 30 minutes then expires after inactivity", async () => {
    await login();
    const absolute = session().sessionAbsoluteExpiresAt;
    fetchMock.mockImplementation(async () => response({ ...session(), sessionAbsoluteExpiresAt: absolute }));
    for (let minute = 0; minute < 35; minute++) { await advance(60_000); await activity(); }
    expect(auth.session).not.toBeNull();
    expect(Date.parse(auth.session!.expiresAt)).toBeGreaterThan(Date.now());
    const count = fetchMock.mock.calls.length;
    await advance(1_800_000);
    expect(auth.session).toBeNull(); expect(fetchMock).toHaveBeenCalledTimes(count);
  });

  it("does not count activity in a hidden tab", async () => {
    await login(); vi.spyOn(document, "visibilityState", "get").mockReturnValue("hidden");
    await advance(60_000); await activity(); await advance(1_740_000);
    expect(auth.session).toBeNull(); expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("honors the server's absolute session deadline even while the user is active", async () => {
    const absolute = new Date(Date.now() + 120_000).toISOString();
    fetchMock.mockImplementation(async () => response({ ...session(), sessionAbsoluteExpiresAt: absolute }));
    await act(async () => auth.login("google-id-token"));
    await advance(60_000); await activity();
    expect(auth.session).not.toBeNull();
    await advance(60_000); expect(auth.session).toBeNull();
  });

  it("shares one renewal between simultaneous requests after access-token expiry", async () => {
    await login(); await advance(960_000);
    fetchMock.mockImplementation(async (url: string) => url.endsWith("/refresh")
      ? response({ ...session(), accessToken: "renewed-jwt" }) : response({ ok: true }));
    await act(async () => { await Promise.all([auth.request("/api/auth/me"), auth.request("/api/auth/me")]); });
    expect(fetchMock.mock.calls.filter(([url]) => url.endsWith("/refresh"))).toHaveLength(1);
    const requests = fetchMock.mock.calls.filter(([url]) => url.endsWith("/me"));
    expect(requests).toHaveLength(2);
    requests.forEach(([, options]) => expect(options.headers.get("Authorization")).toBe("Bearer renewed-jwt"));
  });

  it("renews and retries once on a server 401", async () => {
    await login();
    fetchMock.mockResolvedValueOnce(response({}, 401)).mockResolvedValueOnce(response(session()))
      .mockResolvedValueOnce(response({ ok: true }));
    await act(async () => { expect(await auth.request("/api/auth/me")).toEqual({ ok: true }); });
    expect(auth.session).not.toBeNull(); expect(fetchMock).toHaveBeenCalledTimes(4);
  });

  it("clears the session if the server rejects renewal", async () => {
    await login(); fetchMock.mockResolvedValueOnce(response({}, 401)).mockResolvedValueOnce(response({}, 401));
    await act(async () => { await expect(auth.request("/api/auth/me")).rejects.toMatchObject({ status: 401 }); });
    expect(auth.session).toBeNull();
  });

  it("does not refresh immediately when the pointer moves just after login", async () => {
    await login(); await advance(1_000); await activity();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(auth.session).not.toBeNull();
  });

  it("distinguishes a missing cookie from an expired session without discarding a valid access token", async () => {
    await login(); await advance(60_000);
    fetchMock.mockResolvedValueOnce(response({ code: "SESSION_COOKIE_MISSING" }, 401));
    await activity();
    expect(auth.session?.accessToken).toBe("app-jwt"); expect(auth.error).toContain("쿠키");
    fetchMock.mockResolvedValueOnce(response({ ok: true }));
    await act(async () => { expect(await auth.request("/api/auth/me")).toEqual({ ok: true }); });
    fetchMock.mockResolvedValue(response({ code: "SESSION_COOKIE_MISSING" }, 401));
    await advance(840_000);
    expect(auth.session).toBeNull(); expect(auth.error).toContain("쿠키");
  });

  it("does not restore an in-flight login after logout and sends logout after login completes", async () => {
    let resolve!: (value: unknown) => void;
    fetchMock.mockReturnValueOnce(new Promise(done => { resolve = done; })).mockResolvedValueOnce(response({ loggedOut: true }));
    let signingIn!: Promise<void>, signingOut!: Promise<void>;
    await act(async () => { signingIn = auth.login("google-id-token"); });
    await act(async () => { signingOut = auth.logout(); });
    expect(auth.session).toBeNull(); expect(fetchMock).toHaveBeenCalledTimes(1);
    await act(async () => { resolve(response(session())); await Promise.all([signingIn, signingOut]); });
    expect(auth.session).toBeNull(); expect(auth.busy).toBe(false);
    expect(fetchMock.mock.calls[1][0]).toMatch(/\/logout$/);
  });

  it("does not restore an in-flight renewal after logout", async () => {
    await login(); await advance(60_000);
    let resolve!: (value: unknown) => void;
    fetchMock.mockReturnValueOnce(new Promise(done => { resolve = done; })).mockResolvedValueOnce(response({ loggedOut: true }));
    await activity();
    let signingOut!: Promise<void>;
    await act(async () => { signingOut = auth.logout(); });
    await act(async () => { resolve(response(session())); await signingOut; });
    expect(auth.session).toBeNull();
  });

  it("keeps a valid session during a temporary renewal network failure and retries later", async () => {
    await login(); await advance(60_000);
    fetchMock.mockRejectedValueOnce(new TypeError("Failed to fetch")); await activity();
    expect(auth.session).not.toBeNull(); expect(auth.error).toContain("갱신");
    fetchMock.mockResolvedValueOnce(response(session())); await advance(60_000);
    expect(auth.session).not.toBeNull(); expect(auth.error).toBe("");
  });

  it("reports failed server logout and permits retry", async () => {
    await login(); fetchMock.mockRejectedValueOnce(new TypeError("offline"));
    await act(async () => auth.logout());
    expect(auth.session).toBeNull(); expect(auth.logoutFailed).toBe(true);
    fetchMock.mockResolvedValueOnce(response({ loggedOut: true })); await act(async () => auth.logout());
    expect(auth.logoutFailed).toBe(false); expect(auth.error).toBe("");
  });

  it("reports invalid Google credentials and connection failure, and permits retry", async () => {
    await act(async () => auth.login("bad-token"));
    expect(auth.error).toContain("다시 로그인"); expect(auth.busy).toBe(false);
    fetchMock.mockRejectedValueOnce(new TypeError("Failed to fetch"));
    await act(async () => auth.login("google-token"));
    expect(auth.error).toContain("서버에 연결"); expect(auth.busy).toBe(false);
    await login(); expect(auth.session?.user.name).toBe("Tester"); expect(auth.error).toBe("");
  });
});
