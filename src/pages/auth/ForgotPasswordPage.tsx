import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Link, useNavigate } from "react-router-dom";
import { z } from "zod";
import { useEffect, useState } from "react";
import { ArrowRight, Keyboard, LoaderCircle, ShieldCheck } from "lucide-react";
import { useTranslation } from "react-i18next";
import { AuthLayout } from "../../layouts/AuthLayout";
import { Button } from "../../components/ui/Button";
import { TextField } from "../../components/ui/TextField";
import { ApiError } from "../../lib/api";
import { resetPassword, startPasswordReset, verifyPasswordReset } from "../../lib/auth-api";
import { useAuthStore } from "../../lib/auth-store";
import { afterSignInPath } from "../../lib/session";
import { showError, showSuccess } from "../../lib/toast";
import i18n from "../../lib/i18n";
import { useAuthCopy } from "./auth-copy";

const identifierSchema = z.object({
  identifier: z
    .string()
    .trim()
    .refine((v) => /^(\+?91[\s-]?)?0?\d{10}$/.test(v.replace(/\s/g, "")) || z.string().email().safeParse(v).success, {
      error: () => i18n.t("auth.forgotPassword.identifierInvalid"),
    }),
});
type IdentifierValues = z.infer<typeof identifierSchema>;

const codeSchema = z.object({
  code: z.string().regex(/^\d{6}$/, { error: () => i18n.t("auth.otp.codeInvalidFormat") }),
});
type CodeValues = z.infer<typeof codeSchema>;

const passwordSchema = z
  .object({
    password: z.string().min(8, { error: () => i18n.t("auth.login.passwordTooShort") }),
    confirm: z.string(),
  })
  .refine((v) => v.password === v.confirm, { path: ["confirm"], error: () => i18n.t("auth.forgotPassword.mismatch") });
type PasswordValues = z.infer<typeof passwordSchema>;

/** A translated message for the backend's error code, falling back to its text. */
function resetErrorMessage(err: unknown): string {
  if (err instanceof ApiError && err.code) {
    for (const key of [`auth.forgotPassword.errors.${err.code}`, `auth.otp.errors.${err.code}`]) {
      if (i18n.exists(key)) return i18n.t(key, { seconds: err.retryAfterSeconds ?? 30 });
    }
    return err.message;
  }
  return i18n.t("auth.login.genericError");
}

/**
 * Forgot password in three screens: mobile number or email → the SMS code (same
 * screen as sign-in) → a new password. The code is checked before the last screen.
 */
