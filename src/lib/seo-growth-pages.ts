import type { SeoPageContent } from "./seo-pages.ts";

const RELEASED = "2026-12-17";

/**
 * Search-intent pages for how Indian shop owners actually search: Indian English
 * ("bill book app"), Hinglish ("bill banane wala app") and Hindi in Devanagari
 * ("बिल बनाने वाला ऐप"). Each page targets a different query so they do not compete.
 * Claims must match real app capabilities (see seo-pages.ts header).
 */
export const GROWTH_SEO_PAGES: SeoPageContent[] = [
  {
    path: "/voice-bill-book",
    lang: "en-IN",
    title: "Voice Bill Book App – Bill Book for Shop by Voice | VoiceMunshi",
    description: "A voice bill book for Indian shops: speak the bill in Hindi, Hinglish or English, check it, say “haan” and share the PDF on WhatsApp. Stock and khata update too.",
    label: "Voice Bill Book",
    eyebrow: "Voice bill book · बोलने वाली बिल बुक",
    h1: "Voice Bill Book App for Your Shop",
    hindiLine: "बिल बुक भी, मुंशी भी — बस बोलिए।",
    intro: "A voice bill book is a bill book app you fill by speaking. In VoiceMunshi, tell Munshi AI the customer, items, quantity and rate in Hindi, Hinglish or English. Munshi writes the bill, you check it and say “haan” to save it, and the bill goes into your digital bill book with a PDF you can share on WhatsApp.",
    heroExample: { say: "Sharma ji ko 5 kilo atta aur 2 litre tel, cash mein.", result: "Bill draft for Sharma ji: 2 items, marked paid in cash. Saved to your bill book after you confirm.", chip: "Say “haan” to save" },
    sections: [
      {
        id: "paper-vs-voice",
        heading: "Paper bill book vs a voice bill book",
        paragraphs: ["Most Indian shops still keep a carbon-copy bill book at the counter. It works, but every bill is written by hand, totals are added by hand, and finding an old bill means turning pages. A voice bill book keeps the same habit, telling someone what to write, and does the writing for you."],
        table: {
          columns: ["", "Paper bill book", "VoiceMunshi voice bill book"],
          rows: [
            ["Writing a bill", "By hand, line by line", "Say the whole bill in one sentence"],
            ["Totals and GST", "Calculated by hand", "Calculated on the prepared bill for you to check"],
            ["Copy for the customer", "Carbon copy", "PDF bill on WhatsApp"],
            ["Finding an old bill", "Turn pages", "Search by customer, or ask Munshi"],
            ["Udhaar on a bill", "Separate register", "Unpaid amount goes to the customer khata"],
            ["Stock", "Not connected", "Confirmed bills update stock"],
          ],
        },
      },
      {
        id: "how",
        heading: "How to make a bill in the voice bill book",
        steps: [
          "Open voicemunshi.com on your phone, tablet or computer and sign in.",
          "Tap the mic and say the bill: customer name, items, quantity with unit, and rate.",
          "Munshi AI prepares the bill with line items and total. Nothing is saved yet.",
          "Check it. Change anything by voice, like “atta 10 kilo karo”, or edit on screen.",
          "Say “haan” to save. The bill is added to your bill book, stock goes down and any unpaid amount goes to the customer's khata.",
          "Share the bill PDF with the customer on WhatsApp.",
        ],
      },
      {
        id: "bill-types",
        heading: "Bills you can keep in the bill book",
        bullets: [
          "GST invoices for registered business customers.",
          "Simple non-GST bills (kachha bill style) for walk-in customers.",
          "Cash, UPI or credit (udhaar) bills, with part payments recorded separately.",
          "Bills made from an order, so the order and the bill stay linked.",
          "Edits and cancellations by voice, each shown to you for confirmation first.",
        ],
      },
      {
        id: "who",
        heading: "Who should use a voice bill book",
        paragraphs: [
          "A voice bill book suits shops that write many bills a day and would rather speak than type: kirana and general stores, hardware and paint shops, cloth shops, electrical shops, wholesalers and distributors. It also helps when the owner is busy at the counter and a helper or family member needs to make bills in Hindi.",
        ],
      },
    ],
    faqs: [
      { question: "What is a voice bill book?", answer: "A voice bill book is a bill book app where you create bills by speaking. In VoiceMunshi you say the customer, items, quantity and rate, check the prepared bill, and say “haan” to save it to your digital bill book." },
      { question: "Which is the best bill book app for a small shop in India?", answer: "Choose a bill book app that fits how you work. If you prefer speaking to typing, VoiceMunshi lets you make GST and non-GST bills by voice in Hindi, Hinglish or English, and keeps stock and customer khata connected to every bill." },
      { question: "Can I share bills from the voice bill book on WhatsApp?", answer: "Yes. Every confirmed bill has a PDF that you can share with the customer on WhatsApp." },
      { question: "Can I make a kachha bill without GST?", answer: "Yes. VoiceMunshi supports simple non-GST bills as well as GST invoices. Check the billing mode on the prepared bill before you confirm it." },
      { question: "Is the voice bill book free to try?", answer: "Yes. New accounts start with a free business trial, and the demo on voicemunshi.com answers ten questions about a sample shop without sign-in. Current plans are shown in the pricing section." },
    ],
    published: RELEASED,
    updated: RELEASED,
  },
  {
    path: "/bill-banane-wala-app",
    lang: "hi-Latn",
    title: "Bill Banane Wala App – Bolkar Bill Banaiye | VoiceMunshi",
    description: "Mobile se bill kaise banaye? VoiceMunshi bill banane wala app hai jismein aap bolkar GST ya kachha bill banate hain — Hindi, Hinglish ya English mein — aur WhatsApp par bhejte hain.",
    label: "Bill Banane Wala App",
    eyebrow: "Bill banane wala app · बिल बनाने वाला ऐप",
    h1: "Bill Banane Wala App — Bolo Aur Bill Taiyaar",
    hindiLine: "टाइप करने की ज़रूरत नहीं — बोलिए, बिल बन जाएगा।",
    intro: "VoiceMunshi ek bill banane wala app hai jismein bill type nahi karna padta. Mic dabaiye aur Munshi AI ko boliye — grahak ka naam, maal, kitna aur kis rate par. Munshi bill taiyaar karta hai, aap check karke “haan” bolte hain, aur bill save hokar WhatsApp par bhejne ke liye taiyaar ho jata hai. Hindi, Hinglish aur English teeno chalti hain.",
    heroExample: { say: "Ramesh ke naam 10 kilo chawal, 60 rupaye kilo, aur 2 kilo daal ka bill banao.", result: "Ramesh ka bill taiyaar: chawal aur daal, total ke saath. “Haan” bolne par save hoga.", chip: "“Haan” boliye, bill save" },
    sections: [
      {
        id: "mobile-se-bill",
        heading: "Mobile se bill kaise banaye — 5 aasaan step",
        steps: [
          "Phone mein voicemunshi.com kholiye aur free trial account banaiye.",
          "Apni dukaan, maal (products) aur rate ek baar daal dijiye — ya bolkar jodiye: “Naya product: Tata namak 1 kilo, 28 rupaye.”",
          "Mic dabaiye aur bill boliye, jaise counter par munshi ko batate hain.",
          "Munshi ka banaya bill check kijiye. Galti ho to bolkar sudhaariye: “nahi, chawal 12 kilo.”",
          "“Haan” boliye — bill save, stock kam, aur udhaar ho to grahak ke khate mein. PDF WhatsApp par bhejiye.",
        ],
      },
      {
        id: "aise-boliye",
        heading: "Bill banane ke liye aise boliye",
        table: {
          columns: ["Aap bolte hain", "Munshi banata hai"],
          rows: [
            ["“Gupta Stores ka GST bill, 10 carton biscuit, 450 rupaye carton.”", "GST bill, har line par tax ke saath"],
            ["“Sharma ji ko 5 kilo atta, cash mein.”", "Kachha (non-GST) bill, cash payment ke saath"],
            ["“Verma ji ko 20 kilo cheeni udhaar par.”", "Bill, aur baaki rakam Verma ji ke khate mein"],
            ["“Mehta ji ka order bill kar do.”", "Pehle se likhe order se bill"],
            ["“Bill 842 mein chawal 10 kilo kar do.”", "Purane bill mein badlav, aapki manzoori ke baad"],
          ],
        },
      },
      {
        id: "kyun",
        heading: "Bolkar bill banane wala app kyun?",
        bullets: [
          "Type karna aur item dhoondhna nahi — poora bill ek line mein boliye.",
          "Hindi, Hinglish ya English — jo bhasha aapki zubaan par ho.",
          "Save karne se pehle bill dikhta hai, isliye galti pakdi jaati hai.",
          "GST bill aur kachha bill dono ek hi app mein.",
          "Bill ke saath stock aur udhaar khata apne aap update.",
          "Android phone, iPhone, tablet aur computer — sab par browser mein chalta hai.",
        ],
      },
      {
        id: "kiske-liye",
        heading: "Kiske liye hai ye app?",
        paragraphs: [
          "Kirana aur general store, hardware, kapde, electrical aur medical se alag har tarah ki retail dukaan, aur wholesaler ya distributor — jo din mein bahut saare bill banate hain aur type karne se zyada bolna pasand karte hain. Dukaan ka helper ya ghar ka koi bhi sadasya bhi Hindi mein bolkar bill bana sakta hai.",
        ],
      },
    ],
    faqs: [
      { question: "Sabse aasaan bill banane wala app kaunsa hai?", answer: "Agar aap type karne ki jagah bolna pasand karte hain, to VoiceMunshi aasaan hai: bill boliye, check kijiye aur “haan” bolkar save kijiye. GST aur kachha bill dono bante hain, aur PDF WhatsApp par bhej sakte hain." },
      { question: "Mobile se GST bill kaise banaye?", answer: "VoiceMunshi kholiye, mic dabaiye aur boliye: grahak ka naam, maal, matra aur rate. Munshi AI GST bill taiyaar karega. Tax aur total check karke “haan” boliye, phir PDF WhatsApp par bhejiye." },
      { question: "Kya bina GST ke bill bana sakte hain?", answer: "Haan. VoiceMunshi mein simple non-GST (kachha) bill bhi bante hain. Confirm karne se pehle bill ka mode check kar lijiye." },
      { question: "Kya ye app Hindi mein bolne par samajhta hai?", answer: "Haan. Munshi AI Hindi, Hinglish aur English samajhta hai, aur ek hi line mein bhasha mila sakte hain." },
      { question: "Bill banane wala app free hai kya?", answer: "Naye account par free business trial milta hai, aur voicemunshi.com ke demo mein bina sign-in sample dukaan ke das sawaal pooch sakte hain. Abhi ke plan aur daam pricing section mein dekhiye." },
    ],
    published: RELEASED,
    updated: RELEASED,
  },
  {
    path: "/hindi-billing-app",
    lang: "hi",
    title: "हिंदी बिलिंग ऐप – बोलकर बिल और हिसाब किताब | VoiceMunshi",
    description: "हिंदी में बिल बनाने वाला ऐप: VoiceMunshi में बोलकर GST या कच्चा बिल बनाइए, उधार खाता, स्टॉक और पेमेंट का हिसाब रखिए, और बिल WhatsApp पर भेजिए।",
    label: "हिंदी बिलिंग ऐप",
    eyebrow: "हिंदी बिलिंग ऐप · Hindi billing app",
    h1: "हिंदी में बोलकर बिल बनाने वाला ऐप",
    hindiLine: "आप बोलिए, मुंशी संभाले।",
    intro: "VoiceMunshi एक हिंदी बिलिंग और हिसाब किताब ऐप है। माइक दबाइए और मुंशी AI को हिंदी में बताइए — ग्राहक का नाम, माल, कितना और किस रेट पर। मुंशी बिल तैयार करता है, आप जाँचकर “हाँ” बोलते हैं और बिल सेव हो जाता है। उधार खाता, स्टॉक, खरीद और खर्चा भी इसी तरह बोलकर दर्ज होते हैं।",
    heroExample: { say: "रमेश ट्रेडर्स के नाम 40 बोरी चीनी का बिल बना दो।", sayLang: "hi", result: "रमेश ट्रेडर्स का बिल तैयार: 40 बोरी चीनी, कुल रकम के साथ। “हाँ” बोलने पर सेव होगा।", chip: "“हाँ” बोलिए" },
    sections: [
      {
        id: "kya-kar-sakte",
        heading: "हिंदी में बोलकर क्या-क्या कर सकते हैं",
        table: {
          columns: ["काम", "ऐसे बोलिए"],
          rows: [
            ["बिक्री का बिल", "“शर्मा जी को 5 किलो आटा, नकद में।”"],
            ["GST बिल", "“गुप्ता स्टोर्स का GST बिल, 10 कार्टन बिस्किट, 450 रुपये कार्टन।”"],
            ["उधार वापस आया", "“वर्मा जी ने 2000 रुपये दिए, UPI से।”"],
            ["माल की खरीद", "“अग्रवाल सप्लायर्स से 50 बोरी चावल आए, 1800 रुपये बोरी।”"],
            ["दुकान का खर्चा", "“आज 500 रुपये बिजली का बिल दिया।”"],
            ["स्टाफ की हाज़िरी", "“राजू आज आया है।”"],
          ],
        },
      },
      {
        id: "kaise-shuru",
        heading: "हिंदी बिलिंग ऐप कैसे शुरू करें",
        steps: [
          "फ़ोन, टैबलेट या कंप्यूटर के ब्राउज़र में voicemunshi.com खोलिए।",
          "फ़्री ट्रायल अकाउंट बनाइए और अपनी दुकान की जानकारी डालिए।",
          "अपने माल और रेट जोड़िए — चाहें तो बोलकर।",
          "माइक दबाइए और काम हिंदी में बोलिए।",
          "मुंशी की तैयार की हुई एंट्री जाँचिए, ग़लती हो तो बोलकर सुधारिए, फिर “हाँ” बोलिए।",
        ],
      },
      {
        id: "poochhiye",
        heading: "हिसाब पूछिए, जवाब सुनिए",
        paragraphs: ["मुंशी AI आपके रिकॉर्ड देखकर हिंदी में लिखकर और आवाज़ में जवाब देता है।"],
        bullets: [
          "“आज कितनी बिक्री हुई?”",
          "“किसका उधार सबसे ज़्यादा बाकी है?”",
          "“कौन सा माल ख़त्म होने वाला है?”",
          "“इस महीने कितना मुनाफ़ा हुआ?”",
        ],
      },
      {
        id: "bahi-khata",
        heading: "काग़ज़ की बही से डिजिटल हिसाब तक",
        paragraphs: [
          "पहले व्यापारी का मुंशी बही-खाता लिखता था — मालिक बोलता था, मुंशी लिखता था। VoiceMunshi वही तरीक़ा ऐप में लाता है। आप बोलते हैं, मुंशी AI लिखता है, और हर बिल, भुगतान और स्टॉक की एंट्री एक जगह रहती है जिसे आप खोज और भेज सकते हैं।",
        ],
      },
    ],
    faqs: [
      { question: "हिंदी में बिल बनाने वाला ऐप कौन सा है?", answer: "VoiceMunshi में आप हिंदी में बोलकर बिल बनाते हैं। ग्राहक, माल, मात्रा और रेट बोलिए, तैयार बिल जाँचिए और “हाँ” बोलकर सेव कीजिए। GST और कच्चा बिल दोनों बनते हैं।" },
      { question: "क्या यह ऐप हिंदी और अंग्रेज़ी मिलाकर समझता है?", answer: "हाँ। मुंशी AI हिंदी, हिंग्लिश और अंग्रेज़ी समझता है। एक ही वाक्य में भाषा मिला सकते हैं।" },
      { question: "अगर मुंशी ने ग़लत सुन लिया तो?", answer: "आपके “हाँ” कहे बिना कुछ सेव नहीं होता। मुंशी पहले तैयार एंट्री दिखाता है, जिसे आप बोलकर या स्क्रीन पर सुधार सकते हैं।" },
      { question: "क्या बिल WhatsApp पर भेज सकते हैं?", answer: "हाँ। हर सेव किए गए बिल की PDF आप ग्राहक को WhatsApp पर भेज सकते हैं।" },
      { question: "क्या यह ऐप मुफ़्त है?", answer: "नए अकाउंट पर फ़्री बिज़नेस ट्रायल मिलता है, और होम पेज के डेमो में बिना साइन-इन सैंपल दुकान के दस सवाल पूछ सकते हैं। मौजूदा प्लान और कीमत pricing सेक्शन में देखिए।" },
    ],
    published: RELEASED,
    updated: RELEASED,
  },
  {
    path: "/kirana-billing-app",
    lang: "en-IN",
    title: "Kirana Store Billing App – Voice Billing & Udhaar Khata | VoiceMunshi",
    description: "Billing app for kirana and grocery stores: make bills by voice in Hindi or Hinglish, keep udhaar khata, track stock and supplier purchases, and send bills on WhatsApp.",
    label: "Kirana Billing App",
    eyebrow: "Kirana store billing · किराना दुकान का हिसाब",
    h1: "Kirana Store Billing App with Voice and Udhaar Khata",
    hindiLine: "किराना दुकान का पूरा हिसाब — बिल, उधार और स्टॉक।",
    intro: "VoiceMunshi is a kirana store billing app built around how a kirana counter really works: loose items by the kilo, regular customers on udhaar, and suppliers bringing stock by the bori. Speak the bill in Hindi, Hinglish or English, check it, say “haan”, and the bill, stock and customer khata update together.",
    heroExample: { say: "Verma ji ko 2 kilo cheeni, 1 litre tel aur 5 kilo atta, udhaar mein.", result: "Bill for Verma ji with 3 items. The amount is added to his udhaar khata after you confirm.", chip: "Udhaar goes to the khata" },
    sections: [
      {
        id: "kirana-day",
        heading: "A kirana day in VoiceMunshi",
        table: {
          columns: ["At the counter", "Say this", "What gets recorded"],
          rows: [
            ["Walk-in customer pays cash", "“Sharma ji ko 5 kilo atta, cash mein.”", "A paid bill; stock goes down"],
            ["Regular customer takes udhaar", "“Verma ji ko 20 kilo cheeni udhaar par.”", "A bill and the balance in Verma ji's khata"],
            ["Udhaar is paid back", "“Verma ji ne 2000 rupaye diye, UPI se.”", "A payment that reduces his balance"],
            ["Supplier delivers stock", "“Agarwal Suppliers se 50 bori chawal aaye, 1800 rupaye bori.”", "A purchase that adds stock"],
            ["Shop expense", "“Aaj 500 rupaye bijli ka bill diya.”", "An expense entry"],
            ["Closing time", "“Aaj kitni bikri hui aur kitna cash aaya?”", "A spoken answer from your records"],
          ],
        },
      },
      {
        id: "udhaar",
        heading: "Udhaar khata that stays correct",
        paragraphs: [
          "Udhaar is where most kirana shops lose money: a balance written in one register, a payment noted in another, and a total nobody fully trusts. In VoiceMunshi, an udhaar bill adds to the customer's khata and a payment reduces it, so the balance always comes from dated entries you can open and check.",
          "Ask “Kiska udhaar sabse zyada baaki hai?” and Munshi tells you, in text and aloud.",
        ],
      },
      {
        id: "stock",
        heading: "Know what is running low",
        bullets: [
          "Confirmed bills reduce stock; supplier purchases add it.",
          "Set a minimum level on items like cheeni, tel or atta and see when they fall below it.",
          "Ask “Kaunsa maal khatam hone wala hai?” before you call the supplier.",
          "Record damaged or expired goods as a stock adjustment, with a reason.",
        ],
      },
      {
        id: "why-voice",
        heading: "Why voice billing suits a kirana counter",
        paragraphs: [
          "At a busy kirana counter your hands are weighing, packing and taking money. Searching for items on a screen slows the queue. With voice billing you say the items while you pack them, glance at the prepared bill and confirm. Helpers and family members who are more comfortable in Hindi can make bills the same way.",
        ],
      },
    ],
    faqs: [
      { question: "Which billing app is good for a kirana store?", answer: "A kirana store needs quick bills, udhaar khata and stock in one place. VoiceMunshi does all three, and lets you make bills by speaking in Hindi, Hinglish or English instead of typing." },
      { question: "Can I keep customer udhaar in the same app?", answer: "Yes. Udhaar bills add to the customer's khata and payments reduce it. Open the customer's account to see the dated bills, payments and balance." },
      { question: "Can I bill loose items by kilo or litre?", answer: "Yes. Say the quantity with its unit, such as “2 kilo cheeni” or “1 litre tel”, and check the prepared bill before confirming." },
      { question: "Does it work on my phone at the counter?", answer: "Yes. VoiceMunshi runs in the browser on Android phones, iPhones, tablets and computers. An internet connection is needed for live records and AI features." },
      { question: "Can I try the kirana billing app for free?", answer: "Yes. New accounts get a free business trial, and the home page demo answers ten questions about a sample shop without sign-in." },
    ],
    published: RELEASED,
    updated: RELEASED,
  },
  {
    path: "/wholesale-billing-software",
    lang: "en-IN",
    title: "Wholesale & Distributor Billing Software with Voice | VoiceMunshi",
    description: "Billing software for wholesalers and distributors: bill by the bori or carton by voice, track party-wise credit, supplier purchases, staff roles and warehouse stock.",
    label: "Wholesale Billing Software",
    eyebrow: "Wholesale billing · थोक व्यापार का हिसाब",
    h1: "Wholesale and Distributor Billing Software",
    hindiLine: "थोक का माल, पार्टी का हिसाब — सब एक जगह।",
    intro: "VoiceMunshi is billing software for wholesalers and distributors who sell in bulk units such as bori, carton and bag, extend credit to retailer parties and buy from many suppliers. Speak a bulk bill in Hindi, Hinglish or English, confirm it, and the invoice, party balance and stock are recorded together. Staff can work with roles suited to sales or warehouse duties.",
    heroExample: { say: "Ramesh Traders ke naam 40 bori cheeni, 2100 rupaye bori, GST bill.", result: "GST invoice for Ramesh Traders: 40 bags at ₹2,100 each, with tax and total ready to check.", chip: "Party balance updates on confirm" },
    sections: [
      {
        id: "bulk",
        heading: "Built for bulk orders and party credit",
        table: {
          columns: ["Wholesale need", "How VoiceMunshi handles it"],
          rows: [
            ["Orders taken before dispatch", "Record the order, then turn it into a bill when goods go out"],
            ["Bulk units", "Bill by bori, carton, bag, kilo or piece as set on the product"],
            ["Retailer credit", "Each party's khata shows invoices, payments and the balance"],
            ["Part payments", "Record each payment without changing the original invoice"],
            ["Supplier purchases", "Purchases add stock and create the supplier balance"],
            ["More than one godown", "Warehouse-wise stock where multi-warehouse is enabled"],
          ],
        },
      },
      {
        id: "team",
        heading: "Owner, salesman and warehouse staff",
        paragraphs: [
          "In a wholesale business the owner is not the only one entering records. VoiceMunshi has staff roles, so a salesman or warehouse staff member sees the screens their work needs, while money pages such as reports and cashbook stay with the owner. Staff attendance can be marked by voice: “Raju aaj aaya hai.”",
        ],
      },
      {
        id: "workflow",
        heading: "From order to payment",
        steps: [
          "Take the order by voice: “Mehta ji ka order likho: 20 bori daal, kal dena hai.”",
          "When the goods are dispatched, say “Mehta ji ka order bill kar do.”",
          "Check the invoice, units, rates and GST, then confirm. Stock and the party balance update.",
          "Share the invoice PDF on WhatsApp.",
          "Record each payment as it comes: “Mehta ji ne 50,000 bank transfer se diye.”",
          "Ask “Kis party ka sabse zyada baaki hai?” to plan collections.",
        ],
      },
      {
        id: "catalogue",
        heading: "Share your catalogue with retailers",
        paragraphs: [
          "Send retailer parties a link to your product catalogue so they can see what you stock. Orders from the catalogue come into VoiceMunshi, where you review them and turn them into bills.",
        ],
      },
    ],
    faqs: [
      { question: "Is VoiceMunshi suitable for wholesalers and distributors?", answer: "Yes. It handles bulk units, orders that become invoices, party-wise credit, supplier purchases, staff roles and warehouse stock where enabled, with voice commands in Hindi, Hinglish or English." },
      { question: "Can I convert an order into a bill?", answer: "Yes. Record the order first, then say “order bill kar do” or use the order screen. Check the invoice before confirming it." },
      { question: "Can I track how much each retailer owes?", answer: "Yes. Each party's khata shows their invoices, payments and the running balance. Ask Munshi AI which party owes the most." },
      { question: "Can my salesman use the app without seeing reports?", answer: "Yes. Staff roles control what each person sees. Reports and money pages can stay with the owner." },
      { question: "Is multi-warehouse stock included in every plan?", answer: "No. Multi-warehouse and some advanced stock features depend on your plan and business setup. Check current plans in the pricing section." },
    ],
    published: RELEASED,
    updated: RELEASED,
  },
];
