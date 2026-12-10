import { useEffect, useState } from "react";
import { useAuthStore } from "../lib/auth-store";
import { useSplashStore } from "../lib/splash-store";
import { router } from "../routes/router";
import { TutorialScreen } from "./TutorialScreen";
import { completeTutorial, shouldShowTutorial } from "../lib/tutorial";
import i18n, { languageWasChosen } from "../lib/i18n";

export function SplashScreen({ children }: { children: React.ReactNode }) {
  const finishSplash = useSplashStore((state) => state.finish);
  const [open, setOpen] = useState(() => window.location.pathname.replace(/\/+$/, "") === "/welcome"
    && !useAuthStore.getState().accessToken && shouldShowTutorial());

  useEffect(() => { if (!open) finishSplash(); }, [open, finishSplash]);
  // First visit: the splash starts in Hinglish; its language chips switch it.
  useEffect(() => { if (open && !languageWasChosen) void i18n.changeLanguage("hi-Latn"); }, [open]);

  // Splash done or skipped: straight to the mobile number (sign-in and sign-up are one screen).
  const signIn = () => {
    completeTutorial(); setOpen(false); finishSplash();
    void router.navigate("/login");
  };

  return <>
    {!open && children}
    {open && <TutorialScreen onComplete={signIn} onSkip={signIn} onSignIn={signIn} />}
  </>;
}
