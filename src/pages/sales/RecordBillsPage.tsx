import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { AlertTriangle, FileCheck2, FileText, Loader2, ReceiptText, Trash2, Wallet } from "lucide-react";
import clsx from "clsx";
import { Button } from "../../components/ui/Button";
import { Dialog } from "../../components/ui/Dialog";
import { SearchInput } from "../../components/ui/SearchInput";
import { usePaged } from "../../components/ui/Paged";
import { SearchToolbar } from "../../components/page/SearchToolbar";
import { EmptyHelp, FilterChips, LoadingRows, PageIntro, StatusPill, SummaryRow, SummaryTile } from "../../components/page/kit";
import { InvoiceDetailModal } from "../../components/orders/InvoiceDetailModal";
import { convertToGstBills, deleteRecordBills, isCancelled, listInvoices, type Invoice } from "../../lib/invoices-api";
import { formatCurrency } from "../../lib/format";
import { ApiError } from "../../lib/api";
import { showError, showSuccess } from "../../lib/toast";
import { useAuthStore } from "../../lib/auth-store";
import { intlLocale } from "../../lib/i18n";

type Filter = "all" | "due" | "cancelled";

const partyName = (bill: Invoice) => (typeof bill.customerId === "object" ? bill.customerId.name : bill.buyer?.name) ?? "";
const dueOf = (bill: Invoice) => (isCancelled(bill) ? 0 : Math.max(0, bill.totalAmount - bill.amountPaid));

/**
 * Record bills (kachchi parchi) on their own: their own R-0001 series, made
 * into GST bills later when needed, and deleted together when no longer wanted.
 */
