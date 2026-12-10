import { Navigate } from "react-router-dom";
import { useAuthStore } from "../../lib/auth-store";

/**
 * "/welcome": the first-visit splash (SplashScreen) shows here; afterwards, or when it
 * was already seen, people go straight to the mobile number screen (or the app if signed in).
 */
export function WelcomePage() {
  return <Navigate to={useAuthStore.getState().accessToken ? "/app/ai" : "/login"} replace />;
}
