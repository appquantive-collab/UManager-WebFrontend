import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useParams, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  ArrowRight,
  AtSign,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Mail,
  MapPin,
  MessageCircle,
  Minus,
  Navigation,
  Package,
  Phone,
  Plus,
  Search,
  Share2,
  ShoppingBag,
  Trash2,
  X,
  ArrowUpRight,
  Store,
  Wallet,
  ArrowUpDown,
} from "lucide-react";
import clsx from "clsx";
import { BrandIcon } from "../../components/layout/BrandIcon";
import { getPublicCatalogue, placeCatalogueOrder, type PlacedCatalogueOrder, type PublicCatalogue } from "../../lib/catalogues-api";
import { formatCurrency } from "../../lib/format";
import { indianMobile, whatsappLink } from "../../lib/phone";
import "./storefront.css";

type Item = PublicCatalogue["items"][number];
type Cart = Record<string, number>;
type Site = NonNullable<PublicCatalogue["site"]>;

const WHATSAPP = "bg-[#1f8f4e] hover:bg-[#187a42]";
const BTN_PRIMARY = "bg-[var(--sf-primary)] text-[var(--sf-on-primary)] hover:bg-[var(--sf-primary-hover)]";
const photosOf = (item: Item) => (item.images?.length ? item.images : item.imageUrl ? [item.imageUrl] : []);
const cartKey = (token: string) => `vm-catalogue-cart:${token}`;
const NO_SITE: Site = { theme: "bazaar", logoUrl: null, tagline: null, about: null, whatsapp: null, email: null, hours: null, instagram: null };

/** "@shop", "shop" or an https link → the profile link; anything else is not linked. */
type SortKey = "featured" | "priceLow" | "priceHigh" | "name";

/** Items in the order picked; items with no price shown go last when sorting by price. */
function sortItems(items: Item[], sort: SortKey): Item[] {
  if (sort === "featured") return items;
  const sorted = [...items];
  if (sort === "name") return sorted.sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: "base" }));
  const dir = sort === "priceLow" ? 1 : -1;
  return sorted.sort((a, b) => (a.price === null ? 1 : b.price === null ? -1 : (a.price - b.price) * dir));
}

function instagramUrl(value: string): string | null {
  const v = value.trim();
  if (/^https:\/\/(www\.)?instagram\.com\/[\w.]+\/?$/i.test(v)) return v;
  const handle = v.replace(/^@/, "");
  return /^[\w.]{1,30}$/.test(handle) ? `https://instagram.com/${handle}` : null;
}

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");

function loadCart(token: string): Cart {
  try {
    const saved = JSON.parse(localStorage.getItem(cartKey(token)) ?? "{}") as Cart;
    return Object.fromEntries(Object.entries(saved).filter(([, qty]) => typeof qty === "number" && qty > 0));
  } catch {
    return {};
  }
}

/**
 * The shop's own small website: its logo, words and contact around the
 * catalogue. The customer browses and searches items, opens one for its
 * photos and details, fills a cart and sends it. Sending makes a pending
 * order in the shop's VoiceMunshi and then offers the same order on WhatsApp.
 * The owner picks one of three looks.
 */
