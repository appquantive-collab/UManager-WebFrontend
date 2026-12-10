import { Navigate, useNavigate } from "react-router-dom";
import { useEffect, useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { BadgeCheck, LoaderCircle } from "lucide-react";
import { AuthLayout } from "../../layouts/AuthLayout";
import { Button } from "../../components/ui/Button";
import { TextField } from "../../components/ui/TextField";
import { PhoneField } from "../../components/ui/PhoneField";
import { SuccessModal } from "../../components/ui/SuccessModal";
import { completePhoneSignup, completeSocialSignup, startPhoneSignIn, type AuthSession } from "../../lib/auth-api";
import { ApiError } from "../../lib/api";
import { useAuthStore } from "../../lib/auth-store";
import { showError, showSuccess } from "../../lib/toast";
import i18n, { currentLanguage } from "../../lib/i18n";
import { pendingReferralCode } from "../../lib/referral-storage";
import { finishSignup, pendingSignup, type PendingSignup } from "../../lib/pending-signup";
import { normalizeLoginPhone } from "./auth-copy";
import { useSignupCopy } from "./signup-copy";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const formatPhone = (phone: string) => `+91 ${phone.slice(0, 5)} ${phone.slice(5)}`;

function errorText(err: unknown): string {
  if (err instanceof ApiError) {
    const key = `auth.otp.errors.${err.code}`;
    if (err.code && i18n.exists(key)) return i18n.t(key, { seconds: err.retryAfterSeconds ?? 30 });
    return err.message;
  }
  return i18n.t("auth.register.genericError");
}

/**
 * The short sign-up form, reached only from the mobile number screen:
 * - after the SMS code on a new number: the number is filled in and marked verified;
 * - after "Continue with Google" with no account: business and mobile number, then the SMS code.
 * No password: these accounts sign in with their number (or Google).
 */
export function RegisterPage() {
  const [signup] = useState(pendingSignup);
  if (!signup) return <Navigate to="/login" replace />;
  return <SignupForm signup={signup} />;
}

function SignupForm({ signup }: { signup: PendingSignup }) {
  const { t } = useTranslation();
  const copy = useSignupCopy();
  const navigate = useNavigate();
  const setSession = useAuthStore((state) => state.setSession);
  const google = signup.kind === "google";

  const [ownerName, setOwnerName] = useState(google ? signup.name : "");
  const [businessName, setBusinessName] = useState("");
  const [phone, setPhone] = useState(google ? "" : signup.phone);
  const [email, setEmail] = useState("");
  const [terms, setTerms] = useState(false);
  const [referralCode, setReferralCode] = useState(pendingReferralCode() ?? "");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  // Google sign-up: the code sent to the number they typed.
  const [codeSent, setCodeSent] = useState(false);
  const [code, setCode] = useState("");
  const [resendAt, setResendAt] = useState(0);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!codeSent) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [codeSent]);
  const resendSeconds = Math.max(0, Math.ceil((resendAt - now) / 1000));

  const validate = () => {
    const e: Record<string, string> = {};
    if (ownerName.trim().length < 2) e.ownerName = t("auth.register.fullNameRequired");
    if (businessName.trim().length < 2) e.businessName = t("auth.register.businessNameRequired");
    if (!/^\d{10}$/.test(phone)) e.phone = t("auth.register.phoneInvalid");
    if (!google && email.trim() && !EMAIL.test(email.trim())) e.email = t("auth.register.emailInvalid");
    if (!terms) e.terms = t("auth.register.agreeToTermsRequired");
    if (referralCode && !/^VM[A-F0-9]{12}$/.test(referralCode)) e.referral = t("referrals.codeInvalid");
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const signedUp = (session: AuthSession) => {
    finishSignup();
    setSession(session);
    setDone(true);
  };

  const onExpired = (err: unknown) => {
    if (err instanceof ApiError && err.code === "SIGNUP_EXPIRED") {
      finishSignup();
      navigate("/login", { replace: true });
    }
  };

  const sendCode = async () => {
    setBusy(true);
    try {
      const result = await startPhoneSignIn(phone);
      setCodeSent(true);
      setCode("");
      setNow(Date.now());
      setResendAt(Date.now() + result.resendAfterSeconds * 1000);
      if (result.code) void verifyGoogle(result.code);
      else showSuccess(t("auth.otp.codeSent"));
    } catch (err) {
      if (err instanceof ApiError && err.code === "RESEND_COOLDOWN") {
        setCodeSent(true);
        setResendAt(Date.now() + (err.retryAfterSeconds ?? 30) * 1000);
      }
      showError(errorText(err));
    } finally {
      setBusy(false);
    }
  };

  const verifyGoogle = async (value: string) => {
    if (signup.kind !== "google" || value.length !== 6) return;
    setBusy(true);
    try {
      signedUp(await completeSocialSignup({ signupToken: signup.signupToken, businessName: businessName.trim(), phone, code: value, referralCode, preferredLanguage: currentLanguage() }));
    } catch (err) {
      showError(errorText(err));
      setCode("");
      onExpired(err);
    } finally {
      setBusy(false);
    }
  };

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (busy || !validate()) return;
    if (signup.kind === "google") {
      if (codeSent) return void verifyGoogle(code);
      return void sendCode();
    }
    setBusy(true);
    try {
      signedUp(await completePhoneSignup({ signupToken: signup.signupToken, ownerName: ownerName.trim(), businessName: businessName.trim(), email: email.trim() || undefined, referralCode, preferredLanguage: currentLanguage() }));
    } catch (err) {
      showError(errorText(err));
      onExpired(err);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthLayout
      title={<>{copy.signupTitle}<span>{copy.signupAccent}</span></>}
      subtitle={google ? copy.googleSubtitle.replace("{{email}}", signup.email) : copy.signupSubtitle}
    >
      <form className="flex flex-col gap-4" onSubmit={onSubmit} noValidate>
        <TextField label={copy.yourName} autoComplete="name" value={ownerName} disabled={google} onChange={e => setOwnerName(e.target.value)} error={errors.ownerName} />
        <TextField label={t("auth.register.businessName")} autoComplete="organization" placeholder={t("auth.register.businessNamePlaceholder")} value={businessName} disabled={codeSent} onChange={e => setBusinessName(e.target.value)} error={errors.businessName} />
        {google ? (
          <PhoneField label={t("auth.register.mobileNumber")} placeholder="98230 45812" value={phone} disabled={codeSent} onChange={e => setPhone(normalizeLoginPhone(e.target.value))} error={errors.phone} />
        ) : (
          <div className="flex flex-col gap-1.5">
            <span className="text-sm font-semibold text-text">{t("auth.register.mobileNumber")}</span>
            <div className="flex min-h-10 items-center justify-between gap-2 rounded-lg bg-surface-variant px-3.5 text-sm text-text">
              <span className="font-medium tabular-nums">{formatPhone(phone)}</span>
              <span className="inline-flex items-center gap-1 rounded-full bg-success/15 px-2 py-0.5 text-xs font-semibold text-success"><BadgeCheck size={14} aria-hidden="true" />{copy.verified}</span>
            </div>
          </div>
        )}
        {!google && (
          <div>
            <TextField label={`${t("auth.register.email")} (${t("common.optional")})`} type="email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} error={errors.email} />
            <p className="mt-1 text-xs text-text-muted">{copy.emailHint}</p>
          </div>
        )}
        {codeSent && (
          <div>
            <TextField
              label={copy.codeSentTo.replace("{{phone}}", formatPhone(phone))}
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              autoFocus
              value={code}
              onChange={e => { const digits = e.target.value.replace(/\D/g, "").slice(0, 6); setCode(digits); if (digits.length === 6) void verifyGoogle(digits); }}
            />
            <div className="mt-1 flex justify-between text-xs">
              <button type="button" className="font-medium text-primary" onClick={() => { setCodeSent(false); setCode(""); }}>{copy.changeNumber}</button>
              <button type="button" className="font-medium text-primary disabled:text-text-muted" disabled={resendSeconds > 0 || busy} onClick={() => void sendCode()}>
                {resendSeconds > 0 ? `${t("auth.otp.resend")} (${resendSeconds}s)` : t("auth.otp.resend")}
              </button>
            </div>
          </div>
        )}

        <label className="flex items-start gap-2 text-sm text-text">
          <input type="checkbox" className="mt-0.5 h-4 w-4 shrink-0 rounded border-border text-primary focus-visible:ring-2 focus-visible:ring-primary/40" checked={terms} onChange={e => setTerms(e.target.checked)} />
          <span>
            {t("auth.register.agreeToTermsPrefix")}{" "}
            <a href="/terms" target="_blank" rel="noreferrer" className="font-medium text-primary hover:underline">{t("auth.register.terms")}</a>{" "}&amp;{" "}
            <a href="/privacy" target="_blank" rel="noreferrer" className="font-medium text-primary hover:underline">{t("auth.register.privacyPolicy")}</a>
          </span>
        </label>
        {errors.terms ? <p className="-mt-2 text-xs text-danger">{errors.terms}</p> : null}
        <TextField id="referral-code" label={t("referrals.codeOptional")} value={referralCode} onChange={e => setReferralCode(e.target.value.toUpperCase())} maxLength={14} autoCapitalize="characters" error={errors.referral} />

        <Button type="submit" disabled={busy} className="mt-1 w-full">
          {busy ? <LoaderCircle size={18} className="animate-spin" aria-hidden="true" /> : google && !codeSent ? copy.sendCode : copy.create}
        </Button>
      </form>

      <SuccessModal
        open={done}
        title={t("auth.register.successTitle")}
        message={t("auth.register.successMessage")}
        redirectSeconds={3}
        onComplete={() => navigate("/app/ai", { replace: true })}
      />
    </AuthLayout>
  );
}
