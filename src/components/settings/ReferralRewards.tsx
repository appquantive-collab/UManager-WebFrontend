import { useTranslation } from "react-i18next";
import { Gift, Copy, MessageCircle } from "lucide-react";
import { Button } from "../ui/Button";
import type { ReferralSummary } from "../../lib/billing-api";
import { referralLink, whatsappShareUrl } from "../../lib/marketing";
import { showError, showSuccess } from "../../lib/toast";

export function ReferralRewards({ data, onResume, busy }: { data: ReferralSummary; onResume?: () => void; busy?: boolean }) {
  const { t } = useTranslation();
  const link = referralLink(data.code);
  const hasReward = data.discountPercent > 0;
  const hasActivity = data.joined > 0 || data.qualified > 0 || data.pending > 0;
  return <section className="rounded-2xl border border-primary/30 bg-surface p-5 shadow-card sm:p-6">
    <div className="flex items-center gap-2"><Gift size={20} className="text-primary" /><h3 className="text-base font-bold">{t("referrals.title")}</h3></div>
    <p className="mt-4 text-2xl font-bold leading-tight tracking-tight text-primary sm:text-3xl">{hasReward ? t("referrals.discount", { percent: data.discountPercent }) : t("referrals.encourageTitle", { percent: data.stepPercent })}</p>
    <p className="mt-3 text-sm leading-relaxed text-text-muted">{hasReward ? t("referrals.description") : t("referrals.encourageDescription", { percent: data.stepPercent })}</p>
    {hasReward ? <div className="mt-3 h-2 overflow-hidden rounded-full bg-surface-muted" role="progressbar" aria-label={t("referrals.title")} aria-valuenow={data.discountPercent} aria-valuemin={0} aria-valuemax={data.maxPercent}><div className="h-full bg-primary" style={{ width: `${data.discountPercent / data.maxPercent * 100}%` }} /></div> : <p className="mt-3 text-sm font-semibold text-primary">{t("referrals.encourageReward", { percent: data.stepPercent, max: data.maxPercent })}</p>}
    {hasActivity ? <p className="mt-2 text-sm">{t("referrals.progress", { paid: data.qualified, joined: data.joined, pending: data.pending })}</p> : null}
    {data.pendingCheckout ? <div className="mt-3 rounded-xl border border-border p-3"><p className="text-sm">{t("referrals.reserved", { percent: data.pendingCheckout.discountPercent, plan: t(`plan.name.${data.pendingCheckout.plan}`), period: t(`plan.period.${data.pendingCheckout.period}`), amount: data.pendingCheckout.amount })}</p>{onResume ? <Button className="mt-2" disabled={busy} onClick={onResume}>{t("referrals.resume")}</Button> : null}</div> : null}
    <div className="mt-5 grid gap-2 sm:grid-cols-2">
      <Button className="w-full" onClick={() => window.open(whatsappShareUrl(t("referrals.invite", { link })), "_blank", "noopener")}><MessageCircle size={16} />{t("referrals.share")}</Button>
      <Button variant="secondary" className="w-full" onClick={() => void navigator.clipboard.writeText(link).then(() => showSuccess(t("referrals.copied"))).catch(() => showError(t("referrals.copyFailed")))}><Copy size={16} />{t("referrals.copy")}</Button>
    </div>
    <details className="mt-4 border-t border-border pt-3">
      <summary className="cursor-pointer text-sm font-medium text-text-subtle outline-none focus-visible:ring-2 focus-visible:ring-primary/40">{t("referrals.howItWorks")}</summary>
      <p className="mt-3 text-xs leading-relaxed text-text-muted">{t("referrals.terms")}</p>
      <code className="mt-3 inline-block rounded-lg bg-surface-muted px-3 py-2 text-sm font-bold">{data.code}</code>
      <p className="mt-3 break-all text-xs text-text-muted">{link}</p>
    </details>
  </section>;
}
