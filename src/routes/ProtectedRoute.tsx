import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuthStore } from "../lib/auth-store";
import { SessionChecking } from "./SessionChecking";

export function ProtectedRoute() {
  const accessToken = useAuthStore((state) => state.accessToken);
  const checked = useAuthStore((state) => state.isHydrated);
  const location = useLocation();

  if (accessToken && !checked) return <SessionChecking />;
  if (!accessToken) {
    return <Navigate to="/login" state={{ from: location.pathname + location.search + location.hash }} replace />;
  }

  return <Outlet />;
}
