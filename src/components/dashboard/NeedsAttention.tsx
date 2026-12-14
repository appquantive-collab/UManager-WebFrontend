import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ArrowRight, CheckCircle2, ClipboardList, MessageCircle, PackageX, Phone, Wallet } from "lucide-react";
import { formatCurrency } from "../../lib/format";
import type { DashboardSummary } from "../../lib/dashboard-api";
import { indianMobile, whatsappLink } from "../../lib/phone";

// The day's to-do list for a trader: who to collect money from, what to
// reorder, and which orders are waiting. Each row leads straight to the action.

export function NeedsAttention({ summary, businessName }: { summary?: DashboardSummary; businessName?: string }) {
  const { t } = useTranslation();
  const dues = summary?.topDues ?? [];
  const lowStock = summary?.lowStockDetails ?? [];
  const pendingOrders = summary?.pendingOrderCount ?? 0;
  const allClear = Boolean(summary) && dues.length === 0 && lowStock.length === 0 && pendingOrders === 0;

  return (
    <section className="glass-card flex h-full flex-col p-5" aria-labelledby="needs-attention">
      <div className="flex items-center justify-between gap-2">
        <h2 id="needs-attention" className="text-[0.9375rem] font-bold text-text">
          {t("dashboard.attention.title")}
        </h2>
        {!allClear && summary ? (
          <span className="flex h-6 min-w-6 items-center justify-center rounded-full bg-danger px-1.5 text-xs font-semibold tabular-nums text-white">
            {dues.length + lowStock.length + (pendingOrders > 0 ? 1 : 0)}
          </span>
        ) : null}
      </div>

      {!summary ? (
        <div className="mt-4 space-y-2" aria-hidden="true">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-12 animate-pulse rounded-2xl bg-white/70" />
          ))}
        </div>
      ) : allClear ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-2 py-10 text-center">
          <CheckCircle2 size={32} strokeWidth={1.5} className="text-icon" aria-hidden="true" />
          <p className="text-sm font-semibold text-text">{t("dashboard.attention.allClear")}</p>
          <p className="text-sm text-text-muted">{t("dashboard.attention.allClearHint")}</p>
        </div>
      ) : (
        <div className="mt-4 flex flex-1 flex-col gap-4">
          {dues.length > 0 ? (
            <div>
              <p className="mb-2 flex items-center gap-1.5 text-[0.6875rem] font-semibold uppercase tracking-wide text-text-subtle">
                <Wallet size={13} className="text-icon" aria-hidden="true" />
                {t("dashboard.attention.collect")}
              </p>
              <ul className="space-y-1.5">
                {dues.map((due) => {
                  const mobile = indianMobile(due.phone);
                  const reminder = t("dashboard.attention.reminderMessage", {
                    name: due.name,
                    amount: formatCurrency(due.due),
                    business: businessName ?? "VoiceMunshi",
                  });
                  return (
                    <li key={due.customerId} className="glass-tile flex items-center gap-2.5 rounded-2xl px-3 py-2">
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-text">{due.name}</p>
                        <p className="text-xs text-text-muted">
                          {t("dashboard.attention.bills", { count: due.invoiceCount })}
                        </p>
                      </div>
                      <span className="shrink-0 text-sm font-bold tabular-nums text-danger">{formatCurrency(due.due)}</span>
                      {mobile ? (
                        <div className="flex shrink-0 gap-1">
                          <a
                            href={`tel:+${mobile}`}
                            aria-label={t("dashboard.attention.call", { name: due.name })}
                            title={t("dashboard.attention.call", { name: due.name })}
                            className="flex h-8 w-8 items-center justify-center rounded-full border border-border bg-surface text-text outline-none transition-colors hover:border-primary hover:text-primary focus-visible:ring-2 focus-visible:ring-primary/40"
                          >
                            <Phone size={14} aria-hidden="true" />
                          </a>
                          <a
                            href={whatsappLink(mobile, reminder)}
                            target="_blank"
                            rel="noreferrer"
                            aria-label={t("dashboard.attention.whatsapp", { name: due.name })}
                            title={t("dashboard.attention.whatsapp", { name: due.name })}
                            className="flex h-8 w-8 items-center justify-center rounded-full bg-success text-white outline-none transition-opacity hover:opacity-90 focus-visible:ring-2 focus-visible:ring-success/40"
                          >
                            <MessageCircle size={14} aria-hidden="true" />
                          </a>
                        </div>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            </div>
          ) : null}

          {lowStock.length > 0 ? (
            <div>
              <div className="mb-2 flex items-center justify-between gap-2">
                <p className="flex items-center gap-1.5 text-[0.6875rem] font-semibold uppercase tracking-wide text-text-subtle">
                  <PackageX size={13} className="text-icon" aria-hidden="true" />
                  {t("dashboard.attention.reorder")}
                </p>
                <Link to="/app/inventory" className="inline-flex items-center gap-1 text-xs font-semibold text-on-primary-container hover:text-primary">
                  {t("dashboard.attention.openInventory")}
                  <ArrowRight size={13} aria-hidden="true" />
                </Link>
              </div>
              <ul className="space-y-1.5">
                {lowStock.map((item) => (
                  <li key={item.productId}>
                    <Link
                      to={`/app/inventory/${item.productId}`}
                      aria-label={t("productPage.open", { name: item.name })}
                      className="glass-tile flex items-center justify-between gap-3 rounded-full px-3 py-1.5 outline-none hover:ring-1 hover:ring-primary/30 focus-visible:ring-2 focus-visible:ring-primary/40"
                    >
                    <span className="min-w-0 truncate text-xs font-medium text-text">{item.name}</span>
                    <span
                      className={
                        item.quantity <= 0
                          ? "shrink-0 rounded-full bg-danger px-2 py-0.5 text-[0.6875rem] font-semibold text-white"
                          : "shrink-0 rounded-full bg-warning-container px-2 py-0.5 text-[0.6875rem] font-semibold text-warning"
                      }
                    >
                      {item.quantity <= 0
                        ? t("dashboard.attention.outOfStock")
                        : t("dashboard.attention.leftOf", { quantity: item.quantity, reorder: item.reorderLevel })}
                    </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          {pendingOrders > 0 ? (
            <Link
              to="/app/sales"
              className="glass-tile flex items-center gap-3 rounded-2xl px-3 py-2.5 outline-none transition-colors hover:bg-white focus-visible:ring-2 focus-visible:ring-primary/40"
            >
              <ClipboardList size={18} strokeWidth={1.75} className="shrink-0 text-icon" aria-hidden="true" />
              <span className="flex-1 text-sm font-semibold text-text">
                {t("dashboard.attention.pendingOrders", { count: pendingOrders })}
              </span>
              <span className="text-sm font-semibold text-primary">{t("dashboard.attention.view")}</span>
            </Link>
          ) : null}
        </div>
      )}
    </section>
  );
}
