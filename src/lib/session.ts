import { apiFetch } from "./api";
import { useAuthStore } from "./auth-store";

let checking: { version: number; promise: Promise<void> } | null = null;

/** Server verification also renews an expired access token through apiFetch. */
export function checkSession(): Promise<void> {
  const { accessToken, sessionVersion } = useAuthStore.getState();
  if (!accessToken) return Promise.resolve();
  if (checking?.version === sessionVersion) return checking.promise;
  const promise = apiFetch("/auth/me", { signal: AbortSignal.timeout(10_000) })
    .then(() => undefined)
    // The API clears definitively rejected sessions. A temporary connection
    // failure should not destroy a saved login or prevent offline app access.
    .catch(() => undefined)
    .finally(() => {
      if (useAuthStore.getState().sessionVersion === sessionVersion) useAuthStore.setState({ isHydrated: true });
      if (checking?.version === sessionVersion) checking = null;
    });
  checking = { version: sessionVersion, promise };
  return promise;
}

/** Read expiry only to schedule renewal; the backend validates the token. */
export function accessTokenExpiresAt(token: string | null): number | null {
  if (!token) return null;
  try {
    const part = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const { exp } = JSON.parse(atob(part));
    return typeof exp === "number" && Number.isFinite(exp) ? exp * 1000 : null;
  } catch { return null; }
}

export function afterSignInPath(from: unknown): string {
  if (typeof from !== "string" || !/^\/app(?:\/|[?#]|$)/.test(from) || /^\/app\/?$/.test(from)) return "/app/ai";
  return from;
}
