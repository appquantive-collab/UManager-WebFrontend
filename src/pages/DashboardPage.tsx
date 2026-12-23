import { useEffect, type ReactNode } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  IndianRupee,
  PackagePlus,
  ReceiptText,
  ShoppingCart,
  Sparkles,
  UserPlus,
  Wallet,
} from "lucide-react";
import clsx from "clsx";
import { formatCurrency } from "../lib/format";
import { MobileDashboard } from "./dashboard/MobileDashboard";
import { MemberHome } from "./dashboard/MemberHome";
import { allows } from "../lib/org-api";
import { NeedsAttention } from "../components/dashboard/NeedsAttention";
import { useOrderOpener } from "../components/orders/useOrderOpener";
import { getProfile, type AiDashboardLayout } from "../lib/auth-api";
import { getDashboardSummary, type DashboardSummary } from "../lib/dashboard-api";
import { useAuthStore } from "../lib/auth-store";
import { intlLocale } from "../lib/i18n";
import { useNewOrderModalStore } from "../lib/new-order-store";
import { useNewSaleModalStore } from "../lib/new-sale-store";

/** Each language's own day and month names, with Indian digit grouping. */
const dateLocale = intlLocale;

const compactRupees = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  notation: "compact",
  maximumFractionDigits: 1,
});

// ---------- Headline numbers ----------

function KpiCard({
  label,
  value,
  detail,
  icon,
  to,
  highlight,
}: {
  label: string;
  value: string;
  detail?: ReactNode;
  icon: ReactNode;
  to?: string;
  /** The one tile tinted brand-orange, so the eye lands on it first. */
  highlight?: boolean;
}) {
  const body = (
    <>
      <div className="flex items-center justify-between gap-3">
        <p className={clsx("text-sm font-medium", highlight ? "text-on-primary-container" : "text-text-subtle")}>{label}</p>
        <span className={clsx("shrink-0", highlight ? "text-primary" : "text-icon")} aria-hidden="true">
          {icon}
        </span>
      </div>
      <div className="mt-3">
        <p className="text-[1.625rem] font-bold leading-tight tracking-tight tabular-nums text-text">{value}</p>
        {detail ? (
          <div className={clsx("mt-1 text-xs tabular-nums", highlight ? "text-on-primary-container" : "text-text-muted")}>{detail}</div>
        ) : null}
      </div>
    </>
  );
  const className = clsx(
    "glass-card flex h-full flex-col justify-between p-4 outline-none transition-[box-shadow,transform]",
    highlight && "border-primary/20! bg-primary-container/85!"
  );
  return to ? (
    <Link
      to={to}
      className={clsx(className, "hover:-translate-y-0.5 hover:shadow-elevation-3 focus-visible:ring-2 focus-visible:ring-primary/40")}
    >
      {body}
    </Link>
  ) : (
    <div className={className}>{body}</div>
  );
}

function SalesChange({ percent }: { percent: number | null | undefined }) {
  const { t } = useTranslation();
  if (percent == null) return <span>{t("dashboard.desk.noComparison")}</span>;
  const up = percent >= 0;
  return (
    <span className={clsx("inline-flex items-center gap-0.5 font-semibold", up ? "text-success" : "text-danger")}>
      {up ? <ArrowUpRight size={14} aria-hidden="true" /> : <ArrowDownRight size={14} aria-hidden="true" />}
      {t("dashboard.desk.vsYesterday", { sign: up ? "+" : "", percent: Math.abs(percent).toFixed(1) })}
    </span>
  );
}

// ---------- Sales chart ----------

