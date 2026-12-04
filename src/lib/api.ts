import { useAuthStore } from "./auth-store";

// Development stays on the browser's origin; Vite forwards to the local API.
// A production URL in .env must not send local sign-ins to the live server.
export const API_BASE_URL = import.meta.env.DEV ? "/api" : (import.meta.env.VITE_API_BASE_URL ?? "http://localhost:4000/api");

export class ApiError extends Error {
  status: number;
  code?: string;
  retryAfterSeconds?: number;
  /** Extra facts from the server (e.g. which items are short on stock). */
  details?: unknown;

  constructor(message: string, status: number, code?: string, retryAfterSeconds?: number, details?: unknown) {
    super(message);
    this.status = status;
    this.code = code;
    this.retryAfterSeconds = retryAfterSeconds;
    this.details = details;
  }
}

function buildHeaders(token: string | null, extra?: HeadersInit): HeadersInit {
  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...extra,
  };
}

async function parseErrorBody(res: Response): Promise<never> {
  const body = await res.json().catch(() => ({}));
  const message =
    typeof body.error === "string" ? body.error : (body.error?.message ?? `Request failed: ${res.status}`);
  // The VoiceMunshi team suspended this business or stopped this login: sign out
  // now (the login page explains why) instead of failing screen by screen.
  if (res.status === 403 && (body.code === "ACCOUNT_SUSPENDED" || body.code === "ACCOUNT_DISABLED") && useAuthStore.getState().accessToken) {
    try {
      sessionStorage.setItem("sethsathi.signedOutReason", body.code);
    } catch {
      // private mode: the toast below still says it
    }
    useAuthStore.getState().clearSession();
  }
  throw new ApiError(
    message,
    res.status,
    typeof body.code === "string" ? body.code : undefined,
    typeof body.retryAfterSeconds === "number" ? body.retryAfterSeconds : undefined,
    body.details
  );
}

// Concurrent 401s must share a single refresh call — otherwise every in-flight
// request races to spend the same (single-use) refresh token.
let refreshPromise: Promise<string> | null = null;

async function refreshAccessToken(): Promise<string> {
  const refreshToken = useAuthStore.getState().refreshToken;
  if (!refreshToken) throw new Error("No refresh token available");

  if (!refreshPromise) {
    refreshPromise = fetch(`${API_BASE_URL}/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken }),
    })
      .then(async (res) => {
        if (!res.ok) throw new Error("Refresh failed");
        const data = await res.json();
        useAuthStore.getState().setAccessToken(data.accessToken);
        return data.accessToken as string;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }

  return refreshPromise;
}

// Endpoints that authenticate a user rather than act on an existing session —
// a 401 from these always means "wrong credentials," never "expired token,"
// so they must never trigger the refresh-and-retry flow below.
const AUTH_ENTRY_POINTS = ["/auth/login", "/auth/otp/request", "/auth/otp/verify", "/auth/register", "/auth/refresh"];

export async function apiFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = useAuthStore.getState().accessToken;

  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: buildHeaders(token, options.headers),
  });

  if (res.status === 401 && !AUTH_ENTRY_POINTS.includes(path)) {
    let newToken: string;
    try {
      newToken = await refreshAccessToken();
    } catch {
      useAuthStore.getState().clearSession();
      throw new ApiError("Session expired. Please sign in again.", 401);
    }
    // Outside the try: an ordinary error on the retried call (e.g. "not enough
    // stock") must reach the caller, not log the user out.
    const retryRes = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers: buildHeaders(newToken, options.headers),
    });
    if (!retryRes.ok) return parseErrorBody(retryRes);
    if (retryRes.status === 204) return undefined as T;
    return retryRes.json() as Promise<T>;
  }

  if (!res.ok) return parseErrorBody(res);

  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

/** Audio uses the same single-flight session renewal as JSON requests. */
export async function apiFetchBlob(path: string, options: RequestInit = {}, { anonymous = false }: { anonymous?: boolean } = {}): Promise<Blob> {
  const send = (token: string | null) => fetch(`${API_BASE_URL}${path}`, { ...options, headers: buildHeaders(token, options.headers) });
  let response = await send(anonymous ? null : useAuthStore.getState().accessToken);
  if (response.status === 401 && !anonymous) {
    let token: string;
    try { token = await refreshAccessToken(); }
    catch { useAuthStore.getState().clearSession(); throw new ApiError("Session expired. Please sign in again.", 401); }
    response = await send(token);
  }
  if (!response.ok) return parseErrorBody(response);
  return response.blob();
}

// For file uploads: unlike apiFetch, this must NOT set Content-Type — the
// browser sets its own multipart/form-data boundary when given a FormData body.
export async function apiUpload<T>(path: string, formData: FormData, responseType: "json" | "blob" = "json"): Promise<T> {
  const send = (token: string | null) =>
    fetch(`${API_BASE_URL}${path}`, {
      method: "POST",
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      body: formData,
    });

  let res = await send(useAuthStore.getState().accessToken);
  // An expired login is renewed and the upload tried once more (same as apiFetch).
  if (res.status === 401) {
    let fresh: string;
    try {
      fresh = await refreshAccessToken();
    } catch {
      useAuthStore.getState().clearSession();
      throw new ApiError("Session expired. Please sign in again.", 401);
    }
    res = await send(fresh);
  }

  if (!res.ok) return parseErrorBody(res);
  return (responseType === "blob" ? res.blob() : res.json()) as Promise<T>;
}
