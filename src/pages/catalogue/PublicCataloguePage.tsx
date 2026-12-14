import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useParams, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  MapPin,
  MessageCircle,
  Minus,
  Package,
  Phone,
  Plus,
  Printer,
  Search,
  Share2,
  ShoppingBag,
  Trash2,
  X,
} from "lucide-react";
import clsx from "clsx";
import { BrandIcon } from "../../components/layout/BrandIcon";
import { getPublicCatalogue, placeCatalogueOrder, type PlacedCatalogueOrder, type PublicCatalogue } from "../../lib/catalogues-api";
import { formatCurrency } from "../../lib/format";
import { indianMobile, whatsappLink } from "../../lib/phone";

type Item = PublicCatalogue["items"][number];
type Cart = Record<string, number>;

const WHATSAPP_GREEN = "bg-[#1f8f4e]";
const photosOf = (item: Item) => (item.images?.length ? item.images : item.imageUrl ? [item.imageUrl] : []);
const cartKey = (token: string) => `vm-catalogue-cart:${token}`;

function loadCart(token: string): Cart {
  try {
    const saved = JSON.parse(localStorage.getItem(cartKey(token)) ?? "{}") as Cart;
    return Object.fromEntries(Object.entries(saved).filter(([, qty]) => typeof qty === "number" && qty > 0));
  } catch {
    return {};
  }
}

/**
 * The shop's catalogue as a small website: the customer browses and searches
 * items, opens one for its photos and details, fills a cart, and sends it.
 * Sending makes a pending order in the shop's VoiceMunshi and then offers the
 * same order on WhatsApp. Also prints / saves as a PDF.
 */
