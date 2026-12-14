import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import clsx from "clsx";
import { FileText, Loader2 } from "lucide-react";
import type { BillPreview } from "../../lib/ai-chat-api";
import { getInvoice, type Invoice } from "../../lib/invoices-api";
import { InvoiceDetailModal } from "../orders/InvoiceDetailModal";
import { errorMessage } from "../../lib/api-errors";
import { showError } from "../../lib/toast";

const rupees = (n: number) => `₹${n.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
const day = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

/** A bill Munshi talked about, shown in full under the answer: items, totals and payment history. */
export function BillPreviewCard({ bill }: { bill: BillPreview }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState<Invoice | null>(null);
  const load = useMutation({
    mutationFn: () => getInvoice(bill.id),
    onSuccess: setOpen,
    onError: (err) => showError(errorMessage(err, t)),
  });
  const status = bill.cancelled ? "cancelled" : bill.paymentStatus === "paid" ? "paidFull" : bill.paymentStatus;
  const method = (m: string) => t(`ai.workflow.method.${m}`, { defaultValue: t(`billCard.${m}`, { defaultValue: m }) });

  return (
    <div className="mt-3 overflow-hidden rounded-xl border border-border bg-surface text-sm">
      <div className="flex items-start justify-between gap-2 border-b border-border bg-surface-muted px-3 py-2">
        <div className="min-w-0">
          <p className="truncate font-semibold text-text">
            {bill.number}
            {bill.customerName ? <span className="font-normal text-text-muted"> · {bill.customerName}</span> : null}
          </p>
          <p className="text-xs text-text-muted">
            {day(bill.date)}
            {bill.edited ? ` · ${t("billCard.edited")}` : ""}
          </p>
        </div>
        <span
          className={clsx(
            "shrink-0 rounded-full px-2 py-0.5 text-[0.6875rem] font-semibold",
            status === "cancelled" ? "bg-surface-muted text-text-muted line-through" : status === "paidFull" ? "bg-success-container text-success" : status === "partial" ? "bg-warning-container text-warning" : "bg-danger-container text-danger"
          )}
        >
          {t(`billCard.${status}`)}
        </span>
      </div>

      <ul className="divide-y divide-border px-3">
        {bill.items.map((item, i) => (
          <li key={i} className="flex items-baseline justify-between gap-3 py-1.5">
            <span className="min-w-0 text-text">
              {item.name} <span className="text-xs text-text-muted">× {item.quantity} {item.unit}</span>
            </span>
            <span className="shrink-0 tabular-nums text-text">{rupees(item.amount)}</span>
          </li>
        ))}
        {bill.moreItems > 0 ? <li className="py-1.5 text-xs text-text-muted">{t("billCard.more", { count: bill.moreItems })}</li> : null}
      </ul>

      <div className="grid grid-cols-3 gap-2 border-t border-border px-3 py-2 text-center">
        <div>
          <p className="text-[0.6875rem] uppercase tracking-wide text-text-subtle">{t("billCard.total")}</p>
          <p className="font-bold tabular-nums text-text">{rupees(bill.total)}</p>
        </div>
        <div>
          <p className="text-[0.6875rem] uppercase tracking-wide text-text-subtle">{t("billCard.paid")}</p>
          <p className="font-bold tabular-nums text-success">{rupees(bill.paid)}</p>
        </div>
        <div>
          <p className="text-[0.6875rem] uppercase tracking-wide text-text-subtle">{t("billCard.due")}</p>
          <p className={clsx("font-bold tabular-nums", bill.due > 0 ? "text-danger" : "text-text")}>{rupees(bill.due)}</p>
        </div>
      </div>

      <div className="border-t border-border px-3 py-2">
        <p className="mb-1 text-[0.6875rem] font-semibold uppercase tracking-wide text-text-subtle">{t("billCard.payments")}</p>
        {bill.payments.length ? (
          <ul className="space-y-0.5">
            {bill.payments.map((p, i) => (
              <li key={i} className="flex justify-between gap-3 text-xs">
                <span className="text-text-muted">
                  {day(p.paidAt)} · {method(p.method)}
                  {p.note ? ` · ${p.note}` : ""}
                </span>
                <span className="shrink-0 font-semibold tabular-nums text-text">{rupees(p.amount)}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-xs text-text-muted">{t("billCard.noPayments")}</p>
        )}
      </div>

      <button
        type="button"
        onClick={() => load.mutate()}
        disabled={load.isPending}
        className="flex min-h-10 w-full items-center justify-center gap-1.5 border-t border-border text-xs font-semibold text-primary outline-none hover:bg-surface-muted focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary/40"
      >
        {load.isPending ? <Loader2 size={14} className="animate-spin" aria-hidden="true" /> : <FileText size={14} aria-hidden="true" />}
        {t("billCard.open")}
      </button>
      <InvoiceDetailModal invoice={open} onClose={() => setOpen(null)} />
    </div>
  );
}