export function PublicCataloguePage() {
  const { t } = useTranslation();
  const { token = "" } = useParams();
  const [params, setParams] = useSearchParams();
  const query = useQuery({ queryKey: ["public-catalogue", token], queryFn: () => getPublicCatalogue(token), retry: false });
  const data = query.data;

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<string | null>(null);
  const [sort, setSort] = useState<SortKey>("featured");
  const [cart, setCart] = useState<Cart>(() => loadCart(token));
  const [cartOpen, setCartOpen] = useState(false);
  const [placed, setPlaced] = useState<{ order: PlacedCatalogueOrder; name: string } | null>(null);

  useEffect(() => {
    localStorage.setItem(cartKey(token), JSON.stringify(cart));
  }, [cart, token]);

  useEffect(() => {
    if (data) document.title = data.site?.tagline ? `${data.business.name} · ${data.site.tagline}` : `${data.business.name} · ${data.title}`;
  }, [data]);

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
    const found = (data?.items ?? []).filter(
      (i) => (!category || i.category === category) && (!q || [i.name, i.category, i.brand, i.size, i.color].filter(Boolean).join(" ").toLowerCase().includes(q))
    );
    return sortItems(found, sort);
  }, [data, search, category, sort]);

  const setQty = (id: string, qty: number) =>
    setCart((current) => {
      const next = { ...current };
      if (qty > 0) next[id] = Math.round(qty * 1000) / 1000;
      else delete next[id];
      return next;
    });

  if (query.isLoading) {
    return (
      <div className="vm-store min-h-dvh px-4 py-8">
        <div className="mx-auto max-w-6xl space-y-4">
          <div className="h-48 animate-pulse rounded-3xl bg-[var(--sf-soft)]" />
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
            {Array.from({ length: 8 }, (_, i) => (
              <div key={i} className="h-64 animate-pulse rounded-2xl bg-[var(--sf-soft)]" />
            ))}
          </div>
        </div>
      </div>
    );
  }
  if (!data) {
    return (
      <div className="vm-store flex min-h-dvh flex-col items-center justify-center px-6 text-center">
        <Package size={40} strokeWidth={1.5} className="text-[var(--sf-muted)]" aria-hidden="true" />
        <p className="mt-3 text-lg font-bold">{t("catalogue.public.notFound")}</p>
        <p className="mt-1 text-sm text-[var(--sf-muted)]">{(query.error as Error | null)?.message}</p>
      </div>
    );
  }

  const site = data.site ?? NO_SITE;
  const shopMobile = indianMobile(site.whatsapp ?? data.business.phone);
  const pricesShown = data.price !== "hidden";
  const lines = data.items.filter((i) => cart[i.id]).map((item) => ({ item, qty: cart[item.id] }));
  const count = lines.length;
  const total = lines.reduce((sum, l) => sum + l.qty * (l.item.price ?? 0), 0);
  const askLink = (item?: Item) =>
    shopMobile
      ? whatsappLink(shopMobile, item ? t("catalogue.public.orderItemText", { item: item.name, title: data.title }) : t("catalogue.public.orderText", { title: data.title }))
      : null;
  const insta = site.instagram ? instagramUrl(site.instagram) : null;
  const hasContact = Boolean(data.business.phone || shopMobile || site.email || data.business.address || site.hours || insta);

  const share = () => {
    const url = window.location.href.split("?")[0];
    if (navigator.share) void navigator.share({ title: `${data.business.name} · ${data.title}`, url }).catch(() => undefined);
    else window.open(whatsappLink("", `${data.business.name} · ${data.title}\n${url}`), "_blank", "noopener");
  };

  const navLink = "rounded-full px-3 py-1.5 text-sm font-semibold text-[var(--sf-muted)] hover:bg-[var(--sf-soft)] hover:text-[var(--sf-ink)] sf-ring";

  return (
    <div className="vm-store min-h-dvh" data-theme={site.theme}>
      {/* Top bar: logo, shop name, sections and cart */}
      <div className="sticky top-0 z-30 border-b border-[var(--sf-line)] bg-[color-mix(in_srgb,var(--sf-surface)_92%,transparent)] backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4">
          <a href="#top" className="flex min-w-0 flex-1 items-center gap-3 sf-ring rounded-xl">
            <Logo site={site} name={data.business.name} size="sm" />
            <span className="min-w-0">
              <span className="sf-serif block truncate text-base font-bold leading-tight sm:text-lg">{data.business.name}</span>
              {site.tagline ? <span className="block truncate text-xs text-[var(--sf-muted)]">{site.tagline}</span> : null}
            </span>
          </a>
          <nav className="hidden items-center gap-1 md:flex" aria-label={data.business.name}>
            <a href="#products" className={navLink}>
              {t("catalogue.public.productsTitle")}
            </a>
            {site.about ? (
              <a href="#about" className={navLink}>
                {t("catalogue.public.aboutTitle")}
              </a>
            ) : null}
            {hasContact ? (
              <a href="#contact" className={navLink}>
                {t("catalogue.public.contactTitle")}
              </a>
            ) : null}
          </nav>
          <button type="button" onClick={share} aria-label={t("catalogue.public.share")} title={t("catalogue.public.share")} className="flex h-10 w-10 items-center justify-center rounded-full text-[var(--sf-muted)] hover:bg-[var(--sf-soft)] sf-ring">
            <Share2 size={19} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            aria-label={t("catalogue.public.cartWithCount", { count })}
            className={clsx("relative flex h-10 items-center gap-2 rounded-full px-4 text-sm font-semibold sf-ring", BTN_PRIMARY)}
          >
            <ShoppingBag size={18} aria-hidden="true" />
            <span className="hidden sm:inline">{t("catalogue.public.cart")}</span>
            {count ? <span className="rounded-full bg-white px-1.5 text-xs font-bold text-[var(--sf-primary)] tabular-nums">{count}</span> : null}
          </button>
        </div>
      </div>

      {/* Hero */}
      <header id="top" className="sf-hero px-4 pb-12 pt-10 sm:pb-16 sm:pt-16">
        <div className="mx-auto grid max-w-6xl items-center gap-10 md:grid-cols-[minmax(0,1fr)_auto]">
          <div className="min-w-0">
            <p className="inline-flex items-center gap-2 rounded-full bg-[var(--sf-hero-chip)] px-3 py-1 text-xs font-bold uppercase tracking-[0.16em] text-[var(--sf-accent)]">
              <Store size={14} aria-hidden="true" />
              {data.title}
            </p>
            <h1 className="sf-serif mt-4 text-4xl font-bold leading-[1.05] tracking-tight [text-wrap:balance] sm:text-6xl">{data.business.name}</h1>
            {site.tagline ? <p className="mt-4 max-w-xl text-lg text-[var(--sf-hero-muted)] sm:text-xl">{site.tagline}</p> : null}
            {data.note ? <p className="mt-3 max-w-2xl text-sm text-[var(--sf-hero-muted)] sm:text-base">{data.note}</p> : null}
            <div className="mt-7 flex flex-wrap gap-3">
              <a href="#products" className="inline-flex h-12 items-center gap-2 rounded-full bg-[var(--sf-hero-btn)] px-7 text-sm font-bold text-[var(--sf-hero-btn-ink)] shadow-lg transition-colors hover:bg-[var(--sf-hero-btn-hover)] sf-ring">
                {t("catalogue.public.shopNow")}
                <ArrowRight size={17} className="rtl:rotate-180" aria-hidden="true" />
              </a>
              {askLink() ? (
                <a href={askLink()!} target="_blank" rel="noreferrer" className="inline-flex h-12 items-center gap-2 rounded-full bg-[#25d366] px-6 text-sm font-bold text-[#0b3d20] shadow-lg transition-colors hover:bg-[#20bd5a] sf-ring">
                  <WhatsAppGlyph />
                  {t("catalogue.public.chat")}
                </a>
              ) : null}
            </div>
            <dl className="mt-8 flex flex-wrap gap-x-10 gap-y-4 [&>div]:flex [&>div]:flex-col">
              <div>
                <dt className="text-sm text-[var(--sf-hero-muted)]">{t("catalogue.public.statProducts")}</dt>
                <dd className="sf-serif -order-1 text-2xl font-bold tabular-nums">{data.items.length}</dd>
              </div>
              {categories.length > 1 ? (
                <div>
                  <dt className="text-sm text-[var(--sf-hero-muted)]">{t("catalogue.public.statCategories")}</dt>
                  <dd className="sf-serif -order-1 text-2xl font-bold tabular-nums">{categories.length}</dd>
                </div>
              ) : null}
              {site.hours ? (
                <div>
                  <dt className="text-sm text-[var(--sf-hero-muted)]">{t("catalogue.public.hours")}</dt>
                  <dd className="-order-1 flex h-8 items-center gap-1.5 text-base font-bold">
                    <Clock size={16} aria-hidden="true" />
                    {site.hours}
                  </dd>
                </div>
              ) : null}
            </dl>
          </div>
          <HeroShowcase items={data.items} site={site} name={data.business.name} />
        </div>
      </header>

      {/* Why order here */}
      <div className="border-b border-[var(--sf-line)] bg-[var(--sf-surface)]">
        <ul className="mx-auto grid max-w-6xl auto-cols-fr grid-flow-col gap-2 px-4">
          {[
            { icon: <Store size={20} aria-hidden="true" />, title: t("catalogue.public.trustDirect"), sub: t("catalogue.public.trustDirectSub") },
            { icon: <Wallet size={20} aria-hidden="true" />, title: t("catalogue.public.trustNoPay"), sub: t("catalogue.public.trustNoPaySub") },
            ...(shopMobile ? [{ icon: <MessageCircle size={20} aria-hidden="true" />, title: t("catalogue.public.trustChat"), sub: t("catalogue.public.trustChatSub") }] : []),
          ].map((b) => (
            <li key={b.title} className="flex flex-col items-center gap-2 py-4 text-center sm:flex-row sm:justify-center sm:gap-3 sm:text-start">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--sf-soft)] text-[var(--sf-primary)]">{b.icon}</span>
              <span>
                <span className="block text-xs font-bold leading-tight sm:text-sm">{b.title}</span>
                <span className="hidden text-xs text-[var(--sf-muted)] sm:block">{b.sub}</span>
              </span>
            </li>
          ))}
        </ul>
      </div>

      <main>
        {/* Products */}
        <section id="products" className="mx-auto max-w-6xl scroll-mt-16 px-4 pt-12">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--sf-accent)]">{data.business.name}</p>
              <h2 className="sf-serif mt-1 text-3xl font-bold sm:text-4xl">{t("catalogue.public.productsTitle")}</h2>
            </div>
            <p className="text-sm font-medium text-[var(--sf-muted)]" aria-live="polite">
              {t("catalogue.itemsCount", { count: visible.length })}
            </p>
          </div>

          {/* Search, sort and categories: stay in reach while scrolling the shop. */}
          <div className="sticky top-16 z-20 -mx-4 mt-5 border-b border-transparent bg-[color-mix(in_srgb,var(--sf-bg)_94%,transparent)] px-4 py-3 backdrop-blur">
            <div className="flex gap-2">
              <label className="flex h-12 min-w-0 flex-1 items-center gap-2 rounded-full border border-[var(--sf-line)] bg-[var(--sf-surface)] px-4 shadow-sm focus-within:border-[var(--sf-primary)]">
                <Search size={18} className="shrink-0 text-[var(--sf-muted)]" aria-hidden="true" />
                <span className="sr-only">{t("catalogue.public.search")}</span>
                <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t("catalogue.public.search")} className="min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-[var(--sf-muted)] sm:text-sm" />
                {search ? (
                  <button type="button" onClick={() => setSearch("")} aria-label={t("catalogue.public.clear")} className="flex h-8 w-8 items-center justify-center rounded-full text-[var(--sf-muted)] hover:bg-[var(--sf-soft)] hover:text-[var(--sf-ink)]">
                    <X size={16} aria-hidden="true" />
                  </button>
                ) : null}
              </label>
              {/* A round button on phones, the picked order beside it on bigger screens; the real select sits on top. */}
              <label className="relative flex h-12 w-12 shrink-0 items-center justify-center gap-2 rounded-full border border-[var(--sf-line)] bg-[var(--sf-surface)] shadow-sm focus-within:border-[var(--sf-primary)] sm:w-auto sm:justify-start sm:px-4">
                <span className="sr-only">{t("catalogue.public.sort")}</span>
                <ArrowUpDown size={16} className="text-[var(--sf-muted)]" aria-hidden="true" />
                <span aria-hidden="true" className="hidden text-sm font-semibold sm:inline">
                  {t(`catalogue.public.${({ featured: "sortFeatured", priceLow: "sortPriceLow", priceHigh: "sortPriceHigh", name: "sortName" } as const)[sort]}`)}
                </span>
                <select value={sort} onChange={(e) => setSort(e.target.value as SortKey)} className="absolute inset-0 cursor-pointer appearance-none rounded-full opacity-0">
                  <option value="featured">{t("catalogue.public.sortFeatured")}</option>
                  {pricesShown ? <option value="priceLow">{t("catalogue.public.sortPriceLow")}</option> : null}
                  {pricesShown ? <option value="priceHigh">{t("catalogue.public.sortPriceHigh")}</option> : null}
                  <option value="name">{t("catalogue.public.sortName")}</option>
                </select>
              </label>
            </div>
            {categories.length > 1 ? (
              <div className="-mx-4 mt-3 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none]">
                {[null, ...categories].map((c) => (
                  <button
                    key={c ?? "all"}
                    type="button"
                    onClick={() => setCategory(c)}
                    aria-pressed={category === c}
                    className={clsx(
                      "h-9 shrink-0 rounded-full border px-4 text-sm font-semibold transition-colors sf-ring",
                      category === c ? "border-[var(--sf-ink)] bg-[var(--sf-ink)] text-[var(--sf-bg)]" : "border-[var(--sf-line)] bg-[var(--sf-surface)] hover:border-[var(--sf-ink)]"
                    )}
                  >
                    {c ?? t("catalogue.public.all")}
                  </button>
                ))}
              </div>
            ) : null}
          </div>

          {visible.length ? (
            <ul className="mt-4 grid grid-cols-2 gap-x-3 gap-y-6 sm:gap-x-5 sm:gap-y-8 md:grid-cols-3 lg:grid-cols-4">
              {visible.map((item) => (
                <ItemCard key={item.id} item={item} qty={cart[item.id] ?? 0} onOpen={() => showItem(item.id)} onQty={(q) => setQty(item.id, q)} />
              ))}
            </ul>
          ) : (
            <div className="sf-card mt-5 flex flex-col items-center rounded-2xl px-4 py-14 text-center">
              <Search size={28} className="text-[var(--sf-muted)]" aria-hidden="true" />
              <p className="mt-3 text-sm text-[var(--sf-muted)]">{t("catalogue.public.noResults")}</p>
              {search || category ? (
                <button type="button" onClick={() => { setSearch(""); setCategory(null); }} className="mt-4 h-10 rounded-full border border-[var(--sf-line)] px-5 text-sm font-semibold hover:border-[var(--sf-ink)] sf-ring">
                  {t("catalogue.public.clear")}
                </button>
              ) : null}
            </div>
          )}
        </section>

        {/* About */}
        {site.about ? (
          <section id="about" className="mx-auto max-w-6xl scroll-mt-20 px-4 pt-14">
            <div className="sf-card flex flex-col gap-6 rounded-3xl p-6 sm:flex-row sm:items-start sm:p-10">
              <Logo site={site} name={data.business.name} size="md" />
              <div className="min-w-0">
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-[var(--sf-accent)]">{data.business.name}</p>
                <h2 className="sf-serif mt-2 text-2xl font-bold sm:text-3xl">{t("catalogue.public.aboutTitle")}</h2>
                <p className="mt-3 whitespace-pre-line text-base leading-relaxed text-[var(--sf-muted)]">{site.about}</p>
              </div>
            </div>
          </section>
        ) : null}

        {/* Contact */}
        {hasContact ? (
          <section id="contact" className="mx-auto max-w-6xl scroll-mt-20 px-4 pt-14">
            <h2 className="sf-serif text-2xl font-bold sm:text-3xl">{t("catalogue.public.contactTitle")}</h2>
            <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {data.business.phone ? (
                <ContactCard icon={<Phone size={20} aria-hidden="true" />} label={t("catalogue.public.call")} value={shownMobile(data.business.phone)} href={`tel:${data.business.phone.replace(/\s/g, "")}`} />
              ) : null}
              {shopMobile ? <ContactCard icon={<WhatsAppGlyph />} tone="whatsapp" label="WhatsApp" value={shownMobile(shopMobile)} href={askLink()!} external /> : null}
              {site.email ? <ContactCard icon={<Mail size={20} aria-hidden="true" />} label={t("catalogue.public.emailUs")} value={site.email} href={`mailto:${site.email}`} /> : null}
              {data.business.address ? (
                <ContactCard
                  icon={<MapPin size={20} aria-hidden="true" />}
                  label={t("catalogue.public.directions")}
                  value={data.business.address}
                  href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${data.business.name}, ${data.business.address}`)}`}
                  external
                  trailing={<Navigation size={16} aria-hidden="true" />}
                />
              ) : null}
              {site.hours ? <ContactCard icon={<Clock size={20} aria-hidden="true" />} label={t("catalogue.public.hours")} value={site.hours} /> : null}
              {insta ? <ContactCard icon={<AtSign size={20} aria-hidden="true" />} label="Instagram" value={site.instagram!} href={insta} external /> : null}
            </div>
          </section>
        ) : null}
      </main>

      {/* Footer with VoiceMunshi branding */}
      {/* Room under the footer for the phone cart bar when it shows. */}
      <footer className={clsx("mt-16 bg-[var(--sf-footer)] px-4 pt-10 text-[var(--sf-footer-ink)]", count ? "pb-28" : "pb-10")}>
        <div className="mx-auto flex max-w-6xl flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <Logo site={site} name={data.business.name} size="sm" />
            <div>
              <p className="sf-serif text-lg font-bold">{data.business.name}</p>
              <p className="text-xs opacity-70">
                © {new Date().getFullYear()} {data.business.name}
              </p>
            </div>
          </div>
          <a href="https://voicemunshi.com/?utm_source=storefront" target="_blank" rel="noopener" className="flex items-center gap-3 rounded-2xl bg-white/10 px-4 py-3 hover:bg-white/15 sf-ring">
            <BrandIcon className="h-9 w-9" />
            <span>
              <span className="block text-sm font-bold">{t("catalogue.public.poweredBy")}</span>
              <span className="block text-xs opacity-75">{t("catalogue.public.makeYours")} →</span>
            </span>
          </a>
        </div>
      </footer>

      {/* Bottom cart bar (phones) */}
      {count && !cartOpen && !openItem ? (
        <div className="fixed inset-x-0 bottom-0 z-30 p-3">
          <button type="button" onClick={() => setCartOpen(true)} className={clsx("mx-auto flex h-14 w-full max-w-xl items-center gap-3 rounded-2xl px-5 text-start shadow-xl sf-ring", BTN_PRIMARY)}>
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
          shopMobile={shopMobile}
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

/** The shop's logo, or its initials on the theme colour when there is none. */
function Logo({ site, name, size }: { site: Site; name: string; size: "sm" | "md" | "lg" }) {
  const box = size === "lg" ? "h-40 w-40 rounded-[2rem] text-5xl" : size === "md" ? "h-20 w-20 rounded-2xl text-2xl" : "h-10 w-10 rounded-xl text-sm";
  if (site.logoUrl)
    return (
      <span className={clsx("block shrink-0 overflow-hidden bg-white shadow-md ring-1 ring-black/5", box)}>
        <img src={site.logoUrl} alt={name} className="h-full w-full object-cover" />
      </span>
    );
  return (
    <span aria-hidden="true" className={clsx("sf-serif flex shrink-0 items-center justify-center bg-[var(--sf-primary)] font-bold text-[var(--sf-on-primary)] shadow-md", box)}>
      {initials(name) || "•"}
    </span>
  );
}

/** "+91 81929 99411": a mobile shown the way people read it (91 once, two groups of five). */
function shownMobile(phone: string): string {
  const mobile = indianMobile(phone);
  return mobile ? `+91 ${mobile.slice(2, 7)} ${mobile.slice(7)}` : phone;
}

/** WhatsApp's own mark, so the card is recognised at a glance. */
function WhatsAppGlyph() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true">
      <path d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.64.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.6.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.03-.52-.07-.15-.67-1.61-.92-2.2-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.21 3.08c.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.69.62.71.23 1.36.2 1.87.12.57-.08 1.76-.72 2.01-1.41.25-.7.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35M12.05 21.79h-.01a9.87 9.87 0 0 1-5.03-1.38l-.36-.21-3.74.98 1-3.65-.24-.37a9.86 9.86 0 0 1-1.51-5.26c0-5.45 4.44-9.88 9.89-9.88 2.64 0 5.12 1.03 6.99 2.9a9.82 9.82 0 0 1 2.89 6.99c0 5.45-4.44 9.88-9.88 9.88m8.41-18.3A11.81 11.81 0 0 0 12.05 0C5.5 0 .16 5.34.16 11.89c0 2.1.55 4.14 1.59 5.95L.06 24l6.3-1.65a11.88 11.88 0 0 0 5.68 1.45h.01c6.55 0 11.89-5.34 11.89-11.89 0-3.18-1.24-6.16-3.48-8.41" />
    </svg>
  );
}

