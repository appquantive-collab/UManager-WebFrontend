import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { ArrowDownLeft, ArrowLeft, ArrowUpRight, BookOpen, ChevronRight, Download, FilePlus2, MessageCircle, Pencil, Plus, RotateCcw, Search, Trash2, Users, Wallet } from "lucide-react";
import clsx from "clsx";
import { Button } from "../../components/ui/Button";
import { Dialog } from "../../components/ui/Dialog";
import { PhoneField } from "../../components/ui/PhoneField";
import { TextField } from "../../components/ui/TextField";
import { Field, inputClass } from "../../components/page/kit";
import { InvoiceDetailModal } from "../../components/orders/InvoiceDetailModal";
import { OrderDetailModal } from "../../components/orders/OrderDetailModal";
import { PurchaseDetailModal } from "../../components/purchases/PurchaseDetailModal";
import { NewPurchaseModal } from "../../components/purchases/NewPurchaseModal";
import { getInvoice, type Invoice } from "../../lib/invoices-api";
import { getOrder, type Order } from "../../lib/orders-api";
import { getPurchase, type Purchase } from "../../lib/purchases-api";
import { generatePayroll, recordPayrollPayment } from "../../lib/payroll-api";
import { useNewSaleModalStore } from "../../lib/new-sale-store";
import { useAuthStore } from "../../lib/auth-store";
import { formatMoney } from "../../lib/format";
import { exportTable, type ExportFormat } from "../../lib/table-export";
import { showError, showSuccess } from "../../lib/toast";
import { indianMobile, whatsappLink } from "../../lib/phone";
import { PartyReminderDialog } from "../notifications/PartyReminderDialog";
import { createKhata, deleteKhata, deleteKhataEntry, filterKhataRows, getKhata, khataToday, listKhata, saveKhataEntry, updateKhata, type KhataBook, type KhataEntryInput, type KhataKind, type KhataRow } from "../../lib/khata-api";

const kinds: KhataKind[] = ["customer", "supplier", "staff"];
const rowTypes = ["all", "invoice", "purchase", "salary", "payment", "return", "refund", "order", "manual"];
const methods: KhataEntryInput["method"][] = ["cash", "upi", "bank_transfer", "cheque", "other"];
const money = (n: number) => formatMoney(Math.abs(n));
const dateText = (date: string) => new Date(date).toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", year: "numeric" });

