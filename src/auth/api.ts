export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: "ADMIN" | "VISITOR";
}

export interface AuthSession {
  accessToken: string;
  tokenType: "Bearer";
  expiresAt: string;
  user: AuthUser;
  sessionExpiresAt: string;
  sessionAbsoluteExpiresAt: string;
  idleTimeoutSeconds: number;
}

const apiBaseUrl = (import.meta.env.VITE_API_BASE_URL || "http://localhost:8080").replace(/\/$/, "");

export class ApiError extends Error {
  constructor(public readonly status: number, message: string, public readonly code?: string) {
    super(message);
  }
}

// Resource APIs use explicit Bearer tokens; only session endpoints send cookies.
export async function apiRequest<T>(path: string, options: RequestInit = {}, accessToken?: string): Promise<T> {
  const headers = new Headers(options.headers);
  if (options.body && !(options.body instanceof FormData)) headers.set("Content-Type", "application/json");
  if (accessToken) headers.set("Authorization", `Bearer ${accessToken}`);
  const response = await fetch(`${apiBaseUrl}${path}`, {
    ...options,
    headers,
    credentials: options.credentials ?? "omit",
    cache: "no-store",
    signal: options.signal ?? AbortSignal.timeout(options.body instanceof FormData ? 75_000 : 15_000),
  });
  if (!response.ok) {
    const messages: Record<number, string> = {
      400: "입력한 내용과 파일 형식을 확인해 주세요.",
      401: "로그인이 필요합니다. 다시 로그인해 주세요.",
      403: "관리자만 변경할 수 있습니다.",
      404: "요청한 글이나 파일을 찾을 수 없습니다.",
      409: "다른 창에서 변경된 글입니다. 최신 글을 확인한 뒤 다시 수정해 주세요.",
      413: "첨부 파일은 5MB 이하로 업로드해 주세요.",
    };
    const detail = await response.json().catch(() => null) as { message?: string; code?: string } | null;
    const message = response.status === 400 && detail?.message && /[가-힣]/.test(detail.message)
      ? detail.message : messages[response.status] || "서버에 연결하지 못했습니다. 잠시 후 다시 시도해 주세요.";
    throw new ApiError(response.status, message, detail?.code);
  }
  return response.json() as Promise<T>;
}

export function exchangeGoogleToken(credential: string) {
  return apiRequest<AuthSession>("/api/auth/google", {
    method: "POST",
    credentials: "include",
    headers: { "X-Session-Request": "true" },
    body: JSON.stringify({ credential }),
  });
}

export function refreshSession() {
  return apiRequest<AuthSession>("/api/auth/refresh", {
    method: "POST", credentials: "include", headers: { "X-Session-Request": "true" },
  });
}

export function endSession() {
  return apiRequest<{ loggedOut: boolean }>("/api/auth/logout", {
    method: "POST", credentials: "include", headers: { "X-Session-Request": "true" },
  });
}

// Serialize cookie-changing responses, including login followed immediately by logout.
let authQueue: Promise<unknown> = Promise.resolve();
export function sessionOperation<T>(operation: () => Promise<T>): Promise<T> {
  const next = authQueue.then(async () => navigator.locks
    ? await navigator.locks.request("potpolio-session", operation)
    : await operation());
  authQueue = next.catch(() => undefined);
  return next;
}
