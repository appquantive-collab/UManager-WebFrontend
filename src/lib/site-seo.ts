import { findSeoPage, type SeoPageContent } from "./seo-pages.ts";

export const SITE_URL = "https://voicemunshi.com";
export const HOME_UPDATED = "2026-12-17";
export const HOME_TITLE = "VoiceMunshi – AI Munshi App for Voice Billing & Hisaab";
export const HOME_DESCRIPTION = "VoiceMunshi is India's voice-first AI Munshi app. Awaz se hisaab: create GST bills, manage stock, khata and payments by voice in Hindi, Hinglish or English.";
export const SHARE_TITLE = "VoiceMunshi - India ka Pehla AI Voice Munshi";
export const SHARE_DESCRIPTION = "Aap boliye, Munshi sambhale. Bill banaiye, stock aur khata sambhaliye, payments likhiye — Hindi, Hinglish ya English mein.";
export const SHARE_IMAGE = `${SITE_URL}/social/voicemunshi-hero-20261207-v3.jpg`;
export const SHARE_IMAGE_ALT = "VoiceMunshi ke latest homepage ka snapshot: AI Munshi, voice billing, khata aur live demo.";

export const BRAND_ALTERNATE_NAMES = ["Voice Munshi", "VoiceMunshi App", "Munshi AI", "AI Munshi", "Voice Bill Book", "वॉइस मुंशी", "मुंशी AI"];

export const LANDING_FAQS = [
  { question: "What is Munshi AI?", answer: "Munshi AI is the AI assistant inside VoiceMunshi, an AI munshi app for Indian businesses. Speak to Munshi AI in Hindi, Hinglish or English to prepare bills, purchases, payments and stock entries for you to confirm, and ask questions about sales, profit, udhaar and stock." },
  { question: "Can I keep my hisaab by voice (awaz se hisaab)?", answer: "Yes. VoiceMunshi is built for awaz se hisaab. Tell Munshi about a sale, udhaar payment, purchase, expense or stock change in your own words, check the prepared entry and say haan to save it." },
  { question: "What is VoiceMunshi?", answer: "VoiceMunshi is a voice-first AI business assistant for Indian shops, retailers and wholesalers. Speak to your AI Munshi in Hindi, Hinglish or English to manage billing, stock, customer khata, purchases, payments and everyday business questions." },
  { question: "What business tasks can I do by voice?", answer: "Ask Munshi AI to create GST or non-GST bills, prepare orders, record purchases and payments, add customers or suppliers, update products and stock, record expenses, manage staff attendance and answer business questions. Review the prepared details, then say yes or haan to confirm a task, or correct it by voice." },
  { question: "Can I create bills by voice in Hindi or English?", answer: "Yes. Speak naturally to Munshi AI in Hindi, Hinglish or English to prepare a bill. Review the items, quantities and prices, then say yes or haan to confirm. You can also correct details by voice or use the on-screen controls before saving." },
  { question: "Can I make both GST and non-GST bills?", answer: "Yes. VoiceMunshi supports GST invoices and simple non-GST bills. Share a PDF bill with your customer on WhatsApp, and keep invoice totals and payment details with your sales records." },
  { question: "Does billing also update inventory and stock?", answer: "Confirmed sales and purchases update your stock records. Track products, stock quantities and low-stock items, and manage stock across warehouses when that feature is enabled for your business." },
  { question: "Can I use VoiceMunshi as a digital khata book?", answer: "Yes. Keep customer and supplier balances, record payments and check outstanding udhaar in one place. Use the customer ledger to follow up on unpaid bills and share payment reminders." },
  { question: "Is VoiceMunshi suitable for kirana stores and wholesalers?", answer: "VoiceMunshi brings billing, inventory, purchases, customer ledgers and business reports together for kirana stores, retail shops, distributors and wholesalers. You can choose the setup and plan that suit your business." },
  { question: "Can I try VoiceMunshi before creating an account?", answer: "Yes. The landing-page demo lets you ask ten free questions about a sample shop without signing in. The demo uses sample data. Create an account to start your business trial; current plans and trial details are shown in the pricing section." },
  { question: "Does VoiceMunshi work on a phone and computer?", answer: "Yes. Open voicemunshi.com in a modern browser on an Android phone, iPhone, tablet or computer. Sign in to use your business workspace. An internet connection is needed for live business data and AI features." },
] as const;