export function PublicCataloguePage() {
  const { t } = useTranslation();
  const { token = "" } = useParams();
  const [params, setParams] = useSearchParams();
  const query = useQuery({ queryKey: ["public-catalogue", token], queryFn: () => getPublicCatalogue(token), retry: false });
  const data = query.data;

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<string | null>(null);
  const [cart, setCart] = useState<Cart>(() => loadCart(token));
  const [cartOpen, setCartOpen] = useState(false);
  const [placed, setPlaced] = useState<{ order: PlacedCatalogueOrder; name: string } | null>(null);

  useEffect(() => {
    localStorage.setItem(cartKey(token), JSON.stringify(cart));
  }, [cart, token]);

  // Drop cart lines for items no longer in the catalogue.
  useEffect(() => {
    if (!data) return;
    const ids = new Set(data.items.map((i) => i.id));
    setCart((current) => {
      const kept = Object.fromEntries(Object.entries(current).filter(([id]) => ids.has(id)));
      return Object.keys(kept).length === Object.keys(current).length ? current : kept;
    });
  }, [data]);

  const openId = params.get("item");
  const openItem = data?.items.find((i) => i.id === openId) ?? null;
  const showItem = (id: string | null) => {
    const next = new URLSearchParams(params);
    if (id) next.set("item", id);
    else next.delete("item");
    setParams(next, { replace: !id });
  };

  const categories = useMemo(() => [...new Set((data?.items ?? []).map((i) => i.category).filter(Boolean) as string[])], [data]);
  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (data?.items ?? []).filter(
      (i) => (!category || i.category === category) && (!q || [i.name, i.category, i.brand, i.size, i.color].filter(Boolean).join(" ").toLowerCase().includes(q))
    );
  }, [data, search, category]);

  const setQty = (id: string, qty: number) =>
    setCart((current) => {
      const next = { ...current };
      if (qty > 0) next[id] = Math.round(qty * 1000) / 1000;
      else delete next[id];
      return next;
    });

  if (query.isLoading) {
    return (
      <div className="min-h-dvh bg-surface-muted px-4 py-8">
        <div className="mx-auto max-w-6xl space-y-4">
          <div className="h-28 animate-pulse rounded-3xl bg-surface-variant" />
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
            {Array.from({ length: 8 }, (_, i) => (
              <div key={i} className="h-64 animate-pulse rounded-2xl bg-surface-variant" />
            ))}
          </div>
        </div>
      </div>
    );
  }
  if (!data) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center bg-surface-muted px-6 text-center">
        <Package size={40} strokeWidth={1.5} className="text-icon" aria-hidden="true" />
        <p className="mt-3 text-lg font-bold text-text">{t("catalogue.public.notFound")}</p>
        <p className="mt-1 text-sm text-text-muted">{(query.error as Error | null)?.message}</p>
      </div>
    );
  }

  const shopMobile = indianMobile(data.business.phone);
  const pricesShown = data.price !== "hidden";
  const lines = data.items.filter((i) => cart[i.id]).map((item) => ({ item, qty: cart[item.id] }));
  const count = lines.length;
  const total = lines.reduce((sum, l) => sum + l.qty * (l.item.price ?? 0), 0);
  const askLink = (item?: Item) =>
    shopMobile
      ? whatsappLink(shopMobile, item ? t("catalogue.public.orderItemText", { item: item.name, title: data.title }) : t("catalogue.public.orderText", { title: data.title }))
      : null;

  const share = () => {
    const url = window.location.href;
    if (navigator.share) void navigator.share({ title: `${data.title} · ${data.business.name}`, url }).catch(() => undefined);
    else window.open(whatsappLink("", `${data.title} · ${data.business.name}\n${url}`), "_blank", "noopener");
  };

  return (
    <div className="min-h-dvh bg-surface-muted pb-28 print:bg-white print:pb-0">
      {/* Top bar: shop name and cart */}
      <div className="sticky top-0 z-30 border-b border-border/60 bg-surface/95 backdrop-blur print:hidden">
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-3 px-4">
          <p className="min-w-0 flex-1 truncate text-base font-bold text-text">{data.business.name}</p>
          <button type="button" onClick={share} aria-label={t("catalogue.public.share")} title={t("catalogue.public.share")} className="flex h-10 w-10 items-center justify-center rounded-full text-icon outline-none hover:bg-surface-muted focus-visible:ring-2 focus-visible:ring-primary/40">
            <Share2 size={19} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            aria-label={t("catalogue.public.cartWithCount", { count })}
            className="relative flex h-10 items-center gap-2 rounded-full bg-primary px-4 text-sm font-semibold text-on-primary outline-none hover:bg-primary-hover focus-visible:ring-2 focus-visible:ring-primary/40"
          >
            <ShoppingBag size={18} aria-hidden="true" />
            <span className="hidden sm:inline">{t("catalogue.public.cart")}</span>
            {count ? <span className="rounded-full bg-white px-1.5 text-xs font-bold text-primary tabular-nums">{count}</span> : null}
          </button>
        </div>
      </div>

      {/* Shop header */}
      <header className="bg-[linear-gradient(120deg,#fff7f1_0%,#ffeadb_100%)] px-4 pb-6 pt-7 print:bg-none print:pt-2">
        <div className="mx-auto max-w-6xl">
          <h1 className="text-3xl font-bold tracking-tight text-text sm:text-4xl">{data.title}</h1>
          {data.note ? <p className="mt-2 max-w-2xl text-sm text-text-subtle sm:text-base">{data.note}</p> : null}
          <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm text-text-subtle">
            {data.business.phone ? (
              <a href={`tel:${data.business.phone}`} className="flex items-center gap-1.5 hover:text-text">
                <Phone size={15} className="text-icon" aria-hidden="true" />
                {data.business.phone}
              </a>
            ) : null}
            {data.business.address ? (
              <span className="flex items-center gap-1.5">
                <MapPin size={15} className="shrink-0 text-icon" aria-hidden="true" />
                {data.business.address}
              </span>
            ) : null}
          </div>
          <div className="mt-5 flex flex-wrap gap-2 print:hidden">
            {askLink() ? (
              <a href={askLink()!} target="_blank" rel="noreferrer" className={clsx("inline-flex h-11 items-center gap-2 rounded-xl px-4 text-sm font-semibold text-white shadow-card outline-none hover:opacity-95 focus-visible:ring-2 focus-visible:ring-primary/40", WHATSAPP_GREEN)}>
                <MessageCircle size={17} aria-hidden="true" />
                {t("catalogue.public.chat")}
              </a>
            ) : null}
            <button type="button" onClick={() => window.print()} className="inline-flex h-11 items-center gap-2 rounded-xl border border-border bg-surface px-4 text-sm font-semibold text-text shadow-card outline-none hover:bg-surface-muted focus-visible:ring-2 focus-visible:ring-primary/40">
              <Printer size={17} className="text-icon" aria-hidden="true" />
              {t("catalogue.public.print")}
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 pt-5">
        {/* Search and categories */}
        <div className="space-y-3 print:hidden">
          <label className="flex h-11 items-center gap-2 rounded-xl border border-border bg-surface px-3 focus-within:border-primary">
            <Search size={17} className="shrink-0 text-icon" aria-hidden="true" />
            <span className="sr-only">{t("catalogue.public.search")}</span>
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t("catalogue.public.search")} className="min-w-0 flex-1 bg-transparent text-sm text-text outline-none placeholder:text-text-muted" />
            {search ? (
              <button type="button" onClick={() => setSearch("")} aria-label={t("catalogue.public.clear")} className="text-icon hover:text-text">
                <X size={16} aria-hidden="true" />
              </button>
            ) : null}
          </label>
          {categories.length > 1 ? (
            <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none]">
              {[null, ...categories].map((c) => (
                <button
                  key={c ?? "all"}
                  type="button"
                  onClick={() => setCategory(c)}
                  className={clsx(
                    "h-9 shrink-0 rounded-full border px-4 text-sm font-semibold outline-none focus-visible:ring-2 focus-visible:ring-primary/40",
                    category === c ? "border-primary bg-primary text-on-primary" : "border-border bg-surface text-text hover:bg-surface-muted"
                  )}
                >
                  {c ?? t("catalogue.public.all")}
                </button>
              ))}
            </div>
          ) : null}
        </div>

        <p className="mb-3 mt-4 text-sm text-text-muted">{t("catalogue.itemsCount", { count: visible.length })}</p>
        {visible.length ? (
          <ul className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4 print:grid-cols-3">
            {visible.map((item) => (
              <ItemCard key={item.id} item={item} qty={cart[item.id] ?? 0} onOpen={() => showItem(item.id)} onQty={(q) => setQty(item.id, q)} />
            ))}
          </ul>
        ) : (
          <p className="rounded-2xl bg-surface px-4 py-10 text-center text-sm text-text-muted">{t("catalogue.public.noResults")}</p>
        )}
        <p className="mt-8 flex items-center justify-center gap-1.5 text-xs text-text-muted">
          <BrandIcon className="h-5 w-5" />
          {t("catalogue.public.madeWith")}
        </p>
      </main>

      {/* Bottom cart bar (phones) */}
      {count && !cartOpen && !openItem ? (
        <div className="fixed inset-x-0 bottom-0 z-30 p-3 print:hidden">
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="mx-auto flex h-14 w-full max-w-xl items-center gap-3 rounded-2xl bg-primary px-5 text-start text-on-primary shadow-lg outline-none hover:bg-primary-hover focus-visible:ring-2 focus-visible:ring-primary/40"
          >
            <ShoppingBag size={20} aria-hidden="true" />
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-bold">{t("catalogue.public.itemsInCart", { count })}</span>
              {pricesShown && total ? <span className="block text-xs opacity-90 tabular-nums">{formatCurrency(total)}</span> : null}
            </span>
            <span className="text-sm font-bold">{t("catalogue.public.viewCart")}</span>
            <ChevronRight size={18} className="rtl:rotate-180" aria-hidden="true" />
          </button>
        </div>
      ) : null}

      {openItem ? (
        <ItemSheet
          item={openItem}
          qty={cart[openItem.id] ?? 0}
          askLink={askLink(openItem)}
          onQty={(q) => setQty(openItem.id, q)}
          onClose={() => showItem(null)}
          onCart={() => {
            showItem(null);
            setCartOpen(true);
          }}
        />
      ) : null}

      {cartOpen ? (
        <CartSheet
          token={token}
          data={data}
          lines={lines}
          total={total}
          pricesShown={pricesShown}
          placed={placed}
          onQty={setQty}
          onClose={() => setCartOpen(false)}
          onPlaced={(order, name) => {
            setPlaced({ order, name });
            setCart({});
          }}
          onDone={() => {
            setPlaced(null);
            setCartOpen(false);
          }}
        />
      ) : null}
    </div>
  );
}