function ContactCard({ icon, label, value, href, external, trailing, tone = "brand" }: { icon: React.ReactNode; label: string; value: string; href?: string; external?: boolean; trailing?: React.ReactNode; tone?: "brand" | "whatsapp" }) {
  const body = (
    <>
      <span
        className={clsx(
          "flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-white shadow-sm",
          tone === "whatsapp" ? "bg-[#25d366]" : "bg-[var(--sf-primary)]"
        )}
      >
        {icon}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[11px] font-bold uppercase tracking-wider text-[var(--sf-muted)]">{label}</span>
        <span className="mt-1 block break-words text-[15px] font-semibold leading-snug">{value}</span>
      </span>
      {href ? (
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--sf-soft)] text-[var(--sf-primary)]">
          {trailing ?? <ArrowUpRight size={16} aria-hidden="true" />}
        </span>
      ) : null}
    </>
  );
  const cls = "sf-card flex items-center gap-4 rounded-2xl p-4";
  return href ? (
    <a href={href} {...(external ? { target: "_blank", rel: "noreferrer" } : {})} className={clsx(cls, "transition-transform hover:-translate-y-0.5 sf-ring")}>
      {body}
    </a>
  ) : (
    <div className={cls}>{body}</div>
  );
}

function StockPill({ inStock }: { inStock: boolean | null }) {
  const { t } = useTranslation();
  if (inStock === null) return null;
  return (
    <span className={clsx("rounded-full px-2 py-0.5 text-[0.6875rem] font-bold", inStock ? "bg-[#e7f6ec] text-[#1f7a43]" : "bg-[#b3261e] text-white")}>
      {inStock ? t("catalogue.public.inStock") : t("catalogue.public.outOfStock")}
    </span>
  );
}

