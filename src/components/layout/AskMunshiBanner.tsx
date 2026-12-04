import { AudioLines, Mic } from "lucide-react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";

export function AskMunshiBanner() {
  const { t } = useTranslation();
  return (
    <Link to="/app/ai" aria-label={`${t("assistantBanner.title")} — ${t("assistantBanner.speak")}`} className="mb-4 flex min-h-16 min-w-0 items-center gap-3 rounded-2xl border border-primary/10 bg-[linear-gradient(105deg,#fff1e6_0%,#fff8f3_55%,#ffffff_100%)] px-3 py-2.5 outline-none transition-colors hover:border-primary/30 focus-visible:ring-2 focus-visible:ring-primary/40 sm:px-4">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-gradient text-white shadow-brand"><AudioLines size={21} strokeWidth={2} aria-hidden="true" /></span>
      <span className="min-w-0 flex-1"><span className="block text-sm font-bold tracking-tight text-text">{t("assistantBanner.title")}</span><span className="mt-0.5 block truncate text-[0.6875rem] leading-relaxed text-text-subtle sm:text-xs">{t("assistantBanner.examples")}</span></span>
      <span className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-full border border-primary/30 bg-surface px-3 text-xs font-bold text-primary"><Mic size={15} aria-hidden="true" />{t("assistantBanner.speak")}</span>
    </Link>
  );
}
