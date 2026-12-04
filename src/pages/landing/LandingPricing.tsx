import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Check } from "lucide-react";
import { FALLBACK_PRICES, getPriceList } from "../../lib/billing-api";
import type { BillingPeriod, PlanKey } from "../../lib/auth-api";

const periods: { key: BillingPeriod; label: string }[] = [{ key: "monthly", label: "Monthly" }, { key: "quarterly", label: "Quarterly" }, { key: "annual", label: "Yearly" }];
const features: Record<PlanKey, string[]> = {
  basic: ["Billing, inventory & customer khata", "Sales, purchases & business reports", "Voice assistance with Munshi AI", "Customer and supplier management"],
  pro: ["Everything in Basic", "Higher daily Munshi AI allowance", "Batch, serial & variant stock tracking", "AI order reading & business insights", "Import, export & GST reports"],
};
const rupees = (value: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(value);

export function LandingPricing() {
  const [period, setPeriod] = useState<BillingPeriod>("monthly");
  const { data } = useQuery({ queryKey: ["price-list"], queryFn: getPriceList, staleTime: 3_600_000 });
  const prices = data ?? FALLBACK_PRICES;
  return (
    <section id="pricing" className="vm-section vm-paper-section paper-texture">
      <div className="vm-container">
        <div className="vm-section-intro vm-centered"><p className="vm-eyebrow">Simple Indian Pricing · <span lang="hi">कोई छिपा शुल्क नहीं</span></p><h2>Plans built for every dukaan and mandi.</h2><p>Start free for {prices.trialDays} days. Choose the plan that fits your business.</p></div>
        <div className="vm-periods" role="group" aria-label="Billing period">
          {periods.map(item => {
            const discount = prices.plans[0]?.prices.find(price => price.period === item.key)?.discountPercent;
            return <button key={item.key} type="button" aria-pressed={period === item.key} onClick={() => setPeriod(item.key)}>{item.label}{discount ? <span>Save {discount}%</span> : null}</button>;
          })}
        </div>
        <div className="vm-pricing-grid">
          {prices.plans.map(plan => {
            const price = plan.prices.find(item => item.period === period);
            if (!price) return null;
            const pro = plan.key === "pro";
            return (
              <article className={`vm-price-card${pro ? " vm-price-popular" : ""}`} key={plan.key}>
                <div className="vm-price-title"><h3>{pro ? "Vyapar Pro" : "Dukaan Basic"}</h3>{pro && <span>Most Popular</span>}</div>
                <div className="vm-price"><strong>{rupees(price.price)}</strong><span>/ {period === "monthly" ? "month" : period === "quarterly" ? "3 months" : "year"}</span></div>
                <p className="vm-price-note">{price.months > 1 ? `${rupees(Math.round(price.price / price.months))} per month, billed ${period === "annual" ? "yearly" : "quarterly"}. Save ${rupees(price.fullPrice - price.price)}.` : "Billed monthly. Choose quarterly or yearly to save."}</p>
                <p>{pro ? "More AI power and advanced tools for a growing business." : "Your everyday billing, stock, and bahi-khata in one place."}</p>
                <ul>{features[plan.key].map(feature => <li key={feature}><Check size={18} aria-hidden="true" />{feature}</li>)}</ul>
                <Link to="/register" className={`vm-button${pro ? "" : " vm-button-secondary"}`}>Start {prices.trialDays}-Day Free Trial</Link>
              </article>
            );
          })}
          <article className="vm-price-card"><h3>Mandi & Wholesale</h3><div className="vm-price vm-custom-price"><strong>Let’s talk.</strong></div><p className="vm-price-note">Find the right setup for your business.</p><p>For merchants who need help with a larger team, multiple godowns, or moving their existing records.</p><ul><li><Check size={18} aria-hidden="true" />Discuss your business requirements</li><li><Check size={18} aria-hidden="true" />Explore multi-warehouse workflows</li><li><Check size={18} aria-hidden="true" />Get a personal product walkthrough</li></ul><a href="#contact" className="vm-button vm-button-secondary">Talk to Us</a></article>
        </div>
      </div>
    </section>
  );
}
