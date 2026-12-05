import type { SocialSignInResult } from "./auth-api";
import { completeTutorial } from "./tutorial";

export type SocialSignupDetails = Extract<SocialSignInResult, { status: "needs_details" }>;

// A verified signup moves between routes in memory. Never put its bearer proof
// in a URL, browser history, or persistent storage.
let pending: SocialSignupDetails | null = null;

export function beginSocialSignup(details: SocialSignupDetails): void {
  pending = details;
  completeTutorial();
}

export function pendingSocialSignup(): SocialSignupDetails | null {
  return pending;
}

export function consumeSocialSignup(details: SocialSignupDetails): void {
  if (pending === details) pending = null;
}
