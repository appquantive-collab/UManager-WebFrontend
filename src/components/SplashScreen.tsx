import { useEffect, useState } from "react";
import { useAuthStore } from "../lib/auth-store";
import { useSplashStore } from "../lib/splash-store";
import { router } from "../routes/router";
import { TutorialScreen } from "./TutorialScreen";
import { completeTutorial, shouldShowTutorial } from "../lib/tutorial";
import { pendingSocialSignup } from "../lib/social-signup";

export function SplashScreen({ children }: { children: React.ReactNode }) {
  const finishSplash = useSplashStore((state) => state.finish);
  const requestChat = useSplashStore((state) => state.requestChat);
  const [open, setOpen] = useState(() => window.location.pathname.replace(/\/+$/, "") === "/welcome"
    && !useAuthStore.getState().accessToken && !pendingSocialSignup() && shouldShowTutorial());

  useEffect(() => { if (!open) finishSplash(); }, [open, finishSplash]);

  const finish = () => {
    completeTutorial(); requestChat(); setOpen(false); finishSplash();
  };
  const signIn = () => {
    completeTutorial(); setOpen(false); finishSplash();
    void router.navigate("/login");
  };

  return <>
    {!open && children}
    {open && <TutorialScreen onComplete={finish} onSkip={signIn} onSignIn={signIn} />}
  </>;
}
