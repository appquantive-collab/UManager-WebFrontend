import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Gift } from "lucide-react";
import { Button } from "../ui/Button";
import { SearchInput } from "../ui/SearchInput";
import { SegmentedControl } from "../ui/SegmentedControl";
import { EmptyHelp, Field, LoadingRows, ModalShell, StatusPill, inputClass } from "../page/kit";
import { grantPlan, listAllBusinesses, type AdminTenantRow } from "../../lib/billing-api";
import type { BillingPeriod, PlanKey } from "../../lib/auth-api";
import { errorMessage } from "../../lib/api-errors";
import { showError, showSuccess } from "../../lib/toast";
import { SpeechEngineCard } from "./SpeechEngineCard";
import { intlLocale } from "../../lib/i18n";

/**
 * VoiceMunshi team only (PLATFORM_ADMIN_EMAILS): every business with its plan,
 * and giving or extending a plan by hand — offline UPI/bank payments, free
 * months, support cases.
 */
export function PlatformAdminPlans() {
  const { t, i18n } = useTranslation();
  const [query, setQuery] = useState("");
  const [debounced, setDebounced] = useState("");
  const [granting, setGranting] = useState<AdminTenantRow | null>(null);
  const locale = intlLocale(i18n.resolvedLanguage);

  useEffect(() => {
    const id = setTimeout(() => setDebounced(query.trim()), 300);
    return () => clearTimeout(id);
  }, [query]);

  const list = useQuery({ queryKey: ["admin-businesses", debounced], queryFn: () => listAllBusinesses(debounced) });

  return (
    <div className="max-w-3xl space-y-4">
      <SpeechEngineCard />
      <div className="pt-2">
        <h3 className="text-base font-bold text-text">{t("planAdmin.title")}</h3>
        <p className="text-sm text-text-muted">{t("planAdmin.body")}</p>
      </div>
      <SearchInput value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t("planAdmin.search")} aria-label={t("planAdmin.search")} />
      {list.isLoading ? (
        <LoadingRows rows={4} />
      ) : (list.data ?? []).length === 0 ? (
        <EmptyHelp icon={Gift} title={t("planAdmin.emptyTitle")} body={t("planAdmin.emptyBody")} />
      ) : (
        <ul className="divide-y divide-border rounded-2xl border border-border bg-surface shadow-card">
          {(list.data ?? []).map((row) => (
            <li key={row.tenantId} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-text">{row.businessName}</p>
                <p className="truncate text-xs text-text-muted">
                  {row.ownerEmail}
                  {row.phone ? ` · ${row.phone}` : ""}
                </p>
                <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-text-muted">
                  <StatusPill tone={row.state.status === "expired" ? "danger" : row.state.status === "active" ? "success" : "neutral"}>
                    {row.state.status === "trial" ? t("plan.trialName") : `${t(`plan.name.${row.state.plan ?? "basic"}`)} · ${t(`plan.status.${row.state.status}`)}`}
                  </StatusPill>
                  {row.state.endsAt ? <span>{t("plan.until", { date: new Date(row.state.endsAt).toLocaleDateString(locale, { day: "numeric", month: "short", year: "numeric" }) })}</span> : null}
                  <span>{t("planAdmin.aiUsed", { used: row.aiTokensUsed.toLocaleString("en-IN") })}</span>
                </div>
              </div>
              <Button variant="secondary" onClick={() => setGranting(row)}>
                <Gift size={15} aria-hidden="true" /> {t("planAdmin.give")}
              </Button>
            </li>
          ))}
        </ul>
      )}
      <GrantModal row={granting} onClose={() => setGranting(null)} />
    </div>
  );
}

type LimitKey = "products" | "employees" | "logins";