function InsightPill({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  return (
    <div
      className={clsx(
        "flex min-w-0 flex-col rounded-2xl border px-3 py-2",
        highlight ? "border-primary/15 bg-primary-container/80" : "glass-tile"
      )}
    >
      <span className={clsx("text-[0.6875rem] font-semibold tracking-wide", highlight ? "text-on-primary-container" : "text-text-subtle")}>
        {label}
      </span>
      <span className="truncate text-sm font-bold tabular-nums text-text">{value}</span>
    </div>
  );
}

type ChartPoint = { label: string; sales: number; weekday: number | null };

function SalesTrendChart({ data, weekSales, language }: { data: DashboardSummary["salesTrend"]; weekSales: number; language: string }) {
  const { t } = useTranslation();
  const locale = dateLocale(language);
  const points: ChartPoint[] = data.map((d) => {
    const date = d.date ? new Date(`${d.date}T00:00:00`) : null;
    return {
      sales: d.sales,
      label: date ? date.toLocaleDateString(locale, { weekday: "short" }) : d.day,
      weekday: date ? date.getDay() : null,
    };
  });
  const hasSales = points.some((p) => p.sales > 0);
  const peakIndex = hasSales ? points.reduce((best, p, i) => (p.sales > points[best].sales ? i : best), 0) : -1;
  const peak = peakIndex >= 0 ? points[peakIndex] : null;
  const weekend = points.filter((p) => p.weekday === 0 || p.weekday === 6).reduce((sum, p) => sum + p.sales, 0);
  const dailyAvg = points.length ? weekSales / points.length : 0;
  const range = points.length > 1 ? ` · ${points[0].label}–${points[points.length - 1].label}` : "";

  return (
    <section className="glass-card flex h-full flex-col gap-4 p-5" aria-labelledby="sales-trend">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="sales-trend" className="text-[0.9375rem] font-bold text-text">
            {t("dashboard.desk.salesTrend")}
          </h2>
          <p className="mt-0.5 text-xs text-text-muted">
            {t("dashboard.desk.last7Days")}
            {range}
          </p>
        </div>
        <p className="text-end">
          <span className="block text-[0.6875rem] font-semibold uppercase tracking-wide text-text-subtle">{t("dashboard.desk.weekTotal")}</span>
          <span className="text-2xl font-bold tracking-tight tabular-nums text-text">{formatCurrency(weekSales)}</span>
        </p>
      </div>

      <div className="grid grid-cols-3 gap-2.5">
        <InsightPill
          label={t("dashboard.desk.peakDay")}
          value={peak ? `${peak.label} · ${formatCurrency(peak.sales)}` : "—"}
        />
        <InsightPill label={t("dashboard.desk.weekend")} value={hasSales ? formatCurrency(weekend) : "—"} />
        <InsightPill label={t("dashboard.desk.dailyAvg")} value={formatCurrency(Math.round(dailyAvg))} highlight />
      </div>

      <div className="relative min-h-64 flex-1">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={points} margin={{ top: 30, right: 28, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="salesFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--color-primary)" stopOpacity={0.28} />
                <stop offset="65%" stopColor="var(--color-primary)" stopOpacity={0.08} />
                <stop offset="100%" stopColor="var(--color-primary)" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} stroke="#d1d5db" strokeDasharray="4 4" />
            <XAxis
              dataKey="label"
              axisLine={{ stroke: "#d1d5db" }}
              tickLine={false}
              tick={{ fill: "var(--color-text)", fontSize: 12, fontWeight: 500 }}
              tickMargin={8}
            />
            <YAxis
              width={52}
              axisLine={false}
              tickLine={false}
              tickFormatter={(value: number) => compactRupees.format(value)}
              tick={{ fill: "var(--color-text-subtle)", fontSize: 11 }}
            />
            <Tooltip
              cursor={{ stroke: "var(--color-primary)", strokeOpacity: 0.35, strokeDasharray: "3 3" }}
              contentStyle={{
                background: "rgba(255, 255, 255, 0.95)",
                border: "1px solid #ffffff",
                borderRadius: 16,
                fontSize: 13,
                color: "var(--color-text)",
                boxShadow: "0 12px 32px 0 rgba(59, 31, 18, 0.16)",
              }}
              formatter={(value) => [formatCurrency(Number(value)), t("dashboard.desk.sales")]}
              labelStyle={{ color: "var(--color-text-muted)", fontWeight: 600 }}
            />
            <Area
              type="monotone"
              dataKey="sales"
              stroke="var(--color-primary)"
              strokeWidth={2.75}
              strokeLinecap="round"
              fill="url(#salesFill)"
              dot={(props: { cx?: number; cy?: number; index?: number; value?: number }) => {
                const { cx, cy, index } = props;
                if (cx == null || cy == null) return <g key={`dot-${index}`} />;
                const isPeak = index === peakIndex;
                return (
                  <g key={`dot-${index}`}>
                    {isPeak ? (
                      <>
                        <rect x={cx - 27} y={cy - 30} width={54} height={20} rx={10} fill="#111315" />
                        <text x={cx} y={cy - 16.5} fill="#ffffff" fontSize={10.5} fontWeight={600} textAnchor="middle">
                          {compactRupees.format(points[index].sales)}
                        </text>
                      </>
                    ) : null}
                    <circle cx={cx} cy={cy} r={isPeak ? 5 : 4} fill="var(--color-primary)" stroke="#ffffff" strokeWidth={2} />
                  </g>
                );
              }}
              activeDot={{ r: 6, fill: "var(--color-primary)", stroke: "#ffffff", strokeWidth: 2 }}
            />
          </AreaChart>
        </ResponsiveContainer>
        {!hasSales ? (
          <p className="absolute inset-0 flex items-center justify-center text-sm font-medium text-text-muted">
            {t("dashboard.desk.noSalesThisWeek")}
          </p>
        ) : null}
      </div>
    </section>
  );
}

// ---------- Recent orders ----------

const statusTone: Record<string, string> = {
  pending: "bg-warning-container text-warning",
  confirmed: "bg-info-container text-info",
  delivered: "bg-success-container text-success",
  cancelled: "bg-surface-variant text-text-muted",
};

function RecentOrders({ orders, language }: { orders: DashboardSummary["recentOrders"]; language: string }) {
  const { t } = useTranslation();
  const locale = dateLocale(language);
  const orderOpener = useOrderOpener();
  return (
    <section className="glass-card h-full p-5" aria-labelledby="recent-orders">
      <div className="flex items-center justify-between">
        <h2 id="recent-orders" className="text-[0.9375rem] font-bold text-text">
          {t("dashboard.desk.recentOrders")}
        </h2>
        <Link to="/app/sales" className="inline-flex items-center gap-1 text-xs font-semibold text-on-primary-container hover:text-primary">
          {t("dashboard.desk.viewAll")}
          <ArrowRight size={14} aria-hidden="true" />
        </Link>
      </div>
      {orders.length === 0 ? (
        <p className="py-8 text-center text-sm text-text-muted">{t("dashboard.desk.noOrdersYet")}</p>
      ) : (
        <table className="mt-3 w-full border-separate border-spacing-y-1.5 text-sm">
          <thead>
            <tr className="text-start text-[0.6875rem] font-semibold uppercase tracking-wide text-text-subtle">
              <th className="px-3 pb-0.5 text-start font-semibold">{t("dashboard.desk.customer")}</th>
              <th className="px-3 pb-0.5 text-start font-semibold">{t("dashboard.desk.items")}</th>
              <th className="px-3 pb-0.5 text-start font-semibold">{t("dashboard.desk.status")}</th>
              <th className="px-3 pb-0.5 text-end font-semibold">{t("dashboard.desk.amount")}</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((order) => (
              <tr
                key={order.id}
                onClick={() => void orderOpener.open(order.id)}
                className={clsx(
                  "cursor-pointer [&>td]:border-y [&>td]:border-white/90 [&>td]:bg-white/75 [&>td]:transition-colors hover:[&>td]:bg-white",
                  orderOpener.loadingId === order.id && "opacity-60"
                )}
              >
                <td className="rounded-s-2xl border-s border-white/90 px-3 py-2">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      void orderOpener.open(order.id);
                    }}
                    className="rounded text-start font-semibold text-text outline-none hover:text-primary focus-visible:ring-2 focus-visible:ring-primary/40"
                  >
                    {order.customerName}
                  </button>
                  <p className="text-xs text-text-muted">
                    {new Date(order.createdAt).toLocaleDateString(locale, { day: "numeric", month: "short" })}
                  </p>
                </td>
                <td className="px-3 py-2 tabular-nums text-text">{order.itemCount}</td>
                <td className="px-3 py-2">
                  <span className={clsx("rounded-full px-2.5 py-0.5 text-xs font-semibold", statusTone[order.status] ?? statusTone.pending)}>
                    {t(`dashboard.mobileDashboard.statusLabel.${order.status}`)}
                  </span>
                </td>
                <td className="rounded-e-2xl border-e border-white/90 px-3 py-2 text-end font-bold tabular-nums text-text">
                  {formatCurrency(order.amount)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {orderOpener.modal}
    </section>
  );
}

// ---------- Top products ----------

function TopProducts({ products }: { products: DashboardSummary["topProducts"] }) {
  const { t } = useTranslation();
  const maxRevenue = Math.max(1, ...products.map((p) => p.revenue));
  return (
    <section className="glass-card p-5" aria-labelledby="top-products">
      <h2 id="top-products" className="text-[0.9375rem] font-bold text-text">
        {t("dashboard.desk.topProducts")}
      </h2>
      {products.length === 0 ? (
        <p className="mt-6 text-center text-sm text-text-muted">{t("dashboard.desk.noProductSales")}</p>
      ) : (
        <ol className="mt-4 space-y-3.5">
          {products.map((product, i) => (
            <li key={product.productId}>
              <div className="flex items-baseline justify-between gap-2">
                <span className="flex min-w-0 items-baseline gap-2">
                  <span className="text-xs font-bold tabular-nums text-text-muted">{i + 1}.</span>
                  <span className="truncate text-sm font-semibold text-text">{product.name}</span>
                </span>
                <span className="shrink-0 text-sm font-bold tabular-nums text-text">{formatCurrency(product.revenue)}</span>
              </div>
              <div className="mt-1.5 flex items-center gap-2">
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-primary-container">
                  <div className="h-full rounded-full bg-primary" style={{ width: `${(product.revenue / maxRevenue) * 100}%` }} />
                </div>
                <span className="shrink-0 text-xs font-medium tabular-nums text-text-muted">
                  {t("dashboard.desk.unitsSold", { count: product.quantity })}
                </span>
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

// ---------- Page ----------

/** A login whose role has no reports gets a home of its own (no business totals). */
export function DashboardPage() {
  const role = useAuthStore((state) => state.user?.role);
  const access = useAuthStore((state) => state.user?.access);
  if (role === "MEMBER" && !allows(access, "reports")) return <MemberHome />;
  return <FullDashboard />;
}

function FullDashboard() {
  const updateUser = useAuthStore((state) => state.updateUser);

  const { data: profile } = useQuery({
    queryKey: ["profile"],
    queryFn: getProfile,
  });

  const { data: summary } = useQuery({
    queryKey: ["dashboard-summary"],
    queryFn: getDashboardSummary,
    // Keeps today's numbers current while the dashboard stays open at the counter.
    refetchInterval: 60_000,
  });

  useEffect(() => {
    if (!profile) return;
    updateUser({ name: profile.name, email: profile.email, tenantId: profile.tenant?.tenantId ?? null });
  }, [profile, updateUser]);

  return (
    <>
      <div className="lg:hidden">
        <MobileDashboard
          aiLayout={profile?.tenant?.aiDashboardLayout}
          summary={summary}
          businessName={profile?.tenant?.businessName}
        />
      </div>
      <DesktopDashboard
        ownerName={profile?.name}
        businessName={profile?.tenant?.businessName}
        aiLayout={profile?.tenant?.aiDashboardLayout}
        summary={summary}
      />
    </>
  );
}

function DesktopDashboard({
  ownerName,
  businessName,
  aiLayout,
  summary,
}: {
  ownerName?: string;
  businessName?: string;
  aiLayout?: AiDashboardLayout | null;
  summary?: DashboardSummary;
}) {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const openNewSale = useNewSaleModalStore((state) => state.openModal);
  const openNewOrder = useNewOrderModalStore((state) => state.openModal);
  const language = i18n.resolvedLanguage ?? "en";
  const today = new Date().toLocaleDateString(dateLocale(language), { weekday: "long", day: "numeric", month: "long" });
  const firstName = ownerName?.split(" ")[0];

  const munshiNote = summary
    ? [
        t("dashboard.dashboardPage.fallbackSummarySales", { amount: formatCurrency(summary.todaySales) }),
        summary.lowStockCount > 0
          ? t(
              summary.lowStockCount === 1
                ? "dashboard.dashboardPage.fallbackSummaryLowStockOne"
                : "dashboard.dashboardPage.fallbackSummaryLowStockOther",
              { count: summary.lowStockCount }
            )
          : t("dashboard.dashboardPage.fallbackSummaryNoLowStock"),
        summary.topOverdueCustomerName
          ? t("dashboard.dashboardPage.fallbackSummaryOverdue", {
              name: summary.topOverdueCustomerName,
              amount: formatCurrency(summary.topOverdueAmount),
            })
          : t("dashboard.dashboardPage.fallbackSummaryNoOverdue"),
      ].join(" ")
    : t("dashboard.dashboardPage.loadingSummary");

  const quickActions = [
    { key: "sale", label: t("dashboard.desk.newSale"), icon: ReceiptText, onClick: openNewSale, primary: true },
    { key: "order", label: t("dashboard.desk.newOrder"), icon: ShoppingCart, onClick: openNewOrder },
    { key: "product", label: t("dashboard.desk.addProduct"), icon: PackagePlus, onClick: () => navigate("/app/inventory/new") },
    { key: "customer", label: t("dashboard.desk.addCustomer"), icon: UserPlus, onClick: () => navigate("/app/customers") },
  ];

  return (
    <div className="hidden space-y-4 lg:block">
      {/* Greeting + the day's most common actions */}
      <section className="glass-card flex flex-wrap items-center justify-between gap-4 p-4">
        <div className="min-w-0">
          <p className="flex items-center gap-1.5 text-xs font-medium text-text-subtle">
            <CalendarDays size={13} className="text-icon" aria-hidden="true" />
            {today}
          </p>
          <p className="mt-1 flex flex-wrap items-baseline gap-x-2">
            <span className="text-2xl font-bold tracking-tight text-text">
              {firstName ? t("dashboard.desk.greeting", { name: firstName }) : t("dashboard.desk.greetingNoName")}
            </span>
            {businessName ? <span className="text-sm text-text-subtle">· {businessName}</span> : null}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {quickActions.map((action) => (
            <button
              key={action.key}
              type="button"
              onClick={action.onClick}
              className={clsx(
                "inline-flex h-9 items-center gap-2 rounded-full px-4 text-sm font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-primary/40",
                action.primary
                  ? "bg-primary text-on-primary shadow-sm hover:bg-primary-hover"
                  : "glass-tile text-text hover:bg-white"
              )}
            >
              <action.icon size={15} strokeWidth={action.primary ? 2 : 1.75} aria-hidden="true" />
              {action.label}
            </button>
          ))}
        </div>
      </section>

      {/* Headline numbers — each opens the page to act on it */}
      <div className="grid grid-cols-2 items-stretch gap-4 xl:grid-cols-4">
        <KpiCard
          label={t("dashboard.desk.todaysSales")}
          value={formatCurrency(summary?.todaySales ?? 0)}
          icon={<IndianRupee size={16} strokeWidth={1.75} />}
          to="/app/sales"
          detail={
            <span className="flex flex-wrap items-center gap-x-1.5">
              <span>{t("dashboard.desk.bills", { count: summary?.todayOrderCount ?? 0 })}</span>
              <span aria-hidden="true">·</span>
              <SalesChange percent={summary?.salesChangePercent} />
            </span>
          }
        />
        <KpiCard
          label={t("dashboard.desk.thisMonth")}
          value={formatCurrency(summary?.monthSales ?? 0)}
          icon={<CalendarDays size={16} strokeWidth={1.75} />}
          to="/app/reports"
          highlight
          detail={t("dashboard.desk.inventoryWorth", { amount: formatCurrency(summary?.inventoryValue ?? 0) })}
        />
        <KpiCard
          label={t("dashboard.desk.toCollect")}
          value={formatCurrency(summary?.receivables ?? 0)}
          icon={<Wallet size={16} strokeWidth={1.75} />}
          to="/app/customers"
          detail={
            summary && summary.overdueCustomerCount > 0
              ? t("dashboard.desk.fromCustomers", { count: summary.overdueCustomerCount })
              : t("dashboard.desk.nothingDue")
          }
        />
        <KpiCard
          label={t("dashboard.desk.lowStock")}
          value={String(summary?.lowStockCount ?? 0)}
          icon={<AlertTriangle size={16} strokeWidth={1.75} />}
          to="/app/inventory"
          detail={t("dashboard.desk.ofProducts", { count: summary?.totalSkus ?? 0 })}
        />
      </div>

      {/* Trend + today's to-do list (asymmetric 7/5 bento) */}
      <div className="grid grid-cols-1 items-stretch gap-4 xl:grid-cols-12">
        <div className="xl:col-span-7">
          <SalesTrendChart data={summary?.salesTrend ?? []} weekSales={summary?.weekSales ?? 0} language={language} />
        </div>
        <div className="xl:col-span-5">
          <NeedsAttention summary={summary} businessName={businessName} />
        </div>
      </div>

      {/* Orders, best sellers, Munshi's note */}
      <div className="grid grid-cols-1 items-stretch gap-4 xl:grid-cols-12">
        <div className="xl:col-span-7">
          <RecentOrders orders={summary?.recentOrders ?? []} language={language} />
        </div>
        <div className="space-y-4 xl:col-span-5">
          <TopProducts products={summary?.topProducts ?? []} />
          <section className="glass-card border-primary/20! bg-primary-container/85! p-5" aria-labelledby="munshi-note">
            <h2 id="munshi-note" className="flex items-center gap-2 text-[0.9375rem] font-bold text-on-primary-container">
              <Sparkles size={16} className="text-primary" aria-hidden="true" />
              {t("dashboard.desk.munshiNote")}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-text">{(language === "en" && aiLayout?.welcomeMessage) || munshiNote}</p>
            <Link
              to="/app/ai"
              className="mt-3 inline-flex h-8 items-center gap-1 rounded-full bg-primary px-3.5 text-xs font-semibold text-on-primary shadow-sm hover:bg-primary-hover"
            >
              {t("dashboard.desk.askMunshi")}
              <ArrowRight size={14} aria-hidden="true" />
            </Link>
          </section>
        </div>
      </div>
    </div>
  );
}
