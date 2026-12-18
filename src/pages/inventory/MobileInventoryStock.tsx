import { SearchToolbar } from "../../components/page/SearchToolbar";
import { useMemo, useState } from "react";
import { usePaged } from "../../components/ui/Paged";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "react-router-dom";
import { Trans, useTranslation } from "react-i18next";
import clsx from "clsx";
import { AlertTriangle, Archive, Ban, CheckCircle2, Eye, Hammer, Package, PackagePlus, Plus, Share2, SquarePen, Trash2, Warehouse, Minus } from "lucide-react";
import { useAuthStore } from "../../lib/auth-store";
import { shareProduct } from "../../lib/share-product";
import { errorMessage } from "../../lib/api-errors";
import { showError, showSuccess } from "../../lib/toast";
import { SearchInput } from "../../components/ui/SearchInput";
import { Dialog } from "../../components/ui/Dialog";
import { Button } from "../../components/ui/Button";
import { InventoryExtraActions } from "../../components/inventory/InventoryExtraActions";
import { useAppSetup } from "../../lib/use-app-setup";
import { ExpiringPanel } from "../../components/inventory/ExpiringPanel";
import { deleteProduct, listProducts, type Product } from "../../lib/products-api";
import { createStockMovement, getStockLevels, listWarehouses, type CreateMovementInput } from "../../lib/stock-api";
import { assembleProduct } from "../../lib/assembly-api";
import { StockForm } from "./StockForm";
import { AssembleForm } from "./AssembleForm";
import { formatCurrency } from "../../lib/format";
import { initialParam } from "../../lib/url-params";
import { ListControls } from "../../components/page/ListControls";

type StatusFilter = "all" | "low" | "out";
type TypeFilter = "products" | "raw-materials";

function stockStatus(quantity: number, reorderLevel: number, tracked = true): "normal" | "low" | "out" | "untracked" {
  if (!tracked) return "untracked";
  if (quantity <= 0) return "out";
  if (quantity <= reorderLevel) return "low";
  return "normal";
}

const statusBadge: Record<"normal" | "low" | "out" | "untracked", { labelKey: string; className: string; icon: typeof CheckCircle2 }> = {
  normal: { labelKey: "inventory.mobileStock.statusInStock", className: "bg-success-container text-success", icon: CheckCircle2 },
  low: { labelKey: "inventory.mobileStock.statusLowStock", className: "bg-warning-container text-warning", icon: AlertTriangle },
  untracked: { labelKey: "productExtras.stockNotKept", className: "bg-surface-variant text-text-subtle", icon: Minus },
  out: { labelKey: "inventory.mobileStock.statusOutOfStock", className: "bg-danger text-white", icon: Ban },
};

