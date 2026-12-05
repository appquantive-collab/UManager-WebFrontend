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

async function parseErrorBody(res: Response, requestToken: string | null = null): Promise<never> {
  const body = await res.json().catch(() => ({}));
  const message =
    typeof body.error === "string" ? body.error : (body.error?.message ?? `Request failed: ${res.status}`);
  // The VoiceMunshi team suspended this business or stopped this login: sign out
  // now (the login page explains why) instead of failing screen by screen.
  if (res.status === 403 && (body.code === "ACCOUNT_SUSPENDED" || body.code === "ACCOUNT_DISABLED") && requestToken && useAuthStore.getState().accessToken === requestToken) {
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
let refreshRequest: { version: number; promise: Promise<string> } | null = null;

async function refreshAccessToken(): Promise<string> {
  const { refreshToken, sessionVersion } = useAuthStore.getState();
  if (!refreshToken) {
    useAuthStore.getState().clearSession();
    throw new ApiError("Session expired. Please sign in again.", 401);
  }

  if (!refreshRequest || refreshRequest.version !== sessionVersion) {
    const promise = fetch(`${API_BASE_URL}/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken }),
      signal: AbortSignal.timeout(10_000),
    })
      .then(async (res) => {
        if (!res.ok) {
          if ((res.status === 401 || res.status === 403) && useAuthStore.getState().sessionVersion === sessionVersion) useAuthStore.getState().clearSession();
          throw new ApiError(res.status === 401 || res.status === 403 ? "Session expired. Please sign in again." : "Could not renew your session. Please try again.", res.status);
        }
        const data = await res.json();
        // A refresh finishing after logout or another sign-in must never restore
        // the previous session or attach its credentials to a new user's request.
        if (useAuthStore.getState().sessionVersion !== sessionVersion) throw new ApiError("Session changed. Please try again.", 401);
        if (typeof data.accessToken !== "string" || !data.accessToken) throw new ApiError("Invalid session response.", 502);
        useAuthStore.getState().setAccessToken(data.accessToken, typeof data.refreshToken === "string" && data.refreshToken ? data.refreshToken : undefined);
        return data.accessToken as string;
      })
      .finally(() => {
        if (refreshRequest?.version === sessionVersion) refreshRequest = null;
      });
    refreshRequest = { version: sessionVersion, promise };
  }

  return refreshRequest.promise;
}

// Endpoints that authenticate a user rather than act on an existing session —
// a 401 from these always means "wrong credentials," never "expired token,"
// so they must never trigger the refresh-and-retry flow below.
const AUTH_ENTRY_POINTS = ["/auth/login", "/auth/otp/request", "/auth/otp/verify", "/auth/register", "/auth/refresh", "/auth/google", "/auth/apple", "/auth/social/complete"];

export async function apiFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  const { accessToken: token, sessionVersion } = useAuthStore.getState();

  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: buildHeaders(token, options.headers),
  });

  if (res.status === 401 && token && !AUTH_ENTRY_POINTS.includes(path)) {
    if (useAuthStore.getState().sessionVersion !== sessionVersion) throw new ApiError("Session changed. Please try again.", 401);
    const currentToken = useAuthStore.getState().accessToken;
    const newToken = currentToken && currentToken !== token ? currentToken : await refreshAccessToken();
    // Outside the try: an ordinary error on the retried call (e.g. "not enough
    // stock") must reach the caller, not log the user out.
    const retryRes = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers: buildHeaders(newToken, options.headers),
    });
    if (retryRes.status === 401 && useAuthStore.getState().accessToken === newToken) useAuthStore.getState().clearSession();
    if (!retryRes.ok) return parseErrorBody(retryRes, newToken);
    if (retryRes.status === 204) return undefined as T;
    return retryRes.json() as Promise<T>;
  }

  if (!res.ok) return parseErrorBody(res, token);

  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

/** Audio uses the same single-flight session renewal as JSON requests. */
export async function apiFetchBlob(path: string, options: RequestInit = {}, { anonymous = false }: { anonymous?: boolean } = {}): Promise<Blob> {
  const send = (token: string | null) => fetch(`${API_BASE_URL}${path}`, { ...options, headers: buildHeaders(token, options.headers) });
  const { accessToken, sessionVersion } = useAuthStore.getState();
  let sentToken = anonymous ? null : accessToken;
  let response = await send(sentToken);
  if (response.status === 401 && !anonymous && sentToken) {
    if (useAuthStore.getState().sessionVersion !== sessionVersion) throw new ApiError("Session changed. Please try again.", 401);
    const currentToken = useAuthStore.getState().accessToken;
    const token = currentToken && currentToken !== sentToken ? currentToken : await refreshAccessToken();
    sentToken = token;
    response = await send(token);
    if (response.status === 401 && useAuthStore.getState().accessToken === token) useAuthStore.getState().clearSession();
  }
  if (!response.ok) return parseErrorBody(response, sentToken);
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

  const { accessToken, sessionVersion } = useAuthStore.getState();
  let sentToken = accessToken;
  let res = await send(sentToken);
  // An expired login is renewed and the upload tried once more (same as apiFetch).
  if (res.status === 401 && sentToken) {
    if (useAuthStore.getState().sessionVersion !== sessionVersion) throw new ApiError("Session changed. Please try again.", 401);
    const currentToken = useAuthStore.getState().accessToken;
    const fresh = currentToken && currentToken !== sentToken ? currentToken : await refreshAccessToken();
    sentToken = fresh;
    res = await send(fresh);
    if (res.status === 401 && useAuthStore.getState().accessToken === fresh) useAuthStore.getState().clearSession();
  }

  if (!res.ok) return parseErrorBody(res, sentToken);
  return (responseType === "blob" ? res.blob() : res.json()) as Promise<T>;
}