function Price({ item, large }: { item: Item; large?: boolean }) {
  const { t } = useTranslation();
  if (item.price === null) return <p className="inline-flex rounded-lg bg-[var(--sf-soft)] px-2.5 py-1 text-xs font-semibold leading-snug text-[var(--sf-primary)]">{t("catalogue.public.askPrice")}</p>;
  return (
    <p className={clsx("font-bold tabular-nums", large ? "text-2xl" : "text-base sm:text-lg")}>
      {formatCurrency(item.price)}
      <span className={clsx("font-medium text-[var(--sf-muted)]", large ? "text-sm" : "text-xs")}> / {item.unit}</span>
    </p>
  );
}

function Stepper({ qty, onQty, label, compact }: { qty: number; onQty: (q: number) => void; label: string; compact?: boolean }) {
  const { t } = useTranslation();
  const size = compact ? "h-9 w-9" : "h-11 w-11";
  const btn = clsx("flex items-center justify-center rounded-full text-[var(--sf-primary)] hover:bg-[var(--sf-soft)] sf-ring", size);
  return (
    <div className={clsx("flex items-center rounded-full border border-[var(--sf-primary)]/40 bg-[var(--sf-surface)]", compact ? "h-9" : "h-11")} role="group" aria-label={label}>
      <button type="button" onClick={() => onQty(Math.max(0, qty - 1))} aria-label={t("catalogue.public.less")} className={btn}>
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
        className={clsx("min-w-0 bg-transparent text-center font-bold tabular-nums outline-none", compact ? "w-8 text-sm" : "w-12 text-base")}
      />
      <button type="button" onClick={() => onQty(qty + 1)} aria-label={t("catalogue.public.more")} className={btn}>
        <Plus size={compact ? 14 : 16} aria-hidden="true" />
      </button>
    </div>
  );
}