export const HOME_STRUCTURED_DATA = {
  "@context": "https://schema.org",
  "@graph": [
    { "@type": "Organization", "@id": `${SITE_URL}/#organization`, name: "VoiceMunshi", alternateName: BRAND_ALTERNATE_NAMES, url: `${SITE_URL}/`, email: "namastey@voicemunshi.com", slogan: "Aap Boliye. Munshi Sambhale.", logo: { "@type": "ImageObject", url: `${SITE_URL}/logo-512.png`, width: 512, height: 512 } },
    { "@type": "WebSite", "@id": `${SITE_URL}/#website`, name: "VoiceMunshi", url: `${SITE_URL}/`, datePublished: "2026-12-02", inLanguage: "en-IN", publisher: { "@id": `${SITE_URL}/#organization` } },
    { "@type": "SoftwareApplication", "@id": `${SITE_URL}/#software`, name: "VoiceMunshi", alternateName: ["Munshi AI", "AI Munshi", "VoiceMunshi AI Munshi app"], url: `${SITE_URL}/`, applicationCategory: "BusinessApplication", operatingSystem: "Web", description: HOME_DESCRIPTION, image: SHARE_IMAGE, inLanguage: ["en-IN", "hi-IN", "hi-Latn"], publisher: { "@id": `${SITE_URL}/#organization` }, featureList: ["Voice-first AI business assistant in Hindi, Hinglish and English", "GST and non-GST billing by voice", "Voice bill book with WhatsApp PDF bills","Voice commands for orders, purchases and expenses", "Customer khata and supplier payments by voice", "Product and stock updates by voice", "Staff attendance by voice", "Spoken confirmation and corrections for prepared tasks", "AI answers about sales, profit and business balances"] },
    { "@type": "WebPage", "@id": `${SITE_URL}/#webpage`, name: HOME_TITLE, description: HOME_DESCRIPTION, url: `${SITE_URL}/`, dateModified: HOME_UPDATED, isPartOf: { "@id": `${SITE_URL}/#website` }, about: { "@id": `${SITE_URL}/#software` }, inLanguage: "en-IN", primaryImageOfPage: { "@type": "ImageObject", url: SHARE_IMAGE, width: 1200, height: 630 } },
    { "@type": "FAQPage", "@id": `${SITE_URL}/#faq`, isPartOf: { "@id": `${SITE_URL}/#webpage` }, mainEntity: LANDING_FAQS.map(item => ({ "@type": "Question", name: item.question, acceptedAnswer: { "@type": "Answer", text: item.answer } })) },
  ],
};

export interface PageMeta {
  title: string;
  description: string;
  indexable: boolean;
  /** Absolute canonical URL; only for indexable pages. */
  url?: string;
  lang: string;
  structuredData?: unknown;
}

const [ORGANIZATION_NODE, WEBSITE_NODE, SOFTWARE_NODE] = HOME_STRUCTURED_DATA["@graph"];

export function seoPageStructuredData(page: SeoPageContent) {
  const url = `${SITE_URL}${page.path}`;
  return {
    "@context": "https://schema.org",
    "@graph": [
      ORGANIZATION_NODE, WEBSITE_NODE, SOFTWARE_NODE,
      { "@type": "WebPage", "@id": `${url}#webpage`, url, name: page.title, headline: page.h1, description: page.description, inLanguage: page.lang, isPartOf: { "@id": `${SITE_URL}/#website` }, about: { "@id": `${SITE_URL}/#software` }, publisher: { "@id": `${SITE_URL}/#organization` }, datePublished: page.published, dateModified: page.updated, breadcrumb: { "@id": `${url}#breadcrumb` }, primaryImageOfPage: { "@type": "ImageObject", url: SHARE_IMAGE, width: 1200, height: 630 } },
      { "@type": "BreadcrumbList", "@id": `${url}#breadcrumb`, itemListElement: [
        { "@type": "ListItem", position: 1, name: "VoiceMunshi", item: `${SITE_URL}/` },
        { "@type": "ListItem", position: 2, name: page.label, item: url },
      ] },
      { "@type": "FAQPage", "@id": `${url}#faq`, isPartOf: { "@id": `${url}#webpage` }, inLanguage: page.lang, mainEntity: page.faqs.map(item => ({ "@type": "Question", name: item.question, acceptedAnswer: { "@type": "Answer", text: item.answer } })) },
    ],
  };
}

