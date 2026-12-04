export const SITE_URL = "https://voicemunshi.com";
export const HOME_TITLE = "GST Billing & Inventory Software in India | VoiceMunshi";
export const HOME_DESCRIPTION = "AI GST billing software for Indian shops and wholesalers. Create bills by voice, manage inventory and digital khata in Hindi or English. Try VoiceMunshi.";
export const SHARE_TITLE = "VoiceMunshi — Aap Boliye. Munshi Sambhale.";
export const SHARE_DESCRIPTION = "GST billing, stock and digital khata — manage your business by voice in Hindi or English. Try Munshi AI free.";
export const SHARE_IMAGE = `${SITE_URL}/social/voicemunshi-billing-software-v1.jpg`;
export const SHARE_IMAGE_ALT = "VoiceMunshi: Aap Boliye. Munshi Sambhale. Voice billing, GST invoices, inventory and digital khata for Indian businesses.";

export const LANDING_FAQS = [
  { question: "What is VoiceMunshi?", answer: "VoiceMunshi is AI-powered GST billing and inventory software for Indian retailers and wholesalers. Use Munshi AI in Hindi, Hinglish or English to create bills, check stock, track customer udhaar and understand your business." },
  { question: "Can I create bills by voice in Hindi or English?", answer: "Yes. Speak to Munshi AI in Hindi, Hinglish or English to prepare a bill, or type your request. Review the details and confirm the action before it is saved to your business records." },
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
    { "@type": "Organization", "@id": `${SITE_URL}/#organization`, name: "VoiceMunshi", url: `${SITE_URL}/`, logo: { "@type": "ImageObject", url: `${SITE_URL}/logo-512.png`, width: 512, height: 512 } },
    { "@type": "WebSite", "@id": `${SITE_URL}/#website`, name: "VoiceMunshi", url: `${SITE_URL}/`, inLanguage: "en-IN", publisher: { "@id": `${SITE_URL}/#organization` } },
    { "@type": "SoftwareApplication", "@id": `${SITE_URL}/#software`, name: "VoiceMunshi", url: `${SITE_URL}/`, applicationCategory: "BusinessApplication", operatingSystem: "Web", description: HOME_DESCRIPTION, image: SHARE_IMAGE, inLanguage: ["en-IN", "hi-IN"], publisher: { "@id": `${SITE_URL}/#organization` }, featureList: ["Hindi and English voice billing", "GST and non-GST invoices", "Inventory and stock management", "Digital khata and customer balances", "Supplier and purchase management", "AI business insights"] },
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
