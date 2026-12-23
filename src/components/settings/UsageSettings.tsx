import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { ArrowUpRight, KeyRound, Package, Sparkles, Users } from "lucide-react";
import clsx from "clsx";
import { LoadingRows, StatusPill } from "../page/kit";
import { getBilling, type LimitUsage } from "../../lib/billing-api";

const LIMIT_ROWS = [
  { key: "products", icon: Package },
  { key: "employees", icon: Users },
  { key: "logins", icon: KeyRound },
] as const;

/** One meter: used of limit, with a bar that turns amber near the end and red when full. */
function LimitMeter({ kind, icon: Icon, row }: { kind: (typeof LIMIT_ROWS)[number]["key"]; icon: typeof Package; row: LimitUsage }) {
  const { t } = useTranslation();
  const unlimited = row.limit === null;
  const near = !unlimited && !row.full && row.pct >= 80;
  return (
    <section className={clsx("rounded-2xl border bg-surface p-5 shadow-card", row.full ? "border-danger" : near ? "border-warning/60" : "border-border")}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="grid size-10 place-items-center rounded-2xl bg-primary-container text-primary">
            <Icon size={20} aria-hidden="true" />
          </span>
          <div>
            <h3 className="text-base font-bold text-text">{t(`usage.${kind}`)}</h3>
            <p className="text-xs text-text-muted">{t(`usage.${kind}Hint`)}</p>
          </div>
        </div>
        <span className="shrink-0 whitespace-nowrap">
          {row.full ? <StatusPill tone="danger">{t("usage.full")}</StatusPill> : near ? <StatusPill tone="warning">{t("usage.near")}</StatusPill> : null}
        </span>
      </div>
      <p className="mt-4 text-2xl font-bold tabular-nums text-text">
        {row.used.toLocaleString("en-IN")}
        <span className="text-base font-semibold text-text-muted"> / {unlimited ? t("usage.noLimit") : row.limit!.toLocaleString("en-IN")}</span>
      </p>
      {unlimited ? null : (
        <>
          <div
            className="mt-2 h-2.5 overflow-hidden rounded-full bg-surface-variant"
            role="progressbar"
            aria-valuenow={row.pct}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={t(`usage.${kind}`)}
          >
            <div className={clsx("h-full rounded-full transition-[width]", row.full ? "bg-danger" : near ? "bg-warning" : "bg-primary")} style={{ width: `${Math.max(row.pct, row.used ? 3 : 0)}%` }} />
          </div>
          <p className={clsx("mt-2 text-sm", row.full ? "font-semibold text-danger" : "text-text-muted")}>
            {row.full ? t(`usage.${kind}Full`) : t("usage.left", { count: row.left ?? 0 })}
          </p>
        </>
      )}
    </section>
  );
}

