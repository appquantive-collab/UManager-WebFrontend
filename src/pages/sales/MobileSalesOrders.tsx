import { SearchToolbar } from "../../components/page/SearchToolbar";
import { useMemo, useState } from "react";
import { usePaged } from "../../components/ui/Paged";
import { useQuery } from "@tanstack/react-query";
import clsx from "clsx";
import { FileText, Receipt, Sparkles } from "lucide-react";
import { useTranslation } from "react-i18next";
import { SearchInput } from "../../components/ui/SearchInput";
import { SalesGuide } from "../../components/sales/SalesGuide";
import { InvoiceCard } from "../../components/orders/InvoiceCard";
import { formatCurrency, formatMoney } from "../../lib/format";
import { listOrders, type Order } from "../../lib/orders-api";
import { isArchived, isCancelled, listInvoices, type Invoice } from "../../lib/invoices-api";
import { OrderDetailModal } from "../../components/orders/OrderDetailModal";
import { OrderCard } from "../../components/orders/OrderCard";
import { InvoiceDetailModal } from "../../components/orders/InvoiceDetailModal";
import { initialParam } from "../../lib/url-params";
import { ListControls } from "../../components/page/ListControls";
import { defaultCustomRange, type CustomRange } from "../../components/page/CustomDateRange";
import { compareTransactions, inListPeriod, type ListDateRange, type TransactionSort } from "../../lib/list-controls";

type FilterKey = "all" | "pending" | "delivered" | "cancelled";
const orderMoney = (value: number) => Number.isInteger(value) ? formatCurrency(value) : formatMoney(value);

type InvoiceFilter = "all" | "unpaid" | "partial" | "paid" | "cancelled";

