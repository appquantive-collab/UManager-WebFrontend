import { SearchInput } from "../../components/ui/SearchInput";
import { useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { BookOpen, Check, Copy, ExternalLink, Globe, ImagePlus, MessageCircle, Package, Pencil, Plus, Trash2 } from "lucide-react";
import clsx from "clsx";
import { Button } from "../../components/ui/Button";
import { Dialog } from "../../components/ui/Dialog";
import { inputClass } from "../../components/page/kit";
import { ImageCropDialog } from "../../components/inventory/ImageCropDialog";
import { listProducts, uploadProductImage, type Product } from "../../lib/products-api";
import {
  CATALOGUE_THEMES,
  catalogueLink,
  createCatalogue,
  deleteCatalogue,
  listCatalogues,
  updateCatalogue,
  type Catalogue,
  type CatalogueInput,
  type CataloguePrice,
  type CatalogueSite,
  type CatalogueTheme,
} from "../../lib/catalogues-api";
import { ApiError } from "../../lib/api";
import { formatCurrency } from "../../lib/format";
import { showError, showSuccess } from "../../lib/toast";
import { whatsappShareUrl } from "../../lib/marketing";

/**
 * Catalogues: pick items, choose whether prices show, set up the shop's
 * website (theme, logo, about, contact) and send the link on WhatsApp.
 */
export function CataloguesPage() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const list = useQuery({ queryKey: ["catalogues"], queryFn: listCatalogues });
  const [editing, setEditing] = useState<Catalogue | "new" | null>(null);
  const [deleting, setDeleting] = useState<Catalogue | null>(null);

  const remove = useMutation({
    mutationFn: (id: string) => deleteCatalogue(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["catalogues"] });
      setDeleting(null);
      showSuccess(t("catalogue.deleted"));
    },
    onError: (err) => showError(err instanceof ApiError ? err.message : t("catalogue.failed")),
  });

  const share = (c: Catalogue) => {
    const text = t("catalogue.shareText", { title: c.title, link: catalogueLink(c.token) });
    window.open(whatsappShareUrl(text), "_blank", "noopener");
  };
  const copy = async (c: Catalogue) => {
    try {
      await navigator.clipboard.writeText(catalogueLink(c.token));
      showSuccess(t("catalogue.linkCopied"));
    } catch {
      showError(t("catalogue.copyFailed"));
    }
  };

  const rows = list.data ?? [];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-2xl text-sm text-text-muted">{t("catalogue.intro")}</p>
        <Button onClick={() => setEditing("new")}>
          <Plus size={18} aria-hidden="true" />
          {t("catalogue.new")}
        </Button>
      </div>

      {list.isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-40 animate-pulse rounded-2xl bg-surface-variant" />
          ))}
        </div>
      ) : rows.length === 0 ? (
        <div className="flex flex-col items-center rounded-2xl border border-dashed border-border bg-surface px-6 py-12 text-center shadow-card">
          <BookOpen size={36} strokeWidth={1.5} className="text-icon" aria-hidden="true" />
          <p className="mt-3 text-base font-bold text-text">{t("catalogue.emptyTitle")}</p>
          <p className="mt-1 max-w-md text-sm text-text-muted">{t("catalogue.emptyBody")}</p>
          <Button className="mt-5" onClick={() => setEditing("new")}>
            <Plus size={18} aria-hidden="true" />
            {t("catalogue.new")}
          </Button>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {rows.map((c) => (
            <article key={c._id} className="flex flex-col rounded-2xl border border-border bg-surface p-5 shadow-card">
              <div className="flex items-start gap-3">
                {c.site?.logoUrl ? (
                  <img src={c.site.logoUrl} alt="" className="h-11 w-11 shrink-0 rounded-xl border border-border object-cover" />
                ) : (
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary-container text-primary">
                    <BookOpen size={20} aria-hidden="true" />
                  </span>
                )}
                <div className="min-w-0 flex-1">
                  <h3 className="truncate text-base font-bold text-text">{c.title}</h3>
                  <p className="mt-0.5 text-xs text-text-muted">
                    {t("catalogue.itemsCount", { count: c.productCount ?? c.productIds.length })} · {t(`catalogue.priceMode.${c.price}`)}
                    {c.showStock ? ` · ${t("catalogue.withStock")}` : ""}
                  </p>
                  <span className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-surface-muted px-2 py-0.5 text-xs font-semibold text-text-subtle">
                    <Globe size={12} aria-hidden="true" />
                    {t("catalogue.websiteBadge", { theme: t(`catalogue.site.themes.${c.site?.theme ?? "bazaar"}`) })}
                  </span>
                </div>
              </div>
              {c.note ? <p className="mt-3 line-clamp-2 text-sm text-text-subtle">{c.note}</p> : null}
              <div className="mt-auto flex flex-wrap gap-2 pt-4">
                <Button className="flex-1" onClick={() => share(c)}>
                  <MessageCircle size={16} aria-hidden="true" />
                  {t("catalogue.shareWhatsApp")}
                </Button>
                <a
                  href={`/c/${c.token}`}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={t("catalogue.open")}
                  title={t("catalogue.open")}
                  className="flex h-11 w-11 items-center justify-center rounded-xl border border-border text-icon outline-none hover:text-text focus-visible:ring-2 focus-visible:ring-primary/40"
                >
                  <ExternalLink size={17} aria-hidden="true" />
                </a>
                <button type="button" onClick={() => void copy(c)} aria-label={t("catalogue.copyLink")} title={t("catalogue.copyLink")} className="flex h-11 w-11 items-center justify-center rounded-xl border border-border text-icon outline-none hover:text-text focus-visible:ring-2 focus-visible:ring-primary/40">
                  <Copy size={17} aria-hidden="true" />
                </button>
                <button type="button" onClick={() => setEditing(c)} aria-label={t("catalogue.edit")} title={t("catalogue.edit")} className="flex h-11 w-11 items-center justify-center rounded-xl border border-border text-icon outline-none hover:text-text focus-visible:ring-2 focus-visible:ring-primary/40">
                  <Pencil size={17} aria-hidden="true" />
                </button>
                <button type="button" onClick={() => setDeleting(c)} aria-label={t("catalogue.delete")} title={t("catalogue.delete")} className="flex h-11 w-11 items-center justify-center rounded-xl border border-border text-icon outline-none hover:text-danger focus-visible:ring-2 focus-visible:ring-primary/40">
                  <Trash2 size={17} aria-hidden="true" />
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {editing ? <CatalogueBuilder initial={editing === "new" ? null : editing} onClose={() => setEditing(null)} /> : null}

      <Dialog
        open={deleting !== null}
        onClose={() => setDeleting(null)}
        title={t("catalogue.deleteTitle")}
        footer={
          <>
            <Button variant="ghost" onClick={() => setDeleting(null)}>
              {t("common.cancel")}
            </Button>
            <Button variant="danger" isLoading={remove.isPending} onClick={() => deleting && remove.mutate(deleting._id)}>
              {t("catalogue.delete")}
            </Button>
          </>
        }
      >
        <p className="text-sm text-text-muted">{t("catalogue.deleteBody", { title: deleting?.title ?? "" })}</p>
      </Dialog>
    </div>
  );
}

const PRICE_MODES: CataloguePrice[] = ["retail", "wholesale", "hidden"];

/** Make or change a catalogue: name, which price shows, which items. */
function CatalogueBuilder({ initial, onClose }: { initial: Catalogue | null; onClose: () => void }) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const products = useQuery({ queryKey: ["products"], queryFn: () => listProducts() });
  const [title, setTitle] = useState(initial?.title ?? t("catalogue.defaultTitle"));
  const [note, setNote] = useState(initial?.note ?? "");
  const [price, setPrice] = useState<CataloguePrice>(initial?.price ?? "retail");
  const [showStock, setShowStock] = useState(initial?.showStock ?? false);
  const [picked, setPicked] = useState<Set<string>>(() => new Set(initial?.productIds ?? []));
  const [tab, setTab] = useState<"items" | "website">("items");
  const [site, setSite] = useState<CatalogueSite>(() => ({ theme: "bazaar", ...initial?.site }));
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<string | null>(null);

  const sellable = useMemo(() => (products.data ?? []).filter((p) => !p.isRawMaterial && p.isActive !== false), [products.data]);
  const categories = useMemo(() => [...new Set(sellable.map((p) => p.category).filter((c): c is string => Boolean(c)))].sort(), [sellable]);
  const shown = useMemo(() => {
    const q = search.trim().toLowerCase();
    return sellable.filter((p) => (!category || p.category === category) && (!q || p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q)));
  }, [sellable, search, category]);
  const allShownPicked = shown.length > 0 && shown.every((p) => picked.has(p._id));

  const toggle = (id: string) =>
    setPicked((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  const toggleAllShown = () =>
    setPicked((current) => {
      const next = new Set(current);
      for (const p of shown) {
        if (allShownPicked) next.delete(p._id);
        else next.add(p._id);
      }
      return next;
    });

  const save = useMutation({
    mutationFn: () => {
      // Keep the order items appear in the list.
      const productIds = sellable.filter((p) => picked.has(p._id)).map((p) => p._id);
      const input: CatalogueInput = { title: title.trim(), note: note.trim() || undefined, productIds, price, showStock, site };
      return initial ? updateCatalogue(initial._id, input) : createCatalogue(input);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["catalogues"] });
      showSuccess(initial ? t("catalogue.saved") : t("catalogue.created"));
      onClose();
    },
    onError: (err) => showError(err instanceof ApiError ? err.message : t("catalogue.failed")),
  });

  const priceOf = (p: Product) => (price === "wholesale" ? p.wholesalePrice || p.retailPrice : p.retailPrice || p.wholesalePrice);

  return (
    <Dialog
      open
      onClose={onClose}
      title={initial ? t("catalogue.editTitle") : t("catalogue.newTitle")}
      footer={
        <>
          <span className="me-auto text-sm font-medium text-text-muted">{t("catalogue.pickedCount", { count: picked.size })}</span>
          <Button variant="ghost" onClick={onClose}>
            {t("common.cancel")}
          </Button>
          <Button isLoading={save.isPending} disabled={picked.size === 0 || !title.trim()} onClick={() => save.mutate()}>
            {initial ? t("catalogue.save") : t("catalogue.create")}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-1 rounded-xl bg-surface-muted p-1" role="tablist">
          {(["items", "website"] as const).map((key) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={tab === key}
              onClick={() => setTab(key)}
              className={clsx(
                "flex h-9 items-center justify-center gap-1.5 rounded-lg text-sm font-semibold outline-none focus-visible:ring-2 focus-visible:ring-primary/40",
                tab === key ? "bg-surface text-primary shadow-card" : "text-text-subtle hover:text-text"
              )}
            >
              {key === "items" ? <Package size={15} aria-hidden="true" /> : <Globe size={15} aria-hidden="true" />}
              {t(`catalogue.tabs.${key}`)}
            </button>
          ))}
        </div>

        {tab === "website" ? (
          <WebsiteSettings site={site} onChange={setSite} previewToken={initial?.token} />
        ) : (
        <div className="space-y-4">
        <label className="block text-sm font-semibold text-text">
          {t("catalogue.titleLabel")}
          <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} className={clsx(inputClass, "mt-1.5")} />
        </label>
        <label className="block text-sm font-semibold text-text">
          {t("catalogue.noteLabel")}
          <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} placeholder={t("catalogue.notePlaceholder")} className={clsx(inputClass, "mt-1.5 font-normal")} />
        </label>

        <div>
          <p className="text-sm font-semibold text-text">{t("catalogue.priceLabel")}</p>
          <div className="mt-1.5 grid grid-cols-3 gap-2" role="radiogroup" aria-label={t("catalogue.priceLabel")}>
            {PRICE_MODES.map((mode) => (
              <button
                key={mode}
                type="button"
                role="radio"
                aria-checked={price === mode}
                onClick={() => setPrice(mode)}
                className={clsx(
                  "rounded-xl border px-2 py-2.5 text-sm font-semibold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-primary/40",
                  price === mode ? "border-primary bg-primary-container text-primary" : "border-border bg-surface text-text-subtle hover:bg-surface-muted"
                )}
              >
                {t(`catalogue.priceMode.${mode}`)}
              </button>
            ))}
          </div>
        </div>

        <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-border px-3 py-2.5">
          <span>
            <span className="block text-sm font-semibold text-text">{t("catalogue.showStock")}</span>
            <span className="block text-xs text-text-muted">{t("catalogue.showStockHint")}</span>
          </span>
          <input type="checkbox" checked={showStock} onChange={(e) => setShowStock(e.target.checked)} className="h-5 w-5 accent-[var(--color-primary)]" />
        </label>

        {/* Items */}
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-semibold text-text">{t("catalogue.itemsLabel")}</p>
            {shown.length > 0 ? (
              <button type="button" onClick={toggleAllShown} className="text-sm font-semibold text-primary outline-none hover:underline focus-visible:ring-2 focus-visible:ring-primary/40">
                {allShownPicked ? t("catalogue.unselectShown") : t("catalogue.selectShown")}
              </button>
            ) : null}
          </div>
          <SearchInput value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t("catalogue.searchItems")} className="mt-2 w-full" />
          {categories.length > 0 ? (
            <div className="scrollbar-hide mt-2 flex gap-1.5 overflow-x-auto">
              {[null, ...categories].map((c) => (
                <button
                  key={c ?? "all"}
                  type="button"
                  onClick={() => setCategory(c)}
                  className={clsx(
                    "h-8 shrink-0 rounded-full border px-3 text-xs font-semibold outline-none",
                    category === c ? "border-primary/30 bg-primary-container text-primary" : "border-border bg-surface text-text-subtle"
                  )}
                >
                  {c ?? t("catalogue.allCategories")}
                </button>
              ))}
            </div>
          ) : null}

          <ul className="mt-2 max-h-72 divide-y divide-border overflow-y-auto rounded-xl border border-border">
            {products.isLoading ? (
              <li className="px-3 py-4 text-sm text-text-muted">{t("common.loading")}</li>
            ) : shown.length === 0 ? (
              <li className="px-3 py-4 text-sm text-text-muted">{t("catalogue.noItems")}</li>
            ) : (
              shown.map((p) => {
                const on = picked.has(p._id);
                return (
                  <li key={p._id}>
                    <button type="button" onClick={() => toggle(p._id)} aria-pressed={on} className={clsx("flex w-full items-center gap-3 px-3 py-2 text-start outline-none hover:bg-surface-muted focus-visible:bg-surface-muted", on && "bg-primary-container/40")}>
                      <span className={clsx("flex h-5 w-5 shrink-0 items-center justify-center rounded-md border", on ? "border-primary bg-primary text-white" : "border-border bg-surface")}>
                        {on ? <Check size={13} strokeWidth={3} aria-hidden="true" /> : null}
                      </span>
                      {p.imageUrl ? (
                        <img src={p.imageUrl} alt="" className="h-9 w-9 shrink-0 rounded-lg border border-border object-cover" />
                      ) : (
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border text-icon">
                          <Package size={16} aria-hidden="true" />
                        </span>
                      )}
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold text-text">{p.name}</span>
                        <span className="block truncate text-xs text-text-muted">{p.category ?? p.sku}</span>
                      </span>
                      <span className="shrink-0 text-sm tabular-nums text-text-subtle">{price === "hidden" ? "—" : formatCurrency(priceOf(p) ?? 0)}</span>
                    </button>
                  </li>
                );
              })
            )}
          </ul>
        </div>
        </div>
        )}
      </div>
    </Dialog>
  );
}