function ItemCard({ item, qty, onOpen, onQty }: { item: Item; qty: number; onOpen: () => void; onQty: (q: number) => void }) {
  const { t } = useTranslation();
  const photos = photosOf(item);
  const details = [item.brand, item.size, item.color].filter(Boolean).join(" · ");
  const soldOut = item.inStock === false;
  return (
    <li className="group flex flex-col">
      <button type="button" onClick={onOpen} className="flex flex-1 flex-col rounded-2xl text-start sf-ring" aria-label={t("catalogue.public.viewItem", { item: item.name })}>
        <div className="relative aspect-square w-full overflow-hidden rounded-2xl border border-[var(--sf-line)] bg-[var(--sf-surface)] transition-shadow duration-300 group-hover:shadow-[0_18px_40px_-22px_rgb(0_0_0/0.35)]">
          {photos[0] ? (
            <img src={photos[0]} alt={item.name} loading="lazy" className={clsx("h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.05]", soldOut && "opacity-60 grayscale")} />
          ) : (
            <NoPhoto name={item.name} />
          )}
          {soldOut ? (
            <span className="absolute start-2 top-2">
              <StockPill inStock={false} />
            </span>
          ) : null}
          {photos.length > 1 ? <span className="absolute bottom-2 end-2 rounded-full bg-black/60 px-2 py-0.5 text-[0.6875rem] font-semibold text-white">1/{photos.length}</span> : null}
        </div>
        <div className="flex flex-1 flex-col px-1 pt-3">
          {item.category ? <p className="truncate text-[0.6875rem] font-bold uppercase tracking-wider text-[var(--sf-muted)]">{item.category}</p> : null}
          <p className="line-clamp-2 text-[0.95rem] font-semibold leading-snug first-letter:uppercase">{item.name}</p>
          {details ? <p className="mt-0.5 truncate text-xs text-[var(--sf-muted)]">{details}</p> : null}
        </div>
      </button>
      <div className="mt-2 flex min-h-11 items-center justify-between gap-2 px-1">
        <Price item={item} />
        {qty > 0 ? null : (
          <button
            type="button"
            onClick={() => onQty(1)}
            aria-label={t("catalogue.public.addItem", { item: item.name })}
            title={t("catalogue.public.add")}
            className={clsx("flex h-11 w-11 shrink-0 items-center justify-center rounded-full shadow-md transition-transform active:scale-95 sf-ring", BTN_PRIMARY)}
          >
            <Plus size={20} aria-hidden="true" />
          </button>
        )}
      </div>
      {qty > 0 ? (
        <div className="mt-2 px-1">
          <Stepper compact qty={qty} onQty={onQty} label={item.name} />
        </div>
      ) : null}
    </li>
  );
}

