import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { ChevronRight, ClipboardCheck, ShieldCheck, Sparkles } from "lucide-react";
import { useAuthStore } from "../../lib/auth-store";
import { useAppSetup } from "../../lib/use-app-setup";
import { canSee, tenantNav } from "../../lib/nav";
import { approvalSummary } from "../../lib/org-api";

/**
 * Home for a login whose role doesn't include reports: no business totals,
 * just their own parts of the app, their approvals and Munshi.
 */
export function MemberHome() {
  const { t } = useTranslation();
  const user = useAuthStore((s) => s.user);
  const { features } = useAppSetup();
  const summary = useQuery({ queryKey: ["approvals", "summary"], queryFn: approvalSummary, refetchInterval: 60_000 });
  const mine = tenantNav.filter((item) => item.modules && canSee(item, user?.role, features, user?.access));

  return (
    <div className="space-y-5">
      <section className="rounded-3xl bg-surface p-5 shadow-elevation-1 sm:p-6">
        <p className="text-sm text-text-muted">{t("org.home.hello")}</p>
        <h1 className="mt-1 text-2xl font-bold text-text">{user?.name}</h1>
        <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-sm font-semibold text-primary">
          <ShieldCheck size={15} aria-hidden="true" />
          {user?.access?.roleName ?? t("team.role.MEMBER")}
        </p>
      </section>

      <div className="grid gap-3 sm:grid-cols-2">
        <Link
          to="/app/approvals"
          className="flex items-center gap-4 rounded-2xl bg-surface p-5 shadow-elevation-1 outline-none transition-shadow hover:shadow-elevation-2 focus-visible:ring-2 focus-visible:ring-primary/40"
        >
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-warning-container text-warning">
            <ClipboardCheck size={20} aria-hidden="true" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-semibold text-text">{t("nav.approvals")}</span>
            <span className="block text-sm text-text-muted">
              {t("org.home.approvals", { inbox: summary.data?.inbox ?? 0, sent: summary.data?.sentPending ?? 0 })}
            </span>
          </span>
          <ChevronRight size={18} className="text-text-muted" aria-hidden="true" />
        </Link>
        <Link
          to="/app/ai"
          className="flex items-center gap-4 rounded-2xl bg-surface p-5 shadow-elevation-1 outline-none transition-shadow hover:shadow-elevation-2 focus-visible:ring-2 focus-visible:ring-primary/40"
        >
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <Sparkles size={20} aria-hidden="true" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-semibold text-text">{t("nav.ai")}</span>
            <span className="block text-sm text-text-muted">{t("org.home.munshi")}</span>
          </span>
          <ChevronRight size={18} className="text-text-muted" aria-hidden="true" />
        </Link>
      </div>

      <section>
        <h2 className="mb-3 text-sm font-semibold text-text-muted">{t("org.home.yourWork")}</h2>
        {mine.length ? (
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {mine.map((item) => (
              <li key={item.path}>
                <Link
                  to={item.path}
                  className="flex items-center gap-3 rounded-2xl bg-surface p-4 shadow-elevation-1 outline-none transition-shadow hover:shadow-elevation-2 focus-visible:ring-2 focus-visible:ring-primary/40"
                >
                  <item.icon size={18} className="text-primary" aria-hidden="true" />
                  <span className="flex-1 font-medium text-text">{t(item.labelKey)}</span>
                  <ChevronRight size={16} className="text-text-muted" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="rounded-2xl border border-dashed border-border p-6 text-center text-sm text-text-muted">{t("org.home.nothing")}</p>
        )}
      </section>
    </div>
  );
}