export function KhataPage() {
  const { t } = useTranslation();
  const [params, setParams] = useSearchParams();
  const role = useAuthStore(s => s.user?.role);
  const allowed = role === "SALESMAN" ? kinds.slice(0, 1) : kinds;
  const kind = allowed.find(k => k === params.get("tab")) ?? "customer";
  const id = params.get("id") ?? "";
  const [archived, setArchived] = useState(false);
  const [search, setSearch] = useState("");
  const [balanceFilter, setBalanceFilter] = useState("all");
  const [sort, setSort] = useState("recent");
  const [partyForm, setPartyForm] = useState<"new" | "edit" | null>(null);
  const [entry, setEntry] = useState<"gave" | "received" | KhataRow | null>(null);
  const [confirmAction, setConfirmAction] = useState<"account" | KhataRow | null>(null);
  const [salaryForm, setSalaryForm] = useState(false);
  const [salaryPayment, setSalaryPayment] = useState<KhataRow | null>(null);
  const [newPurchase, setNewPurchase] = useState(false);
  const [reminderOpen, setReminderOpen] = useState(false);
  const [invoice, setInvoice] = useState<Invoice | null>(null);
  const [purchase, setPurchase] = useState<Purchase | null>(null);
  const [order, setOrder] = useState<Order | null>(null);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [type, setType] = useState("all");
  const [historySearch, setHistorySearch] = useState("");
  const [limit, setLimit] = useState(50);
  const client = useQueryClient();
  const refresh = () => { for (const key of ["khata", "customers", "suppliers", "staff", "payroll", "dashboard-summary", "daybook"]) void client.invalidateQueries({ queryKey: [key] }); };
  const select = (nextKind: KhataKind, nextId = "") => {
    setParams({ tab: nextKind, ...(nextId ? { id: nextId } : {}) });
    setFrom(""); setTo(""); setType("all"); setHistorySearch(""); setLimit(50);
  };
  const accountsQuery = useQuery({ queryKey: ["khata", kind, archived], queryFn: () => listKhata(kind, archived), enabled: role !== "WAREHOUSE_STAFF" });
  const bookQuery = useQuery({ queryKey: ["khata", "book", kind, id], queryFn: () => getKhata(kind, id), enabled: !!id && role !== "WAREHOUSE_STAFF" });
  const book = bookQuery.data;
  const accounts = accountsQuery.data ?? [];
  const totals = accounts.reduce((sum, a) => ({ receive: sum.receive + Math.max(0, a.stats.balance), pay: sum.pay + Math.max(0, -a.stats.balance) }), { receive: 0, pay: 0 });
  const visible = accounts.filter(a => `${a.name} ${a.phone ?? ""}`.toLowerCase().includes(search.trim().toLowerCase()))
    .filter(a => balanceFilter === "all" || (balanceFilter === "receive" ? a.stats.balance > 0 : balanceFilter === "pay" ? a.stats.balance < 0 : a.stats.balance === 0))
    .sort((a, b) => sort === "name" ? a.name.localeCompare(b.name) : sort === "balance" ? Math.abs(b.stats.balance) - Math.abs(a.stats.balance) : (b.stats.lastActivity ?? b.createdAt).localeCompare(a.stats.lastActivity ?? a.createdAt));
  const filteredRows = useMemo(() => filterKhataRows(book?.rows ?? [], { from, to, type, search: historySearch }), [book, from, to, type, historySearch]);
  const datedRows = filterKhataRows(book?.rows ?? [], { from, to });
  const opening = from ? (book?.rows.filter(r => new Date(new Date(r.date).getTime() + 330 * 60_000).toISOString().slice(0, 10) < from).at(-1)?.balance ?? 0) : 0;
  const closing = datedRows.at(-1)?.balance ?? opening;
  // Money a customer paid beyond their dues, or paid to a supplier ahead, is an advance.
  const isAdvance = (n: number) => (kind === "customer" && n < 0) || (kind === "supplier" && n > 0);
  const balanceLabel = (n: number) => t(isAdvance(n) ? (kind === "customer" ? "khata.advanceHeld" : "khata.advanceGiven") : n > 0 ? "khata.toReceive" : n < 0 ? "khata.toPay" : "khata.settled");
  const balanceTone = (n: number) => (isAdvance(n) ? "text-info" : n > 0 ? "text-success" : n < 0 ? "text-danger" : "text-text-muted");
  const fail = (error: Error) => showError(error.message || t("khata.error"));
  const remove = useMutation({
    mutationFn: () => confirmAction === "account" ? deleteKhata(kind, id) : deleteKhataEntry(kind, id, (confirmAction as KhataRow).sourceId),
    onSuccess: () => { if (confirmAction === "account") select(kind); setConfirmAction(null); refresh(); showSuccess(t("khata.saved")); }, onError: fail,
  });
  const restore = useMutation({ mutationFn: () => updateKhata(kind, id, { restore: true }), onSuccess: () => { setArchived(false); refresh(); }, onError: fail });
  const paySalary = useMutation({ mutationFn: () => recordPayrollPayment(salaryPayment!.sourceId), onSuccess: () => { setSalaryPayment(null); refresh(); showSuccess(t("khata.saved")); }, onError: fail });
  const openSource = useMutation({ mutationFn: async (row: KhataRow) => {
    if (row.source === "invoice") setInvoice(await getInvoice(row.sourceId));
    else if (row.source === "purchase") setPurchase(await getPurchase(row.sourceId));
    else if (row.source === "order") setOrder(await getOrder(row.sourceId));
  }, onError: fail });
  const exportBook = (format: ExportFormat) => {
    if (!book) return;
    exportTable(format, { name: `khata-${kind}-${book.party._id}`, title: `${book.party.name} · ${t("khata.title")}`,
      subtitle: [t(`khata.${kind}`), `${from || t("khata.beginning")} — ${to || t("khata.today")}`, `${t("khata.opening")}: ${money(opening)} ${balanceLabel(opening)}`, `${t("khata.closing")}: ${money(closing)} ${balanceLabel(closing)}`, t("khata.balanceHint")] },
    [[t("khata.date"), t("khata.transaction"), t("khata.reference"), t("khata.note"), t("khata.method"), t("khata.debit"), t("khata.credit"), t("khata.running"), t("khata.status")],
      ...filteredRows.map(r => [dateText(r.date), r.purpose === "adjustment" ? t("khata.adjustment") : t(`khata.types.${r.type}`), r.reference, r.note ?? "", r.method ? t(`khata.methods.${r.method}`, { defaultValue: r.method }) : "", r.debit, r.credit, r.balance, r.status ? t(`khata.statuses.${r.status}`, { defaultValue: r.status }) : ""])]);
  };
  if (role === "WAREHOUSE_STAFF") return <p className="p-8 text-text-muted">{t("khata.noAccess")}</p>;
  return <div className="space-y-5">
    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2">
      <div className="flex min-w-0 items-center gap-2 text-primary">
        <BookOpen size={20} className="shrink-0" aria-hidden="true" />
        <h1 className="min-w-0 text-lg font-bold leading-6 sm:text-xl">{t("khata.title")}</h1>
      </div>
      <Button className="shrink-0 gap-1.5 whitespace-nowrap px-3 sm:px-4" onClick={() => setPartyForm("new")}>
        <Plus size={17} className="shrink-0" aria-hidden="true" />
        {t("khata.addAccount")}
      </Button>
      <p className="col-span-2 max-w-2xl text-[13px] leading-5 text-text-muted sm:text-sm">{t("khata.subtitle")}</p>
    </div>
    <div className="flex gap-1 rounded-2xl border border-border bg-surface-muted p-1" role="tablist" aria-label={t("khata.title")}>
      {allowed.map(k => <button key={k} id={`khata-tab-${k}`} type="button" role="tab" aria-selected={kind === k} aria-controls="khata-panel" onClick={() => { select(k); setSearch(""); setBalanceFilter("all"); }} className={clsx("min-h-11 flex-1 rounded-xl px-3 text-sm font-semibold transition-colors focus-visible:outline-primary", kind === k ? "bg-surface text-primary shadow-sm" : "text-text-muted hover:bg-surface/70")}>{t(`khata.${k}`)}</button>)}
    </div>
    <div className="grid grid-cols-3 gap-2 sm:gap-4">
      <Metric icon={<Users size={17} />} label={t("khata.accounts")} value={String(accounts.length)} />
      <Metric icon={<ArrowDownLeft size={17} />} label={t("khata.toReceive")} value={money(totals.receive)} tone="text-success" />
      <Metric icon={<ArrowUpRight size={17} />} label={t("khata.toPay")} value={money(totals.pay)} tone="text-danger" />
    </div>
    <div id="khata-panel" role="tabpanel" aria-labelledby={`khata-tab-${kind}`} className="grid items-start gap-5 lg:grid-cols-[minmax(270px,340px)_minmax(0,1fr)]">
      <section className={clsx("overflow-hidden rounded-2xl border border-border bg-surface", id && "hidden lg:block")}>
        <div className="space-y-3 border-b border-border p-4">
          <label className="flex items-center gap-2 rounded-xl bg-surface-muted px-3"><Search size={17} className="text-text-muted" /><input aria-label={t("khata.search")} placeholder={t("khata.search")} value={search} onChange={e => setSearch(e.target.value)} className="min-h-11 w-full min-w-0 bg-transparent text-sm outline-none" /></label>
          <div className="flex gap-2"><select aria-label={t("khata.filter")} value={balanceFilter} onChange={e => setBalanceFilter(e.target.value)} className={clsx(inputClass, "min-w-0 flex-1")}>
            {["all", "receive", "pay", "settled"].map(f => <option key={f} value={f}>{t(`khata.filters.${f}`)}</option>)}
          </select><select aria-label={t("khata.sort")} className={clsx(inputClass, "min-w-0 flex-1")} value={sort} onChange={e => setSort(e.target.value)}>{["recent", "balance", "name"].map(s => <option key={s} value={s}>{t(`khata.sorts.${s}`)}</option>)}</select></div>
          <label className="flex items-center gap-2 text-xs text-text-muted"><input type="checkbox" checked={archived} onChange={e => { setArchived(e.target.checked); select(kind); }} />{t("khata.showDeleted")}</label>
        </div>
        {accountsQuery.isPending ? <p className="p-6 text-sm text-text-muted">{t("khata.loading")}</p> : accountsQuery.isError ? <ErrorBox onRetry={() => void accountsQuery.refetch()} /> : visible.length === 0 ? <p className="p-8 text-center text-sm text-text-muted">{t(accounts.length ? "khata.noResults" : "khata.noAccounts")}</p> : <div className="max-h-[70vh] overflow-y-auto divide-y divide-border">{visible.map(a => <button key={a._id} type="button" onClick={() => select(kind, a._id)} className={clsx("flex w-full items-center gap-3 p-4 text-start transition-colors hover:bg-surface-muted focus-visible:outline-primary", id === a._id && "bg-primary/5")}>
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-bold text-primary">{a.name.slice(0, 2).toUpperCase()}</span>
          <span className="min-w-0 flex-1"><span className="block truncate text-sm font-bold">{a.name}</span><span className="block truncate text-xs text-text-muted">{a.phone || (a.stats.lastActivity ? dateText(a.stats.lastActivity) : t("khata.noEntries"))}</span></span>
          <span className="shrink-0 text-end"><span className={clsx("block text-sm font-bold tabular-nums", balanceTone(a.stats.balance))}>{money(a.stats.balance)}</span><span className="block text-[11px] text-text-muted">{balanceLabel(a.stats.balance)}</span></span><ChevronRight size={14} className="shrink-0 text-text-muted" />
        </button>)}</div>}
      </section>
      <section className={clsx("min-w-0 space-y-4", !id && "hidden lg:block")}>
        {!id ? <div className="flex min-h-96 flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-border bg-surface p-8 text-center"><BookOpen size={40} className="text-primary/40" /><h2 className="font-bold">{t("khata.selectAccount")}</h2><p className="max-w-xs text-sm text-text-muted">{t("khata.selectHint")}</p></div> : bookQuery.isPending ? <p className="p-8 text-text-muted">{t("khata.loading")}</p> : bookQuery.isError ? <ErrorBox onRetry={() => void bookQuery.refetch()} /> : book ? <>
          <div className="rounded-2xl border border-border bg-surface p-4 sm:p-5">
            <div className="flex items-start gap-3"><button type="button" aria-label={t("khata.back")} onClick={() => select(kind)} className="rounded-lg p-2 text-text-muted hover:bg-surface-muted lg:hidden"><ArrowLeft size={20} /></button><div className="min-w-0 flex-1"><h2 className="truncate text-xl font-bold">{book.party.name}</h2>{book.party.phone && <a href={`tel:${book.party.phone}`} className="text-sm text-primary">{book.party.phone}</a>}<p className="mt-1 text-xs text-text-muted">{t("khata.memberSince", { date: dateText(book.party.createdAt) })}</p></div>
              {book.party.archivedAt ? <Button variant="secondary" isLoading={restore.isPending} onClick={() => restore.mutate()}><RotateCcw size={15} />{t("khata.restore")}</Button> : <><button aria-label={t("khata.editAccount")} type="button" onClick={() => setPartyForm("edit")} className="rounded-lg p-2 text-text-muted hover:bg-surface-muted"><Pencil size={17} /></button><button aria-label={t("khata.deleteAccount")} type="button" onClick={() => setConfirmAction("account")} className="rounded-lg p-2 text-danger hover:bg-danger/5"><Trash2 size={17} /></button></>}
            </div>
            {book.party.archivedAt && <p className="mt-3 rounded-lg bg-warning/10 p-3 text-sm">{t("khata.deletedHint")}</p>}
            <div className="mt-5 flex flex-wrap items-end justify-between gap-4 border-t border-border pt-4"><div><p className="text-xs font-medium text-text-muted">{t("khata.currentBalance")}</p><p className={clsx("mt-1 text-3xl font-bold tabular-nums", book.stats.balance === 0 ? "text-success" : balanceTone(book.stats.balance))}>{money(book.stats.balance)}</p><p className="mt-1 text-sm font-semibold">{balanceLabel(book.stats.balance)}</p></div><div className="text-end text-xs text-text-muted"><p>{t("khata.received")}: <strong className="text-text">{money(book.stats.moneyIn)}</strong></p><p className="mt-2">{t("khata.given")}: <strong className="text-text">{money(book.stats.moneyOut)}</strong></p><p className="mt-2">{t("khata.allTime")}</p></div></div>
            {!book.party.archivedAt && (kind === "customer" ? <Button className="mt-4 w-full" onClick={() => setEntry("received")}><ArrowDownLeft size={17} />{t("khata.youReceived")}</Button> : kind === "supplier" ? <Button className="mt-4 w-full" onClick={() => setEntry("gave")}><ArrowUpRight size={17} />{t("khata.youGave")}</Button> : <div className="mt-4 grid grid-cols-2 gap-2"><Button variant="secondary" onClick={() => setEntry("gave")}><ArrowUpRight size={17} />{t("khata.youGave")}</Button><Button onClick={() => setEntry("received")}><ArrowDownLeft size={17} />{t("khata.youReceived")}</Button></div>)}
            {kind !== "staff" && !book.party.archivedAt && book.stats.balance !== 0 && <Button variant="ghost" className="mt-2 w-full" onClick={() => setReminderOpen(true)}>{t("notificationCenter.sendReminder")}</Button>}
            {book.stats.balance > 0 && book.party.phone && indianMobile(book.party.phone) && <a className="mt-3 flex min-h-10 items-center justify-center gap-2 rounded-xl text-sm font-semibold text-success hover:bg-success/5" href={whatsappLink(indianMobile(book.party.phone)!, t("khata.reminderText", { name: book.party.name, amount: money(book.stats.balance) }))} target="_blank" rel="noreferrer"><MessageCircle size={16} />{t("khata.remind")}</a>}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Metric icon={<FilePlus2 size={16} />} label={t(`khata.${kind === "customer" ? "invoiced" : kind === "supplier" ? "purchased" : "salaryGenerated"}`)} value={money(kind === "customer" ? book.stats.invoiceTotal : kind === "supplier" ? book.stats.purchaseTotal : book.stats.salaryTotal)} detail={t("khata.documents", { count: kind === "customer" ? book.stats.invoiceCount : kind === "supplier" ? book.stats.purchaseCount : book.stats.salaryCount })} />
            <Metric icon={<Wallet size={16} />} label={t(kind === "staff" ? "khata.salaryPayments" : kind === "customer" ? "khata.returned" : "khata.given")} value={kind === "staff" ? String(book.stats.salaryPaidCount) : money(kind === "customer" ? book.stats.returnTotal : book.stats.moneyOut)} detail={kind === "staff" ? `${t("khata.deductions")}: ${money(book.stats.salaryDeductions)}` : t("khata.allTime")} />
          </div>
          {!book.party.archivedAt && <Button variant="secondary" className="w-full" onClick={() => kind === "customer" ? useNewSaleModalStore.getState().openModal(id) : kind === "supplier" ? setNewPurchase(true) : setSalaryForm(true)}><FilePlus2 size={17} />{t(`khata.${kind === "customer" ? "newInvoice" : kind === "supplier" ? "newPurchase" : "generateSalary"}`)}</Button>}
          <div className="overflow-hidden rounded-2xl border border-border bg-surface">
            <div className="space-y-3 border-b border-border p-4"><div className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-bold">{t("khata.history")} <span className="text-xs font-normal text-text-muted">({filteredRows.length})</span></h3><div className="flex gap-1">{(["pdf", "excel", "csv"] as ExportFormat[]).map(f => <button key={f} type="button" onClick={() => exportBook(f)} className="flex min-h-9 items-center gap-1 rounded-lg px-2 text-xs font-semibold text-primary hover:bg-primary/5" aria-label={`${t("khata.export")} ${f.toUpperCase()}`}><Download size={13} />{f.toUpperCase()}</button>)}</div></div>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3"><TextField id="khata-from" label={t("khata.from")} type="date" value={from} max={to || undefined} onChange={e => { setFrom(e.target.value); setLimit(50); }} /><TextField id="khata-to" label={t("khata.to")} type="date" value={to} min={from || undefined} onChange={e => { setTo(e.target.value); setLimit(50); }} /><Field label={t("khata.transaction")}><select value={type} onChange={e => { setType(e.target.value); setLimit(50); }} className={inputClass}>{rowTypes.filter(r => ["all", "payment", "manual"].includes(r) || (kind === "customer" ? ["invoice", "return", "refund", "order"].includes(r) : kind === "supplier" ? r === "purchase" : r === "salary")).map(r => <option key={r} value={r}>{t(`khata.types.${r}`)}</option>)}</select></Field></div>
              <input aria-label={t("khata.searchHistory")} className={inputClass} placeholder={t("khata.searchHistory")} value={historySearch} onChange={e => { setHistorySearch(e.target.value); setLimit(50); }} />
              <p className="text-[11px] text-text-muted">{t("khata.balanceHint")}</p>
              {(from || to) && <div className="flex flex-wrap justify-between gap-2 rounded-lg bg-surface-muted p-2 text-xs"><span>{t("khata.opening")}: <b>{money(opening)}</b> {balanceLabel(opening)}</span><span>{t("khata.closing")}: <b>{money(closing)}</b> {balanceLabel(closing)}</span></div>}
            </div>
            {filteredRows.length === 0 ? <p className="p-10 text-center text-sm text-text-muted">{t(book.rows.length ? "khata.noResults" : "khata.noEntries")}</p> : <div className="divide-y divide-border">{filteredRows.slice().reverse().slice(0, limit).map(r => <div key={r.id} className="p-4">
              <div className="flex justify-between gap-3"><div className="min-w-0"><span className="text-sm font-bold">{t(`khata.types.${r.type}`)}</span>{r.status && <span className={clsx("ms-2 inline-block rounded px-1.5 py-0.5 text-[10px] font-semibold", r.status === "paid" ? "bg-success/10 text-success" : r.status === "cancelled" ? "bg-danger/10 text-danger" : "bg-surface-muted text-text-muted")}>{t(`khata.statuses.${r.status}`, { defaultValue: r.status })}</span>}<p className="mt-1 text-xs text-text-muted">{dateText(r.date)}{r.reference && ` · ${r.reference}`}{r.method && ` · ${t(`khata.methods.${r.method}`, { defaultValue: r.method })}`}</p></div><div className="shrink-0 text-end"><p className={clsx("text-sm font-bold tabular-nums", r.debit ? "text-success" : r.credit ? "text-danger" : "text-text-muted")}>{r.debit ? `+ ${money(r.debit)}` : r.credit ? `− ${money(r.credit)}` : "—"}</p><p className="mt-1 text-[11px] text-text-muted">{t("khata.running")}: {money(r.balance)} · {balanceLabel(r.balance)}</p></div></div>
              {r.note && <p className="mt-2 whitespace-pre-wrap break-words text-xs text-text-muted">{r.note}</p>}
              {r.purpose === "adjustment" && <p className="mt-1 text-xs font-medium text-primary">{t("khata.adjustment")}</p>}
              {r.salary && <div className="mt-2 space-y-1 text-xs text-text-muted"><p>{t("khata.gross")}: {money(r.salary.gross)} · {t("khata.deductions")}: {money(r.salary.deductions)}</p><p>{t("khata.attendance")}: {r.salary.present} {t("khata.present")} · {r.salary.halfDays} {t("khata.halfDays")} · {r.salary.absent} {t("khata.absent")} · {r.salary.leave} {t("khata.leave")}</p></div>}
              <div className="mt-2 flex flex-wrap items-center gap-3">{["invoice", "purchase", "order"].includes(r.source) && <button type="button" disabled={openSource.isPending} onClick={() => openSource.mutate(r)} className="min-h-8 text-xs font-semibold text-primary">{t("khata.viewDocument")}{r.due && !book.party.archivedAt ? ` · ${t("khata.recordPayment")}` : ""}</button>}
                {r.type === "salary" && (r.due ?? 0) > 0 && !book.party.archivedAt && <button type="button" onClick={() => setSalaryPayment(r)} className="min-h-8 text-xs font-semibold text-primary">{t("khata.paySalary")} · {money(r.due!)}</button>}
                {r.type === "manual" && !book.party.archivedAt && <><button type="button" onClick={() => setEntry(r)} className="flex min-h-8 items-center gap-1 text-xs text-primary"><Pencil size={12} />{t("khata.edit")}</button><button type="button" onClick={() => setConfirmAction(r)} className="flex min-h-8 items-center gap-1 text-xs text-danger"><Trash2 size={12} />{t("khata.delete")}</button></>}
              </div>
            </div>)}</div>}
            {filteredRows.length > limit && <Button variant="ghost" className="w-full" onClick={() => setLimit(n => n + 50)}>{t("khata.loadMore")}</Button>}
          </div>
        </> : null}
      </section>
    </div>
    {reminderOpen && kind !== "staff" && <PartyReminderDialog key={`${kind}-${id}`} kind={kind} id={id} onClose={() => setReminderOpen(false)} />}
    {partyForm && <PartyForm key={`${partyForm}-${kind}-${id}`} kind={kind} book={partyForm === "edit" ? book : undefined} onClose={() => setPartyForm(null)} onSaved={newId => { setPartyForm(null); setArchived(false); select(kind, newId); refresh(); }} />}
    {entry && book && <EntryForm kind={kind} book={book} entry={entry} onClose={() => setEntry(null)} onSaved={() => { setEntry(null); refresh(); }} />}
    {salaryForm && book && <SalaryForm book={book} onClose={() => setSalaryForm(false)} onSaved={() => { setSalaryForm(false); refresh(); }} />}
    <Dialog open={!!confirmAction} onClose={() => { if (!remove.isPending) setConfirmAction(null); }} title={t(confirmAction === "account" ? "khata.deleteAccount" : "khata.deleteEntry")}><p className="mb-5 text-sm text-text-muted">{t(confirmAction === "account" ? "khata.deleteAccountHint" : "khata.deleteEntryHint")}</p><Button variant="danger" isLoading={remove.isPending} onClick={() => remove.mutate()}>{t("khata.delete")}</Button></Dialog>
    <Dialog open={!!salaryPayment} onClose={() => { if (!paySalary.isPending) setSalaryPayment(null); }} title={t("khata.paySalary")}><p className="mb-5 text-sm">{book?.party.name} · {salaryPayment?.reference} · {money(salaryPayment?.due ?? 0)}</p><Button isLoading={paySalary.isPending} onClick={() => paySalary.mutate()}>{t("khata.confirmPayment")}</Button></Dialog>
    <InvoiceDetailModal invoice={invoice} onClose={() => { setInvoice(null); refresh(); }} />
    <PurchaseDetailModal purchase={purchase} onClose={() => { setPurchase(null); refresh(); }} />
    <OrderDetailModal order={order} onClose={() => { setOrder(null); refresh(); }} />
    <NewPurchaseModal open={newPurchase} presetSupplierId={id} onClose={() => { setNewPurchase(false); refresh(); }} />
  </div>;
}

