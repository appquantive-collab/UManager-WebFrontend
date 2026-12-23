import { useEffect, useRef, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Building2, Check, ChevronLeft, ChevronRight, KeyRound, Mail, MessageCircle, Package, Sparkles, Users } from "lucide-react";
import clsx from "clsx";
import { StatusPill } from "../page/kit";
import { SALES_EMAIL, SALES_WHATSAPP, type PlanInfo, type PlanLimits } from "../../lib/billing-api";
import type { BillingPeriod, PlanKey } from "../../lib/auth-api";
import { formatCurrency, formatMoney } from "../../lib/format";

/** Feature lines per plan (plan.features.<plan>.<key>). Limits are shown separately. */
export const FEATURE_KEYS: Record<PlanKey, string[]> = {
  basic: ["allCrm", "aiTokens", "support"],
  pro: ["everythingBasic", "aiTokens", "advancedStock", "orderReading", "aiInsights", "importExport"],
  enterprise: ["everythingPro", "custom", "onboarding", "aiTokens", "support"],
};

/** Price for the chosen period, or null for plans priced on a call. */
export function priceFor(plan: PlanInfo, period: BillingPeriod) {
  return plan.prices.find((p) => p.period === period) ?? null;
}

/** "Up to 50 products" / "No limit on products", one line per limit. */
export function LimitList({ limits, compact = false }: { limits: PlanLimits | undefined; compact?: boolean }) {
  const { t } = useTranslation();
  if (!limits) return null;
  const rows: { key: keyof PlanLimits; icon: typeof Package }[] = [
    { key: "products", icon: Package },
    { key: "employees", icon: Users },
    { key: "logins", icon: KeyRound },
  ];
  return (
    <ul className={clsx("grid gap-2", compact ? "text-xs" : "text-sm")}>
      {rows.map(({ key, icon: Icon }) => {
        const value = limits[key];
        return (
          <li key={key} className="flex items-center gap-2.5 text-text">
            <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-primary-container/60 text-primary">
              <Icon size={15} aria-hidden="true" />
            </span>
            <span className="min-w-0">{value === null ? t(`plan.limits.${key}Unlimited`) : t(`plan.limits.${key}`, { count: value })}</span>
          </li>
        );
      })}
    </ul>
  );
}

/** Enterprise: talk to the team on WhatsApp or email, with the business named. */
export function ContactSales({ businessName, className }: { businessName?: string; className?: string }) {
  const { t } = useTranslation();
  const message = t("plan.contactMessage", { business: businessName || t("plan.contactMyBusiness") });
  return (
    <div className={clsx("grid gap-2", className)}>
      <a
        href={`https://wa.me/${SALES_WHATSAPP}?text=${encodeURIComponent(message)}`}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-bold text-on-primary transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
      >
        <MessageCircle size={16} aria-hidden="true" />
        {t("plan.contactWhatsapp")}
      </a>
      <a
        href={`mailto:${SALES_EMAIL}?subject=${encodeURIComponent(t("plan.contactSubject"))}&body=${encodeURIComponent(message)}`}
        className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-border bg-surface px-4 text-sm font-bold text-text transition-colors hover:border-primary/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
      >
        <Mail size={16} aria-hidden="true" />
        {t("plan.contactEmail")}
      </a>
    </div>
  );
}

/**
 * Plans as cards side by side that slide: swipe on a phone, arrows and dots on
 * a computer. Opens on the current plan (else the popular one).
 */