export function MobileInventoryStock() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [warehouseFilter, setWarehouseFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("products");
  const { features } = useAppSetup();
  const [search, setSearch] = useState(() => initialParam("q"));
  const [sort, setSort] = useState("name");
  const [stockProduct, setStockProduct] = useState<Product | null>(null);
  const [assembleProductState, setAssembleProductState] = useState<Product | null>(null);

  const productsQuery = useQuery({ queryKey: ["products"], queryFn: () => listProducts() });
  const stockLevelsQuery = useQuery({ queryKey: ["stock-levels"], queryFn: getStockLevels });
  const warehousesQuery = useQuery({ queryKey: ["warehouses"], queryFn: listWarehouses });

  const stockMutation = useMutation({
    mutationFn: (input: CreateMovementInput) => createStockMovement(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["stock-levels"] });
      queryClient.invalidateQueries({ queryKey: ["stock-level", stockProduct?._id] });
      setStockProduct(null);
    },
  });

  const role = useAuthStore((state) => state.user?.role);
  const canEdit = role !== "SALESMAN";
  const canDelete = role === "OWNER" || role === "MANAGER" || role === "SUPER_ADMIN";
  const [pendingDelete, setPendingDelete] = useState<Product | null>(null);
  const deleteMutation = useMutation({
    mutationFn: async (id: string) => (await deleteProduct(id)) as unknown as { archived?: boolean } | undefined,
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: ["products"] });
      showSuccess(result?.archived ? t("productPage.archivedToast") : t("productPage.deleted"));
      setPendingDelete(null);
    },
    onError: (err) => showError(errorMessage(err, t)),
  });

  const assembleMutation = useMutation({
    mutationFn: (input: { warehouseId: string; quantity: number; note?: string }) =>
      assembleProduct({ ...input, productId: assembleProductState!._id }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["stock-levels"] });
      queryClient.invalidateQueries({ queryKey: ["producible", assembleProductState?._id] });
      setAssembleProductState(null);
    },
  });

  const products = (productsQuery.data ?? []).filter((p) =>
    typeFilter === "raw-materials" ? p.isRawMaterial : !p.isRawMaterial
  );
  const stockLevels = stockLevelsQuery.data ?? {};
  const warehouses = warehousesQuery.data ?? [];

  const quantityFor = (product: Product): number => {
    const level = stockLevels[product._id];
    if (!level) return 0;
    if (warehouseFilter === "all") return level.total;
    return level.warehouses[warehouseFilter] ?? 0;
  };

  const totals = useMemo(() => {
    let valuation = 0;
    let lowCount = 0;
    let outCount = 0;
    for (const p of products) {
      const qty = quantityFor(p);
      valuation += Math.max(0, qty) * p.wholesalePrice;
      const status = stockStatus(qty, p.reorderLevel, p.trackStock !== false);
      if (status === "low") lowCount += 1;
      if (status === "out") outCount += 1;
    }
    return { valuation, lowCount, outCount, totalSkus: products.length };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [products, stockLevels, warehouseFilter]);

  const warehouseTabs = [
    { key: "all", label: t("inventory.mobileStock.allWarehouses"), count: totals.totalSkus },
    ...warehouses.map((w) => ({ key: w._id, label: w.name, count: null as number | null })),
  ];

  const statusFilters: { key: StatusFilter; label: string; dotClass: string | null }[] = [
    { key: "all", label: t("inventory.mobileStock.statusAll", { count: totals.totalSkus }), dotClass: null },
    { key: "low", label: t("inventory.mobileStock.statusLow", { count: totals.lowCount }), dotClass: "bg-warning" },
    { key: "out", label: t("inventory.mobileStock.statusOut", { count: totals.outCount }), dotClass: "bg-danger" },
  ];

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return products.filter((p) => {
      const qty = quantityFor(p);
      const status = stockStatus(qty, p.reorderLevel, p.trackStock !== false);
      const matchesStatus = statusFilter === "all" || status === statusFilter;
      const matchesSearch =
        !query || p.name.toLowerCase().includes(query) || p.sku.toLowerCase().includes(query);
      return matchesStatus && matchesSearch;
    }).sort((a, b) => sort === "quantityLow" ? quantityFor(a) - quantityFor(b) || a.name.localeCompare(b.name) : sort === "quantityHigh" ? quantityFor(b) - quantityFor(a) || a.name.localeCompare(b.name) : a.name.localeCompare(b.name));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [products, statusFilter, search, stockLevels, warehouseFilter, sort]);

  const isLoading = productsQuery.isLoading || stockLevelsQuery.isLoading;

  const productsPaged = usePaged(filtered, { resetKey: `${statusFilter}|${search}|${warehouseFilter}|${sort}` });
  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        <InventoryExtraActions compact />
      </div>
      <ExpiringPanel />
      <div className="rounded-2xl border border-border bg-surface p-3.5 shadow-elevation-1">
        <div className="mb-3 flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2">
            <Warehouse size={20} className="shrink-0 text-icon" aria-hidden="true" />
            <span className="truncate font-headline text-[0.9375rem] font-semibold text-text">{t("inventory.mobileStock.title")}</span>
          </div>
          <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => navigate("/app/inventory/archive")}
            aria-label={t("inventory.archive.button")}
            title={t("inventory.archive.button")}
            className="flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border border-border bg-surface px-2.5 text-xs font-semibold text-text-subtle outline-none transition-colors hover:bg-surface-muted focus-visible:ring-2 focus-visible:ring-primary/40"
          >
            <Archive size={15} aria-hidden="true" />
            <span className="hidden min-[380px]:inline">{t("inventory.archive.button")}</span>
          </button>
          <button
            type="button"
            onClick={() => navigate(typeFilter === "raw-materials" ? "/app/inventory/new?type=raw-material" : "/app/inventory/new")}
            className="flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl bg-primary px-3 text-xs font-semibold text-on-primary outline-none transition-colors hover:bg-primary-hover focus-visible:ring-2 focus-visible:ring-primary/40"
          >
            <Plus size={15} strokeWidth={2.25} aria-hidden="true" />
            {typeFilter === "raw-materials" ? t("inventory.mobileStock.addRawMaterialShort") : t("inventory.mobileStock.addProductShort")}
          </button>
          </div>
        </div>

        <div className="scrollbar-hide flex items-center gap-2 overflow-x-auto pb-1">
          {warehouseTabs.map((wh) => (
            <button
              key={wh.key}
              type="button"
              onClick={() => setWarehouseFilter(wh.key)}
              className={clsx(
                "flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 font-label text-xs font-medium outline-none transition-all focus-visible:ring-2 focus-visible:ring-primary/40",
                warehouseFilter === wh.key
                  ? "bg-primary text-on-primary shadow-elevation-1"
                  : "border border-border bg-surface text-text-muted hover:bg-surface-muted"
              )}
            >
              <span>{wh.label}</span>
              {wh.count != null && (
                <span
                  className={clsx(
                    "rounded-full px-1.5 py-0.5 text-xs font-semibold",
                    warehouseFilter === wh.key ? "bg-on-primary/25" : "bg-surface-muted text-text-muted"
                  )}
                >
                  {wh.count}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2">
        <div className="flex flex-col justify-between rounded-xl border border-border bg-surface p-3 shadow-elevation-1">
          <div className="flex items-center justify-between">
            <span className="font-label text-xs font-semibold tracking-wider text-text-muted">{t("inventory.mobileStock.valuation")}</span>
          </div>
          <div className="mt-1.5">
            <div className="font-headline text-base font-bold tracking-tight text-text">
              {formatCurrency(totals.valuation)}
            </div>
          </div>
        </div>
        <div className="flex flex-col justify-between rounded-xl border border-border bg-surface p-3 shadow-elevation-1">
          <div className="flex items-center justify-between">
            <span className="font-label text-xs font-semibold tracking-wider text-text-muted">{t("inventory.mobileStock.totalSkus")}</span>
          </div>
          <div className="mt-1.5">
            <div className="font-headline text-base font-bold tracking-tight text-text">{totals.totalSkus}</div>
          </div>
        </div>
        <div
          className={clsx(
            "flex flex-col justify-between rounded-xl border p-3 shadow-elevation-1",
            totals.lowCount + totals.outCount > 0 ? "border-danger/40 bg-surface" : "border-border bg-surface"
          )}
        >
          <div className="flex items-center justify-between">
            <span
              className={clsx(
                "font-label text-xs font-semibold tracking-wider",
                totals.lowCount + totals.outCount > 0 ? "text-danger" : "text-text-muted"
              )}
            >
              {t("inventory.mobileStock.reorder")}
            </span>
            {totals.lowCount + totals.outCount > 0 && <AlertTriangle size={15} className="shrink-0 text-danger" aria-hidden="true" />}
          </div>
          <div className="mt-1.5">
            <div
              className={clsx(
                "font-headline text-base font-bold tracking-tight",
                totals.lowCount + totals.outCount > 0 ? "text-danger" : "text-text"
              )}
            >
              {t("inventory.mobileStock.items", { count: totals.lowCount + totals.outCount })}
            </div>
            {totals.outCount > 0 && (
              <div className="font-label text-xs font-medium text-danger">
                {t("inventory.mobileStock.outOfStockCount", { count: totals.outCount })}
              </div>
            )}
          </div>
        </div>
      </div>

      <SearchToolbar>
<SearchInput
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={t("inventory.mobileStock.searchPlaceholder")}
        />
<ListControls sort={sort} onSort={setSort} options={["name", "quantityLow", "quantityHigh"]} />
<div className="scrollbar-hide flex items-center gap-1.5 overflow-x-auto pb-0.5">
        {statusFilters.map((f) => (
          <button
            key={f.key}
            type="button"
            onClick={() => setStatusFilter(f.key)}
            className={clsx(
              "flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 font-label text-xs font-semibold tracking-wide outline-none transition-colors focus-visible:ring-2 focus-visible:ring-primary/40",
              statusFilter === f.key
                ? "bg-text text-surface shadow-elevation-1"
                : "border border-border bg-surface text-text-muted hover:bg-surface-muted"
            )}
          >
            {f.dotClass ? <span className={clsx("h-2 w-2 rounded-full", f.dotClass)} /> : null}
            {f.label}
          </button>
        ))}
      </div>
</SearchToolbar>


      {features.rawMaterials ? (
      <div className="grid grid-cols-2 gap-2 rounded-xl bg-surface-variant p-1">
        <button
          type="button"
          onClick={() => setTypeFilter("products")}
          className={clsx(
            "rounded-lg py-1.5 font-label text-xs font-semibold tracking-wide outline-none transition-colors focus-visible:ring-2 focus-visible:ring-primary/40",
            typeFilter === "products" ? "bg-surface text-text shadow-elevation-1" : "text-text-muted"
          )}
        >
          {t("inventory.mobileStock.products")}
        </button>
        <button
          type="button"
          onClick={() => setTypeFilter("raw-materials")}
          className={clsx(
            "rounded-lg py-1.5 font-label text-xs font-semibold tracking-wide outline-none transition-colors focus-visible:ring-2 focus-visible:ring-primary/40",
            typeFilter === "raw-materials" ? "bg-surface text-text shadow-elevation-1" : "text-text-muted"
          )}
        >
          {t("inventory.mobileStock.rawMaterials")}
        </button>
      </div>
      ) : null}



      {isLoading ? (
        <p className="py-8 text-center text-sm text-text-muted">{t("inventory.mobileStock.loadingInventory")}</p>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-border bg-surface py-12 text-center shadow-card">
          <Package size={22} className="text-text-muted" strokeWidth={1.5} />
          <p className="mt-2 text-sm font-medium text-text">
            {products.length === 0
              ? typeFilter === "raw-materials"
                ? t("inventory.mobileStock.noRawMaterialsYet")
                : t("inventory.mobileStock.noProductsYet")
              : t("inventory.mobileStock.noMatchingResults")}
          </p>
          <p className="mt-0.5 text-xs text-text-muted">
            {products.length === 0
              ? typeFilter === "raw-materials"
                ? t("inventory.mobileStock.noRawMaterialsDescription")
                : t("inventory.mobileStock.noProductsDescription")
              : t("inventory.mobileStock.tryDifferentFilter")}
          </p>
          {products.length === 0 && (
            <Button
              className="mt-3"
              onClick={() => navigate(typeFilter === "raw-materials" ? "/app/inventory/new?type=raw-material" : "/app/inventory/new")}
            >
              {typeFilter === "raw-materials" ? t("inventory.mobileStock.addRawMaterialShort") : t("inventory.mobileStock.addProductShort")}
            </Button>
          )}
        </div>
      ) : (
        <div className="flex flex-col space-y-3">
          {productsPaged.visible.map((product) => (
            <SkuCard
              key={product._id}
              product={product}
              quantity={quantityFor(product)}
              warehouseBreakdown={stockLevels[product._id]?.warehouses ?? {}}
              warehouses={warehouses}
              onAddStock={() => setStockProduct(product)}
              onAssemble={product.bom.length > 0 ? () => setAssembleProductState(product) : undefined}
              onView={() => navigate(`/app/inventory/${product._id}`)}
              onEdit={canEdit ? () => navigate(`/app/inventory/${product._id}/edit`) : undefined}
              onShare={() => void shareProduct(product)}
              onDelete={canDelete ? () => setPendingDelete(product) : undefined}
            />
          ))}
          {productsPaged.footer}
        </div>
      )}

      <Dialog open={stockProduct !== null} onClose={() => setStockProduct(null)} title={t("inventory.mobileStock.addOrAdjustStockTitle")}>
        {stockProduct ? (
          <StockForm
            key={stockProduct._id}
            product={stockProduct}
            onCancel={() => setStockProduct(null)}
            onSubmit={(input) => stockMutation.mutateAsync({ ...input, productId: stockProduct._id })}
          />
        ) : null}
      </Dialog>

      <Dialog
        open={assembleProductState !== null}
        onClose={() => setAssembleProductState(null)}
        title={t("inventory.mobileStock.assembleTitle")}
      >
        {assembleProductState ? (
          <AssembleForm
            key={assembleProductState._id}
            product={assembleProductState}
            onCancel={() => setAssembleProductState(null)}
            onSubmit={(input) => assembleMutation.mutateAsync(input)}
          />
        ) : null}
      </Dialog>

      <Dialog open={pendingDelete !== null} onClose={() => setPendingDelete(null)} title={t("productPage.deleteTitle")}>
        <p className="text-sm text-text-muted">
          <Trans i18nKey="productPage.deleteBody" values={{ name: pendingDelete?.name }} />
        </p>
        <div className="mt-6 flex justify-end gap-3">
          <Button variant="ghost" onClick={() => setPendingDelete(null)}>
            {t("productPage.cancel")}
          </Button>
          <Button variant="danger" isLoading={deleteMutation.isPending} onClick={() => pendingDelete && deleteMutation.mutate(pendingDelete._id)}>
            {t("productPage.delete")}
          </Button>
        </div>
      </Dialog>
    </div>
  );
}

function SkuCard({
  product,
  quantity,
  warehouseBreakdown,
  warehouses,
  onAddStock,
  onAssemble,
  onView,
  onEdit,
  onShare,
  onDelete,
}: {
  product: Product;
  quantity: number;
  warehouseBreakdown: Record<string, number>;
  warehouses: { _id: string; name: string }[];
  onAddStock: () => void;
  onAssemble?: () => void;
  onView: () => void;
  onEdit?: () => void;
  onShare: () => void;
  onDelete?: () => void;
}) {
  const { t } = useTranslation();
  const status = stockStatus(quantity, product.reorderLevel, product.trackStock !== false);
  const badge = statusBadge[status];
  const warehouseNameById = new Map(warehouses.map((w) => [w._id, w.name]));
  const splitLabel =
    Object.keys(warehouseBreakdown).length > 0
      ? Object.entries(warehouseBreakdown)
          .map(([id, qty]) => `${warehouseNameById.get(id) ?? "—"}: ${qty}`)
          .join(" | ")
      : t("inventory.mobileStock.noStockRecorded");

  return (
    <div className="flex flex-col space-y-3 rounded-2xl border border-border bg-surface p-4 shadow-elevation-1">
      <div className="flex items-start justify-between gap-2">
        <Link
          to={`/app/inventory/${product._id}`}
          aria-label={t("productPage.open", { name: product.name })}
          className="-m-1 flex min-w-0 items-start gap-3 rounded-xl p-1 outline-none hover:bg-surface-muted focus-visible:ring-2 focus-visible:ring-primary/40"
        >
          <div className="relative flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-border">
            {product.imageUrl ? (
              <img src={product.imageUrl} alt="" className="h-full w-full object-cover" />
            ) : (
              <Package size={22} strokeWidth={1.5} className="text-icon" aria-hidden="true" />
            )}
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="truncate text-sm font-semibold text-text">{product.name}</span>
            </div>
            <div className="mt-0.5 flex items-center gap-1.5">
              <span className="font-label text-xs font-medium text-text-muted">{t("inventory.qrModal.skuLabel", { sku: product.sku })}</span>
              {product.category ? (
                <>
                  <span className="text-border">•</span>
                  <span className="text-xs text-text-muted">{product.category}</span>
                </>
              ) : null}
            </div>
          </div>
        </Link>
        <span
          className={clsx(
            "flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 font-label text-xs font-semibold",
            badge.className
          )}
        >
          <badge.icon size={13} /> {t(badge.labelKey)}
        </span>
      </div>

      <div className="grid grid-cols-3 gap-2 rounded-xl border border-border bg-surface-muted p-2.5">
        <StatCell label={t("inventory.mobileStock.onHand")} value={`${quantity} ${product.unit}`} />
        <StatCell label={t("inventory.mobileStock.warehouseSplit")} value={splitLabel} small />
        <StatCell label={t("inventory.mobileStock.price")} value={formatCurrency(product.wholesalePrice)} />
      </div>

      <div className="flex gap-1.5">
        {[
          { key: "view", icon: Eye, label: t("productPage.view"), onClick: onView },
          ...(onEdit ? [{ key: "edit", icon: SquarePen, label: t("productPage.edit"), onClick: onEdit }] : []),
          { key: "share", icon: Share2, label: t("productPage.share"), onClick: onShare },
          ...(onDelete ? [{ key: "delete", icon: Trash2, label: t("productPage.delete"), onClick: onDelete, danger: true }] : []),
        ].map((action) => (
          <button
            key={action.key}
            type="button"
            onClick={action.onClick}
            aria-label={`${action.label}: ${product.name}`}
            className={clsx(
              "flex min-h-9 min-w-0 flex-1 items-center justify-center gap-1 rounded-lg border px-1.5 font-label text-xs font-semibold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-primary/40",
              "danger" in action ? "border-danger/25 text-danger hover:bg-danger-container" : "border-border text-text hover:bg-surface-muted"
            )}
          >
            <action.icon size={14} className="shrink-0" aria-hidden="true" />
            <span className="truncate">{action.label}</span>
          </button>
        ))}
      </div>

      <div className={clsx("grid gap-2", onAssemble ? "grid-cols-2" : "grid-cols-1")}>
        <button
          type="button"
          onClick={onAddStock}
          className="flex items-center justify-center gap-1.5 rounded-xl bg-primary py-2 font-label text-xs font-semibold text-on-primary shadow-elevation-1 transition-all active:scale-95 hover:bg-primary-hover"
        >
          <PackagePlus size={16} /> {t("inventory.mobileStock.addOrAdjustStockButton")}
        </button>
        {onAssemble ? (
          <button
            type="button"
            onClick={onAssemble}
            className="flex items-center justify-center gap-1.5 rounded-xl border border-border bg-surface py-2 font-label text-xs font-semibold text-text transition-all active:scale-95 hover:bg-surface-muted"
          >
            <Hammer size={16} /> {t("inventory.mobileStock.assembleButton")}
          </button>
        ) : null}
      </div>
    </div>
  );
}

function StatCell({ label, value, small }: { label: string; value: string; small?: boolean }) {
  return (
    <div className="flex flex-col">
      <span className="font-label text-xs font-semibold tracking-wider text-text-muted">{label}</span>
      <span
        className={clsx(
          "mt-0.5 truncate font-semibold text-text",
          small ? "font-label text-xs" : "font-label text-sm"
        )}
      >
        {value}
      </span>
    </div>
  );
}