/** Theme swatches: top band, a card and a button in each look's colours. */
const THEME_LOOK: Record<CatalogueTheme, { hero: string; ink: string; primary: string; bg: string }> = {
  bazaar: { hero: "linear-gradient(135deg,#fff8ef,#ffe7d3)", ink: "#2b1a12", primary: "#c2410c", bg: "#fffcf6" },
  royal: { hero: "radial-gradient(120% 140% at 85% 0%,#9a3a34,#7a1f2b 45%,#4d1018)", ink: "#fff6e6", primary: "#7a1f2b", bg: "#fbf7f2" },
  fresh: { hero: "linear-gradient(135deg,#ffffff,#e3f3ec)", ink: "#10231c", primary: "#0f7a5a", bg: "#f6faf8" },
};

/** The shop's website: look, logo, words and contact. */
function WebsiteSettings({ site, onChange, previewToken }: { site: CatalogueSite; onChange: (s: CatalogueSite) => void; previewToken?: string }) {
  const { t } = useTranslation();
  const fileRef = useRef<HTMLInputElement>(null);
  const [cropping, setCropping] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const set = (patch: Partial<CatalogueSite>) => onChange({ ...site, ...patch });

  const upload = async (file: File) => {
    setUploading(true);
    try {
      const { url } = await uploadProductImage(file);
      set({ logoUrl: url });
      setCropping(null);
    } catch (err) {
      showError(err instanceof ApiError ? err.message : t("catalogue.site.logoFailed"));
    } finally {
      setUploading(false);
    }
  };

  const text = (key: keyof CatalogueSite, label: string, opts: { placeholder?: string; type?: string; max: number; inputMode?: "tel" | "email" } ) => (
    <label className="block text-sm font-semibold text-text">
      {label}
      <input
        type={opts.type ?? "text"}
        inputMode={opts.inputMode}
        value={(site[key] as string | undefined) ?? ""}
        onChange={(e) => set({ [key]: e.target.value } as Partial<CatalogueSite>)}
        maxLength={opts.max}
        placeholder={opts.placeholder ?? t("ai.workflow.optionalHint")}
        className={clsx(inputClass, "mt-1.5 font-normal")}
      />
    </label>
  );

  return (
    <div className="space-y-5">
      <p className="text-sm text-text-muted">{t("catalogue.site.hint")}</p>

      {/* Theme */}
      <div>
        <p className="text-sm font-semibold text-text">{t("catalogue.site.theme")}</p>
        <div className="mt-2 grid grid-cols-3 gap-2" role="radiogroup" aria-label={t("catalogue.site.theme")}>
          {CATALOGUE_THEMES.map((theme) => {
            const look = THEME_LOOK[theme];
            const on = site.theme === theme;
            return (
              <button
                key={theme}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => set({ theme })}
                className={clsx("overflow-hidden rounded-xl border-2 text-start outline-none transition-colors focus-visible:ring-2 focus-visible:ring-primary/40", on ? "border-primary" : "border-border hover:border-text-muted")}
              >
                <span className="block h-16 p-2" style={{ background: look.hero }}>
                  <span className="block h-1.5 w-10 rounded-full" style={{ background: look.ink, opacity: 0.8 }} />
                  <span className="mt-1 block h-1.5 w-14 rounded-full" style={{ background: look.ink, opacity: 0.4 }} />
                  <span className="mt-2 block h-3 w-9 rounded-full" style={{ background: look.primary }} />
                </span>
                <span className="block px-2 py-1.5" style={{ background: look.bg }}>
                  <span className="flex items-center gap-1 text-xs font-bold text-[#2b1a12]">
                    {on ? <Check size={12} strokeWidth={3} className="text-primary" aria-hidden="true" /> : null}
                    {t(`catalogue.site.themes.${theme}`)}
                  </span>
                  <span className="block truncate text-[0.6875rem] text-[#6b5a50]">{t(`catalogue.site.themeHints.${theme}`)}</span>
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Logo */}
      <div>
        <p className="text-sm font-semibold text-text">{t("catalogue.site.logo")}</p>
        <div className="mt-2 flex items-center gap-3">
          {site.logoUrl ? (
            <img src={site.logoUrl} alt="" className="h-16 w-16 rounded-xl border border-border object-cover" />
          ) : (
            <span className="flex h-16 w-16 items-center justify-center rounded-xl border border-dashed border-border text-icon">
              <ImagePlus size={22} aria-hidden="true" />
            </span>
          )}
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" size="sm" isLoading={uploading && !cropping} onClick={() => fileRef.current?.click()}>
              {site.logoUrl ? t("catalogue.site.changeLogo") : t("catalogue.site.uploadLogo")}
            </Button>
            {site.logoUrl ? (
              <Button variant="ghost" size="sm" onClick={() => set({ logoUrl: undefined })}>
                {t("catalogue.site.removeLogo")}
              </Button>
            ) : null}
          </div>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (file) setCropping(file);
            }}
          />
        </div>
        <p className="mt-1 text-xs text-text-muted">{t("catalogue.site.logoHint")}</p>
      </div>

      {text("tagline", t("catalogue.site.tagline"), { placeholder: t("catalogue.site.taglinePlaceholder"), max: 120 })}
      <label className="block text-sm font-semibold text-text">
        {t("catalogue.site.about")}
        <textarea
          value={site.about ?? ""}
          onChange={(e) => set({ about: e.target.value })}
          maxLength={1500}
          rows={4}
          placeholder={t("catalogue.site.aboutPlaceholder")}
          className={clsx(inputClass, "mt-1.5 h-auto resize-y py-2 font-normal")}
        />
      </label>

      {/* Contact */}
      <div className="space-y-3 rounded-xl border border-border p-3">
        <div>
          <p className="text-sm font-semibold text-text">{t("catalogue.site.contact")}</p>
          <p className="text-xs text-text-muted">{t("catalogue.site.usesBusiness")}</p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {text("phone", t("catalogue.site.phone"), { type: "tel", inputMode: "tel", max: 20 })}
          {text("whatsapp", t("catalogue.site.whatsapp"), { type: "tel", inputMode: "tel", max: 20 })}
          {text("email", t("catalogue.site.email"), { type: "email", inputMode: "email", max: 120 })}
          {text("hours", t("catalogue.site.hours"), { placeholder: t("catalogue.site.hoursPlaceholder"), max: 120 })}
          {text("instagram", t("catalogue.site.instagram"), { placeholder: t("catalogue.site.instagramPlaceholder"), max: 120 })}
        </div>
        {text("address", t("catalogue.site.address"), { max: 300 })}
      </div>

      {previewToken ? (
        <a href={`/c/${previewToken}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline">
          <ExternalLink size={15} aria-hidden="true" />
          {t("catalogue.site.preview")}
        </a>
      ) : null}

      <ImageCropDialog file={cropping} busy={uploading} onCancel={() => setCropping(null)} onDone={(file) => void upload(file)} />
    </div>
  );
}
