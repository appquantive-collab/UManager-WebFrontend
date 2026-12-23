import type { Access } from "./org-api";
import { apiFetch } from "./api";
import type { AuthUser } from "./auth-store";
import { pendingReferralCode, clearReferralCode } from "./referral-storage";

export interface AuthSession {
  accessToken: string;
  refreshToken: string;
  user: AuthUser;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface RegisterInput {
  referralCode?: string;
  businessName: string;
  businessType: string;
  ownerName: string;
  email?: string;
  password: string;
  phone?: string;
  preferredLanguage?: AuthUser["preferredLanguage"];
}

export function login(input: LoginInput): Promise<AuthSession> {
  return apiFetch<AuthSession>("/auth/login", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

// `code` is only present while the backend has no SMS provider and shows the OTP in-app instead.
export function requestLoginOtp(
  phone: string
): Promise<{ resendAfterSeconds: number; expiresInSeconds: number; code?: string }> {
  return apiFetch("/auth/otp/request", {
    method: "POST",
    body: JSON.stringify({ phone }),
  });
}

export function verifyLoginOtp(phone: string, code: string): Promise<AuthSession> {
  return apiFetch<AuthSession>("/auth/otp/verify", {
    method: "POST",
    body: JSON.stringify({ phone, code }),
  });
}

/** Forgot password: sends a code by SMS to the account's mobile number (found from number or email). */
export function startPasswordReset(
  identifier: string
): Promise<{ resendAfterSeconds: number; expiresInSeconds: number; sentTo: string; code?: string }> {
  return apiFetch("/auth/password/forgot", { method: "POST", body: JSON.stringify({ identifier }) });
}

/** Checks the reset code on its own screen; the token then allows setting the new password. */
export function verifyPasswordReset(identifier: string, code: string): Promise<{ resetToken: string }> {
  return apiFetch("/auth/password/verify", { method: "POST", body: JSON.stringify({ identifier, code }) });
}

/** Sets the new password with the token from verifyPasswordReset and signs in. */
export function resetPassword(resetToken: string, newPassword: string): Promise<AuthSession> {
  return apiFetch<AuthSession>("/auth/password/reset", {
    method: "POST",
    body: JSON.stringify({ resetToken, newPassword }),
  });
}

// ---------- Mobile number first: one screen for sign-in and sign-up ----------

/** Sends a code to any number; `exists` says whether it already has an account. */
export function startPhoneSignIn(
  phone: string
): Promise<{ exists: boolean; resendAfterSeconds: number; expiresInSeconds: number; code?: string }> {
  return apiFetch("/auth/phone/start", { method: "POST", body: JSON.stringify({ phone }) });
}

export type PhoneSignInResult =
  | ({ status: "signed_in" } & AuthSession)
  | { status: "needs_signup"; signupToken: string; phone: string };

/** After the code: signed in, or (new number) a token for the sign-up form. */
export function verifyPhoneSignIn(phone: string, code: string): Promise<PhoneSignInResult> {
  return apiFetch<PhoneSignInResult>("/auth/phone/verify", { method: "POST", body: JSON.stringify({ phone, code }) });
}

export function completePhoneSignup(input: {
  signupToken: string;
  ownerName: string;
  businessName: string;
  email?: string;
  referralCode?: string;
  preferredLanguage?: AuthUser["preferredLanguage"];
}): Promise<AuthSession> {
  return apiFetch<AuthSession>("/auth/phone/signup", {
    method: "POST",
    body: JSON.stringify({ ...input, referralCode: (input.referralCode ?? pendingReferralCode())?.trim().toUpperCase() || undefined }),
  }).then(session => { clearReferralCode(); return session; });
}

export function register(input: RegisterInput): Promise<AuthSession> {
  return apiFetch<AuthSession>("/auth/register", {
    method: "POST",
    body: JSON.stringify({ ...input, referralCode: (input.referralCode ?? pendingReferralCode())?.trim().toUpperCase() || undefined }),
  }).then(session => { clearReferralCode(); return session; });
}

export type BusinessCategory =
  | "fmcg"
  | "electronics"
  | "mobile_accessories"
  | "pharma"
  | "apparel"
  | "footwear"
  | "textiles_fabric"
  | "auto_parts"
  | "two_wheeler_parts"
  | "grocery"
  | "hardware"
  | "sanitary_plumbing"
  | "electrical_goods"
  | "paints_chemicals"
  | "building_materials"
  | "furniture"
  | "musical_instruments"
  | "sports_goods"
  | "toys_games"
  | "stationery_books"
  | "gift_items"
  | "cosmetics_beauty"
  | "jewellery_artificial"
  | "bags_luggage"
  | "kitchenware_utensils"
  | "plastic_goods"
  | "packaging_materials"
  | "confectionery_bakery"
  | "dry_fruits_spices"
  | "tea_coffee"
  | "dairy_products"
  | "agro_seeds_fertilizers"
  | "cattle_feed"
  | "tiles_sanitaryware"
  | "glass_hardware"
  | "computer_it"
  | "printing_stationery"
  | "cleaning_supplies"
  | "fireworks"
  | "readymade_garments"
  | "saree_ethnic_wear"
  | "watches_eyewear"
  | "religious_puja_items"
  | "other";

export type CustomerType = "wholesale" | "retail" | "both";
export type OrderVolume = "lt_100" | "100_500" | "500_2000" | "gt_2000";
export type BusinessGoal =
  | "inventory_tracking"
  | "credit_payments"
  | "multi_warehouse"
  | "staff_management"
  | "ai_insights"
  | "reporting";

export type BusinessRole = "retailer" | "trader" | "manufacturer";
export type OnlineChannel = "website" | "marketplace" | "social" | "phone";

export interface AppFeatures {
  counterSale: boolean;
  orders: boolean;
  purchases: boolean;
  warehouses: boolean;
  rawMaterials: boolean;
  batch: boolean;
  serial: boolean;
  variants: boolean;
  staff: boolean;
  creditLimits: boolean;
  /** Rokad bahi (daily galla count). Missing on older setups — useAppSetup fills it from counterSale. */
  cashbook?: boolean;
}

export interface AppSetup {
  template: string;
  defaultBillType: "gst" | "record";
  features: AppFeatures;
}

export interface TradeProfile {
  buyUnit: string;
  sellUnit: string;
  /** Sell units in one buy unit, roughly (1 kg cloth ≈ 7 meter). */
  factor: number | null;
  /** Every unit they buy in / sell in, main first (thaan and kilo in; meter and cut piece out). */
  buyUnits?: string[];
  sellUnits?: string[];
  /** Rough size of each buy unit in the main sell unit: 1 thaan ≈ 40 meter. */
  conversions?: { unit: string; factor: number }[];
  notes?: string | null;
}

export interface BusinessOnboarding {
  completed: boolean;
  description?: string | null;
  roles?: BusinessRole[];
  sellsOnline?: OnlineChannel[];
  onlineStoreUrl?: string | null;
  hasGst?: boolean | null;
  template?: string | null;
  category: BusinessCategory | null;
  customerType: CustomerType | null;
  orderVolume: OrderVolume | null;
  warehouseCount: number | null;
  staffCount: number | null;
  painPoints: string | null;
  goals: BusinessGoal[];
  /** How they buy and sell (cloth: buy by kg, sell by meter). */
  trade?: TradeProfile | null;
  completedAt: string | null;
}

export interface DashboardLayoutSection {
  key: string;
  label: string;
  priority: number;
}

export interface AiDashboardLayout {
  generatedAt: string;
  welcomeMessage: string;
  sections: DashboardLayoutSection[];
  quickActionLabels: Record<string, string>;
}

export type PlanKey = "basic" | "pro" | "enterprise";
export type BillingPeriod = "monthly" | "quarterly" | "semiannual" | "annual";

/** The business's plan right now (see backend modules/billing). */
export interface PlanState {
  plan: PlanKey | null;
  period: BillingPeriod | null;
  status: "trial" | "active" | "expired";
  /** Pro-only parts of the app are open (Pro plan or the trial). */
  isPro: boolean;
  endsAt: string | null;
  daysLeft: number;
  /** Which Munshi AI daily allowance applies (null: plan ended). */
  aiBudgetKey: PlanKey | "trial" | null;
  /** No AI limit (set by the VoiceMunshi team). */
  aiUnlimited: boolean;
  /** Razorpay autopay (null: never set up). Older servers leave these out. */
  autopay?: {
    status: "pending" | "active" | "failed" | "cancelled";
    plan: PlanKey;
    period: BillingPeriod;
    amount: number;
    nextChargeAt: string | null;
    instrument: string | null;
  } | null;
  /** From this moment the free month needs autopay. */
  autopayDueAt?: string | null;
  /** Past that moment without autopay: nothing new can be saved. */
  autopayRequired?: boolean;
}

export interface Profile {
  userId: string;
  name: string;
  email: string;
  phone: string | null;
  /** False for Google / Apple / OTP-only sign-ups: they can set a password without an old one. */
  hasPassword?: boolean;
  /** The feature tour: a new account's first two sign-ins only (never older accounts). */
  showFeatureTour?: boolean;
  /** Google is connected (Google sign-in and an email for updates). */
  googleLinked?: boolean;
  role: AuthUser["role"];
  /** What this login may open, module by module. */
  access?: Access | null;
  preferredLanguage: AuthUser["preferredLanguage"];
  /** VoiceMunshi team member: can give plans to any business. */
  platformAdmin?: boolean;
  tenant: {
    tenantId: string;
    businessName: string;
    businessType: string;
    plan: "starter" | "business" | "enterprise";
    status: "trial" | "active" | "suspended";
    currency: string;
    onboarding: BusinessOnboarding;
    aiDashboardLayout: AiDashboardLayout | null;
    appSetup?: AppSetup | null;
    subscription?: PlanState | null;
    phone?: string;
    gstin?: string;
    address?: string;
    stateCode?: string;
    upiId?: string;
    bankName?: string;
    bankAccount?: string;
    bankIfsc?: string;
    invoiceTerms?: string;
  } | null;
}

export function getProfile(): Promise<Profile> {
  return apiFetch<Profile>("/auth/me");
}

/**
 * Owner only: deletes the business and ALL its data for good (DPDP Act right to
 * erasure). `confirmName` must be the business name, typed again.
 */
export function deleteAccount(confirmName: string): Promise<{ deleted: true }> {
  return apiFetch("/account/delete", { method: "POST", body: JSON.stringify({ confirmName }) });
}

/** Your own login details. Blank email / phone clears it (one of the two must stay). */
export interface ProfilePatch {
  preferredLanguage?: AuthUser["preferredLanguage"];
  name?: string;
  email?: string;
  phone?: string;
  currentPassword?: string;
  newPassword?: string;
}

export function updateProfile(patch: ProfilePatch): Promise<{
  preferredLanguage: AuthUser["preferredLanguage"];
  name: string;
  email: string;
  phone: string | null;
  hasPassword: boolean;
}> {
  return apiFetch("/auth/me", {
    method: "PATCH",
    body: JSON.stringify(patch),
  });
}

// ---------- Continue with Google / Apple ----------

export type SocialSignInResult =
  | ({ status: "signed_in" } & AuthSession)
  | { status: "needs_details"; signupToken: string; profile: { name: string; email: string } }
  /** Has an account but no mobile number yet: add one, confirmed with an SMS code. */
  | { status: "needs_phone"; phoneToken: string; profile: { name: string; email: string } };

export function googleSignIn(credential: string): Promise<SocialSignInResult> {
  return apiFetch<SocialSignInResult>("/auth/google", { method: "POST", body: JSON.stringify({ credential }) });
}

export function appleSignIn(idToken: string, name?: string): Promise<SocialSignInResult> {
  return apiFetch<SocialSignInResult>("/auth/apple", { method: "POST", body: JSON.stringify({ idToken, name }) });
}

export function completeSocialSignup(input: {
  referralCode?: string;
  signupToken: string;
  businessName: string;
  phone: string;
  /** SMS code sent to `phone` with startPhoneSignIn. */
  code?: string;
  preferredLanguage?: AuthUser["preferredLanguage"];
}): Promise<AuthSession> {
  return apiFetch<AuthSession>("/auth/social/complete", { method: "POST", body: JSON.stringify({ ...input, referralCode: (input.referralCode ?? pendingReferralCode())?.trim().toUpperCase() || undefined }) })
    .then(session => { clearReferralCode(); return session; });
}

/** Google account with no mobile number: save the number (confirmed by its SMS code) and sign in. */
export function completeSocialPhone(input: { phoneToken: string; phone: string; code: string }): Promise<AuthSession> {
  return apiFetch<AuthSession>("/auth/social/phone", { method: "POST", body: JSON.stringify(input) });
}

/** Signed in already: connect Google to this account (adds its email if there was none). */
export function linkGoogle(credential: string): Promise<{ email: string; googleLinked: true }> {
  return apiFetch("/auth/google/link", { method: "POST", body: JSON.stringify({ credential }) });
}