function Metric({ icon, label, value, detail, tone = "text-text" }: { icon: React.ReactNode; label: string; value: string; detail?: string; tone?: string }) {
  return <div className="min-w-0 rounded-2xl border border-border bg-surface p-3 sm:p-4"><div className="mb-2 flex items-center gap-1.5 text-xs text-text-muted"><span className="hidden sm:inline">{icon}</span>{label}</div><p className={clsx("break-words text-base font-bold tabular-nums sm:text-xl", tone)}>{value}</p>{detail && <p className="mt-1 text-[11px] text-text-muted">{detail}</p>}</div>;
}
function ErrorBox({ onRetry }: { onRetry: () => void }) {
  const { t } = useTranslation();
  return <div role="alert" className="p-6 text-sm text-danger"><p>{t("khata.error")}</p><Button variant="ghost" onClick={onRetry}>{t("khata.retry")}</Button></div>;
}

function PartyForm({ kind, book, onClose, onSaved }: { kind: KhataKind; book?: KhataBook; onClose: () => void; onSaved: (id: string) => void }) {
  const { t } = useTranslation();
  const [name, setName] = useState(book?.party.name ?? "");
  const [phone, setPhone] = useState(book?.party.phone ?? "");
  const [email, setEmail] = useState(book?.party.email ?? "");
  const [payType, setPayType] = useState<"salary" | "daily_wage">("salary");
  const [rate, setRate] = useState("");
  const [staffRole, setStaffRole] = useState<"SALESMAN" | "MANAGER" | "WAREHOUSE_STAFF">("SALESMAN");
  const save = useMutation({ mutationFn: async () => {
    if (book) { await updateKhata(kind, book.party._id, { name: name.trim(), phone: phone.trim(), ...(kind !== "staff" ? { email: email.trim() } : {}) }); return { _id: book.party._id }; }
    return createKhata(kind, { name: name.trim(), phone: phone.trim(), ...(kind !== "staff" ? { email: email.trim() } : {}), ...(kind === "staff" ? { payType, role: staffRole, ...(payType === "salary" ? { monthlySalary: Number(rate) } : { dailyWage: Number(rate) }) } : {}) });
  }, onSuccess: result => { showSuccess(t("khata.saved")); onSaved(result._id); }, onError: (err: Error) => showError(err.message) });
  return <Dialog open title={t(book ? "khata.editAccount" : "khata.addAccount")} onClose={() => { if (!save.isPending) onClose(); }}><form className="space-y-4" onSubmit={e => { e.preventDefault(); save.mutate(); }}>
    <p className="text-sm text-text-muted">{t(`khata.${kind}`)} · {t("khata.linkHint")}</p>
    <TextField id="khata-name" label={t("khata.name")} value={name} maxLength={150} required onChange={e => setName(e.target.value)} autoFocus />
    <PhoneField id="khata-phone" label={t("khata.phone")} value={phone} maxLength={10} onChange={e => setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))} onContact={contact => { setPhone(contact.phone.slice(-10)); if (!name.trim() && contact.name) setName(contact.name); }} />
    {kind !== "staff" && <TextField id="khata-email" label={t("notificationCenter.contactEmail")} type="email" value={email} maxLength={254} onChange={e => setEmail(e.target.value)} />}
    {kind === "staff" && !book && <><Field label={t("khata.role")}><select className={inputClass} value={staffRole} onChange={e => setStaffRole(e.target.value as typeof staffRole)}>{["SALESMAN", "MANAGER", "WAREHOUSE_STAFF"].map(r => <option key={r} value={r}>{t(`staff.roles.${r}`, { defaultValue: r.replaceAll("_", " ") })}</option>)}</select></Field><Field label={t("khata.payType")}><select className={inputClass} value={payType} onChange={e => setPayType(e.target.value as typeof payType)}><option value="salary">{t("khata.monthly")}</option><option value="daily_wage">{t("khata.daily")}</option></select></Field><TextField id="khata-rate" label={t("khata.rate")} type="number" min="0.01" max="1000000000" step="0.01" required value={rate} onChange={e => setRate(e.target.value)} /></>}
    <Button type="submit" className="w-full" isLoading={save.isPending} disabled={!name.trim()}>{t("khata.save")}</Button>
  </form></Dialog>;
}