export function RecordBillsPage() {
  const { t, i18n } = useTranslation();
  const queryClient = useQueryClient();
  const role = useAuthStore((state) => state.user?.role);
  const canConvert = role === "OWNER" || role === "MANAGER" || role === "SUPER_ADMIN";
  const canDelete = role === "OWNER" || role === "SUPER_ADMIN";
  const locale = intlLocale(i18n.resolvedLanguage);

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [open, setOpen] = useState<Invoice | null>(null);
  const [confirm, setConfirm] = useState<"delete" | "convert" | null>(null);
  const [understood, setUnderstood] = useState(false);

  const billsQuery = useQuery({ queryKey: ["invoices"], queryFn: listInvoices });
  const bills = useMemo(() => (billsQuery.data ?? []).filter((b) => b.billType === "record"), [billsQuery.data]);

  const summary = useMemo(() => {
    const active = bills.filter((b) => !isCancelled(b));
    return {
      total: active.reduce((s, b) => s + b.totalAmount, 0),
      due: active.reduce((s, b) => s + dueOf(b), 0),
      dueCount: active.filter((b) => dueOf(b) > 0).length,
      cancelled: bills.length - active.length,
    };
  }, [bills]);

  const q = search.trim().toLowerCase();
  const visible = bills
    .filter((b) => !q || `${b.invoiceNumber} ${partyName(b)}`.toLowerCase().includes(q))
    .filter((b) => filter === "all" || (filter === "due" && dueOf(b) > 0) || (filter === "cancelled" && isCancelled(b)));
  const paged = usePaged(visible, { resetKey: `${search}|${filter}` });

  const picked = bills.filter((b) => selected.has(b._id));
  const pickedTotal = picked.reduce((s, b) => s + b.totalAmount, 0);
  const pickedPaid = picked.reduce((s, b) => s + (isCancelled(b) ? 0 : b.amountPaid), 0);
  const pickedParties = new Set(picked.map(partyName).filter(Boolean)).size;
  const allVisiblePicked = visible.length > 0 && visible.every((b) => selected.has(b._id));

  const toggle = (id: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  const toggleAll = () =>
    setSelected((prev) => {
      const next = new Set(prev);
      for (const b of visible) {
        if (allVisiblePicked) next.delete(b._id);
        else next.add(b._id);
      }
      return next;
    });

  const refresh = () => {
    for (const key of ["invoices", "customers", "khata", "orders", "stock-levels", "products", "dashboard-summary", "daybook", "reports"]) {
      void queryClient.invalidateQueries({ queryKey: [key] });
    }
  };
  const closeConfirm = () => {
    setConfirm(null);
    setUnderstood(false);
  };

  const remove = useMutation({
    mutationFn: () => deleteRecordBills([...selected]),
    onSuccess: ({ deleted }) => {
      showSuccess(t("recordBills.deleted", { count: deleted }));
      setSelected(new Set());
      closeConfirm();
      refresh();
    },
    onError: (err) => showError(err instanceof ApiError ? err.message : t("recordBills.failed")),
  });
  const convert = useMutation({
    mutationFn: () => convertToGstBills(picked.filter((b) => !isCancelled(b)).map((b) => b._id)),
    onSuccess: ({ converted, failed }) => {
      if (converted.length) showSuccess(t("recordBills.converted", { count: converted.length }), converted.map((c) => `${c.from} → ${c.invoiceNumber}`).join(", "));
      if (failed.length) showError(t("recordBills.convertFailed", { count: failed.length }), failed[0].error);
      setSelected(new Set(failed.map((f) => f.id)));
      closeConfirm();
      refresh();
    },
    onError: (err) => showError(err instanceof ApiError ? err.message : t("recordBills.failed")),
  });
  const pickedActive = picked.filter((b) => !isCancelled(b)).length;

  return (
    <div className="space-y-5">
      <PageIntro text={t("recordBills.intro")} />

      <SummaryRow>
        <SummaryTile label={t("recordBills.summary.count")} value={String(bills.length)} detail={t("recordBills.summary.countDetail", { count: summary.cancelled })} icon={ReceiptText} tone="info" />
        <SummaryTile label={t("recordBills.summary.total")} value={formatCurrency(summary.total)} detail={t("recordBills.summary.totalDetail")} icon={FileText} tone="primary" />
        <SummaryTile
          label={t("recordBills.summary.due")}
          value={formatCurrency(summary.due)}
          detail={t("recordBills.summary.dueDetail", { count: summary.dueCount })}
          icon={Wallet}
          tone="danger"
          onClick={() => setFilter("due")}
        />
      </SummaryRow>

      <SearchToolbar>
        <SearchInput value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t("recordBills.search")} className="w-full sm:w-72" />
        <FilterChips
          label={t("sales.hub.statusLabel")}
          value={filter}
          onChange={setFilter}
          options={[
            { key: "all", label: t("recordBills.filter.all"), count: bills.length },
            { key: "due", label: t("recordBills.filter.due"), count: summary.dueCount },
            { key: "cancelled", label: t("recordBills.filter.cancelled"), count: summary.cancelled },
          ]}
        />
      </SearchToolbar>

      {selected.size > 0 ? (
        <div className="sticky top-2 z-10 flex flex-wrap items-center gap-2 rounded-2xl border border-primary/30 bg-surface p-3 shadow-elevation-2">
          <p className="me-auto text-sm font-semibold text-text">
            {t("recordBills.selected", { count: selected.size, total: formatCurrency(pickedTotal) })}
          </p>
          <Button variant="ghost" onClick={() => setSelected(new Set())}>
            {t("recordBills.clear")}
          </Button>
          {canConvert ? (
            <Button variant="secondary" disabled={pickedActive === 0} onClick={() => setConfirm("convert")}>
              <FileCheck2 size={16} className="me-1.5" aria-hidden="true" />
              {t("recordBills.convert", { count: pickedActive })}
            </Button>
          ) : null}
          {canDelete ? (
            <Button variant="danger" onClick={() => setConfirm("delete")}>
              <Trash2 size={16} className="me-1.5" aria-hidden="true" />
              {t("recordBills.delete", { count: selected.size })}
            </Button>
          ) : null}
        </div>
      ) : null}

      {billsQuery.isLoading ? (
        <LoadingRows />
      ) : bills.length === 0 ? (
        <EmptyHelp icon={ReceiptText} title={t("recordBills.empty.title")} body={t("recordBills.empty.body")} />
      ) : visible.length === 0 ? (
        <EmptyHelp icon={FileText} title={t("sales.hub.empty.noMatchTitle")} body={t("recordBills.empty.noMatch")} />
      ) : (
        <>
          <div className="overflow-hidden rounded-2xl border border-border bg-surface shadow-elevation-1">
            <label className="flex items-center gap-3 border-b border-border bg-surface-muted px-4 py-2.5 text-xs font-semibold text-text-muted">
              <input type="checkbox" checked={allVisiblePicked} onChange={toggleAll} className="h-4 w-4 rounded border-border text-primary" />
              {t("recordBills.selectAll", { count: visible.length })}
            </label>
            <ul className="divide-y divide-border">
              {paged.visible.map((bill) => {
                const due = dueOf(bill);
                return (
                  <li key={bill._id} className={clsx("flex items-center gap-3 px-4 py-3", selected.has(bill._id) && "bg-primary/5")}>
                    <input
                      type="checkbox"
                      checked={selected.has(bill._id)}
                      onChange={() => toggle(bill._id)}
                      aria-label={t("recordBills.pick", { number: bill.invoiceNumber })}
                      className="h-4 w-4 shrink-0 rounded border-border text-primary"
                    />
                    <button type="button" onClick={() => setOpen(bill)} className="flex min-w-0 flex-1 items-center gap-3 text-start outline-none focus-visible:ring-2 focus-visible:ring-primary/40">
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-bold text-text">
                          {bill.invoiceNumber} · {partyName(bill) || t("ai.workflow.counterSale")}
                        </p>
                        <p className="text-xs text-text-muted">
                          {new Date(bill.createdAt).toLocaleDateString(locale, { day: "numeric", month: "short", year: "numeric" })} · {t("recordBills.items", { count: bill.items.length })}
                        </p>
                      </div>
                      <div className="shrink-0 text-end">
                        <p className={clsx("text-sm font-bold tabular-nums", isCancelled(bill) ? "text-text-muted line-through" : "text-text")}>{formatCurrency(bill.totalAmount)}</p>
                        {isCancelled(bill) ? (
                          <StatusPill tone="neutral">{t("recordBills.filter.cancelled")}</StatusPill>
                        ) : due > 0 ? (
                          <p className="text-xs font-semibold tabular-nums text-danger">{t("recordBills.dueAmount", { amount: formatCurrency(due) })}</p>
                        ) : (
                          <p className="text-xs font-semibold text-success">{t("recordBills.paid")}</p>
                        )}
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
          {paged.footer}
        </>
      )}

      <InvoiceDetailModal invoice={open} onClose={() => setOpen(null)} />

      <Dialog open={confirm === "delete"} onClose={() => (remove.isPending ? undefined : closeConfirm())} title={t("recordBills.deleteTitle", { count: selected.size })}>
        <div className="space-y-4">
          <div className="flex gap-2.5 rounded-xl border border-danger/30 bg-danger/5 p-3 text-sm text-text">
            <AlertTriangle size={18} className="mt-0.5 shrink-0 text-danger" aria-hidden="true" />
            <div className="space-y-1.5">
              <p className="font-semibold text-danger">{t("recordBills.warning.title")}</p>
              <ul className="list-disc space-y-1 ps-4">
                <li>{t("recordBills.warning.khata", { parties: pickedParties })}</li>
                <li>{t("recordBills.warning.payments", { amount: formatCurrency(pickedPaid) })}</li>
                <li>{t("recordBills.warning.supplier")}</li>
                <li>{t("recordBills.warning.stock")}</li>
                <li>{t("recordBills.warning.orders")}</li>
              </ul>
              <p className="font-semibold">{t("recordBills.warning.forever")}</p>
            </div>
          </div>
          <label className="flex items-start gap-2 text-sm text-text">
            <input type="checkbox" checked={understood} onChange={(e) => setUnderstood(e.target.checked)} className="mt-0.5 h-4 w-4 rounded border-border text-danger" />
            {t("recordBills.warning.understand", { count: selected.size })}
          </label>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" disabled={remove.isPending} onClick={closeConfirm}>
              {t("common.cancel")}
            </Button>
            <Button variant="danger" disabled={!understood || remove.isPending} onClick={() => remove.mutate()}>
              {remove.isPending ? <Loader2 size={16} className="me-1.5 animate-spin" /> : <Trash2 size={16} className="me-1.5" aria-hidden="true" />}
              {t("recordBills.delete", { count: selected.size })}
            </Button>
          </div>
        </div>
      </Dialog>

      <Dialog open={confirm === "convert"} onClose={() => (convert.isPending ? undefined : closeConfirm())} title={t("recordBills.convertTitle", { count: pickedActive })}>
        <div className="space-y-4 text-sm text-text">
          <ul className="list-disc space-y-1.5 ps-4">
            <li>{t("recordBills.convertInfo.number")}</li>
            <li>{t("recordBills.convertInfo.gst")}</li>
            <li>{t("recordBills.convertInfo.khata")}</li>
          </ul>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" disabled={convert.isPending} onClick={closeConfirm}>
              {t("common.cancel")}
            </Button>
            <Button disabled={convert.isPending} onClick={() => convert.mutate()}>
              {convert.isPending ? <Loader2 size={16} className="me-1.5 animate-spin" /> : <FileCheck2 size={16} className="me-1.5" aria-hidden="true" />}
              {t("recordBills.convert", { count: pickedActive })}
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
