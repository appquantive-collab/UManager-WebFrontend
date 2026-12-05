import { useEffect } from "react";
import { reloadStoredSession, useAuthStore } from "../lib/auth-store";
import { accessTokenExpiresAt, checkSession } from "../lib/session";

export function SessionLifecycle() {
  const token = useAuthStore(state => state.accessToken);
  const version = useAuthStore(state => state.sessionVersion);
  useEffect(() => {
    if (token && !useAuthStore.getState().isHydrated) void checkSession();
  }, [token, version]);

  useEffect(() => {
    const expires = accessTokenExpiresAt(token);
    if (expires === null) return;
    const timeout = window.setTimeout(() => void checkSession(), Math.min(2_147_483_647, Math.max(1_000, expires - Date.now() + 100)));
    return () => window.clearTimeout(timeout);
  }, [token]);

  useEffect(() => {
    const onFocus = () => { if (document.visibilityState === "visible") void checkSession(); };
    const onStorage = (event: StorageEvent) => {
      if (event.key === "voicemunshi.auth" || event.key === null) reloadStoredSession();
    };
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onFocus);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onFocus);
      window.removeEventListener("storage", onStorage);
    };
  }, []);
  return null;
}