/** Metadata for any route: the home page, a keyword page, or a private app screen. */
export function getPageMeta(pathname: string, accountTitle = "VoiceMunshi Business Workspace"): PageMeta {
  const path = pathname.replace(/\/+$/, "") || "/";
  if (path === "/") return { title: HOME_TITLE, description: HOME_DESCRIPTION, indexable: true, url: `${SITE_URL}/`, lang: "en", structuredData: HOME_STRUCTURED_DATA };
  if (path === "/privacy" || path === "/terms") {
    const privacy = path === "/privacy";
    return {
      title: privacy ? "Privacy Policy · VoiceMunshi" : "Terms of Service · VoiceMunshi",
      description: privacy
        ? "How VoiceMunshi collects, uses and protects your data, including Google sign-in data, under India's DPDP Act."
        : "The terms for using VoiceMunshi, the voice-first billing, stock and khata app for Indian businesses.",
      indexable: true, url: `${SITE_URL}${path}`, lang: "en",
    };
  }
  const page = findSeoPage(path);
  if (page) return { title: page.title, description: page.description, indexable: true, url: `${SITE_URL}${page.path}`, lang: page.lang, structuredData: seoPageStructuredData(page) };
  return { title: accountTitle, description: "Your VoiceMunshi account for billing, inventory, digital khata and Munshi AI.", indexable: false, lang: "en" };
}

const escapeAttribute = (text: string) => text.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");

/** This head is emitted into the HTTP response, including for non-JS crawlers. */
export function renderSeoHead(target: boolean | string = true): string {
  const page = getPageMeta(target === true ? "/" : target === false ? "/app" : target);
  const meta = (key: string, value: string, property = false) => `<meta ${property ? "property" : "name"}="${key}" content="${escapeAttribute(value)}" />`;
  const home = page.url === `${SITE_URL}/`;
  const shareTitle = home ? SHARE_TITLE : page.title;
  const shareDescription = home ? SHARE_DESCRIPTION : page.description;
  const shareUrl = page.url ?? `${SITE_URL}/`;
  return [
    "<!-- vm:seo-start -->",
    `<title>${escapeAttribute(page.title)}</title>`,
    meta("description", page.description),
    meta("robots", page.indexable ? "index, follow, max-image-preview:large, max-snippet:-1" : "noindex, follow"),
    ...(page.url ? [`<link rel="canonical" href="${page.url}" />`] : []),
    meta("og:type", home ? "website" : "article", true), meta("og:site_name", "VoiceMunshi", true), meta("og:locale", "en_IN", true),
    meta("og:url", shareUrl, true), meta("og:title", shareTitle, true), meta("og:description", shareDescription, true),
    meta("og:image", SHARE_IMAGE, true), meta("og:image:secure_url", SHARE_IMAGE, true), meta("og:image:type", "image/jpeg", true),
    meta("og:image:width", "1200", true), meta("og:image:height", "630", true), meta("og:image:alt", SHARE_IMAGE_ALT, true),
    meta("twitter:card", "summary_large_image"), meta("twitter:title", shareTitle), meta("twitter:description", shareDescription),
    meta("twitter:image", SHARE_IMAGE), meta("twitter:image:alt", SHARE_IMAGE_ALT),
    ...(page.indexable ? [`<link rel="alternate" type="text/plain" title="LLM summary" href="${SITE_URL}/llms.txt" />`] : []),
    ...(page.structuredData ? [`<script id="vm-structured-data" type="application/ld+json">${JSON.stringify(page.structuredData).replaceAll("<", "\u003c")}</script>`] : []),
    "<!-- vm:seo-end -->",
  ].join("\n");
}