export function GrantModal({ row, onClose }: { row: AdminTenantRow | null; onClose: () => void }) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [plan, setPlan] = useState<PlanKey>("basic");
  const [length, setLength] = useState<BillingPeriod | "days">("monthly");
  const [days, setDays] = useState("30");
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  // Limits agreed with this business: "" = the plan's limit, "none" = no limit, else a number.
  const [limits, setLimits] = useState<Record<LimitKey, string>>({ products: "", employees: "", logins: "" });

  useEffect(() => {
    if (!row) return;
    setPlan(row.state.plan ?? "basic");
    setLength("monthly");
    setDays("30");
    setAmount("");
    setNote("");
    const from = (v: number | null | undefined) => (v === null || v === undefined ? "" : v < 0 ? "none" : String(v));
    setLimits({ products: from(row.customLimits?.products), employees: from(row.customLimits?.employees), logins: from(row.customLimits?.logins) });
  }, [row]);
  const limitValue = (v: string): number | null => (v === "" ? null : v === "none" ? -1 : Math.max(0, Math.round(Number(v) || 0)));
  const limitsValid = (Object.values(limits) as string[]).every((v) => v === "" || v === "none" || (/^\d+$/.test(v) && Number(v) <= 1_000_000));

  const mutation = useMutation({
    mutationFn: () =>
      grantPlan({
        tenantId: row!.tenantId,
        plan,
        ...(length === "days" ? { days: Math.max(1, Math.round(Number(days) || 0)) } : { period: length }),
        amount: Number(amount) || 0,
        note: note.trim() || undefined,
        customLimits: { products: limitValue(limits.products), employees: limitValue(limits.employees), logins: limitValue(limits.logins) },
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-businesses"] });
      showSuccess(t("planAdmin.given", { business: row?.businessName ?? "" }));
      onClose();
    },
    onError: (err) => showError(errorMessage(err, t)),
  });

  const daysValid = length !== "days" || (Number(days) >= 1 && Number(days) <= 730);

  return (
    <ModalShell open={Boolean(row)} onClose={onClose} title={t("planAdmin.giveTitle", { business: row?.businessName ?? "" })} subtitle={t("planAdmin.giveBody")} closeLabel={t("common.close")}>
      <div className="space-y-4">
        <Field label={t("planAdmin.plan")}>
          <SegmentedControl
            className="w-full"
            segments={[
              { key: "basic", label: t("plan.name.basic") },
              { key: "pro", label: t("plan.name.pro") },
              { key: "enterprise", label: t("plan.name.enterprise") },
            ]}
            active={plan}
            onChange={(k) => setPlan(k as PlanKey)}
          />
        </Field>
        <Field label={t("planAdmin.length")}>
          <SegmentedControl
            className="w-full"
            segments={[
              { key: "monthly", label: t("plan.period.monthly") },
              { key: "annual", label: t("plan.period.annual") },
              { key: "days", label: t("planAdmin.customDays") },
            ]}
            active={length}
            onChange={(k) => setLength(k as BillingPeriod | "days")}
          />
        </Field>
        {length === "days" ? (
          <Field label={t("planAdmin.days")} htmlFor="grant-days">
            <input id="grant-days" type="number" inputMode="numeric" min={1} max={730} className={inputClass} value={days} onChange={(e) => setDays(e.target.value)} />
          </Field>
        ) : null}
        <fieldset className="space-y-2 rounded-xl border border-border p-3">
          <legend className="px-1 text-sm font-semibold text-text">{t("planAdmin.limitsTitle")}</legend>
          <p className="text-xs text-text-muted">{t("planAdmin.limitsHint")}</p>
          {(["products", "employees", "logins"] as const).map((key) => (
            <div key={key} className="flex items-center gap-2">
              <label htmlFor={`grant-limit-${key}`} className="w-28 shrink-0 text-sm text-text">{t(`usage.${key}`)}</label>
              <input
                id={`grant-limit-${key}`}
                inputMode="numeric"
                className={inputClass}
                disabled={limits[key] === "none"}
                value={limits[key] === "none" ? "" : limits[key]}
                placeholder={t("planAdmin.limitPlaceholder")}
                onChange={(e) => setLimits((l) => ({ ...l, [key]: e.target.value.replace(/[^\d]/g, "") }))}
              />
              <label className="flex shrink-0 items-center gap-1.5 text-xs text-text">
                <input type="checkbox" checked={limits[key] === "none"} onChange={(e) => setLimits((l) => ({ ...l, [key]: e.target.checked ? "none" : "" }))} />
                {t("planAdmin.noLimit")}
              </label>
            </div>
          ))}
        </fieldset>
        <Field label={t("planAdmin.amount")} hint={t("planAdmin.amountHint")} htmlFor="grant-amount">
          <input id="grant-amount" type="number" inputMode="decimal" min={0} className={inputClass} value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0" />
        </Field>
        <Field label={t("planAdmin.note")} htmlFor="grant-note">
          <input id="grant-note" className={inputClass} maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} placeholder={t("planAdmin.notePlaceholder")} />
        </Field>
        <p className="text-xs text-text-muted">{t("planAdmin.addsNote")}</p>
        <Button className="w-full" isLoading={mutation.isPending} disabled={!daysValid || !limitsValid} onClick={() => mutation.mutate()}>
          {t("planAdmin.confirm")}
        </Button>
      </div>
    </ModalShell>
  );
}
