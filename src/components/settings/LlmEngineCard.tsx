import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Check, Sparkles } from "lucide-react";
import clsx from "clsx";
import { getPlatformSettings, updatePlatformSettings, type LlmProvider } from "../../lib/billing-api";
import { errorMessage } from "../../lib/api-errors";
import { showError, showSuccess } from "../../lib/toast";

/** The choices shown to the admin; Groq is the old model and always the backup. */
const PROVIDERS: Array<Exclude<LlmProvider, "sarvam">> = ["groq", "gemini"];

/** Super admin: which AI model answers Munshi's work for every business. */
export function LlmEngineCard() {
  const { t, i18n } = useTranslation();
  const queryClient = useQueryClient();
  const settings = useQuery({ queryKey: ["platform-settings"], queryFn: getPlatformSettings });
  const save = useMutation({
    mutationFn: (llmProvider: LlmProvider) => updatePlatformSettings({ llmProvider }),
    onSuccess: (data) => {
      queryClient.setQueryData(["platform-settings"], data);
      showSuccess(t("llmEngine.saved"));
    },
    onError: (err) => showError(errorMessage(err, t)),
  });
  const data = settings.data;
  const current = data?.llmProvider;
  const failure = data?.llmLastFailure;

  return (
    <section className="rounded-2xl border border-border bg-surface p-4 shadow-card">
      <div className="flex items-start gap-3">
        <Sparkles size={18} className="mt-0.5 shrink-0 text-icon" aria-hidden="true" />
        <div className="min-w-0">
          <h3 className="text-base font-bold text-text">{t("llmEngine.title")}</h3>
          <p className="text-sm text-text-muted">{t("llmEngine.body")}</p>
        </div>
      </div>
      <div className="mt-3 space-y-2" role="radiogroup" aria-label={t("llmEngine.title")}>
        {PROVIDERS.map((provider) => {
          const selected = current === provider;
          const hasKey = data?.llmKeys?.[provider] ?? true;
          return (
            <button
              key={provider}
              type="button"
              role="radio"
              aria-checked={selected}
              disabled={!data || save.isPending || !hasKey}
              onClick={() => provider !== current && save.mutate(provider)}
              className={clsx(
                "flex w-full items-start gap-3 rounded-xl border px-3.5 py-3 text-start outline-none transition-colors focus-visible:ring-2 focus-visible:ring-primary/40 disabled:opacity-60",
                selected ? "border-primary bg-primary-container" : "border-border hover:bg-surface-muted"
              )}
            >
              <span
                className={clsx(
                  "mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2",
                  selected ? "border-primary bg-primary text-on-primary" : "border-border"
                )}
                aria-hidden="true"
              >
                {selected ? <Check size={12} strokeWidth={3} /> : null}
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-semibold text-text">{t(`llmEngine.options.${provider}.title`)}</span>
                <span className="block text-xs text-text-muted">{t(`llmEngine.options.${provider}.body`)}</span>
                {data?.llmModels?.[provider] ? (
                  <span className="mt-0.5 block font-mono text-[11px] text-text-muted" dir="ltr">
                    {data.llmModels[provider]}
                  </span>
                ) : null}
                {!hasKey ? <span className="mt-0.5 block text-xs text-danger">{t("llmEngine.noKey")}</span> : null}
              </span>
            </button>
          );
        })}
      </div>
      {failure && failure.provider === current ? (
        <p className="mt-2 text-xs text-text-muted">
          {t("llmEngine.lastFailure", {
            provider: failure.provider === "gemini" ? "Gemini" : failure.provider,
            time: new Date(failure.at).toLocaleString(i18n.language, { dateStyle: "medium", timeStyle: "short" }),
            reason: failure.status ? `${failure.status}: ${failure.message.slice(0, 80)}` : failure.message.slice(0, 80),
          })}
        </p>
      ) : null}
    </section>
  );
}
