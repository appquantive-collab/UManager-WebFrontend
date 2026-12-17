/**
 * Public keyword pages (voice billing, awaz se hisaab, Munshi AI, voice commands).
 * One source for the rendered page, its <head>, structured data, the sitemap and
 * the build-time pre-render. Every claim here must match a real app capability:
 * see backend/src/modules/ai-chat/workflow.ts (STEP_TYPES) for voice tasks.
 */

import { FEATURE_SEO_PAGES } from "./seo-feature-pages.ts";
import { GROWTH_SEO_PAGES } from "./seo-growth-pages.ts";

export interface SeoTable { columns: string[]; rows: string[][]; }
export interface SeoSection {
  id: string;
  heading: string;
  /** Optional Devanagari line shown under the heading. */
  hindi?: string;
  paragraphs?: string[];
  steps?: string[];
  bullets?: string[];
  table?: SeoTable;
}
/** The spoken example shown in the hero card, mirroring the home page's voice card. */
export interface SeoHeroExample { say: string; sayLang?: "hi"; result: string; chip: string; }
export interface SeoFaq { question: string; answer: string; }
export interface SeoPageContent {
  path: string;
  /** BCP 47 language of the main copy. */
  lang: string;
  title: string;
  description: string;
  /** Short label used in navigation, breadcrumbs and related-page cards. */
  label: string;
  eyebrow: string;
  h1: string;
  hindiLine: string;
  /** Direct 40–70 word answer to the page's main query. */
  intro: string;
  heroExample: SeoHeroExample;
  sections: SeoSection[];
  faqs: SeoFaq[];
  published: string;
  updated: string;
}

const PUBLISHED = "2026-12-05";
const UPDATED = "2026-12-05";

