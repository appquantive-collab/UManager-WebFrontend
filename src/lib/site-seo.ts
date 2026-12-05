export const SITE_URL = "https://voicemunshi.com";
export const HOME_TITLE = "VoiceMunshi | India's Voice-First AI Business Assistant";
export const HOME_DESCRIPTION = "India's voice-first AI Munshi. Create GST bills, manage stock, khata, purchases and payments by voice in Hindi, Hinglish or English. Try it free.";
export const SHARE_TITLE = "VoiceMunshi — India's Voice-First AI Munshi";
export const SHARE_DESCRIPTION = "Run your daily business by voice. Create bills, manage stock and khata, record payments and ask Munshi AI in Hindi, Hinglish or English.";
export const SHARE_IMAGE = `${SITE_URL}/social/voicemunshi-voice-first-v2.jpg`;
export const SHARE_IMAGE_ALT = "VoiceMunshi: India's voice-first AI Munshi. Run your daily business by voice: GST bills, stock, khata and payments in Hindi, Hinglish or English.";

export const LANDING_FAQS = [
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
    { "@type": "Organization", "@id": `${SITE_URL}/#organization`, name: "VoiceMunshi", url: `${SITE_URL}/`, slogan: "Aap Boliye. Munshi Sambhale.", logo: { "@type": "ImageObject", url: `${SITE_URL}/logo-512.png`, width: 512, height: 512 } },
    { "@type": "WebSite", "@id": `${SITE_URL}/#website`, name: "VoiceMunshi", url: `${SITE_URL}/`, datePublished: "2026-12-02", inLanguage: "en-IN", publisher: { "@id": `${SITE_URL}/#organization` } },
    { "@type": "SoftwareApplication", "@id": `${SITE_URL}/#software`, name: "VoiceMunshi", url: `${SITE_URL}/`, applicationCategory: "BusinessApplication", operatingSystem: "Web", description: HOME_DESCRIPTION, image: SHARE_IMAGE, inLanguage: ["en-IN", "hi-IN", "hi-Latn"], publisher: { "@id": `${SITE_URL}/#organization` }, featureList: ["Voice-first AI business assistant in Hindi, Hinglish and English", "GST and non-GST billing by voice", "Voice commands for orders, purchases and expenses", "Customer khata and supplier payments by voice", "Product and stock updates by voice", "Staff attendance by voice", "Spoken confirmation and corrections for prepared tasks", "AI answers about sales, profit and business balances"] },
    { "@type": "WebPage", "@id": `${SITE_URL}/#webpage`, name: HOME_TITLE, description: HOME_DESCRIPTION, url: `${SITE_URL}/`, isPartOf: { "@id": `${SITE_URL}/#website` }, about: { "@id": `${SITE_URL}/#software` }, inLanguage: "en-IN", primaryImageOfPage: { "@type": "ImageObject", url: SHARE_IMAGE, width: 1200, height: 630 } },
    { "@type": "FAQPage", "@id": `${SITE_URL}/#faq`, isPartOf: { "@id": `${SITE_URL}/#webpage` }, mainEntity: LANDING_FAQS.map(item => ({ "@type": "Question", name: item.question, acceptedAnswer: { "@type": "Answer", text: item.answer } })) },
  ],
};

const escapeAttribute = (text: string) => text.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");

/** This head is emitted into the HTTP response, including for non-JS crawlers. */
export function renderSeoHead(indexable = true): string {
  const meta = (key: string, value: string, property = false) => `<meta ${property ? "property" : "name"}="${key}" content="${escapeAttribute(value)}" />`;
  return [
    "<!-- vm:seo-start -->",
    `<title>${escapeAttribute(indexable ? HOME_TITLE : "VoiceMunshi Business Workspace")}</title>`,
    meta("description", indexable ? HOME_DESCRIPTION : "Your VoiceMunshi account for billing, inventory, digital khata and Munshi AI."),
    meta("robots", indexable ? "index, follow, max-image-preview:large" : "noindex, follow"),
    ...(indexable ? [`<link rel="canonical" href="${SITE_URL}/" />`] : []),
    meta("og:type", "website", true), meta("og:site_name", "VoiceMunshi", true), meta("og:locale", "en_IN", true),
    meta("og:url", `${SITE_URL}/`, true), meta("og:title", SHARE_TITLE, true), meta("og:description", SHARE_DESCRIPTION, true),
    meta("og:image", SHARE_IMAGE, true), meta("og:image:secure_url", SHARE_IMAGE, true), meta("og:image:type", "image/jpeg", true),
    meta("og:image:width", "1200", true), meta("og:image:height", "630", true), meta("og:image:alt", SHARE_IMAGE_ALT, true),
    meta("twitter:card", "summary_large_image"), meta("twitter:title", SHARE_TITLE), meta("twitter:description", SHARE_DESCRIPTION),
    meta("twitter:image", SHARE_IMAGE), meta("twitter:image:alt", SHARE_IMAGE_ALT),
    ...(indexable ? [`<script id="vm-structured-data" type="application/ld+json">${JSON.stringify(HOME_STRUCTURED_DATA).replaceAll("<", "\\u003c")}</script>`] : []),
    "<!-- vm:seo-end -->",
  ].join("\n");
}