function StockPill({ inStock }: { inStock: boolean | null }) {
  const { t } = useTranslation();
  if (inStock === null) return null;
  return (
    <span className={clsx("rounded-full px-2 py-0.5 text-[0.6875rem] font-bold", inStock ? "bg-success-container text-success" : "bg-danger text-white")}>
      {inStock ? t("catalogue.public.inStock") : t("catalogue.public.outOfStock")}
    </span>
  );
}

function Price({ item, large }: { item: Item; large?: boolean }) {
  const { t } = useTranslation();
  if (item.price === null) return <p className="text-xs font-semibold text-text-subtle">{t("catalogue.public.askPrice")}</p>;
  return (
    <p className={clsx("font-bold tabular-nums text-text", large ? "text-2xl" : "text-base")}>
      {formatCurrency(item.price)}
      <span className={clsx("font-medium text-text-muted", large ? "text-sm" : "text-xs")}> / {item.unit}</span>
    </p>
  );
}

function Stepper({ qty, onQty, label, compact }: { qty: number; onQty: (q: number) => void; label: string; compact?: boolean }) {
  const { t } = useTranslation();
  const size = compact ? "h-9 w-9" : "h-11 w-11";
  return (
    <div className={clsx("flex items-center rounded-full border border-primary/40 bg-surface", compact ? "h-9" : "h-11")} role="group" aria-label={label}>
      <button type="button" onClick={() => onQty(Math.max(0, qty - 1))} aria-label={t("catalogue.public.less")} className={clsx("flex items-center justify-center rounded-full text-primary outline-none hover:bg-primary/10 focus-visible:ring-2 focus-visible:ring-primary/40", size)}>
        {qty <= 1 ? <Trash2 size={compact ? 14 : 16} aria-hidden="true" /> : <Minus size={compact ? 14 : 16} aria-hidden="true" />}
      </button>
      <input
        value={qty}
        inputMode="decimal"
        aria-label={t("catalogue.public.qty")}
        onChange={(e) => {
          const value = Number(e.target.value.replace(/[^\d.]/g, ""));
          if (Number.isFinite(value)) onQty(Math.min(value, 100000));
        }}
        className={clsx("min-w-0 bg-transparent text-center font-bold tabular-nums text-text outline-none", compact ? "w-8 text-sm" : "w-12 text-base")}
      />
      <button type="button" onClick={() => onQty(qty + 1)} aria-label={t("catalogue.public.more")} className={clsx("flex items-center justify-center rounded-full text-primary outline-none hover:bg-primary/10 focus-visible:ring-2 focus-visible:ring-primary/40", size)}>
        <Plus size={compact ? 14 : 16} aria-hidden="true" />
      </button>
    </div>
  );
}

