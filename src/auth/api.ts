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
}

const apiBaseUrl = (import.meta.env.VITE_API_BASE_URL || "http://localhost:8080").replace(/\/$/, "");

export class ApiError extends Error {
  constructor(public readonly status: number, message: string) {
    super(message);
  }
}

// Authentication is explicit: no cookies or browser storage are used.
export async function apiRequest<T>(path: string, options: RequestInit = {}, accessToken?: string): Promise<T> {
  const headers = new Headers(options.headers);
  if (options.body && !(options.body instanceof FormData)) headers.set("Content-Type", "application/json");
  if (accessToken) headers.set("Authorization", `Bearer ${accessToken}`);
  const response = await fetch(`${apiBaseUrl}${path}`, {
    ...options,
    headers,
    credentials: "omit",
    cache: "no-store",
    signal: options.signal ?? AbortSignal.timeout(options.body instanceof FormData ? 45_000 : 15_000),
  });
  if (!response.ok) {
    const messages: Record<number, string> = {
      400: "입력한 내용과 파일 형식을 확인해 주세요.",
      401: "로그인이 필요합니다. 다시 로그인해 주세요.",
      403: "관리자만 변경할 수 있습니다.",
      404: "요청한 글이나 사진을 찾을 수 없습니다.",
      409: "다른 창에서 변경된 글입니다. 최신 글을 확인한 뒤 다시 수정해 주세요.",
      413: "사진은 5MB 이하로 업로드해 주세요.",
    };
    const detail = await response.json().catch(() => null) as { message?: string } | null;
    const message = response.status === 400 && detail?.message && /[가-힣]/.test(detail.message)
      ? detail.message : messages[response.status] || "서버에 연결하지 못했습니다. 잠시 후 다시 시도해 주세요.";
    throw new ApiError(response.status, message);
  }
  return response.json() as Promise<T>;
}

export function exchangeGoogleToken(credential: string) {
  return apiRequest<AuthSession>("/api/auth/google", {
    method: "POST",
    body: JSON.stringify({ credential }),
  });
}
