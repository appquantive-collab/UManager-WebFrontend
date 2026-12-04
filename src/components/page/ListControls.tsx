import { ArrowDownUp, CalendarDays, ChevronDown } from "lucide-react";
import { useTranslation } from "react-i18next";
import { CustomDateInputs, type CustomRange } from "./CustomDateRange";
import type { ListDateRange } from "../../lib/list-controls";

export function ListControls({ range, onRange, custom, onCustom, sort, onSort, options = ["newest", "oldest", "amountHigh", "amountLow"] }: {
  range?: ListDateRange;
  onRange?: (value: ListDateRange) => void;
  custom?: CustomRange;
  onCustom?: (value: CustomRange) => void;
  sort: string;
  onSort: (value: string) => void;
  options?: string[];
}) {
  const { t } = useTranslation();
  const shell = "relative inline-flex min-h-10 min-w-0 items-center gap-2 rounded-lg border border-border bg-surface px-2.5 text-xs text-text-subtle focus-within:border-primary/35 focus-within:ring-2 focus-within:ring-primary/5";
  return <div className="list-controls flex min-w-0 flex-wrap items-center gap-2">
    {range && onRange ? <label className={shell}><CalendarDays size={15} aria-hidden="true" className="shrink-0 text-text-muted" /><select aria-label={t("listControls.date")} value={range} onChange={event => onRange(event.target.value as ListDateRange)} className="min-w-0 appearance-none bg-transparent py-2 pr-5 text-xs font-medium outline-none">{(["all", "today", "week", "month", "custom"] as const).map(key => <option key={key} value={key}>{key === "custom" ? t("dateRange.custom") : t(`sales.hub.range.${key}`)}</option>)}</select><ChevronDown size={12} className="pointer-events-none absolute right-2.5 text-text-muted" aria-hidden="true" /></label> : null}
    <label className={shell}><ArrowDownUp size={15} aria-hidden="true" className="shrink-0 text-text-muted" /><select aria-label={t("listControls.sort")} value={sort} onChange={event => onSort(event.target.value)} className="min-w-0 max-w-44 appearance-none bg-transparent py-2 pr-5 text-xs font-medium outline-none">{options.map(key => <option key={key} value={key}>{t(`listControls.${key}`)}</option>)}</select><ChevronDown size={12} className="pointer-events-none absolute right-2.5 text-text-muted" aria-hidden="true" /></label>
    {range === "custom" && custom && onCustom ? <CustomDateInputs value={custom} onChange={onCustom} /> : null}
  </div>;
}
