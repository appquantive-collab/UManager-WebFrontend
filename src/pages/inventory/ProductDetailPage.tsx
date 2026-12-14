import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import clsx from "clsx";
import {
  AlertTriangle,
  ArrowLeft,
  Boxes,
  ChevronRight,
  Factory,
  ImagePlus,
  Layers,
  Package,
  PackagePlus,
  Plus,
  QrCode,
  SquarePen,
  Star,
  Trash2,
  X,
} from "lucide-react";
import { Button } from "../../components/ui/Button";
import { Dialog } from "../../components/ui/Dialog";
import { inputClass } from "../../components/page/kit";
import { ProductQrModal } from "../../components/inventory/ProductQrModal";
import { VariantsModal } from "../../components/inventory/VariantsModal";
import { ImageCropDialog } from "../../components/inventory/ImageCropDialog";
import { deleteProduct, getProduct, listProducts, updateProduct, uploadProductImage, type BomLine, type Product } from "../../lib/products-api";
import { createStockMovement, getProductStockLevel, listWarehouses, type CreateMovementInput } from "../../lib/stock-api";
import { assembleProduct, getProducibleQuantity } from "../../lib/assembly-api";
import { useAuthStore } from "../../lib/auth-store";
import { errorMessage } from "../../lib/api-errors";
import { showError, showSuccess } from "../../lib/toast";
import { StockForm } from "./StockForm";
import { AssembleForm } from "./AssembleForm";

const MAX_PHOTOS = 8;
const money = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 });

/** Every photo of an item, main one first (old items only have imageUrl). */
export function productPhotos(product: Pick<Product, "images" | "imageUrl">): string[] {
  if (product.images?.length) return product.images;
  return product.imageUrl ? [product.imageUrl] : [];
}

