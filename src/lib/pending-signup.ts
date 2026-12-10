import { completeTutorial } from "./tutorial";

/**
 * A sign-up that has proved something (an SMS code, or a Google sign-in) moves from the
 * sign-in screen to the sign-up form in memory only. Never put its token in a URL,
 * browser history or storage.
 */
export type PendingSignup =
  | { kind: "phone"; signupToken: string; phone: string }
  | { kind: "google"; signupToken: string; name: string; email: string };

let pending: PendingSignup | null = null;

export function beginSignup(details: PendingSignup): void {
  pending = details;
  completeTutorial();
}

export function pendingSignup(): PendingSignup | null {
  return pending;
}

export function finishSignup(): void {
  pending = null;
}