function EntryForm({ kind, book, entry, onClose, onSaved }: { kind: KhataKind; book: KhataBook; entry: "gave" | "received" | KhataRow; onClose: () => void; onSaved: () => void }) {
  const { t } = useTranslation();
  const editing = typeof entry === "object" ? entry : null;
  const [direction, setDirection] = useState<"gave" | "received">(editing ? editing.debit > 0 ? "gave" : "received" : entry as "gave" | "received");
  const [amount, setAmount] = useState(editing ? String(editing.debit || editing.credit) : "");
  const [date, setDate] = useState(editing ? new Date(new Date(editing.date).getTime() + 330 * 60_000).toISOString().slice(0, 10) : khataToday());
  const [method, setMethod] = useState<KhataEntryInput["method"]>((editing?.method as KhataEntryInput["method"]) ?? "cash");
  const [note, setNote] = useState(editing?.note ?? "");
  const [purpose, setPurpose] = useState<"cash" | "adjustment">(editing?.purpose ?? "cash");
  // A customer only pays you and you only pay a supplier; corrections and old entries keep both ways.
  const oneWay = purpose === "cash" && (kind === "customer" || kind === "supplier") && (!editing || direction === (kind === "customer" ? "received" : "gave"));
  const fixedDirection = oneWay ? (kind === "customer" ? "received" : "gave") : null;
  useEffect(() => { if (fixedDirection && direction !== fixedDirection) setDirection(fixedDirection); }, [fixedDirection, direction]);
  // Part of the payment beyond what's due becomes an advance.
  const due = kind === "customer" ? Math.max(0, book.stats.balance) : kind === "supplier" ? Math.max(0, -book.stats.balance) : 0;
  const previous = editing ? editing.debit || editing.credit : 0;
  const extra = fixedDirection && Number(amount) > 0 ? Math.max(0, Number(amount) - (due + previous)) : 0;
  const save = useMutation({ mutationFn: () => saveKhataEntry(kind, book.party._id, { direction, purpose, amount: Number(amount), occurredAt: editing && date === new Date(new Date(editing.date).getTime() + 330 * 60_000).toISOString().slice(0, 10) ? editing.date : new Date(`${date}T12:00:00+05:30`).toISOString(), method, note: note.trim() }, editing?.sourceId), onSuccess: () => { showSuccess(t("khata.saved")); onSaved(); }, onError: (err: Error) => showError(err.message) });
  return <Dialog open title={`${book.party.name} · ${t(editing ? "khata.editEntry" : "khata.addEntry")}`} onClose={() => { if (!save.isPending) onClose(); }}><form className="space-y-4" onSubmit={e => { e.preventDefault(); save.mutate(); }}>
    <p className="rounded-xl bg-primary/5 p-3 text-xs leading-relaxed text-text-muted">{t("khata.manualHint")}</p>
    <Field label={t("khata.purpose")}><select className={inputClass} value={purpose} onChange={e => setPurpose(e.target.value as typeof purpose)}><option value="cash">{t("khata.cashEntry")}</option><option value="adjustment">{t("khata.adjustment")}</option></select></Field>
    {fixedDirection ? <p className="text-sm font-semibold">{t(fixedDirection === "received" ? "khata.youReceived" : "khata.youGave")}</p> : <Field label={t("khata.transaction")}><select className={inputClass} value={direction} onChange={e => setDirection(e.target.value as typeof direction)}><option value="gave">{t(purpose === "cash" ? "khata.youGave" : "khata.toReceive")}</option><option value="received">{t(purpose === "cash" ? "khata.youReceived" : "khata.toPay")}</option></select></Field>}
    <TextField id="khata-amount" label={t("khata.amount")} autoFocus type="number" inputMode="decimal" min="0.01" max="1000000000" step="0.01" value={amount} onChange={e => setAmount(e.target.value)} required />
    <TextField id="khata-date" label={t("khata.date")} type="date" required value={date} onChange={e => setDate(e.target.value)} />
    {purpose === "cash" && <Field label={t("khata.method")}><select className={inputClass} value={method} onChange={e => setMethod(e.target.value as typeof method)}>{methods.map(m => <option key={m} value={m}>{t(`khata.methods.${m}`)}</option>)}</select></Field>}
    <Field label={`${t("khata.note")} (${t("ai.workflow.optionalHint")})`}><textarea className={inputClass} rows={2} value={note} onChange={e => setNote(e.target.value)} maxLength={1000} /></Field>
    {extra > 0 ? <p className="rounded-xl bg-info-container px-3 py-2.5 text-sm font-semibold text-info">{t(kind === "customer" ? "khata.advanceExtraCustomer" : "khata.advanceExtraSupplier", { amount: money(extra) })}</p> : <p className="rounded-xl border border-primary/20 bg-primary-container px-3 py-2.5 text-sm font-semibold text-primary">{t(direction === "gave" ? "khata.gaveHint" : "khata.receivedHint")}</p>}<Button className="w-full" type="submit" disabled={!(Number(amount) > 0)} isLoading={save.isPending}>{t("khata.save")}</Button>
  </form></Dialog>;
}