export function MobileSalesOrders({
  onNewOrder,
  onNewSale,
}: {
  onNewOrder?: () => void;
  onNewSale?: () => void;
}) {
  const { t } = useTranslation();
  const [tab, setTab] = useState(() => (initialParam("tab") === "orders" ? "orders" : "invoices"));

  const salesTabs = [
    { key: "invoices", label: t("sales.mobileSalesOrders.tabs.invoices"), icon: FileText },
    { key: "orders", label: t("sales.mobileSalesOrders.tabs.orders"), icon: Receipt },
  ];

  function customerName(entity: { customerId: { name: string } | string }): string {
    return typeof entity.customerId === "string" ? t("sales.mobileSalesOrders.unknownCustomer") : entity.customerId?.name || t("sales.mobileSalesOrders.unknownCustomer");
  }

  const [filter, setFilter] = useState<FilterKey>("all");
  const [invoiceFilter, setInvoiceFilter] = useState<InvoiceFilter>("all");
  const [search, setSearch] = useState(() => initialParam("q"));
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);
  const [showArchived, setShowArchived] = useState(false);
  const [range, setRange] = useState<ListDateRange>("all");
  const [custom, setCustom] = useState<CustomRange>(() => defaultCustomRange());
  const [sort, setSort] = useState<TransactionSort>("newest");

  const ordersQuery = useQuery({ queryKey: ["orders"], queryFn: () => listOrders() });
  const orders = ordersQuery.data ?? [];

  const invoicesQuery = useQuery({ queryKey: ["invoices"], queryFn: listInvoices, enabled: tab === "invoices" });
  const invoices = invoicesQuery.data ?? [];

  const filters = useMemo(() => {
    const pending = orders.filter((o) => o.status === "pending" || o.status === "confirmed").length;
    const delivered = orders.filter((o) => o.status === "delivered").length;
    const cancelled = orders.filter((o) => o.status === "cancelled").length;
    return [
      { key: "all" as const, label: t("sales.mobileSalesOrders.filterAllOrders"), count: orders.length },
      { key: "pending" as const, label: t("sales.mobileSalesOrders.filterPending"), count: pending },
      { key: "delivered" as const, label: t("sales.mobileSalesOrders.filterBilled"), count: delivered },
      { key: "cancelled" as const, label: t("sales.mobileSalesOrders.filterCancelled"), count: cancelled },
    ];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orders, t]);

  const filteredOrders = orders.filter((o) => {
    const matchesFilter =
      filter === "all" ||
      (filter === "pending" && (o.status === "pending" || o.status === "confirmed")) ||
      (filter === "delivered" && o.status === "delivered") ||
      (filter === "cancelled" && o.status === "cancelled");
    const query = search.trim().toLowerCase();
    const phone = typeof o.customerId === "string" ? "" : o.customerId.phone ?? "";
    const matchesSearch = !query || [customerName(o), phone, o._id, o.notes ?? "", ...o.items.map(item => item.productName)].join(" ").toLowerCase().includes(query);
    return matchesFilter && matchesSearch && inListPeriod(o.createdAt, range, custom);
  }).sort((a, b) => compareTransactions(sort, { date: a.createdAt, amount: a.totalAmount }, { date: b.createdAt, amount: b.totalAmount }));

  const matchingInvoices = invoices.filter((inv) => {
    if (isArchived(inv) !== showArchived) return false;
    if (!inListPeriod(inv.createdAt, range, custom)) return false;
    const query = search.trim().toLowerCase();
    const phone = typeof inv.customerId === "string" ? "" : inv.customerId?.phone ?? "";
    return !query || [customerName(inv), phone, inv.invoiceNumber, ...inv.items.map(item => item.productName)].join(" ").toLowerCase().includes(query);
  }).sort((a, b) => compareTransactions(sort, { date: a.createdAt, amount: a.totalAmount }, { date: b.createdAt, amount: b.totalAmount }));
  const filteredInvoices = matchingInvoices.filter(inv => invoiceFilter === "all" || (invoiceFilter === "cancelled" ? isCancelled(inv) : !isCancelled(inv) && inv.paymentStatus === invoiceFilter));
  const invoiceTotals = matchingInvoices.filter(inv => !isCancelled(inv)).reduce((sum, inv) => ({ total: sum.total + inv.totalAmount, paid: sum.paid + inv.amountPaid, due: sum.due + Math.max(0, inv.totalAmount - inv.amountPaid) }), { total: 0, paid: 0, due: 0 });
  const invoiceFilters = (["all", "unpaid", "partial", "paid", "cancelled"] as const).map(key => ({ key, label: key === "all" ? t("sales.invoiceUi.all") : key === "cancelled" ? t("bill.cancelled") : t(`sales.mobileSalesOrders.paymentStatusLabel.${key}`), count: matchingInvoices.filter(inv => key === "all" || (key === "cancelled" ? isCancelled(inv) : !isCancelled(inv) && inv.paymentStatus === key)).length }));

  const grossValue = orders.reduce((sum, o) => sum + o.totalAmount, 0);
  const avgTicket = orders.length > 0 ? grossValue / orders.length : 0;

  const controlKey = `${range}|${custom.from}|${custom.to}|${sort}`;
  const ordersPaged = usePaged(filteredOrders, { resetKey: `${tab}|${filter}|${search}|${controlKey}` });
  const invoicesPaged = usePaged(filteredInvoices, { resetKey: `${tab}|${invoiceFilter}|${search}|${showArchived}|${controlKey}` });
  return (
    <div className="space-y-3">
      <SalesGuide onNewOrder={() => onNewOrder?.()} onNewSale={() => onNewSale?.()} />

      <div className="rounded-xl border border-border bg-surface-muted p-1">
        <div className="grid grid-cols-2 gap-1">
          {salesTabs.map((tabItem) => (
            <button
              key={tabItem.key}
              type="button"
              onClick={() => setTab(tabItem.key)}
              aria-pressed={tab === tabItem.key}
              className={clsx(
                "flex items-center justify-center gap-1.5 rounded-lg py-2.5 font-label text-sm font-bold tracking-wide outline-none transition-all focus-visible:ring-2 focus-visible:ring-primary/40",
                tab === tabItem.key ? "bg-primary text-on-primary shadow-elevation-1" : "text-text-muted hover:text-text"
              )}
            >
              <tabItem.icon size={16} aria-hidden="true" />
              {tabItem.label}
            </button>
          ))}
        </div>
      </div>

      {tab === "orders" && (
        <>
          <div className="rounded-xl border border-border bg-surface p-3 shadow-elevation-1">
            <div className="mb-2 flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-primary" />
              <span className="font-label text-xs font-semibold uppercase tracking-wider text-primary">
                {t("sales.mobileSalesOrders.orderSummary")}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-1.5 text-center">
              <div className="rounded-lg border border-border bg-surface-muted p-2">
                <span className="block font-label text-xs text-text-muted">{t("sales.mobileSalesOrders.grossValue")}</span>
                <span className="mt-0.5 block font-label text-xs font-bold text-primary">
                  {orderMoney(grossValue)}
                </span>
              </div>
              <div className="rounded-lg border border-border bg-surface-muted p-2">
                <span className="block font-label text-xs text-text-muted">{t("sales.mobileSalesOrders.orders")}</span>
                <span className="mt-0.5 block font-label text-[0.8125rem] font-bold text-text">{orders.length}</span>
              </div>
              <div className="rounded-lg border border-border bg-surface-muted p-2">
                <span className="block font-label text-xs text-text-muted">{t("sales.mobileSalesOrders.avgTicket")}</span>
                <span className="mt-0.5 block truncate font-label text-[0.8125rem] font-bold text-text">
                  {orderMoney(avgTicket)}
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onNewOrder}
            className="flex h-11 w-full items-center justify-center gap-1.5 rounded-xl border border-primary/30 bg-primary-container/40 text-primary outline-none transition-colors hover:border-primary active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-primary/40"
          >
            <Sparkles size={16} />
            <span className="font-label text-[0.75rem] font-bold uppercase tracking-wide">{t("sales.mobileSalesOrders.newOrderTypeOrPaste")}</span>
          </button>

          <SearchToolbar>
<SearchInput
              placeholder={t("sales.mobileSalesOrders.searchByCustomer")}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          <ListControls range={range} onRange={setRange} custom={custom} onCustom={setCustom} sort={sort} onSort={value => setSort(value as TransactionSort)} />




          <div className="scrollbar-hide flex items-center gap-2 overflow-x-auto pb-1">
            {filters.map((f) => (
              <button
                key={f.key}
                type="button"
                onClick={() => setFilter(f.key)}
                aria-pressed={filter === f.key}
                className={clsx(
                  "flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 font-label text-xs font-semibold outline-none transition-all focus-visible:ring-2 focus-visible:ring-primary/40",
                  filter === f.key
                    ? "bg-primary text-on-primary shadow-elevation-1"
                    : "border border-border bg-surface text-text-muted hover:text-text"
                )}
              >
                <span>{f.label}</span>
                <span
                  className={clsx(
                    "rounded-full px-1.5 py-px text-xs",
                    filter === f.key ? "bg-on-primary/20" : "text-text-muted"
                  )}
                >
                  {f.count}
                </span>
              </button>
            ))}
          </div>
</SearchToolbar>

          {ordersQuery.isLoading ? (
            <p className="py-8 text-center text-sm text-text-muted">{t("sales.mobileSalesOrders.loadingOrders")}</p>
          ) : filteredOrders.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-border bg-surface py-12 text-center shadow-card">
              <Receipt size={22} className="text-text-muted" strokeWidth={1.5} />
              <p className="mt-2 text-sm font-medium text-text">{t("sales.mobileSalesOrders.noOrdersFoundTitle")}</p>
              <p className="mt-0.5 text-xs text-text-muted">{t("sales.mobileSalesOrders.noOrdersFoundDescription")}</p>
            </div>
          ) : (
            <div className="space-y-3">
              {ordersPaged.visible.map((order) => (
                <OrderCard
                  key={order._id}
                  order={order}
                  invoiceNumber={invoices.find(invoice => !isCancelled(invoice) && invoice.orderIds.includes(order._id))?.invoiceNumber}
                  onClick={() => setSelectedOrder(order)}
                />
              ))}
              {ordersPaged.footer}
            </div>
          )}

          <button
            type="button"
            onClick={onNewSale}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 font-headline text-[0.9375rem] font-bold text-on-primary shadow-elevation-1 outline-none transition-all active:scale-[0.98] hover:bg-primary-hover focus-visible:ring-2 focus-visible:ring-primary/40"
          >
            <Receipt size={18} />
            {t("sales.mobileSalesOrders.newSale")}
          </button>
        </>
      )}

      {tab === "invoices" && (
        <section className="space-y-3" aria-label={t("sales.mobileSalesOrders.tabs.invoices")}>
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-bold tracking-tight text-text">{t("sales.mobileSalesOrders.tabs.invoices")} <span className="ml-1 text-sm font-medium text-text-muted">{matchingInvoices.length}</span></h2>
            <button type="button" onClick={onNewSale} className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-primary px-3.5 text-sm font-semibold text-white outline-none hover:bg-primary-hover focus-visible:ring-2 focus-visible:ring-primary/40"><FileText size={16} aria-hidden="true" />{t("sales.invoiceUi.new")}</button>
          </div>
          <div className="grid grid-cols-3 gap-2 rounded-2xl border border-border bg-surface p-3 shadow-card">
            {[{ label: t("sales.invoiceUi.invoiced"), value: invoiceTotals.total, color: "text-text" }, { label: t("sales.invoiceUi.received"), value: invoiceTotals.paid, color: "text-success" }, { label: t("sales.invoiceUi.outstanding"), value: invoiceTotals.due, color: "text-primary" }].map(metric => <div key={metric.label} className="min-w-0 px-1"><p className="truncate text-[0.6875rem] font-medium text-text-muted">{metric.label}</p><p className={"mt-1 truncate text-base font-bold tabular-nums " + metric.color} title={orderMoney(metric.value)}>{orderMoney(metric.value)}</p></div>)}
          </div>
          <SearchToolbar>
<SearchInput
            placeholder={t("sales.mobileSalesOrders.searchByCustomerOrInvoice")}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <ListControls range={range} onRange={setRange} custom={custom} onCustom={setCustom} sort={sort} onSort={value => setSort(value as TransactionSort)} />

          <div className="scrollbar-hide flex gap-2 overflow-x-auto pb-1" role="group" aria-label={t("common.status")}>
            {invoiceFilters.map(option => <button key={option.key} type="button" onClick={() => setInvoiceFilter(option.key)} aria-pressed={invoiceFilter === option.key} className={clsx("inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-full border px-3 text-xs font-semibold outline-none focus-visible:ring-2 focus-visible:ring-primary/40", invoiceFilter === option.key ? "border-primary bg-primary text-white" : "border-border bg-surface text-text-subtle hover:border-primary/30")}><span>{option.label}</span><span className={clsx("rounded-full px-1.5 py-px text-[0.625rem]", invoiceFilter === option.key ? "bg-white/20" : "bg-surface-muted")}>{option.count}</span></button>)}
          </div>
</SearchToolbar>


          {invoicesQuery.isLoading ? (
            <p className="py-8 text-center text-sm text-text-muted">{t("sales.mobileSalesOrders.loadingInvoices")}</p>
          ) : filteredInvoices.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-border bg-surface py-12 text-center shadow-card">
              <FileText size={22} className="text-text-muted" strokeWidth={1.5} />
              <p className="mt-2 text-sm font-medium text-text">{t("sales.mobileSalesOrders.noInvoicesFoundTitle")}</p>
              <p className="mt-0.5 text-xs text-text-muted">{t("sales.mobileSalesOrders.noInvoicesFoundDescription")}</p>
            </div>
          ) : (
            <div className="space-y-3">
              {invoicesPaged.visible.map((invoice) => <InvoiceCard key={invoice._id} invoice={invoice} onClick={() => setSelectedInvoice(invoice)} />)}
              {invoicesPaged.footer}
            </div>
          )}
          {/* Archived bills sit apart; this switches the list between the two. */}
          {invoices.some(isArchived) || showArchived ? (
            <button
              type="button"
              onClick={() => setShowArchived((v) => !v)}
              className="mx-auto mt-3 block rounded-full px-4 py-2 text-sm font-semibold text-primary outline-none hover:bg-surface-muted focus-visible:ring-2 focus-visible:ring-primary/40"
            >
              {showArchived ? t("bill.backToBills") : t("bill.showArchived", { count: invoices.filter(isArchived).length })}
            </button>
          ) : null}
        </section>
      )}

      <OrderDetailModal order={selectedOrder} onClose={() => setSelectedOrder(null)} />
      <InvoiceDetailModal invoice={selectedInvoice} onClose={() => setSelectedInvoice(null)} />
    </div>
  );
}
