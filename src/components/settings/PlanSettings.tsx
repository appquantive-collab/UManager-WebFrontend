import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { BarChart3, Check, Receipt, Repeat, ShieldCheck } from "lucide-react";
import clsx from "clsx";
import { Button } from "../ui/Button";
import { SegmentedControl } from "../ui/SegmentedControl";
import { LoadingRows, StatusPill } from "../page/kit";
import { cancelAutopay, getBilling, SOLD_PERIODS, startAutopay, startCheckout, verifyPayment, type BillingOverview } from "../../lib/billing-api";
import { getProfile } from "../../lib/auth-api";
import { ContactSales, PlanCarousel } from "./PlanCarousel";
import type { BillingPeriod, PlanKey, PlanState } from "../../lib/auth-api";
import { openRazorpay } from "../../lib/razorpay-checkout";
import { useAuthStore } from "../../lib/auth-store";
import { formatCurrency, formatMoney } from "../../lib/format";
import { errorMessage } from "../../lib/api-errors";
import { showError, showSuccess } from "../../lib/toast";
import { ReferralRewards } from "./ReferralRewards";
import { intlLocale } from "../../lib/i18n";
import { LEGAL_CONTACT } from "../../lib/legal-content";


function dateLabel(iso: string | null, locale: string) {
  return iso ? new Date(iso).toLocaleDateString(locale, { day: "numeric", month: "short", year: "numeric" }) : "";
}