function Section({ title, hint, action, children }: { title: string; hint?: string; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-border bg-surface p-4 shadow-card sm:p-5">
      <div className="mb-3 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-[0.9375rem] font-bold text-text">{title}</h2>
          {hint ? <p className="mt-0.5 text-xs text-text-muted">{hint}</p> : null}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

function PriceTile({ label, value, tone }: { label: string; value: string; tone?: "success" | "danger" }) {
  return (
    <div className="rounded-xl border border-border bg-surface-muted px-3 py-2.5">
      <p className="text-[0.6875rem] font-semibold uppercase tracking-wide text-text-subtle">{label}</p>
      <p className={clsx("mt-0.5 text-sm font-bold tabular-nums", tone === "success" ? "text-success" : tone === "danger" ? "text-danger" : "text-text")}>{value}</p>
    </div>
  );
}

interface DraftLine extends BomLine {
  key: string;
}
let lineSeq = 0;
const draftLine = (line?: BomLine): DraftLine => {
  lineSeq += 1;
  return { rawMaterialId: line?.rawMaterialId ?? "", quantity: line?.quantity ?? 1, unit: line?.unit ?? "pcs", key: `l${lineSeq}` };
};
const sameBom = (a: BomLine[], b: BomLine[]) =>
  a.length === b.length && a.every((line, i) => line.rawMaterialId === b[i].rawMaterialId && line.quantity === b[i].quantity && line.unit === b[i].unit);

export function ProductDetailPage() {
  const { t } = useTranslation();
  const { id = "" } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const role = useAuthStore((state) => state.user?.role);
  const canEdit = role !== "SALESMAN";
  const canDelete = role === "OWNER" || role === "MANAGER" || role === "SUPER_ADMIN";

  const productQuery = useQuery({ queryKey: ["product", id], queryFn: () => getProduct(id), enabled: Boolean(id) });
  const allQuery = useQuery({ queryKey: ["products", "all"], queryFn: () => listProducts() });
  const stockQuery = useQuery({ queryKey: ["stock-level", id], queryFn: () => getProductStockLevel(id), enabled: Boolean(id) });
  const warehousesQuery = useQuery({ queryKey: ["warehouses"], queryFn: listWarehouses });
  const product = productQuery.data;
  const hasBom = Boolean(product && !product.isRawMaterial && product.bom.length > 0);
  const producibleQuery = useQuery({ queryKey: ["producible", id], queryFn: () => getProducibleQuantity(id), enabled: hasBom });

  const [stockOpen, setStockOpen] = useState(false);
  const [assembleOpen, setAssembleOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [qrOpen, setQrOpen] = useState(false);
  const [variantsOpen, setVariantsOpen] = useState(false);
  const [activePhoto, setActivePhoto] = useState(0);
  const [draft, setDraft] = useState<DraftLine[]>([]);
  const [pendingPhoto, setPendingPhoto] = useState<File | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  // Start the raw-material editor from the saved list (and again after each save / item change).
  const savedBomKey = product ? `${product._id}:${JSON.stringify(product.bom)}` : "";
  useEffect(() => {
    if (product) setDraft(product.bom.map((line) => draftLine(line)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [savedBomKey]);
  useEffect(() => setActivePhoto(0), [id]);

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ["product", id] });
    queryClient.invalidateQueries({ queryKey: ["products"] });
  };

  const updateMutation = useMutation({
    mutationFn: (input: Parameters<typeof updateProduct>[1]) => updateProduct(id, input),
    onSuccess: (saved) => {
      queryClient.setQueryData(["product", id], saved);
      refresh();
    },
    onError: (err) => showError(errorMessage(err, t)),
  });

  const uploadMutation = useMutation({
    mutationFn: async (file: File) => {
      const { url } = await uploadProductImage(file);
      return updateProduct(id, { images: [...photos, url].slice(0, MAX_PHOTOS) });
    },
    onSuccess: (saved) => {
      queryClient.setQueryData(["product", id], saved);
      refresh();
      setActivePhoto(productPhotos(saved).length - 1);
      setPendingPhoto(null);
      showSuccess(t("productPage.photoSaved"));
    },
    onError: (err) => showError(errorMessage(err, t)),
  });

  const stockMutation = useMutation({
    mutationFn: (input: CreateMovementInput) => createStockMovement(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["stock-level", id] });
      queryClient.invalidateQueries({ queryKey: ["stock-levels"] });
      setStockOpen(false);
    },
  });

  const assembleMutation = useMutation({
    mutationFn: (input: { warehouseId: string; quantity: number; note?: string }) => assembleProduct({ ...input, productId: id }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["stock-level"] });
      queryClient.invalidateQueries({ queryKey: ["stock-levels"] });
      queryClient.invalidateQueries({ queryKey: ["producible", id] });
      setAssembleOpen(false);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async () => (await deleteProduct(id)) as unknown as { archived?: boolean } | undefined,
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: ["products"] });
      showSuccess(result?.archived ? t("productPage.archivedToast") : t("productPage.deleted"));
      navigate("/app/inventory", { replace: true });
    },
    onError: (err) => showError(errorMessage(err, t)),
  });

  const all = useMemo(() => allQuery.data ?? [], [allQuery.data]);
  const photos = product ? productPhotos(product) : [];
  const siblings = product?.variantGroup ? all.filter((p) => p.variantGroup === product.variantGroup && p.isActive !== false) : [];
  const rawMaterials = all.filter((p) => p.isRawMaterial && p._id !== id && p.isActive !== false);
  const usedIn = product?.isRawMaterial ? all.filter((p) => p.bom.some((line) => line.rawMaterialId === id)) : [];
  const nameById = new Map(all.map((p) => [p._id, p]));
  const warehouseName = new Map((warehousesQuery.data ?? []).map((w) => [w._id, w.name]));
  const validDraft = draft.filter((line) => line.rawMaterialId && line.quantity > 0).map(({ rawMaterialId, quantity, unit }) => ({ rawMaterialId, quantity, unit }));
  const bomDirty = product ? !sameBom(validDraft, product.bom) || validDraft.length !== draft.length : false;

  if (productQuery.isLoading) {
    return <div className="mx-auto max-w-5xl rounded-2xl border border-border bg-surface p-6 text-sm text-text-muted shadow-card">{t("productPage.loading")}</div>;
  }
  if (!product) {
    return (
      <div className="mx-auto max-w-5xl space-y-3">
        <BackLink />
        <div className="rounded-2xl border border-border bg-surface p-6 text-sm text-danger shadow-card">{t("productPage.loadFailed")}</div>
      </div>
    );
  }

  const tracked = product.trackStock !== false;
  const total = stockQuery.data?.total ?? 0;
  const low = tracked && total <= product.reorderLevel;
  const margin = product.purchasePrice > 0 ? ((product.wholesalePrice - product.purchasePrice) / product.purchasePrice) * 100 : null;
  const mainPhoto = photos[Math.min(activePhoto, Math.max(0, photos.length - 1))];

  const setPhotos = (next: string[]) => updateMutation.mutate({ images: next });

  return (
    <div className="mx-auto max-w-5xl space-y-4 pb-10">
      <BackLink />

      {/* ---------- Header ---------- */}
      <div className="flex flex-wrap items-start gap-3 rounded-2xl border border-border bg-surface p-4 shadow-card">
        <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-border bg-surface-muted">
          {photos[0] ? <img src={photos[0]} alt="" className="h-full w-full object-cover" /> : <Package size={24} strokeWidth={1.5} className="text-icon" aria-hidden="true" />}
        </div>
        <div className="min-w-0 flex-1">
          <h1 className="text-lg font-bold leading-tight text-text">{product.name}</h1>
          <p className="mt-0.5 text-xs text-text-muted">
            {product.sku}
            {product.category ? ` · ${product.category}` : ""}
            {product.size || product.color ? ` · ${[product.size, product.color].filter(Boolean).join(" / ")}` : ""}
          </p>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {product.isRawMaterial ? <span className="rounded-full bg-info-container px-2 py-0.5 text-[0.6875rem] font-semibold text-info">{t("productPage.rawMaterial")}</span> : null}
            {tracked ? (
              <span className={clsx("rounded-full px-2 py-0.5 text-[0.6875rem] font-semibold", total <= 0 ? "bg-danger text-white" : low ? "bg-warning-container text-warning" : "bg-success-container text-success")}>
                {t("productPage.onHand")}: {total} {product.unit}
              </span>
            ) : null}
          </div>
        </div>
        <div className="flex w-full flex-wrap gap-2 sm:w-auto">
          <Button size="sm" variant="secondary" onClick={() => setQrOpen(true)}>
            <QrCode size={15} aria-hidden="true" /> {t("productPage.qr")}
          </Button>
          {canEdit ? (
            <Button size="sm" variant="secondary" onClick={() => navigate(`/app/inventory/${id}/edit`)}>
              <SquarePen size={15} aria-hidden="true" /> {t("productPage.edit")}
            </Button>
          ) : null}
          {canDelete ? (
            <Button size="sm" variant="danger" onClick={() => setDeleteOpen(true)}>
              <Trash2 size={15} aria-hidden="true" /> {t("productPage.delete")}
            </Button>
          ) : null}
        </div>
        {product.isActive === false ? (
          <p className="flex w-full items-center gap-2 rounded-xl bg-warning-container px-3 py-2 text-xs font-medium text-warning">
            <AlertTriangle size={14} aria-hidden="true" /> {t("productPage.archived")}
          </p>
        ) : null}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-4">
          {/* ---------- Photos ---------- */}
          <Section
            title={t("productPage.photosTitle")}
            hint={t("productPage.photosHint")}
            action={
              canEdit && photos.length < MAX_PHOTOS ? (
                <Button size="sm" variant="secondary" isLoading={uploadMutation.isPending} onClick={() => fileRef.current?.click()}>
                  <ImagePlus size={15} aria-hidden="true" /> <span className="whitespace-nowrap">{uploadMutation.isPending ? t("productPage.uploading") : t("productPage.addPhoto")}</span>
                </Button>
              ) : null
            }
          >
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = "";
                if (file) setPendingPhoto(file);
              }}
            />
            {mainPhoto ? (
              <>
                <div className="aspect-square w-full overflow-hidden rounded-xl border border-border bg-surface-muted sm:aspect-[4/3]">
                  <img src={mainPhoto} alt={product.name} className="h-full w-full object-contain" />
                </div>
                <ul className="mt-3 flex flex-wrap gap-2">
                  {photos.map((url, index) => (
                    <li key={url} className="relative">
                      <button
                        type="button"
                        onClick={() => setActivePhoto(index)}
                        aria-label={`${t("productPage.photosTitle")} ${index + 1}`}
                        className={clsx(
                          "h-16 w-16 overflow-hidden rounded-lg border-2 outline-none focus-visible:ring-2 focus-visible:ring-primary/40",
                          index === activePhoto ? "border-primary" : "border-border"
                        )}
                      >
                        <img src={url} alt="" className="h-full w-full object-cover" />
                      </button>
                      {index === 0 ? (
                        <span className="pointer-events-none absolute bottom-1 left-1 rounded bg-primary px-1 text-[0.5625rem] font-bold text-white">{t("productPage.main")}</span>
                      ) : null}
                      {canEdit ? (
                        <div className="absolute -right-1.5 -top-1.5 flex gap-1">
                          {index > 0 ? (
                            <button
                              type="button"
                              title={t("productPage.makeMain")}
                              aria-label={t("productPage.makeMain")}
                              disabled={updateMutation.isPending}
                              onClick={() => {
                                setPhotos([url, ...photos.filter((p) => p !== url)]);
                                setActivePhoto(0);
                              }}
                              className="flex h-6 w-6 items-center justify-center rounded-full border border-border bg-surface text-warning shadow-elevation-1 outline-none hover:border-primary focus-visible:ring-2 focus-visible:ring-primary/40"
                            >
                              <Star size={12} aria-hidden="true" />
                            </button>
                          ) : null}
                          <button
                            type="button"
                            title={t("productPage.removePhoto")}
                            aria-label={t("productPage.removePhoto")}
                            disabled={updateMutation.isPending}
                            onClick={() => {
                              setPhotos(photos.filter((p) => p !== url));
                              setActivePhoto(0);
                            }}
                            className="flex h-6 w-6 items-center justify-center rounded-full border border-border bg-surface text-danger shadow-elevation-1 outline-none hover:border-danger focus-visible:ring-2 focus-visible:ring-danger/40"
                          >
                            <X size={12} aria-hidden="true" />
                          </button>
                        </div>
                      ) : null}
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <button
                type="button"
                disabled={!canEdit || uploadMutation.isPending}
                onClick={() => fileRef.current?.click()}
                className="flex w-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border py-10 text-sm text-text-muted outline-none enabled:hover:border-primary focus-visible:ring-2 focus-visible:ring-primary/40"
              >
                <ImagePlus size={24} strokeWidth={1.5} className="text-icon" aria-hidden="true" />
                {t("productPage.noPhotos")}
              </button>
            )}
          </Section>

          {/* ---------- Pricing ---------- */}
          <Section
            title={t("productPage.pricingTitle")}
            action={
              canEdit ? (
                <Button size="sm" variant="ghost" onClick={() => navigate(`/app/inventory/${id}/edit`)}>
                  <SquarePen size={15} aria-hidden="true" /> {t("productPage.edit")}
                </Button>
              ) : null
            }
          >
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {!product.isRawMaterial ? <PriceTile label={t("productPage.retail")} value={money.format(product.retailPrice)} /> : null}
              {!product.isRawMaterial ? <PriceTile label={t("productPage.wholesale")} value={money.format(product.wholesalePrice)} /> : null}
              <PriceTile label={t("productPage.purchase")} value={money.format(product.purchasePrice)} />
              {!product.isRawMaterial ? (
                <PriceTile label={t("productPage.minimum")} value={product.minimumPrice ? money.format(product.minimumPrice) : t("productPage.notSet")} />
              ) : null}
              {!product.isRawMaterial && margin !== null ? (
                <PriceTile label={t("productPage.margin")} value={`${margin.toFixed(1)}%`} tone={margin < 0 ? "danger" : "success"} />
              ) : null}
              <PriceTile label={t("productPage.gst")} value={`${product.gstPercent ?? 0}%`} />
              <PriceTile label={t("productPage.unit")} value={product.altUnit ? `${product.unit} · 1 ${product.altUnit.name} = ${product.altUnit.factor}` : product.unit} />
              {product.hsn ? <PriceTile label={t("productPage.hsn")} value={product.hsn} /> : null}
            </div>
          </Section>
        </div>

        <div className="space-y-4">
          {/* ---------- Stock ---------- */}
          <Section
            title={t("productPage.stockTitle")}
            hint={tracked ? t("productPage.reorderAt", { level: product.reorderLevel }) : undefined}
            action={
              tracked ? (
                <Button size="sm" onClick={() => setStockOpen(true)}>
                  <PackagePlus size={15} aria-hidden="true" /> {t("productPage.addStock")}
                </Button>
              ) : null
            }
          >
            {!tracked ? (
              <p className="text-sm text-text-muted">{t("productPage.notTracked")}</p>
            ) : (
              <>
                <p className={clsx("text-2xl font-bold tabular-nums", total <= 0 ? "text-danger" : low ? "text-warning" : "text-text")}>
                  {total} <span className="text-sm font-semibold text-text-muted">{product.unit}</span>
                </p>
                {Object.keys(stockQuery.data?.warehouses ?? {}).length ? (
                  <ul className="mt-2 divide-y divide-border rounded-xl border border-border">
                    {Object.entries(stockQuery.data?.warehouses ?? {}).map(([warehouseId, qty]) => (
                      <li key={warehouseId} className="flex items-center justify-between px-3 py-2 text-sm">
                        <span className="text-text">{warehouseName.get(warehouseId) ?? "—"}</span>
                        <span className="font-semibold tabular-nums text-text">{qty}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-1 text-xs text-text-muted">{t("productPage.noStock")}</p>
                )}
              </>
            )}
          </Section>

          {/* ---------- Raw materials (what this item is made of) ---------- */}
          {!product.isRawMaterial ? (
            <Section
              title={t("productPage.bomTitle")}
              hint={t("productPage.bomHint", { unit: product.unit })}
              action={
                hasBom && tracked ? (
                  <Button size="sm" variant="secondary" onClick={() => setAssembleOpen(true)}>
                    <Factory size={15} aria-hidden="true" /> {t("productPage.assemble")}
                  </Button>
                ) : null
              }
            >
              {hasBom && producibleQuery.data ? (
                <p className="mb-2 rounded-lg bg-success-container px-3 py-1.5 text-xs font-semibold text-success">
                  {t("productPage.canMake", { count: producibleQuery.data.producibleQuantity })}
                </p>
              ) : null}
              {draft.length === 0 ? <p className="text-sm text-text-muted">{t("productPage.bomEmpty")}</p> : null}
              <ul className="space-y-2">
                {draft.map((line) => {
                  const material = nameById.get(line.rawMaterialId);
                  return (
                    <li key={line.key} className="grid grid-cols-[minmax(0,1fr)_5.5rem_auto_auto_auto] items-center gap-2 rounded-xl border border-border p-2">
                      {canEdit ? (
                        <select
                          aria-label={t("productPage.selectRawMaterial")}
                          className={inputClass}
                          value={line.rawMaterialId}
                          onChange={(e) => {
                            const picked = nameById.get(e.target.value);
                            setDraft((rows) => rows.map((row) => (row.key === line.key ? { ...row, rawMaterialId: e.target.value, unit: picked?.unit ?? row.unit } : row)));
                          }}
                        >
                          <option value="">{t("productPage.selectRawMaterial")}</option>
                          {rawMaterials.map((rm) => (
                            <option key={rm._id} value={rm._id}>
                              {rm.name}
                            </option>
                          ))}
                          {line.rawMaterialId && !rawMaterials.some((rm) => rm._id === line.rawMaterialId) ? (
                            <option value={line.rawMaterialId}>{material?.name ?? line.rawMaterialId}</option>
                          ) : null}
                        </select>
                      ) : (
                        <span className="min-w-0 truncate text-sm font-medium text-text">{material?.name ?? "—"}</span>
                      )}
                      <input
                        type="number"
                        inputMode="decimal"
                        min={0}
                        step="any"
                        aria-label={t("productPage.quantity")}
                        disabled={!canEdit}
                        className={inputClass}
                        value={Number.isFinite(line.quantity) ? line.quantity : ""}
                        onChange={(e) => {
                          const quantity = Number(e.target.value);
                          setDraft((rows) => rows.map((row) => (row.key === line.key ? { ...row, quantity } : row)));
                        }}
                      />
                      <span className="text-xs font-semibold text-text-muted">{line.unit}</span>
                      {material ? (
                        <Link to={`/app/inventory/${material._id}`} aria-label={t("productPage.open", { name: material.name })} className="flex h-8 w-8 items-center justify-center rounded-full text-text-muted hover:bg-surface-muted hover:text-text">
                          <ChevronRight size={16} aria-hidden="true" />
                        </Link>
                      ) : (
                        <span />
                      )}
                      {canEdit ? (
                        <button
                          type="button"
                          aria-label={t("productPage.remove")}
                          title={t("productPage.remove")}
                          onClick={() => setDraft((rows) => rows.filter((row) => row.key !== line.key))}
                          className="flex h-8 w-8 items-center justify-center rounded-full text-danger outline-none hover:bg-danger-container focus-visible:ring-2 focus-visible:ring-danger/40"
                        >
                          <Trash2 size={15} aria-hidden="true" />
                        </button>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
              {canEdit ? (
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  {rawMaterials.length > 0 ? (
                    <Button size="sm" variant="secondary" onClick={() => setDraft((rows) => [...rows, draftLine()])}>
                      <Plus size={15} aria-hidden="true" /> {t("productPage.addRawMaterial")}
                    </Button>
                  ) : (
                    <p className="text-xs text-text-muted">
                      {t("productPage.noRawMaterials")}{" "}
                      <Link to="/app/inventory/new?type=raw-material" className="font-semibold text-primary hover:underline">
                        {t("productPage.createRawMaterial")}
                      </Link>
                    </p>
                  )}
                  {bomDirty ? (
                    <>
                      <span className="text-xs font-medium text-warning">{t("productPage.unsaved")}</span>
                      <Button
                        size="sm"
                        className="ms-auto"
                        isLoading={updateMutation.isPending}
                        onClick={() =>
                          updateMutation.mutate(
                            { bom: validDraft },
                            {
                              onSuccess: () => {
                                queryClient.invalidateQueries({ queryKey: ["producible", id] });
                                showSuccess(t("productPage.bomSaved"));
                              },
                            }
                          )
                        }
                      >
                        {t("productPage.save")}
                      </Button>
                    </>
                  ) : null}
                </div>
              ) : null}
            </Section>
          ) : (
            <Section title={t("productPage.usedInTitle")} hint={t("productPage.usedInHint")}>
              {usedIn.length === 0 ? (
                <p className="text-sm text-text-muted">{t("productPage.usedInEmpty")}</p>
              ) : (
                <ul className="divide-y divide-border rounded-xl border border-border">
                  {usedIn.map((item) => {
                    const line = item.bom.find((l) => l.rawMaterialId === id);
                    return (
                      <li key={item._id}>
                        <Link to={`/app/inventory/${item._id}`} className="flex items-center gap-2 px-3 py-2 text-sm hover:bg-surface-muted">
                          <Boxes size={15} className="shrink-0 text-icon" aria-hidden="true" />
                          <span className="min-w-0 flex-1 truncate font-medium text-text">{item.name}</span>
                          <span className="shrink-0 text-xs text-text-muted">
                            {line?.quantity} {line?.unit}
                          </span>
                          <ChevronRight size={15} className="shrink-0 text-text-muted" aria-hidden="true" />
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </Section>
          )}

          {/* ---------- Variants ---------- */}
          {!product.isRawMaterial ? (
            <Section
              title={t("productPage.variantsTitle")}
              hint={t("productPage.variantsHint")}
              action={
                canEdit ? (
                  <Button size="sm" variant="secondary" onClick={() => setVariantsOpen(true)}>
                    <Layers size={15} aria-hidden="true" /> {t("productPage.addVariants")}
                  </Button>
                ) : null
              }
            >
              {siblings.length <= 1 ? (
                <p className="text-sm text-text-muted">{t("productPage.variantsEmpty")}</p>
              ) : (
                <ul className="divide-y divide-border rounded-xl border border-border">
                  {siblings.map((item) => {
                    const current = item._id === id;
                    const label = [item.size, item.color].filter(Boolean).join(" / ") || item.name;
                    return (
                      <li key={item._id}>
                        <Link
                          to={`/app/inventory/${item._id}`}
                          aria-current={current ? "page" : undefined}
                          className={clsx("flex items-center gap-2 px-3 py-2 text-sm hover:bg-surface-muted", current && "bg-primary/5")}
                        >
                          <span className="min-w-0 flex-1 truncate font-medium text-text">{label}</span>
                          {current ? <span className="shrink-0 rounded-full bg-primary px-2 py-0.5 text-[0.625rem] font-bold text-white">{t("productPage.thisOne")}</span> : null}
                          <span className="shrink-0 tabular-nums text-text-muted">{money.format(item.retailPrice)}</span>
                          <ChevronRight size={15} className="shrink-0 text-text-muted" aria-hidden="true" />
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </Section>
          ) : null}
        </div>
      </div>

      <Dialog open={stockOpen} onClose={() => setStockOpen(false)} title={t("productPage.addStock")}>
        {stockOpen ? (
          <StockForm product={product} onCancel={() => setStockOpen(false)} onSubmit={(input) => stockMutation.mutateAsync({ ...input, productId: id })} />
        ) : null}
      </Dialog>

      <Dialog open={assembleOpen} onClose={() => setAssembleOpen(false)} title={t("productPage.assemble")}>
        {assembleOpen ? <AssembleForm product={product} onCancel={() => setAssembleOpen(false)} onSubmit={(input) => assembleMutation.mutateAsync(input)} /> : null}
      </Dialog>

      <Dialog open={deleteOpen} onClose={() => setDeleteOpen(false)} title={t("productPage.deleteTitle")}>
        <p className="text-sm text-text-muted">{t("productPage.deleteBody", { name: product.name })}</p>
        {usedIn.length > 0 ? (
          <p className="mt-3 flex items-start gap-2 rounded-xl bg-warning-container px-3 py-2 text-xs font-medium text-warning">
            <AlertTriangle size={14} className="mt-0.5 shrink-0" aria-hidden="true" />
            {t("productPage.deleteUsedIn", { count: usedIn.length })}
          </p>
        ) : null}
        <div className="mt-6 flex justify-end gap-3">
          <Button variant="ghost" onClick={() => setDeleteOpen(false)}>
            {t("productPage.cancel")}
          </Button>
          <Button variant="danger" disabled={usedIn.length > 0} isLoading={deleteMutation.isPending} onClick={() => deleteMutation.mutate()}>
            {t("productPage.delete")}
          </Button>
        </div>
      </Dialog>

      <ImageCropDialog
        file={pendingPhoto}
        busy={uploadMutation.isPending}
        onCancel={() => setPendingPhoto(null)}
        onDone={(cropped) => uploadMutation.mutate(cropped)}
      />

      <ProductQrModal productId={qrOpen ? id : null} productName={product.name} onClose={() => setQrOpen(false)} />

      <VariantsModal
        open={variantsOpen}
        onClose={() => setVariantsOpen(false)}
        preset={{
          baseName: product.variantGroup || product.name,
          retail: product.retailPrice,
          cost: product.purchasePrice,
          gst: product.gstPercent,
          hsn: product.hsn,
          unit: product.unit,
          category: product.category,
        }}
        onCreated={() => {
          // A single item becomes the first of its design group.
          if (!product.variantGroup) updateMutation.mutate({ variantGroup: product.name });
        }}
      />
    </div>
  );
}

function BackLink() {
  const { t } = useTranslation();
  return (
    <Link
      to="/app/inventory"
      className="inline-flex min-h-9 items-center gap-1.5 rounded-lg px-2 text-sm font-semibold text-text-muted outline-none hover:bg-surface-muted hover:text-text focus-visible:ring-2 focus-visible:ring-primary/40"
    >
      <ArrowLeft size={16} aria-hidden="true" /> {t("productPage.back")}
    </Link>
  );
}
