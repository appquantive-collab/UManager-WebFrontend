import type { ReactNode } from "react";
import { Check, type LucideIcon } from "lucide-react";
import clsx from "clsx";

/**
 * Settings tabs on wide screens: the form on the left, helpful information
 * (summaries, previews, how-it-works) on the right. Below xl it is one column,
 * the side cards after the form.
 * wideSide: for a side that holds a full bill preview (form keeps 42rem).
 */
export function SettingsColumns({ main, side, wideSide = false }: { main: ReactNode; side?: ReactNode; wideSide?: boolean }) {
  return (
    <div
      className={clsx(
        "grid max-w-3xl items-start gap-5 xl:max-w-none",
        side && (wideSide ? "xl:grid-cols-[minmax(0,42rem)_minmax(0,1fr)]" : "xl:grid-cols-[minmax(0,1fr)_minmax(340px,420px)]")
      )}
    >
      <div className="min-w-0 space-y-5">{main}</div>
      {side ? <aside className="min-w-0 space-y-5">{side}</aside> : null}
    </div>
  );
}

/** A side card: icon, title and whatever explains this tab. */
export function InfoCard({ icon: Icon, title, children, className }: { icon: LucideIcon; title: string; children: ReactNode; className?: string }) {
  return (
    <section className={clsx("rounded-2xl border border-border bg-surface p-5 sm:p-6 shadow-card", className)}>
      <div className="flex items-center gap-2">
        <Icon size={18} className="shrink-0 text-icon" aria-hidden="true" />
        <h3 className="text-base font-bold text-text">{title}</h3>
      </div>
      <div className="mt-3">{children}</div>
    </section>
  );
}

/** Short points with a tick. */
export function InfoPoints({ items }: { items: ReactNode[] }) {
  return (
    <ul className="space-y-2.5">
      {items.map((item, i) => (
        <li key={i} className="flex items-start gap-2 text-sm leading-relaxed text-text">
          <Check size={16} className="mt-0.5 shrink-0 text-icon" aria-hidden="true" />
          <span className="min-w-0">{item}</span>
        </li>
      ))}
    </ul>
  );
}

export interface FactRow {
  label: string;
  value: ReactNode;
  tone?: "success" | "danger" | "muted";
}

/** Label → value rows, e.g. an account or team summary. */
export function FactRows({ rows }: { rows: FactRow[] }) {
  return (
    <dl className="divide-y divide-border text-sm">
      {rows.map((row) => (
        <div key={row.label} className="flex items-baseline justify-between gap-3 py-2.5 first:pt-0 last:pb-0">
          <dt className="shrink-0 text-text-muted">{row.label}</dt>
          <dd
            className={clsx(
              "min-w-0 break-words text-end font-semibold tabular-nums",
              row.tone === "success" ? "text-success" : row.tone === "danger" ? "text-danger" : row.tone === "muted" ? "text-text-muted" : "text-text"
            )}
          >
            {row.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}