/** Usage tab: products, staff and logins against the plan, and Munshi AI today. */
export function UsageSettings() {
  const { t } = useTranslation();
  const billing = useQuery({ queryKey: ["billing"], queryFn: getBilling });
  if (billing.isLoading || !billing.data) {
    return (
      <div className="max-w-3xl rounded-2xl border border-border bg-surface p-5 shadow-card sm:p-6">
        <LoadingRows rows={4} />
      </div>
    );
  }
  const { state, usage, limits } = billing.data;
  const num = (n: number) => Math.round(n).toLocaleString("en-IN");
  const usedPct = usage.unlimited ? 0 : usage.todayPct;
  const source = limits?.source ?? "trial";
  const anyFull = limits ? LIMIT_ROWS.some(({ key }) => limits[key].full || limits[key].pct >= 80) : false;
  const nextPlan = source === "trial" || source === "basic" ? "pro" : source === "pro" ? "enterprise" : null;

  return (
    <div className="max-w-5xl space-y-5">
      <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-surface p-5 shadow-card sm:p-6">
        <div className="min-w-0">
          <h3 className="text-base font-bold text-text">{t("usage.title")}</h3>
          <p className="text-sm text-text-muted">
            {t("usage.limitsFrom", { plan: source === "trial" ? t("usage.trialSource") : t(`plan.name.${source}`) })}
            {state.status === "expired" ? ` · ${t("plan.status.expired")}` : ""}
          </p>
        </div>
        {nextPlan ? (
          <Link
            to="/app/settings?tab=plan"
            className={clsx(
              "inline-flex min-h-11 items-center gap-2 rounded-xl px-4 text-sm font-bold transition-opacity hover:opacity-90",
              anyFull ? "bg-primary text-on-primary" : "border border-border bg-surface text-text"
            )}
          >
            {t("usage.upgrade", { plan: t(`plan.name.${nextPlan}`) })}
            <ArrowUpRight size={16} aria-hidden="true" />
          </Link>
        ) : null}
      </section>

      {limits ? (
        <div className="grid gap-4 md:grid-cols-3">
          {LIMIT_ROWS.map(({ key, icon }) => (
            <LimitMeter key={key} kind={key} icon={icon} row={limits[key]} />
          ))}
        </div>
      ) : null}

      <section className="rounded-2xl border border-border bg-surface p-5 shadow-card sm:p-6">
        <div className="flex items-start gap-3">
          <Sparkles size={18} className="mt-0.5 shrink-0 text-icon" aria-hidden="true" />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="text-base font-bold text-text">{t("plan.aiTitle")}</h3>
              <p className="text-sm font-semibold tabular-nums text-text">
                {usage.unlimited ? t("plan.aiUnlimited") : t("plan.aiTokensUsed", { used: num(usage.todayTokens), total: num(usage.dailyTokens), pct: usedPct })}
              </p>
            </div>
            <div
              className="mt-2 h-2.5 overflow-hidden rounded-full bg-surface-variant"
              role="progressbar"
              aria-valuenow={usedPct}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={t("plan.aiTitle")}
            >
              <div className={clsx("h-full rounded-full", usedPct >= 100 ? "bg-danger" : "bg-primary")} style={{ width: `${usedPct}%` }} />
            </div>
            {usage.unlimited ? (
              <p className="mt-2 text-xs text-text-muted">{t("plan.aiUnlimitedHint")}</p>
            ) : (
              <>
                <p className={clsx("mt-2 text-sm", usage.exhausted ? "font-semibold text-danger" : "text-text")}>
                  {usage.exhausted
                    ? t(usage.monthPct >= 100 ? "plan.aiPeriodUsedUp" : "plan.aiUsedUp")
                    : t("plan.aiLeft", { tokens: num(usage.remainingTokens), questions: num(usage.remainingQuestions), minutes: usage.remainingSpeechMinutes })}
                </p>
                {usage.todayTokens > 0 ? (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {(["questions", "speaking", "voice", "other"] as const)
                      .filter((k) => usage.todayByUse[k] > 0)
                      .map((k) => (
                        <span key={k} className="rounded-full border border-border px-2.5 py-1 text-xs tabular-nums text-text">
                          {t(`plan.aiUse.${k}`)}: {num(usage.todayByUse[k])}
                        </span>
                      ))}
                  </div>
                ) : null}
                <div className="mt-4">
                  <div className="flex items-baseline justify-between gap-2 text-sm">
                    <span className="text-text-muted">{t(usage.budgetScope === "trial" ? "usage.aiTrial" : "usage.aiMonth")}</span>
                    <span className="font-semibold tabular-nums text-text">{num(usage.monthTokens)} / {num(usage.monthlyTokens)}</span>
                  </div>
                  <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-surface-variant">
                    <div className={clsx("h-full rounded-full", usage.monthPct >= 100 ? "bg-danger" : "bg-primary/70")} style={{ width: `${usage.monthPct}%` }} />
                  </div>
                </div>
                <p className="mt-3 text-xs text-text-muted">{t("plan.aiScale", { perQuestion: num(usage.tokensPerQuestion), perMinute: num(usage.tokensPerSpeechMinute) })}</p>
              </>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