export function ForgotPasswordPage() {
  const { t } = useTranslation();
  const copy = useAuthCopy();
  const navigate = useNavigate();
  const setSession = useAuthStore((state) => state.setSession);
  // What was typed, and the masked number the SMS went to.
  const [sent, setSent] = useState<{ identifier: string; sentTo: string } | null>(null);
  const [resetToken, setResetToken] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);
  const [isResending, setIsResending] = useState(false);

  const idForm = useForm<IdentifierValues>({ resolver: zodResolver(identifierSchema), mode: "onChange", reValidateMode: "onChange" });
  const codeForm = useForm<CodeValues>({ resolver: zodResolver(codeSchema), defaultValues: { code: "" } });
  const passwordForm = useForm<PasswordValues>({
    resolver: zodResolver(passwordSchema),
    mode: "onChange",
    defaultValues: { password: "", confirm: "" },
  });

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  const send = async (identifier: string) => {
    try {
      const result = await startPasswordReset(identifier);
      setSent({ identifier, sentTo: result.sentTo });
      setCooldown(result.resendAfterSeconds ?? 30);
      codeForm.reset({ code: "" });
      // Local development only: the code is shown instead of sent by SMS.
      if (result.code) codeForm.setValue("code", result.code, { shouldValidate: true });
    } catch (err) {
      if (err instanceof ApiError && err.code === "RESEND_COOLDOWN") setCooldown(err.retryAfterSeconds ?? 30);
      showError(resetErrorMessage(err));
    }
  };

  const resend = async () => {
    if (!sent) return;
    setIsResending(true);
    await send(sent.identifier);
    setIsResending(false);
  };

  const onCode = async (values: CodeValues) => {
    if (!sent) return;
    try {
      const { resetToken: token } = await verifyPasswordReset(sent.identifier, values.code);
      setResetToken(token);
    } catch (err) {
      codeForm.reset({ code: "" });
      showError(resetErrorMessage(err));
    }
  };

  const onPassword = async (values: PasswordValues) => {
    if (!resetToken) return;
    try {
      const session = await resetPassword(resetToken, values.password);
      setSession(session);
      showSuccess(t("auth.forgotPassword.done"));
      navigate(afterSignInPath(undefined), { replace: true });
    } catch (err) {
      showError(resetErrorMessage(err));
      // An expired reset starts again from the number.
      if (err instanceof ApiError && err.code === "RESET_EXPIRED") startOver();
    }
  };

  const startOver = () => {
    setSent(null);
    setResetToken(null);
    codeForm.reset({ code: "" });
    passwordForm.reset();
  };

  const codeField = codeForm.register("code", {
    onChange: (event: React.ChangeEvent<HTMLInputElement>) => {
      const digits = event.target.value.replace(/\D/g, "").slice(0, 6);
      if (digits !== event.target.value) codeForm.setValue("code", digits, { shouldValidate: true });
      if (digits.length === 6) void codeForm.handleSubmit(onCode)();
    },
  });

  // Screen 3: the new password.
  if (sent && resetToken) {
    return (
      <AuthLayout title={t("auth.forgotPassword.newPasswordTitle")} subtitle={t("auth.forgotPassword.newPasswordSubtitle")}>
        <form className="flex flex-col gap-4" onSubmit={passwordForm.handleSubmit(onPassword)} noValidate>
          <TextField
            label={t("auth.forgotPassword.newPassword")}
            type="password"
            autoComplete="new-password"
            autoFocus
            error={passwordForm.formState.errors.password?.message}
            {...passwordForm.register("password")}
          />
          <TextField
            label={t("auth.forgotPassword.confirmPassword")}
            type="password"
            autoComplete="new-password"
            error={passwordForm.formState.errors.confirm?.message}
            {...passwordForm.register("confirm")}
          />
          <Button type="submit" isLoading={passwordForm.formState.isSubmitting} className="mt-2 w-full">
            {t("auth.forgotPassword.setPassword")}
          </Button>
        </form>
      </AuthLayout>
    );
  }

  // Screen 2: the SMS code, like the sign-in code screen.
  if (sent) {
    return (
      <AuthLayout
        variant="verify"
        title={<>{copy.verifyTitle}<span>{copy.verifyAccent}</span></>}
        subtitle={<>{copy.otpBefore}<span className="vm-auth-mono">{sent.sentTo}</span>{copy.otpAfter}</>}
        onBack={startOver}
        backLabel={t("auth.forgotPassword.changeIdentifier")}
      >
        <form className="vm-auth-form" onSubmit={codeForm.handleSubmit(onCode)} noValidate>
          <div>
            <label htmlFor="reset-otp" className="sr-only">{t("auth.otp.codeLabel")}</label>
            <div className="vm-auth-field vm-auth-code" aria-invalid={Boolean(codeForm.formState.errors.code)}>
              <Keyboard size={18} aria-hidden="true" />
              <input
                id="reset-otp"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                autoFocus
                placeholder="••••••"
                aria-invalid={Boolean(codeForm.formState.errors.code)}
                aria-describedby={codeForm.formState.errors.code ? "reset-otp-error" : undefined}
                disabled={codeForm.formState.isSubmitting}
                {...codeField}
              />
              <button
                type="button"
                className="vm-auth-resend"
                onClick={() => void resend()}
                disabled={cooldown > 0 || isResending || codeForm.formState.isSubmitting}
                aria-label={t("auth.otp.resend")}
              >
                {isResending ? (
                  <LoaderCircle size={15} className="vm-auth-spinner" aria-hidden="true" />
                ) : cooldown > 0 ? (
                  copy.resendIn.replace("{{seconds}}", String(cooldown))
                ) : (
                  t("auth.otp.resend")
                )}
              </button>
            </div>
            {codeForm.formState.errors.code && (
              <p className="vm-auth-field-error" id="reset-otp-error" role="alert">{codeForm.formState.errors.code.message}</p>
            )}
          </div>
          <button
            className="vm-auth-primary"
            type="submit"
            disabled={codeForm.formState.isSubmitting}
            aria-busy={codeForm.formState.isSubmitting}
            aria-label={copy.verifyButton}
          >
            {codeForm.formState.isSubmitting ? (
              <LoaderCircle size={18} className="vm-auth-spinner" aria-hidden="true" />
            ) : (
              <>{copy.verifyButton}<ArrowRight size={16} aria-hidden="true" /></>
            )}
          </button>
        </form>
        <div className="vm-auth-security"><span><ShieldCheck size={20} aria-hidden="true" /></span><p>{copy.security}</p></div>
      </AuthLayout>
    );
  }

  // Screen 1: mobile number or email.
  return (
    <AuthLayout title={t("auth.forgotPassword.title")} subtitle={t("auth.forgotPassword.subtitle")}>
      <form className="flex flex-col gap-4" onSubmit={idForm.handleSubmit((v) => send(v.identifier.trim()))} noValidate>
        <TextField
          label={t("auth.forgotPassword.identifierLabel")}
          placeholder={t("auth.forgotPassword.identifierPlaceholder")}
          autoComplete="username"
          error={idForm.formState.errors.identifier?.message}
          {...idForm.register("identifier")}
        />

        <Button type="submit" isLoading={idForm.formState.isSubmitting} className="mt-2 w-full">
          {t("auth.forgotPassword.sendResetCode")}
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-text-muted">
        <Link
          to="/login"
          className="font-medium text-primary outline-none hover:underline focus-visible:ring-2 focus-visible:ring-primary/40"
        >
          {t("auth.forgotPassword.backToLoginArrow")}
        </Link>
      </p>
    </AuthLayout>
  );
}
