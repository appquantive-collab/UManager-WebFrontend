import { CalendarDays, ChevronRight, FileText, Phone } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Badge } from "../ui/Badge";
import { isCancelled, type Invoice } from "../../lib/invoices-api";
import { formatCurrency, formatMoney, formatQty } from "../../lib/format";
import { intlLocale } from "../../lib/i18n";

const tones = { unpaid: "danger", partial: "warning", paid: "success" } as const;
const money = (value: number) => Number.isInteger(value) ? formatCurrency(value) : formatMoney(value);

export function InvoiceCard({ invoice, onClick }: { invoice: Invoice; onClick: () => void }) {
  const { t, i18n } = useTranslation();
  const customer = typeof invoice.customerId === "string" ? null : invoice.customerId;
  const name = customer?.name || invoice.buyer?.name || t("sales.mobileSalesOrders.unknownCustomer");
  const phone = customer?.phone || invoice.buyer?.phone;
  const cancelled = isCancelled(invoice);
  const due = cancelled ? 0 : Math.max(0, invoice.totalAmount - invoice.amountPaid);
  const date = new Date(invoice.createdAt).toLocaleDateString(intlLocale(i18n.resolvedLanguage), { day: "numeric", month: "short", year: "numeric" });
  return (
    <button type="button" onClick={onClick} aria-label={`${t("sales.invoiceUi.view")}: ${invoice.invoiceNumber}, ${name}`} className="block w-full overflow-hidden rounded-2xl border border-border bg-surface text-start shadow-card outline-none transition-[border-color,box-shadow] hover:border-primary/35 focus-visible:ring-2 focus-visible:ring-primary/40 active:scale-[0.995]">
      <div className="space-y-3 p-4">
        <div className="flex items-center justify-between gap-3"><span className="inline-flex min-w-0 items-center gap-2 text-sm font-bold text-text"><FileText size={17} className="shrink-0 text-primary" aria-hidden="true" /><span className="truncate">{invoice.invoiceNumber}</span></span><Badge tone={cancelled ? "neutral" : tones[invoice.paymentStatus]}>{cancelled ? t("bill.cancelled") : t(`sales.mobileSalesOrders.paymentStatusLabel.${invoice.paymentStatus}`)}</Badge></div>
        <div><p className="truncate text-base font-semibold text-text">{name}</p><div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-text-muted"><span className="inline-flex items-center gap-1"><CalendarDays size={12} aria-hidden="true" /><time dateTime={invoice.createdAt}>{date}</time></span>{phone ? <span className="inline-flex items-center gap-1"><Phone size={12} aria-hidden="true" />{phone}</span> : null}<span className="rounded-md border border-border px-1.5 py-0.5 text-[0.625rem] font-semibold">{t(invoice.billType === "gst" ? "sales.mobileSalesOrders.gst" : "sales.mobileSalesOrders.record")}</span></div></div>
        {invoice.items.length ? <p className="line-clamp-2 text-xs leading-relaxed text-text-subtle">{invoice.items.slice(0, 2).map(item => `${item.productName} × ${formatQty(item.quantity)} ${item.unit}`).join(" · ")}{invoice.items.length > 2 ? ` · ${t("sales.orderCard.moreItems", { count: invoice.items.length - 2 })}` : ""}</p> : null}
        <div className="grid grid-cols-3 gap-2 rounded-xl border border-border/70 bg-surface-muted/40 px-3 py-2.5">{[{ label: t("orders.invoiceDetailModal.total"), value: invoice.totalAmount, color: "text-text" }, { label: t("orders.invoiceDetailModal.paid"), value: invoice.amountPaid, color: "text-success" }, { label: t("sales.invoiceUi.outstanding"), value: due, color: due > 0 ? "text-danger" : "text-text-muted" }].map(metric => <span key={metric.label} className="min-w-0"><span className="block text-[0.625rem] font-medium text-text-muted">{metric.label}</span><span className={`mt-1 block truncate text-sm font-bold tabular-nums ${metric.color}`} title={money(metric.value)}>{money(metric.value)}</span></span>)}</div>
      </div>
      <div className="flex items-center justify-between border-t border-border px-4 py-2.5"><span className="text-xs text-text-muted">{t(invoice.items.length === 1 ? "sales.mobileSalesOrders.itemsCountOne" : "sales.mobileSalesOrders.itemsCountOther", { count: invoice.items.length })}</span><span className="inline-flex items-center gap-1 text-xs font-semibold text-primary">{t("sales.invoiceUi.view")}<ChevronRight size={16} aria-hidden="true" /></span></div>
    </button>
  );
}
