import { useEffect, useMemo, useSyncExternalStore } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { RouterProvider } from "react-router-dom";
import { Toaster } from "sonner";
import i18n from "./lib/i18n";
import { useAuthStore } from "./lib/auth-store";
import { router } from "./routes/router";
import { SplashScreen } from "./components/SplashScreen";
import { SiteMetadata } from "./components/SiteMetadata";
import { VoiceFeedback } from "./components/VoiceFeedback";
import { SessionLifecycle } from "./components/SessionLifecycle";
import { findSeoPage } from "./lib/seo-pages";

function SyncLanguageWithUser() {
  const preferredLanguage = useAuthStore((state) => state.user?.preferredLanguage);

  useEffect(() => {
    if (preferredLanguage && i18n.language !== preferredLanguage) {
      void i18n.changeLanguage(preferredLanguage);
    }
  }, [preferredLanguage]);

  return null;
}

const subscribeToRoute = (notify: () => void) => router.subscribe(() => notify());
const getPathname = () => router.state.location.pathname;

export default function App() {
  const pathname = useSyncExternalStore(subscribeToRoute, getPathname);
  const sessionVersion = useAuthStore(state => state.sessionVersion);
  // Cached business data belongs to one login. Token renewal keeps the cache;
  // logout, account switching, and a new sign-in start with an empty one.
  const queryClient = useMemo(() => new QueryClient(), [sessionVersion]);
  // Website and authentication pages open directly on every device.
  // The app welcome and onboarding experience stays on its own routes.
  const isPublicPage = ["/", "/demo", "/login", "/register", "/forgot-password"].includes(pathname) || /^\/c\//.test(pathname) || Boolean(findSeoPage(pathname));
  return (
    <QueryClientProvider key={sessionVersion} client={queryClient}>
      <SessionLifecycle />
      <SyncLanguageWithUser />
      <SiteMetadata pathname={pathname} />
      <VoiceFeedback />
      {isPublicPage ? (
        <RouterProvider router={router} />
      ) : (
        <SplashScreen>
          <RouterProvider router={router} />
        </SplashScreen>
      )}
      <Toaster
        position="top-center"
        richColors
        closeButton
        toastOptions={{
          style: {
            fontFamily: "var(--font-sans)",
            fontSize: "14px",
            borderRadius: "12px",
          },
        }}
      />
    </QueryClientProvider>
  );
}
