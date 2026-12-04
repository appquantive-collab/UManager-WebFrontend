const KEY = "voicemunshi.referral.v1";
const TTL = 30 * 86_400_000;
export function captureReferralUrl(url: string) {
  try {
    const code = new URL(url).searchParams.get("ref")?.trim().toUpperCase();
    if (code && /^VM[A-F0-9]{12}$/.test(code)) localStorage.setItem(KEY, JSON.stringify({ code, at: Date.now() }));
  } catch { /* A malformed link or unavailable storage must not block startup. */ }
}
export function pendingReferralCode(): string | undefined {
  try {
    const value = JSON.parse(localStorage.getItem(KEY) || "null");
    if (value && /^VM[A-F0-9]{12}$/.test(value.code) && Date.now() - value.at < TTL) return value.code;
  } catch { /* No saved referral. */ }
  return undefined;
}
export function clearReferralCode() {
  try { localStorage.removeItem(KEY); } catch { /* Storage is optional. */ }
}
