import { useState } from "react";
import { LoadMoreSentinel } from "../ui/Paged";
import { useInfiniteQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Banknote, BarChart3, ClipboardList, FileText, History, Package, Settings, Undo2, Users, Wallet, type LucideIcon } from "lucide-react";
import { FactRows, InfoCard, InfoPoints, SettingsColumns } from "./SettingsLayout";
import { FilterChips } from "../page/kit";
import { listAudit, type AuditEntry } from "../../lib/team-api";
import { intlLocale } from "../../lib/i18n";

const GROUPS = ["all", "bill", "purchase", "stock", "product", "return", "expense", "cash", "team", "settings"] as const;
type Group = (typeof GROUPS)[number];

const ICONS: Record<string, LucideIcon> = {
  bill: FileText,
  purchase: Package,
  stock: Package,
  product: Package,
  return: Undo2,
  expense: Wallet,
  cash: Banknote,
  team: Users,
  settings: Settings,
};

/** Who did what and when — newest first. Owners and managers only. */
export function ActivityLog() {
  const { t, i18n } = useTranslation();
  const [group, setGroup] = useState<Group>("all");
  const locale = intlLocale(i18n.resolvedLanguage);

  const query = useInfiniteQuery({
    queryKey: ["audit", group],
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) => listAudit({ before: pageParam, action: group === "all" ? undefined : group }),
    getNextPageParam: (last: AuditEntry[]) => (last.length >= 100 ? last[last.length - 1].createdAt : undefined),
  });
  const entries = query.data?.pages.flat() ?? [];

  const dayOf = (iso: string) => new Date(iso).toLocaleDateString(locale, { weekday: "short", day: "numeric", month: "short", year: "numeric" });

  const dayStart = new Date();
  dayStart.setHours(0, 0, 0, 0);
  const weekStart = dayStart.getTime() - 6 * 86_400_000;
  const today = entries.filter((e) => new Date(e.createdAt) >= dayStart).length;
  const week = entries.filter((e) => new Date(e.createdAt).getTime() >= weekStart).length;
  const people = Object.entries(
    entries.filter((e) => new Date(e.createdAt).getTime() >= weekStart).reduce<Record<string, number>>((acc, e) => ({ ...acc, [e.userName]: (acc[e.userName] ?? 0) + 1 }), {})
  )
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4);
  return (
    <SettingsColumns
      main={
    <div className="space-y-4">
      <div>
        <h3 className="text-base font-bold text-text">{t("activity.title")}</h3>
        <p className="mt-0.5 text-sm text-text-muted">{t("activity.body")}</p>
      </div>
      <FilterChips
        label={t("activity.filter")}
        value={group}
        onChange={setGroup}
        options={GROUPS.map((g) => ({ key: g, label: t(`activity.group.${g}`) }))}
      />
      <div className="rounded-2xl border border-border bg-surface shadow-card">
        {query.isLoading ? <p className="px-4 py-3 text-sm text-text-muted">{t("common.loading")}</p> : null}
        {!query.isLoading && entries.length === 0 ? (
          <div className="flex flex-col items-center px-6 py-10 text-center">
            <History size={22} className="text-icon" aria-hidden="true" />
            <p className="mt-2 text-sm text-text-muted">{t("activity.empty")}</p>
          </div>
        ) : null}
        <ul>
          {entries.map((e, index) => {
            const day = dayOf(e.createdAt);
            const showDay = index === 0 || day !== dayOf(entries[index - 1].createdAt);
            const Icon = ICONS[e.action.split(".")[0]] ?? History;
            return (
              <li key={e._id}>
                {showDay ? <p className="border-b border-border bg-surface-muted px-4 py-1.5 text-xs font-bold uppercase tracking-wide text-text-muted">{day}</p> : null}
                <div className="flex items-start gap-3 border-b border-border px-4 py-3 last:border-b-0">
                  <Icon size={17} className="mt-0.5 shrink-0 text-icon" aria-hidden="true" />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm text-text">{e.summary}</p>
                    <p className="mt-0.5 text-xs text-text-muted">
                      {e.userName} · {new Date(e.createdAt).toLocaleTimeString(locale, { hour: "numeric", minute: "2-digit" })} · {t(`activity.action.${e.action.replaceAll(".", "_")}`, { defaultValue: e.action })}
                    </p>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
      {/* Older entries load by themselves on reaching the end. */}
      {query.hasNextPage ? (
        <LoadMoreSentinel
          key={query.data?.pages.length ?? 0}
          onLoad={() => {
            if (!query.isFetchingNextPage) void query.fetchNextPage();
          }}
        />
      ) : null}
    </div>
      }
      side={
        <>
          <InfoCard icon={BarChart3} title={t("settingsSide.activity.summaryTitle")}>
            <FactRows
              rows={[
                { label: t("settingsSide.activity.today"), value: today },
                { label: t("settingsSide.activity.week"), value: week },
                ...people.map(([name, count]) => ({ label: name, value: t("settingsSide.activity.entries", { count }) })),
              ]}
            />
            <p className="mt-3 text-xs text-text-muted">{group === "all" ? t("settingsSide.activity.basis") : t("settingsSide.activity.basisFiltered", { group: t(`activity.group.${group}`) })}</p>
          </InfoCard>
          <InfoCard icon={ClipboardList} title={t("settingsSide.activity.whatTitle")}>
            <InfoPoints items={[1, 2, 3, 4].map((n) => t(`settingsSide.activity.what${n}`))} />
          </InfoCard>
        </>
      }
    />
  );
}