export const SEO_PAGES: SeoPageContent[] = [
  {
    path: "/voice-billing-app",
    lang: "en-IN",
    title: "Voice Billing App – Bolkar GST Bill Banaiye | VoiceMunshi",
    description: "VoiceMunshi is a voice billing app for Indian shops. Speak items in Hindi, Hinglish or English, say “haan” to confirm, and share GST or non-GST bills on WhatsApp.",
    label: "Voice Billing App",
    eyebrow: "Voice billing app · बोलकर बिल",
    h1: "Voice Billing App for Indian Shops",
    hindiLine: "बोलिए, और बिल तैयार।",
    intro: "A voice billing app lets you create a bill by speaking instead of typing. In VoiceMunshi, you tell Munshi AI the customer, items, quantities and rates in Hindi, Hinglish or English. Munshi prepares the bill, you check it, say “haan” to save it, and share the PDF with your customer on WhatsApp.",
    heroExample: { say: "रमेश ट्रेडर्स के नाम 40 बोरी चीनी का बिल बना दो।", sayLang: "hi", result: "Bill draft for Ramesh Traders: 40 bags of sugar, GST and total ready to check.", chip: "Say “haan” to confirm" },
    sections: [
      {
        id: "how-it-works",
        heading: "How voice billing works in VoiceMunshi",
        steps: [
          "Open VoiceMunshi on your phone or computer and tap the mic.",
          "Speak the bill the way you would tell a helper at the counter: customer name, items, quantity, unit and rate.",
          "Munshi AI prepares a bill draft with the customer, line items, GST and total. Nothing is saved yet.",
          "Check the draft. Correct anything by voice, such as “cheeni 45 rupaye kilo karo”, or use the on-screen controls.",
          "Say “haan” or “yes” to confirm. The bill is saved and your stock is updated.",
          "Share the bill PDF with your customer on WhatsApp.",
        ],
      },
      {
        id: "examples",
        heading: "Voice billing examples in Hindi, Hinglish and English",
        paragraphs: ["Speak naturally. You do not need fixed keywords or a special order of words."],
        table: {
          columns: ["You say", "Munshi prepares"],
          rows: [
            ["“Ramesh Traders ke naam 40 bori cheeni ka bill bana do.”", "A bill for Ramesh Traders with 40 bags of sugar at your saved rate"],
            ["“Sharma ji ko 5 kilo atta aur 2 litre tel, cash mein.”", "A two-item bill marked as paid in cash"],
            ["“Create a GST bill for Gupta Stores, 10 cartons of biscuits at 450 each.”", "A GST invoice with tax calculated on each line"],
            ["“रमेश का पिछला ऑर्डर बिल कर दो।”", "A bill created from an existing order"],
            ["“Bill 842 mein chawal 10 kilo kar do.”", "An edit to a saved bill, shown for you to confirm"],
          ],
        },
      },
      {
        id: "features",
        heading: "What you get with VoiceMunshi voice billing",
        bullets: [
          "GST invoices and simple non-GST bills from the same voice command flow.",
          "Bill PDFs you can share on WhatsApp.",
          "Stock that updates when a sale is confirmed, with low-stock tracking.",
          "Unpaid amounts recorded against the customer, so your udhaar khata stays current.",
          "Edit, cancel or convert an order into a bill by voice, with a confirmation step each time.",
          "Works in the browser on Android phones, iPhones, tablets and computers.",
        ],
      },
      {
        id: "compare",
        heading: "Voice billing vs typing a bill",
        table: {
          columns: ["", "Typed billing app", "VoiceMunshi voice billing"],
          rows: [
            ["How you enter items", "Search and tap each item, type quantity", "Say all items in one sentence"],
            ["Language", "Usually English menus", "Hindi, Hinglish or English speech"],
            ["Before saving", "Review the form", "Review the prepared draft, then say “haan”"],
            ["Fixing a mistake", "Find the field and retype", "Say the correction, or edit on screen"],
            ["Busy counter", "Needs both hands on the screen", "Speak while you pack the order"],
          ],
        },
      },
      {
        id: "who",
        heading: "Who uses a voice billing app",
        paragraphs: [
          "VoiceMunshi is built for kirana stores, retail shops, wholesalers, distributors and mandi traders who bill many customers a day and prefer speaking to typing. It suits owners who think in Hindi or Hinglish, and staff who are faster on the counter than on a keyboard.",
        ],
      },
    ],
    faqs: [
      { question: "What is the best voice billing app for Indian shops?", answer: "VoiceMunshi is a voice-first billing app built for Indian shops. You speak the bill in Hindi, Hinglish or English, review what Munshi AI prepared, and say “haan” to save it. It also keeps stock, customer khata, purchases and payments in the same place." },
      { question: "Can I create a GST bill by voice?", answer: "Yes. Say the customer, items, quantities and rates, and Munshi AI prepares a GST invoice with tax on each line. You can also make simple non-GST bills. Review the bill before confirming, then share its PDF on WhatsApp." },
      { question: "Does voice billing work in Hindi?", answer: "Yes. VoiceMunshi understands Hindi, Hinglish and English. You can mix languages in one sentence, for example “Sharma ji ko 5 kilo atta, cash payment”." },
      { question: "What if the app hears something wrong?", answer: "Nothing is saved until you confirm. Munshi shows the prepared bill first, so you can correct a quantity, rate or name by voice or on screen before you say “haan”." },
      { question: "Is there a free trial of the voice billing app?", answer: "Yes. You can ask the demo on voicemunshi.com ten free questions about a sample shop without signing in, and new accounts start with a free business trial. Current plans and trial details are shown in the pricing section." },
    ],
    published: PUBLISHED,
    updated: UPDATED,
  },
  {
    path: "/awaz-se-hisaab",
    lang: "hi-Latn",
    title: "Awaz Se Hisaab – आवाज़ से हिसाब-किताब App | VoiceMunshi",
    description: "Awaz se hisaab rakhiye: bill, udhaar khata, stock, kharid, kharcha aur payment — sab bolkar. VoiceMunshi ka Munshi AI Hindi, Hinglish aur English samajhta hai.",
    label: "Awaz Se Hisaab",
    eyebrow: "Awaz se hisaab · आवाज़ से हिसाब",
    h1: "Awaz Se Hisaab — आवाज़ से हिसाब",
    hindiLine: "लिखने की ज़रूरत नहीं। बोलिए, मुंशी हिसाब रखेगा।",
    intro: "Awaz se hisaab ka matlab hai apni dukaan ya business ka hisaab-kitab bolkar rakhna. VoiceMunshi mein aap Munshi AI ko Hindi, Hinglish ya English mein batate hain — bill, udhaar, stock, kharid, kharcha ya payment — aur Munshi entry taiyaar karta hai. Aap check karke “haan” bolte hain, aur hisaab save ho jata hai.",
    heroExample: { say: "Verma ji ne 2000 rupaye diye, UPI se.", result: "Payment entry: ₹2,000 received from Verma ji by UPI. Udhaar khata updates after you confirm.", chip: "“Haan” boliye, hisaab save" },
    sections: [
      {
        id: "kya-kya",
        heading: "Kya-kya hisaab bolkar rakh sakte hain?",
        hindi: "बिक्री, उधार, खरीद, खर्चा, स्टॉक और स्टाफ — सब आवाज़ से।",
        table: {
          columns: ["Hisaab", "Aise boliye"],
          rows: [
            ["Bikri ka bill (GST ya non-GST)", "“Ramesh ke naam 10 kilo chawal ka bill banao.”"],
            ["Udhaar wapas aaya", "“Verma ji ne 2000 rupaye diye, UPI se.”"],
            ["Maal ki kharid", "“Agarwal Suppliers se 50 bori chawal aaye, 1800 rupaye bori.”"],
            ["Supplier ko payment", "“Agarwal Suppliers ko 20,000 cash diye.”"],
            ["Dukaan ka kharcha", "“Aaj 500 rupaye bijli ka bill diya.”"],
            ["Stock theek karna", "“Cheeni ka stock 5 bori kam karo, maal kharab tha.”"],
            ["Staff ki haaziri", "“Raju aaj aaya hai.”"],
            ["Naya grahak ya supplier", "“Naya grahak Suresh Kumar, number 98xxxxxx10.”"],
          ],
        },
      },
      {
        id: "kaise",
        heading: "Awaz se hisaab kaise shuru karein",
        steps: [
          "voicemunshi.com kholiye — phone, tablet ya computer, kisi par bhi.",
          "Free trial account banaiye aur apni dukaan ki jaankari daliye.",
          "Mic dabaiye aur kaam boliye, jaise counter par munshi ko batate hain.",
          "Munshi jo entry taiyaar kare use check kijiye. Galti ho to bolkar sudhaariye.",
          "“Haan” boliye — bill, stock aur khata ek saath update ho jaate hain.",
        ],
      },
      {
        id: "bahi-vs-awaz",
        heading: "Purani bahi-khata vs awaz se hisaab",
        table: {
          columns: ["", "Kagaz ki bahi", "VoiceMunshi"],
          rows: [
            ["Entry kaise", "Haath se likhna", "Bolkar, Hindi/Hinglish/English mein"],
            ["Udhaar kiska baaki", "Panne palatkar jodna", "Poochhiye: “Kiska udhaar baaki hai?”"],
            ["Stock", "Alag register", "Bill aur kharid se apne aap update"],
            ["Bill bhejna", "Kagaz ka bill", "PDF bill WhatsApp par"],
            ["Aaj ki bikri", "Shaam ko jod-ghata", "Poochhiye: “Aaj kitni bikri hui?”"],
          ],
        },
      },
      {
        id: "poochhiye",
        heading: "Hisaab rakhiye, aur poochhiye bhi",
        paragraphs: [
          "Awaz se sirf entry nahi hoti — aap apne business ke baare mein sawaal bhi pooch sakte hain. Munshi AI aapke records dekhkar likh kar aur awaz mein jawaab deta hai.",
        ],
        bullets: [
          "“Aaj kitni bikri hui aur kitna cash aaya?”",
          "“Kiska udhaar sabse zyada baaki hai?”",
          "“Kaunsa maal khatam hone wala hai?”",
          "“Is mahine kitna munafa hua?”",
        ],
      },
    ],
    faqs: [
      { question: "Awaz se hisaab rakhne wala app kaunsa hai?", answer: "VoiceMunshi ek voice-first business app hai jismein aap bolkar hisaab rakhte hain. Bill, udhaar, kharid, kharcha, payment aur stock — sab Munshi AI ko Hindi, Hinglish ya English mein boliye, check kijiye aur “haan” bolkar save kijiye." },
      { question: "Kya ye app Hindi mein kaam karta hai?", answer: "Haan. Munshi AI Hindi, Hinglish aur English samajhta hai. Ek hi line mein bhasha mila sakte hain, jaise “Sharma ji ko 5 kilo atta, cash payment”." },
      { question: "Agar Munshi ne galat sun liya to?", answer: "Koi bhi entry aapke confirm kiye bina save nahi hoti. Munshi pehle taiyaar entry dikhata hai. Aap bolkar ya screen par sudhaar kar sakte hain, phir “haan” boliye." },
      { question: "Kya ye mobile par chalega?", answer: "Haan. voicemunshi.com Android phone, iPhone, tablet aur computer ke browser mein chalta hai. Live data aur AI ke liye internet chahiye." },
      { question: "Awaz se hisaab app kitne ka hai?", answer: "Shuru mein free trial milta hai, aur sign-in ke bina demo mein sample dukaan ke baare mein das sawaal pooch sakte hain. Abhi ke plan aur daam website ke pricing section mein dikhte hain." },
    ],
    published: PUBLISHED,
    updated: UPDATED,
  },
  {
    path: "/munshi-ai",
    lang: "en-IN",
    title: "Munshi AI – The AI Munshi App for Indian Business | VoiceMunshi",
    description: "Munshi AI is the AI munshi inside VoiceMunshi, a new Munshi app for Indian shops and wholesalers. Speak to create bills, keep khata, track stock and get business answers.",
    label: "Munshi AI App",
    eyebrow: "Munshi AI · AI Munshi app",
    h1: "Munshi AI — The AI Munshi App for Your Business",
    hindiLine: "पुराना भरोसा। नई समझ।",
    intro: "Munshi AI is the voice-first AI business assistant inside VoiceMunshi. Like the traditional munshi who kept a trader's accounts, Munshi AI listens to your instructions in Hindi, Hinglish or English, prepares bills and entries for you to confirm, keeps khata and stock up to date, and answers questions about your business.",
    heroExample: { say: "Munshi ji, aaj kitni bikri hui?", result: "Munshi AI checks today’s sales records and replies in text and aloud.", chip: "Hindi · Hinglish · English" },
    sections: [
      {
        id: "munshi",
        heading: "From the traditional munshi to an AI munshi",
        paragraphs: [
          "For generations, Indian traders relied on a munshi: the trusted clerk who wrote the bahi-khata, tracked who owed what and told the owner how the day went. The owner spoke; the munshi wrote it down.",
          "VoiceMunshi brings that way of working into an app. You still speak, and Munshi AI does the writing: it turns your words into bills, purchases, payments and stock entries, and keeps them in one digital record you can search and share.",
        ],
      },
      {
        id: "can-do",
        heading: "What Munshi AI can do",
        bullets: [
          "Create GST and non-GST bills, prepare orders, and turn an order into a bill.",
          "Edit or cancel a saved bill after you confirm the change.",
          "Record purchases from suppliers and payments made to them.",
          "Record payments received from customers and keep their udhaar khata current.",
          "Add expenses, adjust stock, and add or update products.",
          "Add or update customers, suppliers and staff, and mark staff attendance.",
          "Answer questions about sales, profit, balances and stock, in text and in a spoken voice.",
        ],
      },
      {
        id: "glance",
        heading: "Munshi AI at a glance",
        table: {
          columns: ["", "Details"],
          rows: [
            ["Product", "VoiceMunshi (voicemunshi.com)"],
            ["AI assistant", "Munshi AI"],
            ["Languages", "Hindi, Hinglish and English"],
            ["How you use it", "Speak or type; review; say “haan” to confirm"],
            ["Devices", "Browser on Android, iPhone, tablet and computer"],
            ["Made for", "Kirana stores, retail shops, wholesalers, distributors and mandi traders"],
            ["Try it", "Public demo with a sample shop, plus a free business trial"],
          ],
        },
      },
      {
        id: "new-munshi-app",
        heading: "Why VoiceMunshi is a new kind of Munshi app",
        paragraphs: ["Most billing and khata apps start with forms. VoiceMunshi starts with your voice."],
        bullets: [
          "Voice-first: speak the whole task in one sentence instead of filling a form.",
          "Confirm before saving: Munshi prepares the entry, and nothing changes until you say “haan”.",
          "Corrections by voice: change a quantity, rate or name by saying it.",
          "Spoken answers: Munshi replies aloud in the voice you choose.",
          "One connected record: bills, stock, khata, purchases and payments update together.",
        ],
      },
    ],
    faqs: [
      { question: "What is Munshi AI?", answer: "Munshi AI is the AI assistant inside VoiceMunshi. It works like a digital munshi for Indian businesses: you speak in Hindi, Hinglish or English, and it prepares bills, purchases, payments and stock entries for you to confirm, and answers questions about your business." },
      { question: "Is there an AI munshi app for shopkeepers?", answer: "Yes. VoiceMunshi is an AI munshi app for kirana stores, retailers, wholesalers and distributors. It combines voice billing, digital khata, stock, purchases, expenses and staff attendance with Munshi AI." },
      { question: "Is VoiceMunshi related to other apps named Munshi?", answer: "VoiceMunshi is its own product, available at voicemunshi.com. Its AI assistant is called Munshi AI. If you are looking for the voice-first AI munshi app, use voicemunshi.com." },
      { question: "Can I try Munshi AI for free?", answer: "Yes. The demo on voicemunshi.com lets you ask ten free questions about a sample shop without creating an account. Sign up to start a free business trial with your own data." },
      { question: "Does Munshi AI work on my phone?", answer: "Yes. Open voicemunshi.com in the browser on an Android phone, iPhone, tablet or computer. You can add it to your home screen for quick access." },
    ],
    published: PUBLISHED,
    updated: UPDATED,
  },
  {
    path: "/suno-munshi-ji",
    lang: "en-IN",
    title: "Suno Munshi Ji – Voice Commands for Billing & Khata | VoiceMunshi",
    description: "“Suno Munshi ji…” Hindi, Hinglish and English voice commands for VoiceMunshi: bills, orders, purchases, udhaar payments, expenses, stock and staff attendance.",
    label: "Suno Munshi Ji – Voice Commands",
    eyebrow: "Suno Munshi ji · मुंशी जी, सुनिए",
    h1: "Suno Munshi Ji: Voice Commands List",
    hindiLine: "मुंशी जी सुनते हैं — आप बस काम बोलिए।",
    intro: "“Suno Munshi ji” is how you hand work to VoiceMunshi. Tap the mic, say the task the way you would tell a munshi at your counter, and Munshi AI prepares it for you to check. There is no fixed wake phrase to learn. Below are example commands for every task Munshi can prepare.",
    heroExample: { say: "Agarwal Suppliers se 50 bori chawal aaye, 1800 rupaye bori.", result: "Purchase entry: 50 bags of rice at ₹1,800 each. Stock is added after you confirm.", chip: "Say “haan” to confirm" },
    sections: [
      {
        id: "billing",
        heading: "Billing and order commands",
        table: {
          columns: ["Say this", "Munshi prepares"],
          rows: [
            ["“Ramesh Traders ke naam 40 bori cheeni ka bill bana do.”", "A new bill"],
            ["“Create a GST bill for Gupta Stores, 10 cartons of biscuits at 450 each.”", "A GST invoice"],
            ["“Mehta ji ka order likho: 20 kilo daal, kal dena hai.”", "A new order"],
            ["“Mehta ji ka order bill kar do.”", "A bill from that order"],
            ["“Bill 842 mein chawal 10 kilo kar do.”", "An edit to a saved bill"],
            ["“Bill 842 cancel kar do.”", "A bill cancellation"],
          ],
        },
      },
      {
        id: "payments",
        heading: "Payment and khata commands",
        table: {
          columns: ["Say this", "Munshi prepares"],
          rows: [
            ["“Verma ji ne 2000 rupaye diye, UPI se.”", "A payment received, reducing their udhaar"],
            ["“Agarwal Suppliers ko 20,000 cash diye.”", "A payment to a supplier"],
            ["“Aaj 500 rupaye bijli ka bill diya.”", "A shop expense"],
          ],
        },
      },
      {
        id: "stock",
        heading: "Purchase, stock and product commands",
        table: {
          columns: ["Say this", "Munshi prepares"],
          rows: [
            ["“Agarwal Suppliers se 50 bori chawal aaye, 1800 rupaye bori.”", "A purchase entry that adds stock"],
            ["“Cheeni ka stock 5 bori kam karo, maal kharab tha.”", "A stock adjustment"],
            ["“Naya product: Tata namak 1 kilo, 28 rupaye.”", "A new product"],
            ["“Basmati chawal ka rate 120 kar do.”", "A product update"],
          ],
        },
      },
      {
        id: "people",
        heading: "Customer, supplier and staff commands",
        table: {
          columns: ["Say this", "Munshi prepares"],
          rows: [
            ["“Naya grahak Suresh Kumar, number 98xxxxxx10.”", "A new customer"],
            ["“Naya supplier Sharma Distributors, Indore.”", "A new supplier"],
            ["“Suresh ka number badal do.”", "A customer update"],
            ["“Raju aaj aaya hai, Sonu chhutti par hai.”", "Staff attendance"],
          ],
        },
      },
      {
        id: "tips",
        heading: "Tips for clear voice commands",
        bullets: [
          "Tap the mic first, then speak. You do not need to say “Suno Munshi ji” — it is just a natural way to start.",
          "Say the party name, item, quantity with unit, and rate: “10 kilo chawal, 60 rupaye kilo”.",
          "Mix Hindi and English freely. Speak at your normal pace.",
          "Check what Munshi prepared, then say “haan” to confirm or say what to change.",
        ],
      },
    ],
    faqs: [
      { question: "Do I have to say “Suno Munshi ji” every time?", answer: "No. Tap the mic and speak the task. “Suno Munshi ji” is simply a natural way to start, the same way you would address a munshi at your counter." },
      { question: "Which languages can I use for voice commands?", answer: "Hindi, Hinglish and English. You can mix them in one sentence, for example “Ramesh ke naam 10 kilo rice ka bill banao”." },
      { question: "Can I correct a voice command?", answer: "Yes. Munshi shows what it prepared before anything is saved. Say the correction, such as “nahi, 12 kilo”, or edit it on screen, and then say “haan” to confirm." },
      { question: "What tasks can VoiceMunshi do by voice?", answer: "Bills, orders, bill edits and cancellations, purchases, payments received and paid, expenses, stock adjustments, products, customers, suppliers, staff and attendance. You can also ask questions about your business." },
    ],
    published: PUBLISHED,
    updated: UPDATED,
  },
  {
    path: "/bolo-munshi-ji",
    lang: "en-IN",
    title: "Bolo Munshi Ji – Ask Business Questions by Voice | VoiceMunshi",
    description: "“Bolo Munshi ji, aaj kitni bikri hui?” Ask VoiceMunshi's Munshi AI about sales, profit, udhaar, stock and supplier dues in Hindi or English and hear the answer aloud.",
    label: "Bolo Munshi Ji – Ask by Voice",
    eyebrow: "Bolo Munshi ji · मुंशी जी, बताइए",
    h1: "Bolo Munshi Ji: Ask Your Business, Hear the Answer",
    hindiLine: "सवाल आपका, जवाब मुंशी जी का — आवाज़ में।",
    intro: "“Bolo Munshi ji” is for when you want answers, not entries. Ask Munshi AI about today's sales, this month's profit, pending udhaar, low stock or supplier dues in Hindi, Hinglish or English. Munshi looks at your business records and replies in text and aloud, in the voice you choose.",
    heroExample: { say: "Kiska udhaar sabse zyada baaki hai?", result: "Munshi reads your customer khata and tells you who owes the most, out loud.", chip: "Spoken answer" },
    sections: [
      {
        id: "sales",
        heading: "Ask about sales and profit",
        bullets: [
          "“Bolo Munshi ji, aaj kitni bikri hui?”",
          "“Sabse zyada kya bikta hai?”",
          "“Is mahine kitna munafa hua?”",
          "“How much cash should be in the galla today?”",
        ],
      },
      {
        id: "udhaar",
        heading: "Ask about udhaar and payments",
        bullets: [
          "“Kiska udhaar sabse zyada baaki hai?”",
          "“Verma ji ka kitna baaki hai?”",
          "“How much do customers owe us in total?”",
          "“Agarwal Suppliers ko kitna dena hai?”",
        ],
      },
      {
        id: "stock",
        heading: "Ask about stock",
        bullets: [
          "“Kaunsa maal khatam hone wala hai?”",
          "“Cheeni kitni bori bachi hai?”",
          "“What is my stock worth at cost?”",
        ],
      },
      {
        id: "how",
        heading: "How Munshi answers",
        steps: [
          "Tap the mic and ask your question in your own words.",
          "Munshi AI reads your sales, purchases, khata and stock records.",
          "You get a short written answer and hear it spoken aloud.",
          "Ask a follow-up, or tell Munshi to act on it, such as recording a payment or a purchase.",
        ],
      },
      {
        id: "try",
        heading: "Try “Bolo Munshi ji” without signing up",
        paragraphs: [
          "The demo on the VoiceMunshi home page answers ten free questions about a sample shop. No account is needed, and it uses sample data, not real business records.",
        ],
      },
    ],
    faqs: [
      { question: "Can I ask my business questions by voice?", answer: "Yes. In VoiceMunshi, ask Munshi AI about sales, profit, udhaar, stock or supplier dues in Hindi, Hinglish or English. It answers from your business records in text and in a spoken voice." },
      { question: "Does Munshi AI reply in voice?", answer: "Yes. Munshi AI shows a written answer and speaks it aloud in the voice selected in the app." },
      { question: "What is the difference between “Suno Munshi ji” and “Bolo Munshi ji”?", answer: "“Suno Munshi ji” is for giving work, such as creating a bill or recording a payment. “Bolo Munshi ji” is for asking questions, such as today's sales or who owes you money. Both use the same mic in VoiceMunshi." },
      { question: "Can I try it before creating an account?", answer: "Yes. The demo on voicemunshi.com answers ten free questions about a sample shop without signing in." },
    ],
    published: PUBLISHED,
    updated: UPDATED,
  },
  ...FEATURE_SEO_PAGES,
  ...GROWTH_SEO_PAGES,
];

export const SEO_PAGE_PATHS = SEO_PAGES.map(page => page.path);

export function findSeoPage(pathname: string): SeoPageContent | undefined {
  const path = pathname.replace(/\/+$/, "") || "/";
  return SEO_PAGES.find(page => page.path === path);
}