/** Which plan, how long it runs, AI tokens this month, and buying / renewing. */
export function PlanSettings() {
  const { t, i18n } = useTranslation();
  const queryClient = useQueryClient();
  const role = useAuthStore((s) => s.user?.role);
  const canPay = role === "OWNER" || role === "SUPER_ADMIN";
  const locale = intlLocale(i18n.resolvedLanguage);
  const billing = useQuery({ queryKey: ["billing"], queryFn: getBilling });
  const profile = useQuery({ queryKey: ["profile"], queryFn: getProfile, staleTime: 60_000 });
  const [period, setPeriod] = useState<BillingPeriod>("monthly");
  const [paymentMode,setPaymentMode]=useState<"once"|"autopay">("once");
  const useAutopay=period==="monthly" && paymentMode==="autopay";
  const [selectedPlan, setSelectedPlan] = useState<PlanKey | null>(null);

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ["billing"] });
    queryClient.invalidateQueries({ queryKey: ["profile"] });
  };

  // Back from Razorpay's checkout page: ?autopay=success|pending|failed|cancelled,
  // said once and then removed from the address.
  const [searchParams, setSearchParams] = useSearchParams();
  const autopayResult = searchParams.get("autopay");
  useEffect(() => {
    if (!autopayResult) return;
    if (autopayResult === "success") showSuccess(t("plan.autopay.done"));
    else if (autopayResult === "pending") showSuccess(t("plan.autopay.confirming"));
    else if (autopayResult !== "cancelled") showError(t("plan.autopay.notDone"));
    refresh();
    setSearchParams((params) => {
      params.delete("autopay");
      return params;
    }, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autopayResult]);

  // Autopay: our Razorpay checkout page opens in this tab and sends the owner back here.
  const autopay = useMutation({
    mutationFn: ({ plan, period: autopayPeriod }: { plan: PlanKey; period: BillingPeriod }) => startAutopay({ plan, period: autopayPeriod, client: "web" }),
    onSuccess: ({ url }) => window.location.assign(url),
    onError: (err) => showError(errorMessage(err, t)),
  });
  const stopAutopay = useMutation({
    mutationFn: cancelAutopay,
    onSuccess: () => {
      refresh();
      showSuccess(t("plan.autopay.turnedOff"));
    },
    onError: (err) => showError(errorMessage(err, t)),
  });

  const pay = useMutation({
    mutationFn: async ({ plan, period: purchasePeriod }: { plan: PlanKey; period: BillingPeriod }) => {
      const order = await startCheckout({ plan, period: purchasePeriod });
      const color = getComputedStyle(document.documentElement).getPropertyValue("--color-primary").trim() || "#bb4413";
      const result = await openRazorpay(order, { description: `${t(`plan.name.${plan}`)} · ${t(`plan.period.${purchasePeriod}`)}`, color });
      if (result.status !== "paid") return result;
      const { state } = await verifyPayment({ orderId: result.orderId, paymentId: result.paymentId, signature: result.signature });
      return { status: "paid" as const, state };
    },
    onSuccess: (result) => {
      refresh();
      if (result.status === "paid" && "state" in result) {
        refresh();
        showSuccess(t("plan.paidToast", { plan: t(`plan.name.${result.state.plan ?? "basic"}`), date: dateLabel(result.state.endsAt, locale) }));
      } else if (result.status === "failed") {
        showError(t("plan.payFailed"));
      }
    },
    onError: (err) => {
      refresh();
      showError(errorMessage(err, t));
    },
  });

  if (billing.isLoading || !billing.data) {
    return (
      <div className="max-w-3xl rounded-2xl border border-border bg-surface p-5 sm:p-6 shadow-card xl:max-w-none">
        <LoadingRows rows={4} />
      </div>
    );
  }
  const data = billing.data;
  const { state } = data;
  const bestYearly = Math.max(0, ...data.plans.map((p) => p.annualDiscountPercent ?? 0));
  const canBuy = (key: PlanKey) =>
    canPay &&
    (useAutopay
      ? Boolean(data.autopayAvailable) && !(state.autopay?.status === "active" && state.autopay.plan === key && state.autopay.period === period)
      : data.onlinePayments &&
        (!state.autopay || state.autopay.status === "cancelled") &&
        (!data.referrals?.pendingCheckout || (data.referrals.pendingCheckout.plan === key && data.referrals.pendingCheckout.period === period)));

  return (
    // Wide screens: buying on the left; what you have, AI use, referrals and history on the right.
    <div className="grid max-w-3xl items-start gap-5 xl:max-w-none xl:grid-cols-[minmax(0,1fr)_minmax(340px,420px)]">
      <div className="min-w-0 space-y-5">
        <CurrentPlan state={state} locale={locale} />
        {data.autopayAvailable || state.autopay ? (
          <AutopayCard
            data={data}
            locale={locale}
            canPay={canPay}
            turningOff={stopAutopay.isPending}
            onTurnOff={() => {
              if (window.confirm(t("plan.autopay.turnOffConfirm"))) stopAutopay.mutate();
            }}
          />
        ) : null}
        <section className="rounded-2xl border border-border bg-surface p-5 sm:p-6 shadow-card">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-text">{t("plan.chooseTitle")}</h3>
              <p className="text-sm text-text-muted">{t("plan.chooseSwipe")}</p>
            </div>
            <SegmentedControl
              className="w-full sm:w-auto"
              segments={SOLD_PERIODS.map((p) => ({
                key: p,
                label: p === "annual" && bestYearly ? t("plan.yearlySave", { pct: bestYearly }) : t(`plan.period.${p}`),
              }))}
              active={period}
              onChange={(k) => setPeriod(k as BillingPeriod)}
            />
          </div>

          {period === "monthly" ? (
            <div className="mt-4 space-y-2">
              <p className="text-sm font-semibold">{t("plan.paymentChoice.title")}</p>
              <SegmentedControl segments={[{ key: "once", label: t("plan.paymentChoice.once") }, { key: "autopay", label: t("plan.paymentChoice.autopay") }]} active={paymentMode} onChange={(key) => setPaymentMode(key as "once" | "autopay")} />
              <p className="text-xs text-text-muted">{t(useAutopay ? "plan.paymentChoice.autoNote" : "plan.paymentChoice.onceNote")}</p>
              {useAutopay && !data.autopayAvailable && <p className="text-sm text-danger">{t("errors.paymentsOff")}</p>}
            </div>
          ) : (
            <p className="mt-4 text-sm text-text-muted">{t("plan.paymentChoice.prepaidNote")}</p>
          )}
          {!useAutopay && state.autopay && state.autopay.status !== "cancelled" && <p className="mt-3 text-sm text-danger">{t("plan.paymentChoice.stopExisting")}</p>}
          {state.status === "trial" && data.trialLimits ? (
            <p className="mt-3 rounded-xl bg-surface-muted px-4 py-3 text-sm text-text">
              {t("plan.trialLimitsNote", { products: data.trialLimits.products, employees: data.trialLimits.employees, logins: data.trialLimits.logins })}
            </p>
          ) : null}

          <div className="mt-4">
            <PlanCarousel
              plans={data.plans}
              period={period}
              currentKey={state.status === "active" ? state.plan : null}
              selectedKey={selectedPlan}
              onSelect={setSelectedPlan}
              priceOverride={(plan) => {
                const p = plan.prices.find((x) => x.period === period);
                return p && useAutopay && p.basePrice != null ? { ...p, price: p.basePrice } : null;
              }}
              renderAction={(plan) => {
                if (plan.contactOnly || plan.monthlyPrice === null) {
                  return <ContactSales businessName={profile.data?.tenant?.businessName} />;
                }
                const listed = plan.prices.find((x) => x.period === period);
                if (!listed || !canBuy(plan.key)) return null;
                const amount = formatMoney(useAutopay && listed.basePrice != null ? listed.basePrice : listed.price);
                const isCurrent = state.status === "active" && state.plan === plan.key;
                return (
                  <Button
                    className="w-full"
                    variant={plan.popular || selectedPlan === plan.key ? "primary" : "secondary"}
                    isLoading={(pay.isPending && pay.variables?.plan === plan.key) || (autopay.isPending && autopay.variables?.plan === plan.key)}
                    disabled={pay.isPending || autopay.isPending}
                    onClick={() => {
                      setSelectedPlan(plan.key);
                      if (useAutopay) autopay.mutate({ plan: plan.key, period });
                      else pay.mutate({ plan: plan.key, period });
                    }}
                  >
                    {useAutopay
                      ? t(state.autopay?.status === "active" ? "plan.autopay.switchButton" : "plan.autopay.button", { plan: `${t(`plan.name.${plan.key}`)} · ${amount}` })
                      : isCurrent
                        ? t("plan.renew", { amount })
                        : t("plan.choose", { plan: t(`plan.name.${plan.key}`), amount })}
                  </Button>
                );
              }}
            />
          </div>

          {useAutopay ? (
            <p className={clsx("mt-4 text-sm", canPay ? "text-xs text-text-muted" : "rounded-xl bg-surface-muted px-4 py-3 text-text")}>{t(canPay ? "plan.autopay.note" : "plan.autopay.ownerOnly")}</p>
          ) : !data.onlinePayments ? (
            <p className="mt-4 rounded-xl bg-surface-muted px-4 py-3 text-sm text-text">{t("plan.offlineNote")}</p>
          ) : !canPay ? (
            <p className="mt-4 rounded-xl bg-surface-muted px-4 py-3 text-sm text-text">{t("plan.ownerPays")}</p>
          ) : (
            <p className="mt-4 text-xs text-text-muted">{t("plan.payNote")}</p>
          )}
        </section>
      </div>
      <aside className="min-w-0 space-y-5">
        <BillingSummary data={data} locale={locale} />
        <Link
          to="/app/settings?tab=usage"
          className="flex items-center gap-3 rounded-2xl border border-border bg-surface p-5 shadow-card transition-colors hover:border-primary/40 sm:p-6"
        >
          <BarChart3 size={18} className="shrink-0 text-icon" aria-hidden="true" />
          <div className="min-w-0 flex-1">
            <h3 className="text-base font-bold text-text">{t("usage.title")}</h3>
            <p className="text-sm text-text-muted">{t("usage.linkBody")}</p>
          </div>
        </Link>
        {data.referrals ? <ReferralRewards data={data.referrals} busy={pay.isPending} onResume={canPay && data.referrals.pendingCheckout ? () => pay.mutate({ plan: data.referrals!.pendingCheckout!.plan, period: data.referrals!.pendingCheckout!.period }) : undefined} /> : null}
        {data.payments.length > 0 ? (
          <section className="rounded-2xl border border-border bg-surface p-5 sm:p-6 shadow-card">
            <h3 className="text-base font-bold text-text">{t("plan.historyTitle")}</h3>
            <ul className="mt-3 divide-y divide-border">
              {data.payments.map((p) => (
                <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                  <div className="min-w-0">
                    <p className="font-semibold text-text">
                      {t(`plan.name.${p.plan}`)} · {p.period ? t(`plan.period.${p.period}`) : t("plan.days", { count: p.days ?? 0 })}
                    </p>
                    <p className="text-xs text-text-muted">
                      {dateLabel(p.paidAt, locale)} · {p.method === "manual" ? t("plan.byTeam") : p.method === "autopay" ? t("plan.autopay.title") : t("plan.online")}
                      {p.periodEnd ? ` · ${t("plan.until", { date: dateLabel(p.periodEnd, locale) })}` : ""}
                    </p>
                  </div>
                  <span className="font-semibold tabular-nums text-text">{formatCurrency(p.amount)}</span>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
        <HowBilling autopay={Boolean(data.autopayAvailable)} />
      </aside>
    </div>
  );
}

/** Autopay status: set it up during the free month, see the next payment, or turn it off. */
function AutopayCard({ data, locale, canPay, turningOff, onTurnOff }: { data: BillingOverview; locale: string; canPay: boolean; turningOff: boolean; onTurnOff: () => void }) {
  const { t } = useTranslation();
  const { state } = data;
  const a = state.autopay;
  const cycle = (p: BillingPeriod) => t(`plan.autopay.cycle.${p}`);
  const popular = data.plans.find((p) => p.popular) ?? data.plans[0];
  const suggested = popular?.prices.find((p) => p.period === "monthly");
  let title: string;
  let body: string;
  let tone: "danger" | "success" | "neutral" = "neutral";
  if (a?.status === "active") {
    tone = "success";
    title = t("plan.autopay.onTitle");
    body = t("plan.autopay.onBody", { plan: t(`plan.name.${a.plan}`), amount: formatMoney(a.amount), cycle: cycle(a.period), date: dateLabel(a.nextChargeAt, locale) });
  } else if (a?.status === "pending") {
    title = t("plan.autopay.title");
    body = t("plan.autopay.pending");
  } else {
    const amount = formatMoney(suggested?.price ?? 0);
    if (a?.status === "failed") tone = "danger";
    title = state.autopayRequired ? t("plan.autopay.requiredTitle") : state.status === "trial" ? t("plan.autopay.setupTitle") : state.status === "active" ? t("plan.autopay.renewTitle") : t("plan.chooseTitle");
    if (state.autopayRequired) tone = "danger";
    body =
      a?.status === "failed"
        ? t("plan.autopay.failed")
        : a?.status === "cancelled" && state.status !== "trial"
          ? t("plan.autopay.cancelled")
          : state.status === "trial"
            ? t("plan.autopay.setupBody", { due: dateLabel(state.autopayDueAt ?? state.endsAt, locale), start: dateLabel(state.endsAt, locale), amount, cycle: cycle("monthly") })
            : state.status === "active"
              ? t("plan.autopay.renewBody", { start: dateLabel(state.endsAt, locale), amount, cycle: cycle("monthly") })
              : t("plan.autopay.expiredBody", { amount, cycle: cycle("monthly") });
  }
  return (
    <section className={clsx("rounded-2xl border bg-surface p-5 sm:p-6 shadow-card", tone === "danger" ? "border-danger" : tone === "success" ? "border-success/50" : "border-border")}>
      <div className="flex items-start gap-3">
        <Repeat size={18} className={clsx("mt-0.5 shrink-0", tone === "danger" ? "text-danger" : "text-icon")} aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <h3 className="text-base font-bold text-text">{title}</h3>
          <p className="mt-1 text-sm text-text">{body}</p>
          {a?.status === "active" && a.instrument ? <p className="mt-1 text-xs text-text-muted">{t("plan.autopay.using", { instrument: a.instrument })}</p> : null}
          {a?.status !== "active" && a?.status !== "pending" && canPay ? <p className="mt-2 text-xs text-text-muted">{t("plan.chooseBody")}</p> : null}
        </div>
        {a && a.status!=="cancelled" && canPay ? (
          <Button variant="secondary" className="shrink-0" isLoading={turningOff} onClick={onTurnOff}>{t("plan.autopay.turnOff")}</Button>
        ) : null}
      </div>
    </section>
  );
}

/** Where the business stands: plan, paid till, autopay, next charge, last payment. */
function BillingSummary({ data, locale }: { data: BillingOverview; locale: string }) {
  const { t } = useTranslation();
  const { state, payments } = data;
  const a = state.autopay;
  const last = payments[0];
  const paidSoFar = payments.reduce((sum, p) => sum + p.amount, 0);
  const planName = state.status === "trial" || (state.status === "expired" && !state.plan) ? t("plan.trialName") : t(`plan.name.${state.plan ?? "basic"}`);
  const rows: { label: string; value: string; tone?: "success" | "danger" }[] = [
    { label: t("plan.summary.plan"), value: `${planName} · ${t(`plan.status.${state.status}`)}`, tone: state.status === "expired" ? "danger" : state.status === "active" ? "success" : undefined },
    {
      label: state.status === "trial" ? t("plan.summary.trialEnds") : state.status === "active" ? t("plan.summary.validTill") : t("plan.summary.endedOn"),
      value: state.endsAt ? `${dateLabel(state.endsAt, locale)}${state.status !== "expired" ? ` · ${t("plan.summary.daysLeft", { count: state.daysLeft })}` : ""}` : "—",
    },
  ];
  if (data.autopayAvailable || a) {
    rows.push({
      label: t("plan.autopay.title"),
      value: a?.status === "active" ? (a.instrument ? t("plan.summary.autopayOnWith", { instrument: a.instrument }) : t("plan.summary.autopayOn")) : a?.status === "failed" ? t("plan.summary.autopayFailed") : t("plan.summary.autopayOff"),
      tone: a?.status === "active" ? "success" : a?.status === "failed" || state.autopayRequired ? "danger" : undefined,
    });
    if (a?.status === "active" && a.nextChargeAt) {
      rows.push({ label: t("plan.summary.nextCharge"), value: t("plan.summary.amountOn", { amount: formatCurrency(a.amount), date: dateLabel(a.nextChargeAt, locale) }) });
    } else if (state.status === "trial" && state.autopayDueAt && !state.autopayRequired) {
      rows.push({ label: t("plan.summary.autopayBy"), value: dateLabel(state.autopayDueAt, locale) });
    }
  }
  rows.push({ label: t("plan.summary.lastPayment"), value: last ? t("plan.summary.amountOn", { amount: formatCurrency(last.amount), date: dateLabel(last.paidAt, locale) }) : t("plan.summary.noPayments") });
  if (payments.length > 1) rows.push({ label: t("plan.summary.paidSoFar"), value: formatCurrency(paidSoFar) });
  return (
    <section className="rounded-2xl border border-border bg-surface p-5 sm:p-6 shadow-card">
      <div className="flex items-center gap-2">
        <Receipt size={18} className="shrink-0 text-icon" aria-hidden="true" />
        <h3 className="text-base font-bold text-text">{t("plan.summary.title")}</h3>
      </div>
      <dl className="mt-3 divide-y divide-border text-sm">
        {rows.map((row) => (
          <div key={row.label} className="flex items-baseline justify-between gap-3 py-2.5">
            <dt className="text-text-muted">{row.label}</dt>
            <dd className={clsx("text-end font-semibold tabular-nums", row.tone === "success" ? "text-success" : row.tone === "danger" ? "text-danger" : "text-text")}>{row.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

/** The rules in plain words, and where to ask. */
function HowBilling({ autopay }: { autopay: boolean }) {
  const { t } = useTranslation();
  const points = autopay
    ? ["autopayCharge", "autopayNotice", "autopayOff", "switch", "methods"]
    : ["prepaid", "reminder", "switch", "methods"];
  return (
    <section className="rounded-2xl border border-border bg-surface p-5 sm:p-6 shadow-card">
      <div className="flex items-center gap-2">
        <ShieldCheck size={18} className="shrink-0 text-icon" aria-hidden="true" />
        <h3 className="text-base font-bold text-text">{t("plan.how.title")}</h3>
      </div>
      <ul className="mt-3 space-y-2.5">
        {points.map((key) => (
          <li key={key} className="flex items-start gap-2 text-sm text-text">
            <Check size={16} className="mt-0.5 shrink-0 text-icon" aria-hidden="true" />
            {t(`plan.how.${key}`)}
          </li>
        ))}
      </ul>
      <p className="mt-4 text-xs text-text-muted">
        {t("plan.how.help")}{" "}
        <a className="font-semibold text-primary underline-offset-2 hover:underline" href={`mailto:${LEGAL_CONTACT}`}>{LEGAL_CONTACT}</a>
      </p>
    </section>
  );
}

function CurrentPlan({ state, locale }: { state: PlanState; locale: string }) {
  const { t } = useTranslation();
  const name = state.status === "trial" ? t("plan.trialName") : t(`plan.name.${state.plan ?? "basic"}`);
  return (
    <section className="rounded-2xl border border-border bg-surface p-5 sm:p-6 shadow-card">
      <p className="text-xs font-semibold uppercase tracking-wide text-text-muted">{t("plan.currentLabel")}</p>
      <div className="mt-1 flex flex-wrap items-center gap-2">
        <h3 className="text-xl font-bold text-text">{state.status === "expired" && !state.plan ? t("plan.trialName") : name}</h3>
        {state.status === "expired" ? (
          <StatusPill tone="danger">{t("plan.status.expired")}</StatusPill>
        ) : state.status === "trial" ? (
          <StatusPill tone="neutral">{t("plan.status.trial")}</StatusPill>
        ) : (
          <StatusPill tone="success">{t("plan.status.active")}</StatusPill>
        )}
      </div>
      <p className="mt-1 text-sm text-text-muted">
        {state.status === "trial"
          ? t("plan.trialBody", { count: state.daysLeft, date: dateLabel(state.endsAt, locale) })
          : state.status === "active"
            ? t("plan.activeBody", { count: state.daysLeft, date: dateLabel(state.endsAt, locale) })
            : t("plan.expiredBody", { date: dateLabel(state.endsAt, locale) })}
      </p>
    </section>
  );
}
