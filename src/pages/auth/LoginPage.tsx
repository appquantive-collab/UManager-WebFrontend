import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { z } from "zod";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { ArrowRight, Keyboard, LoaderCircle, Phone, ShieldCheck } from "lucide-react";
import { AuthLayout } from "../../layouts/AuthLayout";
import { Button } from "../../components/ui/Button";
import { TextField } from "../../components/ui/TextField";
import { GoogleSignInButton } from "../../components/auth/GoogleSignInButton";
import { completeSocialPhone, googleSignIn, login, startPhoneSignIn, verifyPhoneSignIn } from "../../lib/auth-api";
import { useGoogleClientId } from "../../lib/social-auth";
import { beginSignup } from "../../lib/pending-signup";
import { useSignupCopy } from "./signup-copy";
import { afterSignInPath } from "../../lib/session";
import { ApiError } from "../../lib/api";
import { useAuthStore } from "../../lib/auth-store";
import { showError, showSuccess } from "../../lib/toast";
import i18n, { googleLocale } from "../../lib/i18n";
import { normalizeLoginPhone, readPhonePreference, savePhonePreference, useAuthCopy } from "./auth-copy";

const phoneSchema = z.object({
  phone: z.string().regex(/^\d{10}$/, { error: () => i18n.t("auth.login.phoneInvalid") }),
});
type PhoneFormValues = z.infer<typeof phoneSchema>;

const codeSchema = z.object({
  code: z.string().regex(/^\d{6}$/, { error: () => i18n.t("auth.otp.codeInvalidFormat") }),
});
type CodeFormValues = z.infer<typeof codeSchema>;

function formatPhone(phone: string): string {
  return `+91 ${phone.slice(0, 5)} ${phone.slice(5)}`;
}

function otpErrorMessage(err: unknown): string {
  if (err instanceof ApiError) {
    const key = `auth.otp.errors.${err.code}`;
    if (err.code && i18n.exists(key)) return i18n.t(key, { seconds: err.retryAfterSeconds ?? 30 });
    return err.message;
  }
  return i18n.t("auth.login.genericError");
}

const credentialsSchema = z.object({
  // Email, or the 10-digit mobile number for accounts made without email.
  email: z
    .string()
    .trim()
    .refine((v) => /^\d{10}$/.test(v) || z.string().email().safeParse(v).success, { error: () => i18n.t("auth.login.emailOrPhoneInvalid") }),
  password: z.string().min(8, { error: () => i18n.t("auth.login.passwordTooShort") }),
});
type CredentialsFormValues = z.infer<typeof credentialsSchema>;

