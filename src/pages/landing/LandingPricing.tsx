import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Check } from "lucide-react";
import { FALLBACK_PRICES, getPriceList, type PlanLimits } from "../../lib/billing-api";
import type { BillingPeriod, PlanKey } from "../../lib/auth-api";
import { SignPlate, TarazuIcon } from "./bazaar";

const periods: { key: BillingPeriod; label: string }[] = [{ key: "monthly", label: "Monthly" }, { key: "annual", label: "Yearly" }];
const features: Record<PlanKey, string[]> = {
  basic: ["Billing, inventory & customer khata", "Sales, purchases & business reports", "Voice assistance with Munshi AI", "Customer and supplier management"],
  pro: ["Everything in Basic", "Higher daily Munshi AI allowance", "Batch, serial & variant stock tracking", "AI order reading & business insights", "Import, export & GST reports"],
  enterprise: ["Everything in Pro", "Customised to how your business works", "Setup and training for your whole team", "Monthly or yearly billing"],
};
const names: Record<PlanKey, [string, string]> = { basic: ["दुकान बेसिक", "Dukaan Basic"], pro: ["व्यापार प्रो", "Vyapar Pro"], enterprise: ["एंटरप्राइज़", "Enterprise"] };
const blurb: Record<PlanKey, string> = {
  basic: "Your everyday billing, stock, and bahi-khata in one place.",
  pro: "More AI power, a bigger team and advanced tools for a growing business.",
  enterprise: "For large companies with 500+ people and 1000+ products.",
};
/** "Up to 50 products · 20 staff · 8 staff logins + owner". */
function limitLines(limits: PlanLimits | undefined): string[] {
  if (!limits) return [];
  return [
    limits.products === null ? "1000+ products, no limit" : `Up to ${limits.products} products`,
    limits.employees === null ? "500+ staff, no limit" : `Up to ${limits.employees} staff`,
    limits.logins === null ? "App access for everyone" : `${limits.logins} staff logins + owner`,
  ];
}
/** "1-Month" for a 30-day trial, else "14-Day". */
const trialLength = (days: number) => (days % 30 === 0 ? `${days / 30}-Month` : `${days}-Day`);
const rupees = (value: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(value);

function Features({ items }: { items: string[] }) {
  return <ul>{items.map(item => <li key={item}><Check size={18} strokeWidth={2.5} aria-hidden="true" />{item}</li>)}</ul>;
}

export function LandingPricing() {
  const [period, setPeriod] = useState<BillingPeriod>("monthly");
  const { data } = useQuery({ queryKey: ["price-list"], queryFn: getPriceList, staleTime: 3_600_000 });
  const prices = data ?? FALLBACK_PRICES;
  const featured = prices.plans.find(plan => plan.popular) ?? prices.plans[0];
  const trial = trialLength(prices.trialDays);
  return (
    <section id="pricing" className="vm-bz-section vm-bz-beige vm-bz-ruled">
      <div className="vm-container">
        <div className="vm-bz-intro vm-bz-center">
          <TarazuIcon className="vm-bz-tarazu" />
          <SignPlate center short={<span lang="hi">कोई छिपा शुल्क नहीं</span>}>
            Simple Indian Pricing · <span lang="hi">कोई छिपा शुल्क नहीं</span>
          </SignPlate>
          <h2 className="vm-bz-title">Plans built for every dukaan and mandi.</h2>
          <p className="vm-bz-lead">Start free for {prices.trialDays} days. Choose monthly AutoPay or a one-time payment. Yearly plans are prepaid and do not renew automatically.</p>
        </div>
        <div className="vm-bz-periods" role="group" aria-label="Billing period">
          {periods.map(item => {
            const discount = item.key === "annual" ? Math.max(0, ...prices.plans.map(plan => plan.annualDiscountPercent ?? 0)) : featured?.prices.find(price => price.period === item.key)?.discountPercent;
            return <button key={item.key} type="button" aria-pressed={period === item.key} onClick={() => setPeriod(item.key)}>{item.label}{discount ? ` · Save up to ${discount}%` : ""}</button>;
          })}
        </div>
        <div className="vm-bz-plans">
          {prices.plans.map(plan => {
            const [hindiName, englishName] = names[plan.key];
            if (plan.contactOnly || plan.monthlyPrice === null) {
              return (
                <article className="vm-bz-card vm-bz-plan" key={plan.key}>
                  <header><i aria-hidden="true" /><h3><span lang="hi">{hindiName}</span> · {englishName}</h3><em className="vm-bz-tag">Custom</em></header>
                  <div className="vm-bz-plan-body">
                    <div className="vm-bz-price"><strong>Let’s talk.</strong></div>
                    <p>{blurb[plan.key]} Priced for your business, monthly or yearly.</p>
                    <Features items={[...limitLines(plan.limits), ...features[plan.key]]} />
                    <a href="#contact" className="vm-button vm-button-secondary">Talk to Us</a>
                  </div>
                </article>
              );
            }
            const price = plan.prices.find(item => item.period === period);
            if (!price) return null;
            const pro = plan.key === "pro";
            const popular = Boolean(plan.popular);
            const [hindi, english] = [hindiName, englishName];
            return (
              <article className={`vm-bz-card vm-bz-plan${popular ? " vm-bz-plan-popular" : ""}`} key={plan.key}>
                <header><i aria-hidden="true" /><h3><span lang="hi">{hindi}</span> · {english}</h3>{popular ? <em>Most Popular</em> : pro ? <em className="vm-bz-tag">For advanced business</em> : <i aria-hidden="true" />}</header>
                <div className="vm-bz-plan-body">
                  <div className="vm-bz-price"><strong>{rupees(price.price)}</strong><span>/ {period === "monthly" ? "month" : "year"}</span></div>
                  {(price.gstRate??0)>0 && <p className="vm-bz-note">Includes {price.gstRate}% GST.</p>}
                  {price.months > 1 && <p className="vm-bz-note">{rupees(Math.round(price.price / price.months))} per month, paid once a year. Save {plan.annualDiscountPercent ?? price.discountPercent}% ({rupees(price.fullPrice - price.price)}).</p>}
                  <p>{blurb[plan.key]}</p>
                  <Features items={[...limitLines(plan.limits), ...features[plan.key]]} />
                  <Link to="/register" className={`vm-button${popular ? "" : " vm-button-secondary"}`}>Start {trial} Free Trial</Link>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