/** An item with no photo: its initials on a soft panel in the shop's colours, not an empty box. */
function NoPhoto({ name, large }: { name: string; large?: boolean }) {
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");
  return (
    <div className="relative flex h-full w-full items-center justify-center bg-[radial-gradient(120%_120%_at_20%_10%,var(--sf-soft)_0%,color-mix(in_srgb,var(--sf-primary)_16%,var(--sf-soft))_100%)]">
      <span aria-hidden="true" className={clsx("sf-serif select-none font-bold text-[color-mix(in_srgb,var(--sf-primary)_70%,transparent)]", large ? "text-8xl" : "text-5xl sm:text-6xl")}>
        {initials}
      </span>
      <Package size={large ? 22 : 16} strokeWidth={1.6} className="absolute bottom-3 end-3 text-[color-mix(in_srgb,var(--sf-primary)_45%,transparent)]" aria-hidden="true" />
    </div>
  );
}

/** The hero's right side: up to four product photos, else the shop's logo. */
function HeroShowcase({ items, site, name }: { items: Item[]; site: Site; name: string }) {
  const shots = items.map((i) => ({ id: i.id, name: i.name, photo: photosOf(i)[0] })).filter((i) => i.photo).slice(0, 4);
  if (shots.length >= 3)
    return (
      <div className="hidden w-[380px] grid-cols-2 gap-3 md:grid" aria-hidden="true">
        {shots.slice(0, 4).map((s, i) => (
          <div key={s.id} className={clsx("overflow-hidden rounded-3xl bg-white shadow-xl ring-1 ring-black/5", i % 2 ? "translate-y-6" : "", shots.length === 3 && i === 2 && "col-span-2 aspect-[2/1]", !(shots.length === 3 && i === 2) && "aspect-square")}>
            <img src={s.photo} alt="" className="h-full w-full object-cover" />
          </div>
        ))}
      </div>
    );
  if (shots.length)
    return (
      <div className="hidden h-80 w-80 overflow-hidden rounded-[2rem] bg-white shadow-2xl ring-1 ring-black/5 md:block" aria-hidden="true">
        <img src={shots[0].photo} alt="" className="h-full w-full object-cover" />
      </div>
    );
  return site.logoUrl ? (
    <div className="hidden shrink-0 md:block">
      <Logo site={site} name={name} size="lg" />
    </div>
  ) : null;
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
  const round = "flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-[var(--sf-ink)] shadow sf-ring";

  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/50 sm:items-center sm:p-6" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label={item.name} onClick={(e) => e.stopPropagation()} className="flex max-h-[94dvh] w-full max-w-4xl flex-col overflow-hidden rounded-t-3xl bg-[var(--sf-surface)] shadow-xl sm:rounded-3xl md:flex-row">
        {/* Photos */}
        <div className="relative shrink-0 bg-[var(--sf-soft)] md:w-1/2">
          <div className="relative aspect-square w-full">
            {photos.length ? (
              <img src={photos[index]} alt={item.name} className="h-full w-full object-contain" />
            ) : (
              <NoPhoto name={item.name} large />
            )}
            {photos.length > 1 ? (
              <>
                <button type="button" onClick={() => setIndex((index - 1 + photos.length) % photos.length)} aria-label={t("catalogue.public.prevPhoto")} className={clsx("absolute start-2 top-1/2 -translate-y-1/2", round)}>
                  <ChevronLeft size={18} className="rtl:rotate-180" aria-hidden="true" />
                </button>
                <button type="button" onClick={() => setIndex((index + 1) % photos.length)} aria-label={t("catalogue.public.nextPhoto")} className={clsx("absolute end-2 top-1/2 -translate-y-1/2", round)}>
                  <ChevronRight size={18} className="rtl:rotate-180" aria-hidden="true" />
                </button>
              </>
            ) : null}
            <button type="button" onClick={onClose} aria-label={t("catalogue.public.close")} className={clsx("absolute end-3 top-3 md:hidden", round)}>
              <X size={18} aria-hidden="true" />
            </button>
          </div>
          {photos.length > 1 ? (
            <div className="flex gap-2 overflow-x-auto p-3 [scrollbar-width:none]">
              {photos.map((url, i) => (
                <button key={url} type="button" onClick={() => setIndex(i)} aria-label={t("catalogue.public.photoN", { n: i + 1 })} className={clsx("h-14 w-14 shrink-0 overflow-hidden rounded-lg border-2 outline-none", i === index ? "border-[var(--sf-primary)]" : "border-transparent opacity-70 hover:opacity-100")}>
                  <img src={url} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          ) : null}
        </div>

        {/* Details */}
        <div className="flex min-h-0 flex-1 flex-col">
          <div className="hidden justify-end p-3 pb-0 md:flex">
            <button type="button" onClick={onClose} aria-label={t("catalogue.public.close")} className="flex h-9 w-9 items-center justify-center rounded-full text-[var(--sf-muted)] hover:bg-[var(--sf-soft)] sf-ring">
              <X size={18} aria-hidden="true" />
            </button>
          </div>
          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 pb-4 pt-4 md:pt-0">
            <div>
              {item.category ? <p className="text-xs font-bold uppercase tracking-wide text-[var(--sf-accent)]">{item.category}</p> : null}
              <h2 className="sf-serif mt-1 text-2xl font-bold leading-snug">{item.name}</h2>
              <div className="mt-2 flex flex-wrap items-center gap-3">
                <Price item={item} large />
                <StockPill inStock={item.inStock} />
              </div>
            </div>
            {facts.length ? (
              <dl className="grid grid-cols-2 gap-2">
                {facts.map(([label, value]) => (
                  <div key={label} className="rounded-xl bg-[var(--sf-soft)] px-3 py-2">
                    <dt className="text-[0.6875rem] font-semibold uppercase tracking-wide text-[var(--sf-muted)]">{label}</dt>
                    <dd className="text-sm font-semibold">{value}</dd>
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
          <div className="flex items-center gap-3 border-t border-[var(--sf-line)] p-4">
            {qty > 0 ? (
              <>
                <Stepper qty={qty} onQty={onQty} label={item.name} />
                <button type="button" onClick={onCart} className={clsx("flex h-11 flex-1 items-center justify-center gap-2 rounded-full px-4 text-sm font-bold sf-ring", BTN_PRIMARY)}>
                  <ShoppingBag size={17} aria-hidden="true" />
                  {t("catalogue.public.goToCart")}
                </button>
              </>
            ) : (
              <button type="button" onClick={() => onQty(1)} className={clsx("flex h-11 flex-1 items-center justify-center gap-2 rounded-full px-4 text-sm font-bold sf-ring", BTN_PRIMARY)}>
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
  shopMobile,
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
  shopMobile: string | null;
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

  const field = "w-full rounded-xl border border-[var(--sf-line)] bg-[var(--sf-surface)] px-3 text-sm outline-none focus:border-[var(--sf-primary)]";

  return (
    <div className="fixed inset-0 z-40 flex justify-end bg-black/50" onClick={placed ? onDone : onClose}>
      <aside role="dialog" aria-modal="true" aria-label={t("catalogue.public.cart")} onClick={(e) => e.stopPropagation()} className="flex h-full w-full max-w-md flex-col bg-[var(--sf-surface)] shadow-xl">
        <div className="flex h-16 shrink-0 items-center gap-3 border-b border-[var(--sf-line)] px-4">
          <ShoppingBag size={19} className="text-[var(--sf-primary)]" aria-hidden="true" />
          <p className="sf-serif flex-1 text-lg font-bold">{placed ? t("catalogue.public.orderPlaced") : t("catalogue.public.cart")}</p>
          <button type="button" onClick={placed ? onDone : onClose} aria-label={t("catalogue.public.close")} className="flex h-9 w-9 items-center justify-center rounded-full text-[var(--sf-muted)] hover:bg-[var(--sf-soft)] sf-ring">
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        {placed ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 px-6 text-center">
            <CheckCircle2 size={56} className="text-[#1f8f4e]" aria-hidden="true" />
            <div>
              <p className="sf-serif text-2xl font-bold">{t("catalogue.public.orderPlaced")}</p>
              <p className="mt-2 text-sm text-[var(--sf-muted)]">{t("catalogue.public.orderPlacedBody", { shop: data.business.name, ref: placed.order.reference })}</p>
            </div>
            {shopMobile ? (
              <a href={whatsappLink(shopMobile, whatsappText(placed.order, placed.name))} target="_blank" rel="noreferrer" className={clsx("inline-flex h-12 w-full items-center justify-center gap-2 rounded-full px-4 text-sm font-bold text-white sf-ring", WHATSAPP)}>
                <MessageCircle size={18} aria-hidden="true" />
                {t("catalogue.public.sendWhatsApp")}
              </a>
            ) : null}
            <button type="button" onClick={onDone} className="h-11 w-full rounded-full border border-[var(--sf-line)] text-sm font-semibold hover:bg-[var(--sf-soft)] sf-ring">
              {t("catalogue.public.continue")}
            </button>
          </div>
        ) : lines.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 px-6 text-center">
            <ShoppingBag size={44} strokeWidth={1.4} className="text-[var(--sf-muted)]" aria-hidden="true" />
            <p className="text-sm text-[var(--sf-muted)]">{t("catalogue.public.cartEmpty")}</p>
            <button type="button" onClick={onClose} className={clsx("h-11 rounded-full px-6 text-sm font-semibold sf-ring", BTN_PRIMARY)}>
              {t("catalogue.public.continue")}
            </button>
          </div>
        ) : (
          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4">
            <ul className="divide-y divide-[var(--sf-line)]">
              {lines.map(({ item, qty }) => (
                <li key={item.id} className="flex gap-3 py-3">
                  <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-[var(--sf-soft)]">
                    {photosOf(item)[0] ? <img src={photosOf(item)[0]} alt="" className="h-full w-full object-cover" /> : <Package size={24} className="m-5 text-[var(--sf-primary)] opacity-60" aria-hidden="true" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-2 text-sm font-semibold">{item.name}</p>
                    <p className="text-xs text-[var(--sf-muted)] tabular-nums">{item.price !== null ? `${formatCurrency(item.price)} / ${item.unit}` : t("catalogue.public.askPrice")}</p>
                    <div className="mt-2 flex items-center justify-between gap-2">
                      <Stepper compact qty={qty} onQty={(q) => onQty(item.id, q)} label={item.name} />
                      {item.price !== null ? <p className="text-sm font-bold tabular-nums">{formatCurrency(item.price * qty)}</p> : null}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
            {pricesShown && total ? (
              <div className="flex items-center justify-between rounded-xl bg-[var(--sf-soft)] px-4 py-3">
                <span className="text-sm font-semibold text-[var(--sf-muted)]">{t("catalogue.public.total")}</span>
                <span className="text-lg font-bold tabular-nums">{formatCurrency(total)}</span>
              </div>
            ) : null}
            <form
              className="space-y-3"
              onSubmit={(e) => {
                e.preventDefault();
                submit();
              }}
            >
              <p className="text-sm font-bold">{t("catalogue.public.yourDetails")}</p>
              <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" maxLength={80} placeholder={t("catalogue.public.yourName")} aria-label={t("catalogue.public.yourName")} className={clsx(field, "h-11")} />
              <div className="flex h-11 items-stretch overflow-hidden rounded-xl border border-[var(--sf-line)] focus-within:border-[var(--sf-primary)]">
                <span className="flex items-center border-e border-[var(--sf-line)] px-3 text-sm text-[var(--sf-muted)]">+91</span>
                <input value={phone} onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))} inputMode="numeric" autoComplete="tel-national" placeholder={t("catalogue.public.yourPhone")} aria-label={t("catalogue.public.yourPhone")} className="min-w-0 flex-1 bg-transparent px-3 text-sm outline-none" />
              </div>
              <textarea value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} rows={2} placeholder={t("catalogue.public.note")} aria-label={t("catalogue.public.note")} className={clsx(field, "resize-none py-2")} />
              {error ? (
                <p role="alert" className="rounded-lg bg-[#b3261e]/10 px-3 py-2 text-sm font-semibold text-[#b3261e]">
                  {error}
                </p>
              ) : null}
              <button type="submit" disabled={send.isPending} className={clsx("flex h-12 w-full items-center justify-center gap-2 rounded-full px-4 text-sm font-bold disabled:opacity-60 sf-ring", BTN_PRIMARY)}>
                {send.isPending ? t("catalogue.public.placing") : t("catalogue.public.placeOrder")}
              </button>
              <p className="text-center text-xs text-[var(--sf-muted)]">{t("catalogue.public.placeHint", { shop: data.business.name })}</p>
            </form>
          </div>
        )}
      </aside>
    </div>
  );
}