export function LoginPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const copy = useAuthCopy();
  const signupCopy = useSignupCopy();
  // Google account with no mobile number: this number (after its code) is added to it.
  const [googlePhone, setGooglePhone] = useState<{ phoneToken: string; email: string } | null>(null);
  const [phonePreference] = useState(readPhonePreference);
  const [rememberNumber, setRememberNumber] = useState(phonePreference.remember);

  // Signed out because the VoiceMunshi team suspended the business or stopped this login: say so once.
  useEffect(() => {
    let reason: string | null = null;
    try {
      reason = sessionStorage.getItem("sethsathi.signedOutReason");
      sessionStorage.removeItem("sethsathi.signedOutReason");
    } catch {
      // private mode
    }
    if (reason === "ACCOUNT_SUSPENDED") showError(t("errors.accountSuspended"));
    if (reason === "ACCOUNT_DISABLED") showError(t("errors.accountDisabled"));
  }, [t]);
  const setSession = useAuthStore((state) => state.setSession);
  const [useEmail, setUseEmail] = useState(false);
  const [otpPhone, setOtpPhone] = useState<string | null>(null);
  const [resendAt, setResendAt] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  const [isResending, setIsResending] = useState(false);
  // The local development provider can return a test code; real SMS never does.
  const [shownCode, setShownCode] = useState<string | null>(null);
  const verifyingRef = useRef(false);

  // Errors show once the field is left or the form is sent, not while still typing.
  const phoneForm = useForm<PhoneFormValues>({
    resolver: zodResolver(phoneSchema),
    mode: "onTouched",
    reValidateMode: "onChange",
    defaultValues: { phone: phonePreference.phone },
  });
  const codeForm = useForm<CodeFormValues>({
    resolver: zodResolver(codeSchema),
    mode: "onChange",
    reValidateMode: "onChange",
    defaultValues: { code: "" },
  });

  useEffect(() => {
    if (!otpPhone) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [otpPhone]);

  const resendSecondsLeft = Math.max(0, Math.ceil((resendAt - now) / 1000));

  const startCooldown = (seconds: number) => {
    const current = Date.now();
    setNow(current);
    setResendAt(current + seconds * 1000);
  };
  const credentialsForm = useForm<CredentialsFormValues>({
    resolver: zodResolver(credentialsSchema),
    mode: "onTouched",
    reValidateMode: "onChange",
  });

  // ---- OTP fills itself in ----
  // Android Chrome: reads the code from the SMS (its last line is "@site #123456").
  // iPhone: offers it above the keyboard (autocomplete="one-time-code").
  useEffect(() => {
    if (!otpPhone || typeof window === "undefined" || !("OTPCredential" in window)) return;
    const abort = new AbortController();
    (navigator.credentials.get({ otp: { transport: ["sms"] }, signal: abort.signal } as CredentialRequestOptions) as Promise<(Credential & { code?: string }) | null>)
      .then((otp) => {
        if (!otp?.code) return;
        codeForm.setValue("code", otp.code, { shouldValidate: true });
        void codeForm.handleSubmit(onCodeSubmit)();
      })
      .catch(() => undefined);
    return () => abort.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [otpPhone]);

  // Console-only development mode can fill its test code and continue automatically.
  useEffect(() => {
    if (!shownCode || !otpPhone) return;
    codeForm.setValue("code", shownCode, { shouldValidate: true });
    setShownCode(null);
    void codeForm.handleSubmit(onCodeSubmit)();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shownCode, otpPhone]);

  // ---- Continue with Google ----
  const googleClientId = useGoogleClientId();
  const onGoogleCredential = async (credential: string) => {
    try {
      const result = await googleSignIn(credential);
      if (result.status === "signed_in") {
        setSession(result);
        redirectAfterLogin();
        return;
      }
      if (result.status === "needs_phone") {
        // Every account needs a mobile number: ask for it here, confirmed with a code.
        setGooglePhone({ phoneToken: result.phoneToken, email: result.profile.email });
        return;
      }
      // New Google account: the sign-up form asks for the business and mobile number.
      beginSignup({ kind: "google", signupToken: result.signupToken, name: result.profile.name, email: result.profile.email });
      navigate("/register");
    } catch (err) {
      showError(err instanceof ApiError ? err.message : t("auth.login.genericError"));
    }
  };

  const redirectAfterLogin = () => {
    const requested = (location.state as { from?: string })?.from;
    const redirectTo = afterSignInPath(requested);
    navigate(redirectTo, { replace: true });
  };

  const onPhoneSubmit = async (values: PhoneFormValues) => {
    savePhonePreference(rememberNumber, values.phone);
    try {
      const result = await startPhoneSignIn(values.phone);
      codeForm.reset({ code: "" });
      setOtpPhone(values.phone);
      startCooldown(result.resendAfterSeconds);
      if (result.code) setShownCode(result.code);
    } catch (err) {
      // A code already went out moments ago — let them enter it instead of blocking them.
      if (err instanceof ApiError && err.code === "RESEND_COOLDOWN") {
        codeForm.reset({ code: "" });
        setOtpPhone(values.phone);
        startCooldown(err.retryAfterSeconds ?? 30);
        return;
      }
      showError(otpErrorMessage(err));
    }
  };

  const onCodeSubmit = async (values: CodeFormValues) => {
    if (!otpPhone || verifyingRef.current) return;
    verifyingRef.current = true;
    try {
      if (googlePhone) {
        setSession(await completeSocialPhone({ phoneToken: googlePhone.phoneToken, phone: otpPhone, code: values.code }));
        redirectAfterLogin();
        return;
      }
      const result = await verifyPhoneSignIn(otpPhone, values.code);
      if (result.status === "needs_signup") {
        // A new number, now verified: the short sign-up form, with this number filled in.
        beginSignup({ kind: "phone", signupToken: result.signupToken, phone: result.phone });
        navigate("/register");
        return;
      }
      setSession(result);
      redirectAfterLogin();
    } catch (err) {
      showError(otpErrorMessage(err));
      codeForm.reset({ code: "" });
    } finally {
      verifyingRef.current = false;
    }
  };

  const resendCode = async () => {
    if (!otpPhone) return;
    setIsResending(true);
    try {
      const result = await startPhoneSignIn(otpPhone);
      codeForm.reset({ code: "" });
      startCooldown(result.resendAfterSeconds);
      if (result.code) setShownCode(result.code);
      else showSuccess(t("auth.otp.codeSent"));
    } catch (err) {
      if (err instanceof ApiError && err.code === "RESEND_COOLDOWN") startCooldown(err.retryAfterSeconds ?? 30);
      showError(otpErrorMessage(err));
    } finally {
      setIsResending(false);
    }
  };

  const codeField = codeForm.register("code", {
    onChange: (event: React.ChangeEvent<HTMLInputElement>) => {
      const digits = event.target.value.replace(/\D/g, "").slice(0, 6);
      if (digits !== event.target.value) codeForm.setValue("code", digits, { shouldValidate: true });
      if (digits.length === 6) void codeForm.handleSubmit(onCodeSubmit)();
    },
  });

  const onCredentialsSubmit = async (values: CredentialsFormValues) => {
    try {
      const session = await login(values);
      setSession(session);
      redirectAfterLogin();
    } catch (err) {
      showError(err instanceof ApiError && err.code === "ACCOUNT_SUSPENDED" ? t("errors.accountSuspended") : err instanceof ApiError ? err.message : t("auth.login.genericError"));
    }
  };

  if (!useEmail && otpPhone) {
    return (
      <AuthLayout
        variant="verify"
        title={<>{copy.verifyTitle}<span>{copy.verifyAccent}</span></>}
        subtitle={<>{copy.otpBefore}<span className="vm-auth-mono">{formatPhone(otpPhone)}</span>{copy.otpAfter}</>}
        onBack={() => { setOtpPhone(null); setShownCode(null); codeForm.reset({ code: "" }); }}
        backLabel={t("auth.otp.changeNumber")}
      >
        <form className="vm-auth-form" onSubmit={codeForm.handleSubmit(onCodeSubmit)} noValidate>
          <div>
            <label htmlFor="login-otp" className="sr-only">{t("auth.otp.codeLabel")}</label>
            <div className="vm-auth-field vm-auth-code" aria-invalid={Boolean(codeForm.formState.errors.code)}>
              <Keyboard size={18} aria-hidden="true" />
              <input id="login-otp" type="text" inputMode="numeric" autoComplete="one-time-code" maxLength={6} autoFocus placeholder="••••••" aria-invalid={Boolean(codeForm.formState.errors.code)} aria-describedby={codeForm.formState.errors.code ? "login-otp-error" : undefined} disabled={codeForm.formState.isSubmitting} {...codeField} />
              <button type="button" className="vm-auth-resend" onClick={resendCode} disabled={resendSecondsLeft > 0 || isResending || codeForm.formState.isSubmitting} aria-label={t("auth.otp.resend")}>
                {isResending ? <LoaderCircle size={15} className="vm-auth-spinner" aria-hidden="true" /> : resendSecondsLeft > 0 ? copy.resendIn.replace("{{seconds}}", String(resendSecondsLeft)) : t("auth.otp.resend")}
              </button>
            </div>
            {codeForm.formState.errors.code && <p className="vm-auth-field-error" id="login-otp-error" role="alert">{codeForm.formState.errors.code.message}</p>}
          </div>
          <button className="vm-auth-primary" type="submit" disabled={codeForm.formState.isSubmitting} aria-busy={codeForm.formState.isSubmitting} aria-label={copy.verifyButton}>
            {codeForm.formState.isSubmitting ? <LoaderCircle size={18} className="vm-auth-spinner" aria-hidden="true" /> : <>{copy.verifyButton}<ArrowRight size={16} aria-hidden="true" /></>}
          </button>
        </form>
        <div className="vm-auth-security"><span><ShieldCheck size={20} aria-hidden="true" /></span><p>{copy.security}</p></div>
      </AuthLayout>
    );
  }

  if (!useEmail) {
    return (
      <AuthLayout
        variant="login"
        title={<>{signupCopy.title}<span>{signupCopy.titleAccent}</span></>}
        subtitle={googlePhone ? signupCopy.googleAddPhone : signupCopy.phoneDescription}
        footer={googlePhone ? <>{googlePhone.email}</> : <>{signupCopy.newHint}</>}
      >
        <form className="vm-auth-form" onSubmit={phoneForm.handleSubmit(onPhoneSubmit)} noValidate>
          <div>
            <label className="sr-only" htmlFor="login-phone">{t("auth.login.mobileNumber")}</label>
            <div className="vm-auth-field" aria-invalid={Boolean(phoneForm.formState.errors.phone)}>
              <Phone size={18} aria-hidden="true" /><span className="vm-auth-country">IN +91</span>
              <input id="login-phone" type="tel" inputMode="numeric" autoComplete="tel-national" placeholder="98765 43210" maxLength={18} aria-invalid={Boolean(phoneForm.formState.errors.phone)} aria-describedby={phoneForm.formState.errors.phone ? "login-phone-error" : undefined} {...phoneForm.register("phone", { onChange: event => { const digits = normalizeLoginPhone(String(event.target.value)); if (digits !== event.target.value) phoneForm.setValue("phone", digits, { shouldValidate: true }); } })} />
            </div>
            {phoneForm.formState.errors.phone && <p className="vm-auth-field-error" id="login-phone-error" role="alert">{phoneForm.formState.errors.phone.message}</p>}
          </div>
          <div className="vm-auth-options">
            <label className="vm-auth-remember"><input type="checkbox" checked={rememberNumber} onChange={event => { setRememberNumber(event.target.checked); savePhonePreference(event.target.checked, phoneForm.getValues("phone")); }} />{copy.remember}</label>
            {!googlePhone && <button type="button" className="vm-auth-text-button" onClick={() => setUseEmail(true)}>{copy.emailLink}</button>}
          </div>
          <button type="submit" className="vm-auth-primary" disabled={phoneForm.formState.isSubmitting} aria-busy={phoneForm.formState.isSubmitting} aria-label={t("auth.otp.sendCode")}>
            {phoneForm.formState.isSubmitting ? <LoaderCircle size={18} className="vm-auth-spinner" aria-hidden="true" /> : <>{t("auth.otp.sendCode")}<ArrowRight size={16} aria-hidden="true" /></>}
          </button>
        </form>
        {googleClientId && !googlePhone && <><div className="vm-auth-divider">{t("auth.login.or")}</div><div className="vm-auth-social"><GoogleSignInButton onCredential={credential => void onGoogleCredential(credential)} onUnavailable={() => showError(t("auth.login.googleUnavailable"))} locale={googleLocale(i18n.resolvedLanguage)} width={400}><GoogleIcon />{t("auth.login.continueWithGoogle")}</GoogleSignInButton></div></>}
      </AuthLayout>
    );
  }

  return (
    <AuthLayout variant="login" title={<>{copy.welcome}<span>{copy.welcomeAccent}</span></>} subtitle={t("auth.login.emailSubtitle")}>
      <form className="vm-auth-form" onSubmit={credentialsForm.handleSubmit(onCredentialsSubmit)} noValidate>
        <TextField
          label={t("auth.login.emailOrPhone")}
          type="text"
          inputMode="email"
          autoComplete="username"
          error={credentialsForm.formState.errors.email?.message}
          {...credentialsForm.register("email")}
        />
        <TextField
          label={t("common.password")}
          type="password"
          autoComplete="current-password"
          error={credentialsForm.formState.errors.password?.message}
          {...credentialsForm.register("password")}
        />

        <div className="flex justify-end">
          <Link
            to="/forgot-password"
            className="text-sm font-medium text-primary outline-none hover:underline focus-visible:ring-2 focus-visible:ring-primary/40"
          >
            {t("auth.login.forgotPassword")}
          </Link>
        </div>

        <Button type="submit" isLoading={credentialsForm.formState.isSubmitting} className="w-full">
          {t("auth.login.signIn")}
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-text-muted">
        <button
          type="button"
          onClick={() => setUseEmail(false)}
          className="font-medium text-primary outline-none hover:underline focus-visible:ring-2 focus-visible:ring-primary/40"
        >
          {t("auth.login.signInWithMobileInstead")}
        </button>
      </p>
    </AuthLayout>
  );
}

function GoogleIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24">
      <path
        fill="#4285F4"
        d="M23.52 12.27c0-.85-.08-1.67-.22-2.45H12v4.64h6.47c-.28 1.48-1.13 2.74-2.4 3.58v2.98h3.88c2.27-2.09 3.57-5.17 3.57-8.75Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.96-1.07 7.95-2.9l-3.88-2.98c-1.08.72-2.45 1.15-4.07 1.15-3.13 0-5.78-2.11-6.73-4.96H1.27v3.07A12 12 0 0 0 12 24Z"
      />
      <path fill="#FBBC05" d="M5.27 14.31A7.2 7.2 0 0 1 4.89 12c0-.8.14-1.58.38-2.31V6.62H1.27A12 12 0 0 0 0 12c0 1.94.46 3.77 1.27 5.38l4-3.07Z" />
      <path
        fill="#EA4335"
        d="M12 4.77c1.77 0 3.35.6 4.6 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.27 6.62l4 3.07C6.22 6.84 8.87 4.77 12 4.77Z"
      />
    </svg>
  );
}
