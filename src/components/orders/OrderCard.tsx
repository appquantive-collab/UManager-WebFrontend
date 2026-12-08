import { CalendarDays, ChevronRight, FileText, Phone, ReceiptText } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Badge } from "../ui/Badge";
import { formatCurrency, formatMoney, formatQty } from "../../lib/format";
import type { Order } from "../../lib/orders-api";
import { intlLocale } from "../../lib/i18n";

const tones = { pending: "warning", confirmed: "info", delivered: "success", cancelled: "neutral" } as const;
const money = (value: number) => Number.isInteger(value) ? formatCurrency(value) : formatMoney(value);

export function OrderCard({ order, invoiceNumber, onClick }: { order: Order; invoiceNumber?: string; onClick: () => void }) {
  const { t, i18n } = useTranslation();
  const customer = typeof order.customerId === "string" ? null : order.customerId;
  const name = customer?.name || t("sales.mobileSalesOrders.unknownCustomer");
  const initials = name.trim().split(/\s+/).slice(0, 2).map(word => word[0]).join("");
  const reference = t("sales.orderCard.reference", { id: order._id.slice(-6).toUpperCase() });
  const date = new Date(order.createdAt).toLocaleDateString(intlLocale(i18n.resolvedLanguage), { day: "numeric", month: "short", year: "numeric" });

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`${t("sales.orderCard.view")}: ${name}, ${reference}`}
      className="group block w-full overflow-hidden rounded-2xl border border-border bg-surface text-start shadow-card outline-none transition-[border-color,box-shadow] hover:border-primary/35 focus-visible:ring-2 focus-visible:ring-primary/40 active:scale-[0.995]"
    >
      <div className="space-y-3.5 p-4">
        <div className="flex items-center justify-between gap-3">
          <span className="inline-flex min-w-0 items-center gap-1.5 text-xs font-semibold tracking-wide text-text-muted"><ReceiptText size={14} aria-hidden="true" /><span className="truncate">{reference}</span></span>
          <Badge tone={tones[order.status]}>{t(`sales.mobileSalesOrders.statusLabel.${order.status}`)}</Badge>
        </div>

        <div className="flex min-w-0 items-center gap-3">
          <span aria-hidden="true" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-border bg-surface-muted text-sm font-bold text-text-subtle">{initials}</span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-base font-bold tracking-tight text-text">{name}</span>
            <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-text-muted">
              <span className="inline-flex items-center gap-1"><CalendarDays size={12} aria-hidden="true" /><time dateTime={order.createdAt}>{date}</time></span>
              {customer?.phone ? <span className="inline-flex items-center gap-1"><Phone size={12} aria-hidden="true" />{customer.phone}</span> : null}
            </span>
          </span>
        </div>

        {order.items.length ? (
          <div className="rounded-xl border border-border/70 bg-surface-muted/50 px-3">
            {order.items.slice(0, 2).map((item, index) => (
              <div key={`${item.productId}-${index}`} className="flex items-center justify-between gap-3 border-b border-border/60 py-2.5 last:border-b-0">
                <span className="min-w-0 flex-1"><span className="block truncate text-sm font-medium text-text">{item.productName}</span><span className="mt-0.5 block text-xs text-text-muted">{formatQty(item.quantity)} {item.unit} × {money(item.unitPrice)}</span></span>
                <span className="shrink-0 text-sm font-semibold tabular-nums text-text">{money(item.quantity * item.unitPrice)}</span>
              </div>
            ))}
            {order.items.length > 2 ? <p className="border-t border-border/60 py-2 text-xs font-medium text-text-muted">{t("sales.orderCard.moreItems", { count: order.items.length - 2 })}</p> : null}
          </div>
        ) : null}

        {order.notes?.trim() ? <p className="line-clamp-2 text-xs leading-relaxed text-text-subtle"><span className="font-semibold">{t("orders.orderDetailModal.notes")}: </span>{order.notes}</p> : null}
        {invoiceNumber ? <p className="flex items-center gap-1.5 text-xs font-medium text-success"><FileText size={13} aria-hidden="true" />{t("sales.orderCard.invoice", { number: invoiceNumber })}</p> : null}
      </div>

      <div className="flex items-center justify-between gap-3 border-t border-border px-4 py-3">
        <span><span className="block text-[0.6875rem] font-medium text-text-muted">{t("sales.orderCard.total")}</span><span className="mt-0.5 block text-lg font-bold tabular-nums tracking-tight text-text">{money(order.totalAmount)}</span></span>
        <span className="inline-flex items-center gap-1 text-xs font-semibold text-primary">{t("sales.orderCard.view")}<ChevronRight size={16} aria-hidden="true" /></span>
      </div>
    </button>
  );
}