export function PlanCarousel({
  plans,
  period,
  currentKey,
  selectedKey,
  onSelect,
  renderAction,
  priceOverride,
}: {
  plans: PlanInfo[];
  period: BillingPeriod;
  /** The plan the business is on now (badge). */
  currentKey?: PlanKey | null;
  selectedKey?: PlanKey | null;
  onSelect?: (key: PlanKey) => void;
  /** Button(s) at the bottom of each card. */
  renderAction: (plan: PlanInfo) => ReactNode;
  /** Price to show instead of the list price (e.g. AutoPay without referral discount). */
  priceOverride?: (plan: PlanInfo) => { price: number; fullPrice: number; months: number; gstRate?: number } | null;
}) {
  const { t } = useTranslation();
  const scroller = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const startKey = currentKey ?? plans.find((p) => p.popular)?.key ?? plans[0]?.key;

  const cardAt = (index: number) => scroller.current?.children[index] as HTMLElement | undefined;
  const goTo = (index: number, smooth = true) => {
    const el = scroller.current;
    const card = cardAt(index);
    if (!el || !card) return;
    el.scrollTo({ left: card.offsetLeft - (el.clientWidth - card.clientWidth) / 2, behavior: smooth ? "smooth" : "auto" });
  };

  // Open on the current / popular plan.
  useEffect(() => {
    const index = Math.max(0, plans.findIndex((p) => p.key === startKey));
    goTo(index, false);
    setActive(index);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [plans.length]);

  const onScroll = () => {
    const el = scroller.current;
    if (!el) return;
    const middle = el.scrollLeft + el.clientWidth / 2;
    let best = 0;
    let bestDistance = Infinity;
    Array.from(el.children).forEach((child, i) => {
      const c = child as HTMLElement;
      const distance = Math.abs(c.offsetLeft + c.clientWidth / 2 - middle);
      if (distance < bestDistance) {
        bestDistance = distance;
        best = i;
      }
    });
    setActive(best);
  };

  return (
    <div className="relative">
      <div
        ref={scroller}
        onScroll={onScroll}
        role="radiogroup"
        aria-label={t("plan.chooseTitle")}
        className="-mx-1 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth px-1 pb-3 pt-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {plans.map((plan) => {
          const listPrice = priceFor(plan, period);
          const price = (priceOverride?.(plan) ?? listPrice) || null;
          const isCurrent = currentKey === plan.key;
          const selected = selectedKey === plan.key;
          const enterprise = plan.contactOnly || plan.monthlyPrice === null;
          const yearlyOff = plan.annualDiscountPercent ?? 0;
          return (
            <div
              key={plan.key}
              role="radio"
              aria-checked={selected}
              tabIndex={onSelect ? 0 : -1}
              onClick={() => onSelect?.(plan.key)}
              onKeyDown={(e) => {
                if (onSelect && e.target === e.currentTarget && (e.key === " " || e.key === "Enter")) {
                  e.preventDefault();
                  onSelect(plan.key);
                }
              }}
              className={clsx(
                "relative flex w-[86%] shrink-0 snap-center flex-col overflow-hidden rounded-3xl border-2 bg-surface p-5 shadow-card outline-none transition-[border-color,box-shadow] focus-visible:ring-2 focus-visible:ring-primary/40 sm:w-[340px] sm:p-6",
                onSelect && "cursor-pointer",
                selected ? "border-primary shadow-lg" : plan.popular ? "border-primary/40" : "border-border hover:border-primary/30",
                enterprise && "bg-gradient-to-b from-surface-muted to-surface"
              )}
            >
              {plan.popular ? <div className="absolute inset-x-0 top-0 h-1.5 bg-primary" aria-hidden="true" /> : null}
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className={clsx("grid size-10 place-items-center rounded-2xl", enterprise ? "bg-text text-surface" : plan.popular ? "bg-primary text-on-primary" : "bg-primary-container text-primary")}>
                    {enterprise ? <Building2 size={20} aria-hidden="true" /> : plan.popular ? <Sparkles size={20} aria-hidden="true" /> : <Package size={20} aria-hidden="true" />}
                  </span>
                  <h4 className="text-xl font-bold text-text">{t(`plan.name.${plan.key}`)}</h4>
                </div>
                {isCurrent ? (
                  <StatusPill tone="success">{t("plan.current")}</StatusPill>
                ) : plan.popular ? (
                  <StatusPill tone="primary">{t("plan.popular")}</StatusPill>
                ) : enterprise ? (
                  <StatusPill tone="neutral">{t("plan.customTag")}</StatusPill>
                ) : null}
              </div>
              <p className="mt-2 min-h-10 text-sm text-text-muted">{t(`plan.tagline.${plan.key}`)}</p>

              {/* Price */}
              <div className="mt-4 min-h-[88px]">
                {enterprise || !price ? (
                  <>
                    <p className="text-3xl font-bold text-text">{t("plan.customPrice")}</p>
                    <p className="mt-1 text-sm text-text-muted">{t("plan.customPriceBody")}</p>
                  </>
                ) : (
                  <>
                    <div className="flex flex-wrap items-baseline gap-x-2">
                      <span className="text-3xl font-bold tabular-nums text-text">{formatMoney(price.price)}</span>
                      {price.fullPrice > price.price ? <span className="text-sm tabular-nums text-text-muted line-through">{formatCurrency(price.fullPrice)}</span> : null}
                    </div>
                    <p className="text-sm text-text-muted">
                      {price.months > 1
                        ? t("plan.perYearEquiv", { amount: formatCurrency(Math.round(price.price / price.months)) })
                        : t("plan.perMonth")}
                    </p>
                    {period === "annual" && yearlyOff > 0 ? (
                      <span className="mt-1.5 inline-flex rounded-full bg-success/15 px-2.5 py-0.5 text-xs font-bold text-success">
                        {t("plan.savePct", { pct: yearlyOff, amount: formatCurrency(price.fullPrice - price.price) })}
                      </span>
                    ) : null}
                    {(price.gstRate ?? 0) > 0 ? <p className="mt-1 text-xs text-text-muted">{t("plan.paymentChoice.taxIncluded", { rate: price.gstRate })}</p> : null}
                  </>
                )}
              </div>

              <div className="mt-4 rounded-2xl border border-border bg-surface p-3">
                <LimitList limits={plan.limits} />
              </div>

              <ul className="mt-4 flex-1 space-y-2">
                {FEATURE_KEYS[plan.key].map((key) => (
                  <li key={key} className="flex items-start gap-2 text-sm text-text">
                    <Check size={16} className="mt-0.5 shrink-0 text-success" aria-hidden="true" />
                    {t(`plan.features.${plan.key}.${key}`, { questions: plan.aiQuestionsPerDay ?? "—", tokens: plan.aiTokensPerDay ? plan.aiTokensPerDay.toLocaleString("en-IN") : "—" })}
                  </li>
                ))}
              </ul>
              <div className="mt-5" onClick={(e) => e.stopPropagation()}>
                {renderAction(plan)}
              </div>
            </div>
          );
        })}
      </div>

      {/* Arrows (computer) and dots (everywhere). */}
      <div className="mt-2 flex items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => goTo(Math.max(0, active - 1))}
          disabled={active === 0}
          aria-label={t("plan.prev")}
          className="grid size-10 place-items-center rounded-full border border-border bg-surface text-text transition-colors hover:border-primary/40 disabled:opacity-40"
        >
          <ChevronLeft size={18} aria-hidden="true" />
        </button>
        <div className="flex items-center gap-1.5">
          {plans.map((plan, i) => (
            <button
              key={plan.key}
              type="button"
              onClick={() => goTo(i)}
              aria-label={t(`plan.name.${plan.key}`)}
              aria-current={i === active}
              className="grid size-6 place-items-center"
            >
              <span className={clsx("block h-2 rounded-full transition-all", i === active ? "w-6 bg-primary" : "w-2 bg-border")} />
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => goTo(Math.min(plans.length - 1, active + 1))}
          disabled={active === plans.length - 1}
          aria-label={t("plan.next")}
          className="grid size-10 place-items-center rounded-full border border-border bg-surface text-text transition-colors hover:border-primary/40 disabled:opacity-40"
        >
          <ChevronRight size={18} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
