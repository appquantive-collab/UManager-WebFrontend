import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { Archive, ArrowLeft, Package, RotateCcw } from "lucide-react";
import { Button } from "../../components/ui/Button";
import { listArchivedProducts, restoreProduct } from "../../lib/products-api";
import { ApiError } from "../../lib/api";
import { formatCurrency } from "../../lib/format";
import { showError, showSuccess } from "../../lib/toast";

/**
 * Items the shop removed that had stock entries or bills: kept so old bills
 * and reports stay right, out of every normal list, and can be brought back.
 */
export function ArchivedProductsPage() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const archived = useQuery({ queryKey: ["products", "archived"], queryFn: listArchivedProducts });

  const restore = useMutation({
    mutationFn: (id: string) => restoreProduct(id),
    onSuccess: (product) => {
      void queryClient.invalidateQueries({ queryKey: ["products"] });
      showSuccess(t("inventory.archive.restored", { name: product.name }));
    },
    onError: (err) => showError(err instanceof ApiError ? err.message : t("inventory.archive.failed")),
  });

  const rows = archived.data ?? [];

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <div className="flex items-center gap-3">
        <Link to="/app/inventory" aria-label={t("inventory.archive.back")} className="flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-surface text-icon outline-none hover:text-text focus-visible:ring-2 focus-visible:ring-primary/40">
          <ArrowLeft size={18} className="rtl:rotate-180" aria-hidden="true" />
        </Link>
        <div className="min-w-0">
          <h1 className="flex items-center gap-2 text-lg font-bold text-text">
            <Archive size={19} className="text-icon" aria-hidden="true" />
            {t("inventory.archive.title")}
          </h1>
          <p className="text-sm text-text-muted">{t("inventory.archive.intro")}</p>
        </div>
      </div>

      {archived.isLoading ? (
        <div className="space-y-2">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-16 animate-pulse rounded-2xl bg-surface-variant" />
          ))}
        </div>
      ) : rows.length === 0 ? (
        <div className="flex flex-col items-center rounded-2xl border border-dashed border-border bg-surface px-6 py-12 text-center">
          <Archive size={34} strokeWidth={1.5} className="text-icon" aria-hidden="true" />
          <p className="mt-3 text-sm font-semibold text-text">{t("inventory.archive.empty")}</p>
        </div>
      ) : (
        <ul className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-surface shadow-card">
          {rows.map((p) => (
            <li key={p._id} className="flex items-center gap-3 px-4 py-3">
              {p.imageUrl ? (
                <img src={p.imageUrl} alt="" className="h-11 w-11 shrink-0 rounded-xl border border-border object-cover opacity-80" />
              ) : (
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-border text-icon">
                  <Package size={18} aria-hidden="true" />
                </span>
              )}
              <div className="min-w-0 flex-1">
                <Link to={`/app/inventory/${p._id}`} className="block truncate text-sm font-semibold text-text hover:underline">
                  {p.name}
                </Link>
                <p className="truncate text-xs text-text-muted">
                  {p.sku}
                  {p.retailPrice ? ` · ${formatCurrency(p.retailPrice)}` : ""}
                </p>
              </div>
              <Button size="sm" variant="secondary" isLoading={restore.isPending && restore.variables === p._id} onClick={() => restore.mutate(p._id)}>
                <RotateCcw size={14} className="me-1" aria-hidden="true" />
                {t("inventory.archive.restore")}
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