function ItemCard({ item, qty, onOpen, onQty }: { item: Item; qty: number; onOpen: () => void; onQty: (q: number) => void }) {
  const { t } = useTranslation();
  const photo = photosOf(item)[0];
  const details = [item.brand, item.size, item.color].filter(Boolean).join(" · ");
  return (
    <li className="flex flex-col overflow-hidden rounded-2xl border border-border bg-surface shadow-card print:break-inside-avoid print:shadow-none">
      <button type="button" onClick={onOpen} className="group flex flex-1 flex-col text-start outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary/40" aria-label={t("catalogue.public.viewItem", { item: item.name })}>
        <div className="relative aspect-square w-full overflow-hidden bg-surface-muted">
          {photo ? (
            <img src={photo} alt={item.name} loading="lazy" className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]" />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-icon">
              <Package size={40} strokeWidth={1.3} aria-hidden="true" />
            </div>
          )}
          <span className="absolute start-2 top-2">
            <StockPill inStock={item.inStock} />
          </span>
          {photosOf(item).length > 1 ? (
            <span className="absolute bottom-2 end-2 rounded-full bg-black/55 px-2 py-0.5 text-[0.6875rem] font-semibold text-white print:hidden">1/{photosOf(item).length}</span>
          ) : null}
        </div>
        <div className="flex flex-1 flex-col p-3 pb-2">
          {item.category ? <p className="truncate text-[0.6875rem] font-semibold uppercase tracking-wide text-text-muted">{item.category}</p> : null}
          <p className="line-clamp-2 text-sm font-semibold leading-snug text-text">{item.name}</p>
          {details ? <p className="mt-0.5 truncate text-xs text-text-muted">{details}</p> : null}
          <div className="mt-auto pt-2">
            <Price item={item} />
          </div>
        </div>
      </button>
      <div className="px-3 pb-3 print:hidden">
        {qty > 0 ? (
          <Stepper compact qty={qty} onQty={onQty} label={item.name} />
        ) : (
          <button
            type="button"
            onClick={() => onQty(1)}
            className="flex h-9 w-full items-center justify-center gap-1.5 rounded-full border border-primary bg-primary/5 text-sm font-semibold text-primary outline-none hover:bg-primary/10 focus-visible:ring-2 focus-visible:ring-primary/40 disabled:cursor-not-allowed disabled:border-border disabled:bg-surface-muted disabled:text-text-muted"
          >
            <Plus size={15} aria-hidden="true" />
            {t("catalogue.public.add")}
          </button>
        )}
      </div>
    </li>
  );
}

