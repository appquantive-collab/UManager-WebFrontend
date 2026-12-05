import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuthStore } from "../lib/auth-store";
import { afterSignInPath } from "../lib/session";
import { SessionChecking } from "./SessionChecking";

export function GuestRoute() {
  const token = useAuthStore(state => state.accessToken);
  const checked = useAuthStore(state => state.isHydrated);
  const location = useLocation();
  if (token && !checked) return <SessionChecking />;
  if (token) return <Navigate to={afterSignInPath(location.state?.from)} replace />;
  return <Outlet />;
}
