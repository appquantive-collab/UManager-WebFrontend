import { adminFetch } from "./admin-session";
import { apiFetch } from "./api";
import type { BillingPeriod, PlanKey, PlanState } from "./auth-api";

export type ProFeature = "batch" | "serial" | "variants" | "orderReading" | "aiInsights" | "import" | "gstExport";

export interface PlanPrice {
  basePrice?: number;
  referralDiscountPercent?: number;
  subtotal?: number;
  gstRate?: number;
  gstAmount?: number;
  period: BillingPeriod;
  months: number;
  discountPercent: number;
  /** Rupees for the whole period. */
  price: number;
  /** Monthly price × months, before discount. */
  fullPrice: number;
}

/** How much a plan allows. null = no limit. */
export interface PlanLimits {
  products: number | null;
  /** Everyone on the staff list (My Team + Other Staff). */
  employees: number | null;
  /** Staff who can sign in. The owner is always extra. */
  logins: number | null;
}

export interface PlanInfo {
  key: PlanKey;
  /** null: priced per business (Enterprise, "contact us"). */
  monthlyPrice: number | null;
  /** Yearly discount for this plan, e.g. 20. */
  annualDiscountPercent?: number;
  /** Bought through the VoiceMunshi team, not in the app. */
  contactOnly?: boolean;
  limits?: PlanLimits;
  aiTokensPerMonth: number;
  /** Roughly how many Munshi AI questions the daily allowance covers. */
  aiQuestionsPerDay: number | null;
  /** Tokens a day on the plan (same scale as the usage). */
  aiTokensPerDay: number | null;
  proFeatures: boolean;
  /** Shown as "Most popular". */
  popular?: boolean;
  prices: PlanPrice[];
}

export interface PriceList {
  trialDays: number;
  gstRate?: number;
  /** Day of the free month from which autopay is needed. */
  autopayRequiredAfterDays?: number;
  proFeatures: ProFeature[];
  /** The free trial's limits (Basic's). */
  trialLimits?: PlanLimits;
  plans: PlanInfo[];
}

/** Same numbers as backend modules/billing/plans.ts — shown until the server's list arrives. */
export const FALLBACK_PRICES: PriceList = {
  trialDays: 14,
  autopayRequiredAfterDays: 14,
  proFeatures: ["batch", "serial", "variants", "orderReading", "aiInsights", "import", "gstExport"],
  trialLimits: { products: 50, employees: 20, logins: 8 },
  plans: [
    {
      key: "basic",
      monthlyPrice: 849,
      annualDiscountPercent: 20,
      contactOnly: false,
      limits: { products: 50, employees: 20, logins: 8 },
      aiTokensPerMonth: 0,
      aiQuestionsPerDay: null,
      aiTokensPerDay: null,
      proFeatures: false,
      prices: [
        { period: "monthly", months: 1, discountPercent: 0, price: 849, fullPrice: 849 },
        { period: "annual", months: 12, discountPercent: 20, price: 8150, fullPrice: 10188 },
      ],
    },
    {
      key: "pro",
      monthlyPrice: 2499,
      annualDiscountPercent: 30,
      contactOnly: false,
      limits: { products: 100, employees: 50, logins: 30 },
      aiTokensPerMonth: 0,
      aiQuestionsPerDay: null,
      aiTokensPerDay: null,
      proFeatures: true,
      popular: true,
      prices: [
        { period: "monthly", months: 1, discountPercent: 0, price: 2499, fullPrice: 2499 },
        { period: "annual", months: 12, discountPercent: 30, price: 20992, fullPrice: 29988 },
      ],
    },
    {
      key: "enterprise",
      monthlyPrice: null,
      annualDiscountPercent: 0,
      contactOnly: true,
      limits: { products: null, employees: null, logins: null },
      aiTokensPerMonth: 0,
      aiQuestionsPerDay: null,
      aiTokensPerDay: null,
      proFeatures: true,
      prices: [],
    },
  ],
};

/** Periods sold today. Older purchases may still show quarterly / 6 months. */
export const SOLD_PERIODS: BillingPeriod[] = ["monthly", "annual"];

/** Where Enterprise enquiries go. */
export const SALES_EMAIL = "namastey@voicemunshi.com";
export const SALES_WHATSAPP = "918192999411";

export interface LimitUsage {
  used: number;
  limit: number | null;
  left: number | null;
  pct: number;
  full: boolean;
}

export interface PlanUsage {
  /** Whose limits apply: the running plan, or the trial (Basic's limits). */
  source: PlanKey | "trial";
  products: LimitUsage;
  employees: LimitUsage;
  logins: LimitUsage;
}

export interface BillingPayment {
  id: string;
  plan: PlanKey;
  period: BillingPeriod | null;
  days: number | null;
  amount: number;
  /** autopay: a charge of the Razorpay subscription. */
  method: "razorpay" | "autopay" | "manual";
  note: string | null;
  paidAt: string | null;
  periodStart: string | null;
  periodEnd: string | null;
}