/** One item, full screen on phones and a large panel on computers. */
function ItemSheet({ item, qty, askLink, onQty, onClose, onCart }: { item: Item; qty: number; askLink: string | null; onQty: (q: number) => void; onClose: () => void; onCart: () => void }) {
  const { t } = useTranslation();
  const photos = photosOf(item);
  const [index, setIndex] = useState(0);
  useEffect(() => setIndex(0), [item.id]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  const facts = [
    [t("catalogue.public.brand"), item.brand],
    [t("catalogue.public.size"), item.size],
    [t("catalogue.public.color"), item.color],
    [t("catalogue.public.unit"), item.unit],
  ].filter(([, v]) => v) as [string, string][];

  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/50 sm:items-center sm:p-6 print:hidden" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label={item.name} onClick={(e) => e.stopPropagation()} className="flex max-h-[94dvh] w-full max-w-4xl flex-col overflow-hidden rounded-t-3xl bg-surface shadow-xl sm:rounded-3xl md:flex-row">
        {/* Photos */}
        <div className="relative shrink-0 bg-surface-muted md:w-1/2">
          <div className="relative aspect-square w-full">
            {photos.length ? (
              <img src={photos[index]} alt={item.name} className="h-full w-full object-contain" />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-icon">
                <Package size={56} strokeWidth={1.2} aria-hidden="true" />
              </div>
            )}
            {photos.length > 1 ? (
              <>
                <button type="button" onClick={() => setIndex((index - 1 + photos.length) % photos.length)} aria-label={t("catalogue.public.prevPhoto")} className="absolute start-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-text shadow outline-none focus-visible:ring-2 focus-visible:ring-primary/40">
                  <ChevronLeft size={18} className="rtl:rotate-180" aria-hidden="true" />
                </button>
                <button type="button" onClick={() => setIndex((index + 1) % photos.length)} aria-label={t("catalogue.public.nextPhoto")} className="absolute end-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-text shadow outline-none focus-visible:ring-2 focus-visible:ring-primary/40">
                  <ChevronRight size={18} className="rtl:rotate-180" aria-hidden="true" />
                </button>
              </>
            ) : null}
            <button type="button" onClick={onClose} aria-label={t("catalogue.public.close")} className="absolute end-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-text shadow outline-none focus-visible:ring-2 focus-visible:ring-primary/40 md:hidden">
              <X size={18} aria-hidden="true" />
            </button>
          </div>
          {photos.length > 1 ? (
            <div className="flex gap-2 overflow-x-auto p-3 [scrollbar-width:none]">
              {photos.map((url, i) => (
                <button key={url} type="button" onClick={() => setIndex(i)} aria-label={t("catalogue.public.photoN", { n: i + 1 })} className={clsx("h-14 w-14 shrink-0 overflow-hidden rounded-lg border-2 outline-none", i === index ? "border-primary" : "border-transparent opacity-70 hover:opacity-100")}>
                  <img src={url} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          ) : null}
        </div>

        {/* Details */}
        <div className="flex min-h-0 flex-1 flex-col">
          <div className="hidden justify-end p-3 pb-0 md:flex">
            <button type="button" onClick={onClose} aria-label={t("catalogue.public.close")} className="flex h-9 w-9 items-center justify-center rounded-full text-icon outline-none hover:bg-surface-muted focus-visible:ring-2 focus-visible:ring-primary/40">
              <X size={18} aria-hidden="true" />
            </button>
          </div>
          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 pb-4 pt-4 md:pt-0">
            <div>
              {item.category ? <p className="text-xs font-semibold uppercase tracking-wide text-text-muted">{item.category}</p> : null}
              <h2 className="mt-1 text-xl font-bold leading-snug text-text">{item.name}</h2>
              <div className="mt-2 flex flex-wrap items-center gap-3">
                <Price item={item} large />
                <StockPill inStock={item.inStock} />
              </div>
            </div>
            {facts.length ? (
              <dl className="grid grid-cols-2 gap-2">
                {facts.map(([label, value]) => (
                  <div key={label} className="rounded-xl bg-surface-muted px-3 py-2">
                    <dt className="text-[0.6875rem] font-semibold uppercase tracking-wide text-text-muted">{label}</dt>
                    <dd className="text-sm font-semibold text-text">{value}</dd>
                  </div>
                ))}
              </dl>
            ) : null}
            {askLink ? (
              <a href={askLink} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1f8f4e] hover:underline">
                <MessageCircle size={16} aria-hidden="true" />
                {t("catalogue.public.askAbout")}
              </a>
            ) : null}
          </div>
          <div className="flex items-center gap-3 border-t border-border p-4">
            {qty > 0 ? (
              <>
                <Stepper qty={qty} onQty={onQty} label={item.name} />
                <button type="button" onClick={onCart} className="flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-bold text-on-primary outline-none hover:bg-primary-hover focus-visible:ring-2 focus-visible:ring-primary/40">
                  <ShoppingBag size={17} aria-hidden="true" />
                  {t("catalogue.public.goToCart")}
                </button>
              </>
            ) : (
              <button type="button" onClick={() => onQty(1)} className="flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-bold text-on-primary outline-none hover:bg-primary-hover focus-visible:ring-2 focus-visible:ring-primary/40 disabled:cursor-not-allowed disabled:opacity-50">
                <Plus size={17} aria-hidden="true" />
                {t("catalogue.public.addToCart")}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function CartSheet({
  token,
  data,
  lines,
  total,
  pricesShown,
  placed,
  onQty,
  onClose,
  onPlaced,
  onDone,
}: {
  token: string;
  data: PublicCatalogue;
  lines: { item: Item; qty: number }[];
  total: number;
  pricesShown: boolean;
  placed: { order: PlacedCatalogueOrder; name: string } | null;
  onQty: (id: string, qty: number) => void;
  onClose: () => void;
  onPlaced: (order: PlacedCatalogueOrder, name: string) => void;
  onDone: () => void;
}) {
  const { t } = useTranslation();
  const saved = (() => {
    try {
      return JSON.parse(localStorage.getItem("vm-catalogue-buyer") ?? "{}") as { name?: string; phone?: string };
    } catch {
      return {};
    }
  })();
  const [name, setName] = useState(saved.name ?? "");
  const [phone, setPhone] = useState(saved.phone ?? "");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const shopMobile = indianMobile(data.business.phone);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const send = useMutation({
    mutationFn: () => placeCatalogueOrder(token, { name: name.trim(), phone, note: note.trim() || undefined, items: lines.map((l) => ({ id: l.item.id, quantity: l.qty })) }),
    onSuccess: (order) => {
      localStorage.setItem("vm-catalogue-buyer", JSON.stringify({ name: name.trim(), phone }));
      onPlaced(order, name.trim());
    },
    onError: (err: Error) => setError(err.message || t("catalogue.public.orderFailed")),
  });

  const whatsappText = (order: PlacedCatalogueOrder, buyer: string) => {
    const rows = order.items.map((i) => `• ${i.name} × ${i.quantity} ${i.unit}${i.price !== null ? ` = ${formatCurrency(i.price * i.quantity)}` : ""}`).join("\n");
    return t("catalogue.public.whatsappOrder", {
      title: data.title,
      ref: order.reference,
      lines: rows,
      total: order.total !== null ? t("catalogue.public.totalLine", { amount: formatCurrency(order.total) }) : "",
      name: buyer,
    }).replace(/\n{3,}/g, "\n\n");
  };

  const submit = () => {
    setError(null);
    if (!name.trim()) return setError(t("catalogue.public.needName"));
    if (!indianMobile(phone)) return setError(t("catalogue.public.badPhone"));
    send.mutate();
  };

  return (
    <div className="fixed inset-0 z-40 flex justify-end bg-black/50 print:hidden" onClick={placed ? onDone : onClose}>
      <aside role="dialog" aria-modal="true" aria-label={t("catalogue.public.cart")} onClick={(e) => e.stopPropagation()} className="flex h-full w-full max-w-md flex-col bg-surface shadow-xl">
        <div className="flex h-14 shrink-0 items-center gap-3 border-b border-border px-4">
          <ShoppingBag size={19} className="text-primary" aria-hidden="true" />
          <p className="flex-1 text-base font-bold text-text">{placed ? t("catalogue.public.orderPlaced") : t("catalogue.public.cart")}</p>
          <button type="button" onClick={placed ? onDone : onClose} aria-label={t("catalogue.public.close")} className="flex h-9 w-9 items-center justify-center rounded-full text-icon outline-none hover:bg-surface-muted focus-visible:ring-2 focus-visible:ring-primary/40">
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        {placed ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 px-6 text-center">
            <CheckCircle2 size={56} className="text-success" aria-hidden="true" />
            <div>
              <p className="text-xl font-bold text-text">{t("catalogue.public.orderPlaced")}</p>
              <p className="mt-2 text-sm text-text-subtle">{t("catalogue.public.orderPlacedBody", { shop: data.business.name, ref: placed.order.reference })}</p>
            </div>
            {shopMobile ? (
              <a href={whatsappLink(shopMobile, whatsappText(placed.order, placed.name))} target="_blank" rel="noreferrer" className={clsx("inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl px-4 text-sm font-bold text-white outline-none hover:opacity-95 focus-visible:ring-2 focus-visible:ring-primary/40", WHATSAPP_GREEN)}>
                <MessageCircle size={18} aria-hidden="true" />
                {t("catalogue.public.sendWhatsApp")}
              </a>
            ) : null}
            <button type="button" onClick={onDone} className="h-11 w-full rounded-xl border border-border text-sm font-semibold text-text outline-none hover:bg-surface-muted focus-visible:ring-2 focus-visible:ring-primary/40">
              {t("catalogue.public.continue")}
            </button>
          </div>
        ) : lines.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 px-6 text-center">
            <ShoppingBag size={44} strokeWidth={1.4} className="text-icon" aria-hidden="true" />
            <p className="text-sm text-text-muted">{t("catalogue.public.cartEmpty")}</p>
            <button type="button" onClick={onClose} className="h-11 rounded-xl bg-primary px-5 text-sm font-semibold text-on-primary outline-none hover:bg-primary-hover">
              {t("catalogue.public.continue")}
            </button>
          </div>
        ) : (
          <>
            <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4">
              <ul className="divide-y divide-border">
                {lines.map(({ item, qty }) => (
                  <li key={item.id} className="flex gap-3 py-3">
                    <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-surface-muted">
                      {photosOf(item)[0] ? <img src={photosOf(item)[0]} alt="" className="h-full w-full object-cover" /> : <Package size={24} className="m-5 text-icon" aria-hidden="true" />}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="line-clamp-2 text-sm font-semibold text-text">{item.name}</p>
                      <p className="text-xs text-text-muted tabular-nums">
                        {item.price !== null ? `${formatCurrency(item.price)} / ${item.unit}` : t("catalogue.public.askPrice")}
                      </p>
                      <div className="mt-2 flex items-center justify-between gap-2">
                        <Stepper compact qty={qty} onQty={(q) => onQty(item.id, q)} label={item.name} />
                        {item.price !== null ? <p className="text-sm font-bold tabular-nums text-text">{formatCurrency(item.price * qty)}</p> : null}
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
              {pricesShown && total ? (
                <div className="flex items-center justify-between rounded-xl bg-surface-muted px-4 py-3">
                  <span className="text-sm font-semibold text-text-subtle">{t("catalogue.public.total")}</span>
                  <span className="text-lg font-bold tabular-nums text-text">{formatCurrency(total)}</span>
                </div>
              ) : null}
              <form
                className="space-y-3"
                onSubmit={(e) => {
                  e.preventDefault();
                  submit();
                }}
              >
                <p className="text-sm font-bold text-text">{t("catalogue.public.yourDetails")}</p>
                <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" maxLength={80} placeholder={t("catalogue.public.yourName")} aria-label={t("catalogue.public.yourName")} className="h-11 w-full rounded-xl border border-border bg-surface px-3 text-sm text-text outline-none focus:border-primary" />
                <div className="flex h-11 items-stretch overflow-hidden rounded-xl border border-border focus-within:border-primary">
                  <span className="flex items-center border-e border-border px-3 text-sm text-text-muted">+91</span>
                  <input value={phone} onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))} inputMode="numeric" autoComplete="tel-national" placeholder={t("catalogue.public.yourPhone")} aria-label={t("catalogue.public.yourPhone")} className="min-w-0 flex-1 bg-transparent px-3 text-sm text-text outline-none" />
                </div>
                <textarea value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} rows={2} placeholder={t("catalogue.public.note")} aria-label={t("catalogue.public.note")} className="w-full resize-none rounded-xl border border-border bg-surface px-3 py-2 text-sm text-text outline-none focus:border-primary" />
                {error ? (
                  <p role="alert" className="rounded-lg bg-danger/10 px-3 py-2 text-sm font-semibold text-danger">
                    {error}
                  </p>
                ) : null}
                <button type="submit" disabled={send.isPending} className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-bold text-on-primary outline-none hover:bg-primary-hover focus-visible:ring-2 focus-visible:ring-primary/40 disabled:opacity-60">
                  {send.isPending ? t("catalogue.public.placing") : t("catalogue.public.placeOrder")}
                </button>
                <p className="text-center text-xs text-text-muted">{t("catalogue.public.placeHint", { shop: data.business.name })}</p>
              </form>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