function SalaryForm({ book, onClose, onSaved }: { book: KhataBook; onClose: () => void; onSaved: () => void }) {
  const { t } = useTranslation();
  const [month, setMonth] = useState(khataToday().slice(0, 7));
  const [deductions, setDeductions] = useState("0");
  const [note, setNote] = useState("");
  const save = useMutation({ mutationFn: () => generatePayroll({ staffId: book.party._id, month, deductions: Number(deductions), note }), onSuccess: () => { showSuccess(t("khata.saved")); onSaved(); }, onError: (err: Error) => showError(err.message) });
  return <Dialog open title={t("khata.generateSalary")} onClose={() => { if (!save.isPending) onClose(); }}><form className="space-y-4" onSubmit={e => { e.preventDefault(); save.mutate(); }}><p className="text-sm text-text-muted">{book.party.name} · {t("khata.salaryHint")}</p><TextField id="khata-month" label={t("khata.month")} type="month" value={month} required onChange={e => setMonth(e.target.value)} /><TextField id="khata-deductions" label={t("khata.deductions")} type="number" min="0" step="0.01" required value={deductions} onChange={e => setDeductions(e.target.value)} /><TextField id="khata-salary-note" label={t("khata.note")} value={note} onChange={e => setNote(e.target.value)} /><Button className="w-full" type="submit" isLoading={save.isPending}>{t("khata.generateSalary")}</Button></form></Dialog>;
}
