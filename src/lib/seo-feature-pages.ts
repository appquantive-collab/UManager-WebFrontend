import type { SeoPageContent } from "./seo-pages.ts";

const RELEASED = "2026-12-07";

/** Product guides describe existing workflows, with illustrative records only. */
export const FEATURE_SEO_PAGES: SeoPageContent[] = [
  {
    path: "/gst-billing-software",
    lang: "en-IN",
    title: "GST Billing Software for Indian Shops | VoiceMunshi",
    description: "Create GST and non-GST bills, share invoice PDFs, record partial payments and update stock. Use VoiceMunshi by voice in Hindi, Hinglish or English.",
    label: "GST Billing Software",
    eyebrow: "GST billing · Sales and payments",
    h1: "GST billing software for shops and wholesalers",
    hindiLine: "बिल, पेमेंट और स्टॉक का हिसाब एक जगह।",
    intro: "VoiceMunshi is GST billing software for Indian shops and wholesalers. Create GST invoices or non-GST bills, share invoice PDFs and record customer payments in the same workspace. Use the billing form or tell Munshi AI the customer, items, quantities and rates in Hindi, Hinglish or English, then review the prepared bill before confirming.",
    heroExample: { say: "Gupta Stores ke liye 10 carton biscuit, 450 rupaye carton ka GST bill bana do.", result: "An invoice draft for Gupta Stores with 10 cartons at ₹450 each, ready to review with the applicable product tax settings.", chip: "Review before saving" },
    sections: [
      { id: "billing-workflow", heading: "How to create a bill in VoiceMunshi", steps: [
        "Set up your business details, customers and products, including the rates and tax settings you use.",
        "Open sales to create a bill, or speak the customer name, items, quantities and prices to Munshi AI.",
        "Choose the appropriate GST or non-GST billing mode and check the customer, line items, tax and total.",
        "Confirm the invoice. A confirmed sale updates the stock ledger and the customer's outstanding balance.",
        "Share the invoice PDF and record the amount received when the customer pays.",
      ] },
      { id: "invoice-payments", heading: "Keep invoices and actual payments separate", paragraphs: [
        "An invoice records a sale. A payment records money received. Keeping them separate lets you see both how much you sold and how much customers still owe you, including when they pay in instalments.",
        "For example, an illustrative ₹2,000 invoice followed by an ₹800 receipt leaves ₹1,200 outstanding. The customer khata shows the bill and receipt in its history. Creating another order does not count as another paid sale.",
      ], table: { columns: ["Record", "What it tells you"], rows: [
        ["Order", "What the customer wants before it becomes an invoice"],
        ["Invoice", "Items sold, quantities, prices and the bill total"],
        ["Payment receipt", "Money actually received against the customer's account"],
        ["Customer khata", "Invoice and payment history with the remaining balance"],
      ] } },
      { id: "billing-stock", heading: "Connect billing with inventory and purchase records", paragraphs: [
        "Confirmed sales reduce recorded stock. Purchases add incoming stock, while returns and adjustments keep a separate movement history. This gives the owner a way to check the item balance rather than updating an unrelated spreadsheet after every bill.",
        "Before confirming a bill, check the proposed items, units, prices and stock warnings. VoiceMunshi prepares the task for your approval; a spoken request alone is not the final invoice.",
      ] },
      { id: "choose-billing", heading: "What to check when choosing billing software", bullets: [
        "Can you create both the invoices and simple bills your business uses?",
        "Can you record part payments without changing the original sale amount?",
        "Can you trace the stock movement and customer balance back to the bill?",
        "Can your staff use the workflow on the devices and in the languages they work with?",
        "Are the features you need included in your plan? Check the current pricing and plan limits before subscribing.",
      ] },
    ],
    faqs: [
      { question: "Can VoiceMunshi create both GST and non-GST bills?", answer: "Yes. VoiceMunshi supports GST invoices and simple non-GST bills. Set up your business and products, check the selected billing mode and review each invoice before confirming it." },
      { question: "Can I make a GST bill by speaking in Hindi?", answer: "Yes. Tell Munshi AI the customer, products, quantities and rates in Hindi, Hinglish or English. It prepares a bill for review. Confirm the draft after checking the tax, prices and items." },
      { question: "Can I record a partial payment against a customer bill?", answer: "Yes. Record the amount actually received. The invoice and receipt remain in the customer's history, and the remaining amount is reflected in the customer khata." },
      { question: "Is invoice creation the same as filing a GST return?", answer: "No. Creating a GST invoice records a business sale. It does not by itself file a GST return. Check the reporting and export features included in your plan for your separate accounting workflow." },
      { question: "Can I try billing before paying for a plan?", answer: "The public demo answers ten questions about a sample shop. To try creating records for your own business, create an account and use the business trial. Current trial and subscription details are shown in the pricing section." },
    ],
    published: RELEASED, updated: RELEASED,
  },
  {
    path: "/digital-khata-book",
    lang: "en-IN",
    title: "Digital Khata Book for Customers & Suppliers | VoiceMunshi",
    description: "Track customer udhaar, supplier dues and staff salary history in VoiceMunshi's digital khata book. See bills, purchases, payments and running balances.",
    label: "Digital Khata Book",
    eyebrow: "Digital khata · Customer, supplier and staff accounts",
    h1: "A digital khata book for your business accounts",
    hindiLine: "किससे कितना लेना है, किसको कितना देना है।",
    intro: "A digital khata book keeps each party's bills, payments and outstanding balance together. VoiceMunshi has separate customer, supplier and staff accounts: follow customer udhaar, purchases and supplier payments, or staff salary and advance history. Open an account to see the dated transactions and running balance instead of relying only on a handwritten total.",
    heroExample: { say: "Ramesh se 800 rupaye cash mile, uske khate mein payment likh do.", result: "A customer payment draft for ₹800. Confirm the receipt to add it to Ramesh's account history.", chip: "Record actual money received" },
    sections: [
      { id: "three-accounts", heading: "Three types of khata, with different histories", table: { columns: ["Khata", "History you can review", "Question it helps answer"], rows: [
        ["Customer", "Sales invoices, receipts, returns and manual entries", "How much does this customer still owe?"],
        ["Supplier", "Purchases, payments, returns and manual entries", "How much do we still need to pay this supplier?"],
        ["Staff", "Recorded payroll, salary payments, advances and account entries", "Which salary payments and advances have been recorded?"],
      ] } },
      { id: "udhaar-example", heading: "How a customer udhaar balance changes", paragraphs: [
        "Start with the transactions, then check the balance. In this illustrative example, a customer buys ₹2,000 of goods on credit and later pays ₹800. The unpaid amount becomes ₹1,200. A new ₹500 credit sale increases it to ₹1,700. These are example amounts, not live customer records.",
      ], table: { columns: ["Transaction", "Amount", "Outstanding after the entry"], rows: [
        ["Credit invoice", "₹2,000 sale", "₹2,000"],
        ["Receipt", "₹800 received", "₹1,200"],
        ["Next credit invoice", "₹500 sale", "₹1,700"],
      ] } },
      { id: "khata-workflow", heading: "How to keep a khata in VoiceMunshi", steps: [
        "Open Khata and choose Customer, Supplier or Staff. Add the party if it is not already saved.",
        "Open the party's account and check the dated ledger. Existing invoices, purchases and recorded payments appear in the relevant history.",
        "Record money received, money paid or an opening adjustment with the correct date and note. Review the account and amount before saving.",
        "Use the underlying bill, purchase or payroll record when you need to check where an entry came from.",
        "Review the running balance and export the account history when you need a copy for reconciliation.",
      ] },
      { id: "ledger-vs-bill", heading: "A khata entry is different from a new invoice", paragraphs: [
        "A receipt should reduce an existing balance, not create a second sale. Similarly, a supplier payment reduces what you owe; it is not another purchase. Linking money movements with the account history helps you avoid counting the same amount twice.",
        "Use bills for sales, purchase records for incoming goods and payment entries for money that actually changes hands. Opening adjustments belong in the history with a clear note so another staff member can understand the balance later.",
      ] },
      { id: "voice-khata", heading: "Ask about khata in Hindi, Hinglish or English", bullets: [
        "Ask Munshi AI, “Ramesh ka kitna udhaar baaki hai?” to review a customer's balance.",
        "Say “Agarwal Suppliers ko 2,000 rupaye cash diye” to prepare a supplier payment for confirmation.",
        "Use the account's transaction list to verify the bills and payments behind an AI answer.",
        "Business data and AI features need an internet connection. Review the party and amount before confirming a prepared task.",
      ] },
    ],
    faqs: [
      { question: "What is a digital khata book?", answer: "A digital khata book is a party-wise ledger of transactions and balances. It helps you check who owes the business money and whom the business needs to pay, with dated entries instead of only a final total." },
      { question: "Can I see customers and suppliers in separate tabs?", answer: "Yes. VoiceMunshi's Khata page has Customer, Supplier and Staff tabs. Each account brings together the transactions relevant to that party." },
      { question: "Can I see how many times a staff member was paid?", answer: "Open the staff account to review recorded salary payments and advances with their dates and amounts. The history reflects payments that have actually been recorded in VoiceMunshi." },
      { question: "Does deleting a khata erase its invoices and purchase records?", answer: "Deleting a khata archives its visibility rather than deleting the underlying financial or party records. Archived accounts can be restored; review and correct transactions in their appropriate history." },
      { question: "Can I export a party's khata history?", answer: "Yes. Open the account and use its export action to download the ledger history for review and reconciliation." },
    ],
    published: RELEASED, updated: RELEASED,
  },
  {
    path: "/inventory-management-software",
    lang: "en-IN",
    title: "Inventory Management Software for Shops | VoiceMunshi",
    description: "Track stock from sales, purchases, returns and adjustments. Set minimum levels and review warehouse quantities with VoiceMunshi inventory software.",
    label: "Inventory Management Software",
    eyebrow: "Inventory · Stock movements and purchase history",
    h1: "Inventory management software for shops and wholesalers",
    hindiLine: "कितना माल आया, कितना बिका, कितना बचा।",
    intro: "Inventory management software records how goods enter and leave a business. VoiceMunshi tracks products and their stock movements across purchases, sales, returns and adjustments. Check the quantity available, set a minimum stock level and review warehouse balances where enabled. Use forms or Hindi, Hinglish and English voice commands to prepare supported stock tasks for confirmation.",
    heroExample: { say: "Khartaal Wooden ka minimum stock 250 pieces set kar do.", result: "A product update draft with a 250-piece minimum. Review the item and threshold before confirming.", chip: "A threshold you control" },
    sections: [
      { id: "stock-movements", heading: "Stock is a history of movements, not just one number", paragraphs: [
        "An available quantity is easier to trust when you can trace it to the entries that changed it. VoiceMunshi derives stock from recorded movements. Confirmed purchases add goods, confirmed sales remove goods, and returns or manual adjustments keep their own history.",
      ], table: { columns: ["Illustrative movement", "Quantity change", "Stock after the movement"], rows: [
        ["Opening stock", "+100 pieces", "100 pieces"],
        ["Purchase received", "+50 pieces", "150 pieces"],
        ["Sale confirmed", "−30 pieces", "120 pieces"],
        ["Damage recorded", "−2 pieces", "118 pieces"],
      ] } },
      { id: "stock-workflow", heading: "How to start tracking inventory", steps: [
        "Add products with recognisable names, units, prices and SKUs where you use them.",
        "Record opening quantities or incoming purchases in the correct warehouse.",
        "Confirm sales and purchases through their business workflows so the related stock movements are recorded.",
        "Record returns, damage or adjustments with a reason rather than silently replacing the final quantity.",
        "Review the product's movement history, warehouse balances and minimum stock setting before deciding what to reorder.",
      ] },
      { id: "minimum-level", heading: "What a minimum stock level means", paragraphs: [
        "A minimum level is the threshold you choose for an item. A product with 42 pieces available and a minimum of 50 is below that threshold. If you have set the minimum to zero, 42 available pieces are not below the saved minimum. Check both values before changing your purchase plan.",
        "A minimum-stock warning is a reminder to review the item. It is not a guaranteed demand forecast and does not mean a purchase order has already been sent to a supplier.",
      ] },
      { id: "warehouse-features", heading: "Choose stock details that fit the business", bullets: [
        "Review total quantities and the warehouse breakdown where multi-warehouse workflows are enabled.",
        "Keep purchases and supplier payments connected with their own records rather than treating payments as incoming stock.",
        "Use batch, serial or variant tracking when those features are enabled in your subscription and business setup.",
        "Ask Munshi AI which products are low, then verify the stock record before confirming an adjustment or purchase.",
      ] },
      { id: "billing-inventory", heading: "Why connect inventory with billing and khata?", paragraphs: [
        "A sale affects more than a stock number: it also creates an invoice and may create a customer balance. A purchase adds goods and can create a supplier balance. Keeping these records in the same workspace gives you a way to follow the goods and the money without assuming that every invoice has already been paid.",
      ] },
    ],
    faqs: [
      { question: "Does a confirmed sale update stock in VoiceMunshi?", answer: "Yes. Confirmed sales create stock movements for tracked products. Incoming purchases, returns and stock adjustments contribute to the item's stock history through their own workflows." },
      { question: "Can I set a different minimum stock level for each product?", answer: "Yes. Set the reorder level on the product. Low-stock checks compare the recorded quantity with that saved threshold, so choose a level that fits the item." },
      { question: "Does a low-stock alert automatically buy goods?", answer: "No. An alert tells you to review the item. Check quantities and supplier details, then prepare and confirm a purchase through the appropriate workflow." },
      { question: "Are batch, serial and variant features included in every plan?", answer: "No. These advanced stock features depend on the subscription and business setup. Check the current plan details in the pricing section before choosing a subscription." },
      { question: "Can I use inventory software on a phone and computer?", answer: "Yes. The VoiceMunshi web workspace runs in a modern browser on phones, tablets and computers. An internet connection is needed for live business records and AI features." },
    ],
    published: RELEASED, updated: RELEASED,
  },
];
