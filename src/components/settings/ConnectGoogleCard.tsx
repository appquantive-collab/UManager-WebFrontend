import { useQuery, useQueryClient } from "@tanstack/react-query";
import { BadgeCheck, Mail } from "lucide-react";
import { GoogleSignInButton } from "../auth/GoogleSignInButton";
import { getProfile, linkGoogle } from "../../lib/auth-api";
import { useAuthStore } from "../../lib/auth-store";
import { useGoogleClientId } from "../../lib/social-auth";
import { ApiError } from "../../lib/api";
import i18n, { googleLocale } from "../../lib/i18n";
import { showError, showSuccess } from "../../lib/toast";
import { useSignupCopy } from "../../pages/auth/signup-copy";

/**
 * Signed up with only a mobile number: connect Google to get an email for bills, reports
 * and updates, and Google sign-in. The "add your email" notification opens this page.
 */
export function ConnectGoogleCard() {
  const copy = useSignupCopy();
  const queryClient = useQueryClient();
  const updateUser = useAuthStore((state) => state.updateUser);
  const googleClientId = useGoogleClientId();
  const { data: profile } = useQuery({ queryKey: ["profile"], queryFn: getProfile });
  if (!profile || !googleClientId) return null;

  if (profile.googleLinked) {
    return (
      <div className="flex items-center gap-2 rounded-2xl border border-border bg-surface px-5 py-4 text-sm font-semibold text-success shadow-card">
        <BadgeCheck size={18} aria-hidden="true" />{copy.connected}{profile.email ? <span className="font-normal text-text-muted">· {profile.email}</span> : null}
      </div>
    );
  }

  const connect = async (credential: string) => {
    try {
      const result = await linkGoogle(credential);
      if (result.email) updateUser({ email: result.email });
      await queryClient.invalidateQueries({ queryKey: ["profile"] });
      showSuccess(copy.connected);
    } catch (err) {
      showError(err instanceof ApiError ? err.message : copy.connectFailed);
    }
  };

  return (
    <div className="space-y-3 rounded-2xl border border-primary/30 bg-primary/5 p-5 shadow-card sm:p-6">
      <div className="flex items-start gap-3">
        <Mail size={20} className="mt-0.5 shrink-0 text-primary" aria-hidden="true" />
        <div>
          <h3 className="text-base font-bold text-text">{copy.connectTitle}</h3>
          <p className="mt-0.5 text-sm text-text-muted">{copy.connectBody}</p>
        </div>
      </div>
      <GoogleSignInButton onCredential={credential => void connect(credential)} onUnavailable={() => showError(copy.connectFailed)} locale={googleLocale(i18n.resolvedLanguage)} width={320}>
        {copy.connectButton}
      </GoogleSignInButton>
    </div>
  );
}
