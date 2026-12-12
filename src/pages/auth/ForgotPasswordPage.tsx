import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Link, useNavigate } from "react-router-dom";
import { z } from "zod";
import { useEffect, useState } from "react";
import { KeyRound } from "lucide-react";
import { useTranslation } from "react-i18next";
import { AuthLayout } from "../../layouts/AuthLayout";
import { Button } from "../../components/ui/Button";
import { TextField } from "../../components/ui/TextField";
import { ApiError } from "../../lib/api";
import { resetPassword, startPasswordReset } from "../../lib/auth-api";
import { useAuthStore } from "../../lib/auth-store";
import { afterSignInPath } from "../../lib/session";
import { showError, showSuccess } from "../../lib/toast";
import i18n from "../../lib/i18n";

const identifierSchema = z.object({
  identifier: z
    .string()
    .trim()
    .refine((v) => /^(\+?91[\s-]?)?0?\d{10}$/.test(v.replace(/\s/g, "")) || z.string().email().safeParse(v).success, {
      error: () => i18n.t("auth.forgotPassword.identifierInvalid"),
    }),
});
type IdentifierValues = z.infer<typeof identifierSchema>;

const resetSchema = z
  .object({
    code: z.string().regex(/^\d{6}$/, { error: () => i18n.t("auth.otp.codeInvalidFormat") }),
    password: z.string().min(8, { error: () => i18n.t("auth.login.passwordTooShort") }),
    confirm: z.string(),
  })
  .refine((v) => v.password === v.confirm, { path: ["confirm"], error: () => i18n.t("auth.forgotPassword.mismatch") });
type ResetValues = z.infer<typeof resetSchema>;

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

export function ForgotPasswordPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const setSession = useAuthStore((state) => state.setSession);
  // Set once the code is sent: what was typed, and the masked number the SMS went to.
  const [sent, setSent] = useState<{ identifier: string; sentTo: string } | null>(null);
  const [cooldown, setCooldown] = useState(0);

  const idForm = useForm<IdentifierValues>({ resolver: zodResolver(identifierSchema), mode: "onChange", reValidateMode: "onChange" });
  const resetForm = useForm<ResetValues>({
    resolver: zodResolver(resetSchema),
    mode: "onChange",
    defaultValues: { code: "", password: "", confirm: "" },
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
      // Local development only: the code is shown instead of sent by SMS.
      if (result.code) resetForm.setValue("code", result.code, { shouldValidate: true });
    } catch (err) {
      if (err instanceof ApiError && err.code === "RESEND_COOLDOWN") setCooldown(err.retryAfterSeconds ?? 30);
      showError(resetErrorMessage(err));
    }
  };

  const onReset = async (values: ResetValues) => {
    if (!sent) return;
    try {
      const session = await resetPassword(sent.identifier, values.code, values.password);
      setSession(session);
      showSuccess(t("auth.forgotPassword.done"));
      navigate(afterSignInPath(undefined), { replace: true });
    } catch (err) {
      showError(resetErrorMessage(err));
    }
  };

  return (
    <AuthLayout title={t("auth.forgotPassword.title")} subtitle={t("auth.forgotPassword.subtitle")}>
      {sent ? (
        <form className="flex flex-col gap-4" onSubmit={resetForm.handleSubmit(onReset)} noValidate>
          <div className="flex items-start gap-3 rounded-xl bg-surface-muted p-3 text-sm text-text-muted">
            <KeyRound size={18} className="mt-0.5 shrink-0 text-icon" />
            <p>{t("auth.forgotPassword.codeSent", { phone: sent.sentTo })}</p>
          </div>
          <TextField
            label={t("auth.otp.codeLabel")}
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            error={resetForm.formState.errors.code?.message}
            {...resetForm.register("code")}
          />
          <TextField
            label={t("auth.forgotPassword.newPassword")}
            type="password"
            autoComplete="new-password"
            error={resetForm.formState.errors.password?.message}
            {...resetForm.register("password")}
          />
          <TextField
            label={t("auth.forgotPassword.confirmPassword")}
            type="password"
            autoComplete="new-password"
            error={resetForm.formState.errors.confirm?.message}
            {...resetForm.register("confirm")}
          />
          <Button type="submit" isLoading={resetForm.formState.isSubmitting} className="mt-2 w-full">
            {t("auth.forgotPassword.setPassword")}
          </Button>
          <div className="flex items-center justify-between text-sm">
            <button
              type="button"
              className="font-medium text-primary hover:underline disabled:text-text-muted disabled:no-underline"
              disabled={cooldown > 0}
              onClick={() => void send(sent.identifier)}
            >
              {cooldown > 0 ? t("auth.otp.resendIn", { seconds: cooldown }) : t("auth.otp.resend")}
            </button>
            <button
              type="button"
              className="font-medium text-text-muted hover:underline"
              onClick={() => { setSent(null); resetForm.reset(); }}
            >
              {t("auth.forgotPassword.changeIdentifier")}
            </button>
          </div>
        </form>
      ) : (
        <>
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
        </>
      )}
    </AuthLayout>
  );
}
