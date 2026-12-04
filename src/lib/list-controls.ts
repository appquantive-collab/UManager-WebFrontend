import { customRangeMs, type CustomRange } from "../components/page/CustomDateRange";

export type ListDateRange = "all" | "today" | "week" | "month" | "custom";
export type TransactionSort = "newest" | "oldest" | "amountHigh" | "amountLow";

export function inListPeriod(iso: string, range: ListDateRange, custom: CustomRange, now = new Date()): boolean {
  if (range === "all") return true;
  let from: number, to: number;
  if (range === "custom") [from, to] = customRangeMs(custom);
  else {
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const end = new Date(start); end.setDate(end.getDate() + 1);
    if (range === "week") start.setDate(start.getDate() - 6);
    if (range === "month") start.setDate(1);
    from = start.getTime(); to = end.getTime();
  }
  const time = new Date(iso).getTime();
  return time >= from && time < to;
}

export function compareTransactions(sort: TransactionSort, a: { date: string; amount: number }, b: { date: string; amount: number }): number {
  const newest = new Date(b.date).getTime() - new Date(a.date).getTime();
  if (sort === "amountHigh") return b.amount - a.amount || newest;
  if (sort === "amountLow") return a.amount - b.amount || newest;
  return sort === "oldest" ? -newest : newest;
}
