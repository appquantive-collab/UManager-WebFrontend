import { apiFetch } from "./api";

export type KhataKind = "customer" | "supplier" | "staff";
export interface KhataStats {
  balance: number; moneyIn: number; moneyOut: number;
  invoiceTotal: number; invoiceCount: number;
  purchaseTotal: number; purchaseCount: number;
  salaryTotal: number; salaryCount: number; salaryPaidCount: number; salaryDeductions: number;
  returnTotal: number; orderCount: number; lastActivity: string | null;
}
export interface KhataParty {
  _id: string; name: string; phone?: string; email?: string; kind: KhataKind; isActive: boolean;
  archivedAt: string | null; createdAt: string; isWalkIn?: boolean;
  payType?: "salary" | "daily_wage"; monthlySalary?: number; dailyWage?: number; role?: string;
}
export interface KhataAccount extends KhataParty { stats: KhataStats }
export interface KhataRow {
  id: string; type: "invoice" | "purchase" | "salary" | "payment" | "return" | "refund" | "order" | "manual";
  date: string; reference: string; sourceId: string; source: "invoice" | "purchase" | "salary" | "order" | "manual";
  debit: number; credit: number; moneyIn: number; moneyOut: number; balance: number;
  note?: string; method?: string; status?: string; due?: number;
  purpose?: "cash" | "adjustment";
  salary?: { gross: number; deductions: number; present: number; halfDays: number; absent: number; leave: number };
}
export interface KhataBook { party: KhataParty; rows: KhataRow[]; stats: KhataStats }
export interface KhataEntryInput {
  direction: "gave" | "received"; amount: number; occurredAt: string;
  purpose?: "cash" | "adjustment";
  method: "cash" | "upi" | "bank_transfer" | "cheque" | "other"; note: string;
}
export interface CreateKhataInput {
  name: string; phone?: string; email?: string; role?: "MANAGER" | "SALESMAN" | "WAREHOUSE_STAFF";
  payType?: "salary" | "daily_wage"; monthlySalary?: number; dailyWage?: number;
}
const path = (kind: KhataKind, id?: string) => `/khata/${kind}${id ? `/${id}` : ""}`;
export const listKhata = (kind: KhataKind, archived = false) => apiFetch<KhataAccount[]>(`${path(kind)}?archived=${archived}`);
export const getKhata = (kind: KhataKind, id: string) => apiFetch<KhataBook>(path(kind, id));
export const createKhata = (kind: KhataKind, input: CreateKhataInput) => apiFetch<{ _id: string }>(path(kind), { method: "POST", body: JSON.stringify(input) });
export const updateKhata = (kind: KhataKind, id: string, input: { name: string; phone?: string; email?: string } | { restore: true }) => apiFetch(path(kind, id), { method: "PATCH", body: JSON.stringify(input) });
export const deleteKhata = (kind: KhataKind, id: string) => apiFetch<void>(path(kind, id), { method: "DELETE" });
export const saveKhataEntry = (kind: KhataKind, id: string, input: KhataEntryInput, entryId?: string) => apiFetch(`${path(kind, id)}/entries${entryId ? `/${entryId}` : ""}`, { method: entryId ? "PATCH" : "POST", body: JSON.stringify(input) });
export const deleteKhataEntry = (kind: KhataKind, id: string, entryId: string) => apiFetch<void>(`${path(kind, id)}/entries/${entryId}`, { method: "DELETE" });

/** Date filtering keeps the original lifetime running balances intact. */
export function filterKhataRows(rows: KhataRow[], filters: { from?: string; to?: string; type?: string; search?: string }) {
  const needle = filters.search?.trim().toLowerCase();
  return rows.filter(row => {
    const day = new Date(new Date(row.date).getTime() + 330 * 60_000).toISOString().slice(0, 10);
    return (!filters.from || day >= filters.from) && (!filters.to || day <= filters.to)
      && (!filters.type || filters.type === "all" || row.type === filters.type)
      && (!needle || `${row.reference} ${row.note ?? ""} ${row.method ?? ""}`.toLowerCase().includes(needle));
  });
}

export const khataToday = () => new Date(Date.now() + 330 * 60_000).toISOString().slice(0, 10);