export interface BillingOverview extends PriceList {
  referrals?: ReferralSummary;
  state: PlanState;
  /** Products, staff and logins against the plan's limits. */
  limits?: PlanUsage;
  /** Today's Munshi AI allowance, as percentages (resets at midnight, India time). */
  usage: {
    todayPct: number;
    monthPct: number;
    unlimited: boolean;
    exhausted: boolean;
    budgetScope?: "trial" | "month";
    budgetEndsAt?: string;
    resetsAt: string;
    /** One token scale for all AI (chat, speaking, voice): 1 token = one input token of Munshi's main model. */
    todayTokens: number;
    dailyTokens: number;
    remainingTokens: number;
    monthTokens: number;
    monthlyTokens: number;
    todayByUse: { questions: number; speaking: number; voice: number; other: number };
    tokensPerQuestion: number;
    tokensPerSpeechMinute: number;
    remainingQuestions: number;
    remainingSpeechMinutes: number;
  };
  payments: BillingPayment[];
  /** Razorpay keys are set on the server. */
  onlinePayments: boolean;
  /** Razorpay subscriptions are on: plans are bought by setting up autopay. */
  autopayAvailable?: boolean;
}

export function getPriceList(): Promise<PriceList> {
  return apiFetch<PriceList>("/billing/plans");
}

export function getBilling(): Promise<BillingOverview> {
  return apiFetch<BillingOverview>("/billing");
}

export interface ReferralSummary {
  availableRewards: number;
  usedRewards: number;
  pendingCheckout: { plan: PlanKey; period: BillingPeriod; amount: number; discountPercent: number } | null;
  code: string;
  joined: number;
  qualified: number;
  pending: number;
  discountPercent: number;
  stepPercent: number;
  maxPercent: number;
  remainingToMax: number;
}

export function getReferrals(): Promise<ReferralSummary> { return apiFetch("/billing/referrals"); }

export interface CheckoutOrder {
  keyId: string;
  orderId: string;
  /** Paise. */
  amount: number;
  currency: string;
  businessName: string;
  prefill: { name: string; email: string; contact: string };
}

export function startCheckout(input: { plan: PlanKey; period: BillingPeriod }): Promise<CheckoutOrder> {
  return apiFetch<CheckoutOrder>("/billing/checkout", { method: "POST", body: JSON.stringify(input) });
}

/** Link to Razorpay Checkout (our page) that sets up autopay for a plan; it sends the owner back when done. */
export function startAutopay(input: { plan: PlanKey; period: BillingPeriod; client: "web" | "app" }): Promise<{ url: string }> {
  return apiFetch<{ url: string }>("/billing/autopay", { method: "POST", body: JSON.stringify(input) });
}

export function cancelAutopay(): Promise<{ state: PlanState }> {
  return apiFetch<{ state: PlanState }>("/billing/autopay/cancel", { method: "POST" });
}

/**
 * For the phone app: a short-lived link that opens Razorpay Checkout for a plan
 * in the browser, which sends the owner back to the app when it's done.
 */
export function startCheckoutLink(input: { plan: PlanKey; period: BillingPeriod }): Promise<{ url: string }> {
  return apiFetch<{ url: string }>("/billing/checkout/link", { method: "POST", body: JSON.stringify(input) });
}

export function verifyPayment(input: { orderId: string; paymentId: string; signature: string }): Promise<{ state: PlanState }> {
  return apiFetch<{ state: PlanState }>("/billing/verify", { method: "POST", body: JSON.stringify(input) });
}

// ---------- VoiceMunshi team ----------

export interface AdminTenantRow {
  tenantId: string;
  businessName: string;
  ownerEmail: string;
  phone: string | null;
  createdAt: string;
  state: PlanState;
  aiTokensUsed: number;
  limits?: PlanLimits;
  customLimits?: Partial<Record<keyof PlanLimits, number | null>> | null;
}

export function listAllBusinesses(q: string): Promise<AdminTenantRow[]> {
  return adminFetch<AdminTenantRow[]>(`/billing/admin/tenants?q=${encodeURIComponent(q)}`);
}

export function grantPlan(input: {
  tenantId: string;
  plan: PlanKey;
  period?: BillingPeriod;
  days?: number;
  amount: number;
  note?: string;
  /** Enterprise customisation: null = plan's limit, -1 = no limit. */
  customLimits?: Partial<Record<keyof PlanLimits, number | null>> | null;
}): Promise<{ state: PlanState }> {
  return adminFetch<{ state: PlanState }>("/billing/admin/grant", { method: "POST", body: JSON.stringify(input) });
}

/** Which speech-to-text turns recordings into text, for every business (super admin). */
export type SttEngine = "auto" | "sarvam" | "whisper";

export interface PlatformSettings {
  sttEngine: SttEngine;
  /** A Sarvam key is set on the server. */
  sarvamConfigured: boolean;
  /** Not paused after a credits/key error. */
  sarvamAvailable: boolean;
  /** Who speaks Munshi's Hindi/Hinglish replies. */
  ttsEngine: "auto" | "sarvam" | "edge";
  ttsVoice: string;
  sarvamVoiceAvailable: boolean;
  voices: { key: string; label: string; model: string }[];
  /** Who answers Munshi's AI tasks first (Groq is always the backup). */
  llmProvider: LlmProvider;
  llmModels: Record<LlmProvider, string>;
  llmKeys: Record<LlmProvider, boolean>;
  /** Last time the chosen model failed and Groq answered instead. */
  llmLastFailure: { provider: string; status: number | null; message: string; at: string } | null;
}

export type LlmProvider = "groq" | "gemini" | "sarvam";

export function getPlatformSettings(): Promise<PlatformSettings> {
  return adminFetch<PlatformSettings>("/billing/admin/settings");
}

export function updatePlatformSettings(input: { sttEngine?: SttEngine; ttsEngine?: PlatformSettings["ttsEngine"]; ttsVoice?: string; llmProvider?: LlmProvider }): Promise<PlatformSettings> {
  return adminFetch<PlatformSettings>("/billing/admin/settings", { method: "PATCH", body: JSON.stringify(input) });
}
