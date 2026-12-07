import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Check } from "lucide-react";
import { FALLBACK_PRICES, getPriceList } from "../../lib/billing-api";
import type { BillingPeriod, PlanKey } from "../../lib/auth-api";
import { SignPlate, TarazuIcon } from "./bazaar";

const periods: { key: BillingPeriod; label: string }[] = [{ key: "monthly", label: "Monthly" }, { key: "quarterly", label: "Quarterly" }, { key: "annual", label: "Yearly" }];
const features: Record<PlanKey, string[]> = {
  basic: ["Billing, inventory & customer khata", "Sales, purchases & business reports", "Voice assistance with Munshi AI", "Customer and supplier management"],
  pro: ["Everything in Basic", "Higher daily Munshi AI allowance", "Batch, serial & variant stock tracking", "AI order reading & business insights", "Import, export & GST reports"],
};
const names: Record<PlanKey, [string, string]> = { basic: ["दुकान बेसिक", "Dukaan Basic"], pro: ["व्यापार प्रो", "Vyapar Pro"] };
const rupees = (value: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(value);

function Features({ items }: { items: string[] }) {
  return <ul>{items.map(item => <li key={item}><Check size={18} strokeWidth={2.5} aria-hidden="true" />{item}</li>)}</ul>;
}

export function LandingPricing() {
  const [period, setPeriod] = useState<BillingPeriod>("monthly");
  const { data } = useQuery({ queryKey: ["price-list"], queryFn: getPriceList, staleTime: 3_600_000 });
  const prices = data ?? FALLBACK_PRICES;
  return (
    <section id="pricing" className="vm-bz-section vm-bz-beige vm-bz-ruled">
      <div className="vm-container">
        <div className="vm-bz-intro vm-bz-center">
          <TarazuIcon className="vm-bz-tarazu" />
          <SignPlate center short={<span lang="hi">कोई छिपा शुल्क नहीं</span>}>
            Simple Indian Pricing · <span lang="hi">कोई छिपा शुल्क नहीं</span>
          </SignPlate>
          <h2 className="vm-bz-title">Plans built for every dukaan and mandi.</h2>
          <p className="vm-bz-lead">Start free for {prices.trialDays} days. Choose the plan that fits your business.</p>
        </div>
        <div className="vm-bz-periods" role="group" aria-label="Billing period">
          {periods.map(item => {
            const discount = prices.plans[0]?.prices.find(price => price.period === item.key)?.discountPercent;
            return <button key={item.key} type="button" aria-pressed={period === item.key} onClick={() => setPeriod(item.key)}>{item.label}{discount ? ` · Save ${discount}%` : ""}</button>;
          })}
        </div>
        <div className="vm-bz-plans">
          {prices.plans.map(plan => {
            const price = plan.prices.find(item => item.period === period);
            if (!price) return null;
            const pro = plan.key === "pro";
            const [hindi, english] = names[plan.key];
            return (
              <article className={`vm-bz-card vm-bz-plan${pro ? " vm-bz-plan-popular" : ""}`} key={plan.key}>
                <header><i aria-hidden="true" /><h3><span lang="hi">{hindi}</span> · {english}</h3>{pro ? <em>Most Popular</em> : <i aria-hidden="true" />}</header>
                <div className="vm-bz-plan-body">
                  <div className="vm-bz-price"><strong>{rupees(price.price)}</strong><span>/ {period === "monthly" ? "month" : period === "quarterly" ? "3 months" : "year"}</span></div>
                  {price.months > 1 && <p className="vm-bz-note">{rupees(Math.round(price.price / price.months))} per month, billed {period === "annual" ? "yearly" : "quarterly"}. Save {rupees(price.fullPrice - price.price)}.</p>}
                  <p>{pro ? "More AI power and advanced tools for a growing business." : "Your everyday billing, stock, and bahi-khata in one place."}</p>
                  <Features items={features[plan.key]} />
                  <Link to="/register" className={`vm-button${pro ? "" : " vm-button-secondary"}`}>Start {prices.trialDays}-Day Free Trial</Link>
                </div>
              </article>
            );
          })}
          <article className="vm-bz-card vm-bz-plan">
            <header><i aria-hidden="true" /><h3><span lang="hi">मंडी और होलसेल</span> · Mandi &amp; Wholesale</h3><i aria-hidden="true" /></header>
            <div className="vm-bz-plan-body">
              <div className="vm-bz-price"><strong>Let’s talk.</strong></div>
              <p>For merchants who need help with a larger team, multiple godowns, or moving their existing records.</p>
              <Features items={["Discuss your business requirements", "Explore multi-warehouse workflows", "Get a personal product walkthrough"]} />
              <a href="#contact" className="vm-button vm-button-secondary">Talk to Us</a>
            </div>
          </article>
        </div>
      </div>
    </section>
  );
}
