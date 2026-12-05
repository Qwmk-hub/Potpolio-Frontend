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

function Probe() {
  auth = useAuth();
  return <span>{auth.session?.user.name ?? "signed out"}</span>;
}

function session() {
  return { accessToken: "app-jwt", tokenType: "Bearer", expiresAt: new Date(Date.now() + 900_000).toISOString(),
    user: { id: "google-sub", email: "test@example.com", name: "Tester" } };
}

function response(body: unknown, status = 200) {
  return { ok: status < 400, status, json: async () => body };
}

beforeEach(async () => {
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  await act(async () => root.render(<AuthProvider><Probe /></AuthProvider>));
});

afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("Google login session", () => {
  it("exchanges the Google credential and sends the app JWT for protected requests without storing it", async () => {
    const storage = vi.spyOn(Storage.prototype, "setItem");
    fetchMock.mockResolvedValueOnce(response(session()));
    await act(async () => auth.login("google-id-token"));
    expect(host.textContent).toBe("Tester");
    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toMatch(/\/api\/auth\/google$/);
    expect(JSON.parse(options.body)).toEqual({ credential: "google-id-token" });
    expect(options.credentials).toBe("omit");
    expect(options.headers.get("Authorization")).toBeNull();
    fetchMock.mockResolvedValueOnce(response(session().user));
    await auth.request("/api/auth/me");
    expect(fetchMock.mock.calls[1][1].headers.get("Authorization")).toBe("Bearer app-jwt");
    expect(storage).not.toHaveBeenCalled();
    await act(async () => auth.logout());
    expect(host.textContent).toBe("signed out");
  });

  it("expires a session and prevents further authenticated requests", async () => {
    vi.useFakeTimers();
    fetchMock.mockResolvedValueOnce(response(session()));
    await act(async () => auth.login("google-id-token"));
    await act(async () => vi.advanceTimersByTime(900_000));
    expect(auth.session).toBeNull();
    expect(auth.error).toContain("만료");
    await act(async () => {
      await expect(auth.request("/api/auth/me")).rejects.toBeInstanceOf(ApiError);
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("clears the session when the server rejects a JWT", async () => {
    fetchMock.mockResolvedValueOnce(response(session()));
    await act(async () => auth.login("google-id-token"));
    fetchMock.mockResolvedValueOnce(response({}, 401));
    await act(async () => {
      await expect(auth.request("/api/auth/me")).rejects.toMatchObject({ status: 401 });
    });
    expect(auth.session).toBeNull();
  });

  it("shows a safe failure message for invalid Google credentials and permits retry", async () => {
    fetchMock.mockResolvedValueOnce(response({}, 401));
    await act(async () => auth.login("invalid-token"));
    expect(auth.session).toBeNull();
    expect(auth.error).toContain("다시 로그인");
    expect(auth.busy).toBe(false);
    fetchMock.mockResolvedValueOnce(response(session()));
    await act(async () => auth.login("valid-token"));
    expect(auth.session?.user.name).toBe("Tester");
    expect(auth.error).toBe("");
  });

  it("does not restore a session from an in-flight login after logout", async () => {
    let resolve!: (value: unknown) => void;
    fetchMock.mockReturnValueOnce(new Promise((done) => { resolve = done; }));
    let login!: Promise<void>;
    await act(async () => { login = auth.login("google-id-token"); });
    await act(async () => auth.logout());
    await act(async () => { resolve(response(session())); await login; });
    expect(auth.session).toBeNull();
  });

  it("reports connection failure and stops the loading state", async () => {
    fetchMock.mockRejectedValueOnce(new TypeError("Failed to fetch"));
    await act(async () => auth.login("google-id-token"));
    expect(auth.error).toContain("서버에 연결");
    expect(auth.busy).toBe(false);
  });
});
