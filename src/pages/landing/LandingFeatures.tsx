import { BookOpen, CheckCircle2, FileText, MessageSquareQuote, Mic, Package, ScanLine, Sparkles, Truck, Warehouse } from "lucide-react";

export function LandingFeatures() {
  return (
    <>

    <section id="features" className="py-[64px] bg-vm-light-surface">
      <div className="vm-container flex flex-col gap-12">
        <div className="max-w-2xl flex flex-col gap-3">
          <span className="font-vm-label text-vm-label-lg text-vm-light-primary">Your voice is the starting point.</span>
          <h2 className="font-vm-headline text-vm-headline-lg-mobile lg:text-vm-headline-lg text-vm-light-on-surface text-balance">
            Voice-first billing, stock and khata for your business.
          </h2>
          <p className="font-vm-body text-vm-hindi-body font-vm-devanagari text-vm-light-on-surface-variant">
            बोलिए हिंदी में, काम होगा स्मार्ट तरीके से।
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">

          <article className="lg:col-span-7 bg-vm-light-surface-container-low border border-vm-light-outline-variant rounded-[16px] p-8 flex flex-col justify-between gap-6 paper-texture">
            <div className="flex flex-col gap-4">
              <div className="w-12 h-12 rounded-[12px] bg-vm-light-primary text-vm-light-on-primary flex items-center justify-center">
                <Mic className="w-6 h-6" aria-hidden="true" />
              </div>
              <h3 className="font-vm-headline text-vm-headline-sm text-vm-light-on-surface">Speak the task. Confirm by voice.</h3>
              <p className="font-vm-body text-vm-body-md text-vm-light-on-surface-variant max-w-[65ch]">
                Create bills, prepare orders, record purchases or check party balances by speaking to Munshi. Review the details, say “haan” to confirm, or correct a quantity or price in your own words. Hindi, Hinglish and English are welcome.
              </p>
            </div>
            <div className="bg-vm-light-surface border border-vm-light-outline-variant rounded-[12px] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <MessageSquareQuote className="w-5 h-5 text-vm-light-primary shrink-0" aria-hidden="true" />
                <span className="font-vm-body text-vm-hindi-body font-vm-devanagari text-vm-light-on-surface">“रमेश ट्रेडर्स के नाम 40 बोरी चीनी का बिल बना दो।”</span>
              </div>
              <span className="font-vm-label text-vm-label-sm px-2.5 py-1 rounded-full bg-vm-light-secondary-container text-vm-light-on-secondary-container self-start sm:self-center shrink-0">Say “haan” to confirm</span>
            </div>
          </article>

          <article className="lg:col-span-5 bg-vm-light-surface border border-vm-light-outline-variant rounded-[16px] p-8 flex flex-col justify-between gap-6">
            <div className="flex flex-col gap-4">
              <div className="w-12 h-12 rounded-[12px] bg-vm-light-primary-container text-vm-light-primary flex items-center justify-center">
                <FileText className="w-6 h-6" aria-hidden="true" />
              </div>
              <h3 className="font-vm-headline text-vm-headline-sm text-vm-light-on-surface">GST billing &amp; WhatsApp bill sharing</h3>
              <p className="font-vm-body text-vm-body-md text-vm-light-on-surface-variant">
                Speak the items and quantities to prepare GST or non-GST bills. Review tax and payment details, confirm the bill, and share its PDF with your customer on WhatsApp.
              </p>
            </div>
            <div className="pt-4 border-t border-vm-light-outline-variant flex items-center justify-between">
              <span className="font-vm-label text-vm-label-lg text-vm-light-on-surface tabular-nums">INV-2026-0842</span>
              <span className="font-vm-label text-vm-label-sm text-vm-light-secondary inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" aria-hidden="true" /> GST Invoice PDF
              </span>
            </div>
          </article>
        </div>
      </div>
    </section>

    <section id="bahi-khata" className="py-[64px] bg-vm-light-surface-container-low border-y border-vm-light-outline-variant paper-texture">
      <div className="vm-container flex flex-col gap-10">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="flex flex-col gap-2">
            <h2 className="font-vm-headline text-vm-headline-lg-mobile lg:text-vm-headline-lg text-vm-light-on-surface">
              Your daily business, connected by voice.
            </h2>
            <p className="font-vm-body text-vm-body-lg text-vm-light-on-surface-variant">
              Bills, stock, purchases and khata — ask your Munshi in your own words.
            </p>
          </div>
          <span className="font-vm-label text-vm-label-lg text-vm-light-primary">Your stock and balances, connected.</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
          <article className="bg-vm-light-surface border border-vm-light-outline-variant rounded-[16px] p-6 flex flex-col justify-between gap-5">
            <div className="flex flex-col gap-4">
              <header className="flex items-center justify-between">
                <div className="w-11 h-11 rounded-[12px] bg-vm-light-primary-container text-vm-light-primary flex items-center justify-center">
                  <BookOpen className="w-5 h-5" aria-hidden="true" />
                </div>
                <span className="font-vm-label text-vm-label-sm px-2.5 py-1 rounded-full bg-vm-light-tertiary-container text-vm-light-tertiary">Khata</span>
              </header>
              <h3 className="font-vm-title text-vm-title-lg text-vm-light-on-surface">Customer Khata &amp; Udhaar, by Voice</h3>
              <p className="font-vm-body text-vm-body-md text-vm-light-on-surface-variant text-pretty">
                Ask who owes you money, record a payment or check a customer balance by voice. Your digital khata keeps customer udhaar and outstanding bills together.
              </p>
            </div>
            <div className="pt-4 border-t border-vm-light-outline-variant flex items-center justify-between text-vm-body-sm">
              <span className="text-vm-light-on-surface-variant">Sharma Kirana</span>
              <span className="font-semibold text-vm-light-primary tabular-nums">₹12,400 Due</span>
            </div>
          </article>

          <article className="bg-vm-light-surface border border-vm-light-outline-variant rounded-[16px] p-6 flex flex-col justify-between gap-5">
            <div className="flex flex-col gap-4">
              <header className="flex items-center justify-between">
                <div className="w-11 h-11 rounded-[12px] bg-vm-light-secondary-container text-vm-light-secondary flex items-center justify-center">
                  <Package className="w-5 h-5" aria-hidden="true" />
                </div>
                <span className="font-vm-label text-vm-label-sm px-2.5 py-1 rounded-full bg-vm-light-secondary-container text-vm-light-on-secondary-container">Live Stock</span>
              </header>
              <h3 className="font-vm-title text-vm-title-lg text-vm-light-on-surface">Ask, Update &amp; Track Your Stock</h3>
              <p className="font-vm-body text-vm-body-md text-vm-light-on-surface-variant text-pretty">
                Ask what is running low, update an item or correct stock by voice. Confirmed bills and purchases keep inventory quantities in sync, including units such as bori, peti and kg.
              </p>
            </div>
            <div className="pt-4 border-t border-vm-light-outline-variant flex items-center justify-between text-vm-body-sm">
              <span className="text-vm-light-on-surface-variant">Basmati 25kg</span>
              <span className="font-semibold text-vm-light-secondary tabular-nums">142 Bags In</span>
            </div>
          </article>

          <article className="bg-vm-light-surface border border-vm-light-outline-variant rounded-[16px] p-6 flex flex-col justify-between gap-5">
            <div className="flex flex-col gap-4">
              <header className="flex items-center justify-between">
                <div className="w-11 h-11 rounded-[12px] bg-vm-light-tertiary-container text-vm-light-tertiary flex items-center justify-center">
                  <Truck className="w-5 h-5" aria-hidden="true" />
                </div>
                <span className="font-vm-label text-vm-label-sm px-2.5 py-1 rounded-full bg-vm-light-surface-container text-vm-light-on-surface-variant">Vendors</span>
              </header>
              <h3 className="font-vm-title text-vm-title-lg text-vm-light-on-surface">Purchases &amp; Suppliers, by Voice</h3>
              <p className="font-vm-body text-vm-body-md text-vm-light-on-surface-variant text-pretty">
                Tell Munshi to add a supplier, record a purchase or enter a supplier payment. Keep incoming stock, supplier details and purchase records connected.
              </p>
            </div>
            <div className="pt-4 border-t border-vm-light-outline-variant flex items-center justify-between text-vm-body-sm">
              <span className="text-vm-light-on-surface-variant">Patel Agro Mills</span>
              <span className="font-semibold text-vm-light-on-surface tabular-nums">Paid • ₹48,000</span>
            </div>
          </article>
        </div>
      </div>
    </section>

    <section id="insights" className="py-[64px] bg-vm-dark-surface text-vm-dark-on-surface">
      <div className="vm-container flex flex-col gap-12">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="flex flex-col gap-3 max-w-2xl">
            <span className="font-vm-label text-vm-label-lg text-vm-dark-tertiary">Business Ka Bharosa, AI Ki Samajh</span>
            <h2 className="font-vm-headline text-vm-headline-lg-mobile lg:text-vm-headline-lg text-vm-dark-on-surface">
              Ask your business a question. Get a clear answer.
            </h2>
          </div>
          <p className="font-vm-body text-vm-body-md text-vm-dark-on-surface-variant max-w-sm">
            Ask about sales, margins, customer balances or low stock in Hindi, Hinglish or English. Your AI Munshi answers from your business records.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <article className="bg-vm-dark-surface-container-low border border-vm-dark-outline-variant rounded-[16px] p-7 flex flex-col gap-4">
            <div className="w-11 h-11 rounded-[12px] bg-vm-dark-tertiary-container text-vm-dark-tertiary flex items-center justify-center">
              <Sparkles className="w-5 h-5" aria-hidden="true" />
            </div>
            <h3 className="font-vm-title text-vm-title-lg text-vm-dark-on-surface">AI Business Insights</h3>
            <p className="font-vm-body text-vm-body-md text-vm-dark-on-surface-variant">
              Ask “Which item gave highest margin this month?” and get instant cash-flow, profit, and slow-stock answers.
            </p>
          </article>

          <article className="bg-vm-dark-surface-container-low border border-vm-dark-outline-variant rounded-[16px] p-7 flex flex-col gap-4">
            <div className="w-11 h-11 rounded-[12px] bg-vm-dark-primary-container text-vm-dark-primary flex items-center justify-center">
              <ScanLine className="w-5 h-5" aria-hidden="true" />
            </div>
            <h3 className="font-vm-title text-vm-title-lg text-vm-dark-on-surface">OCR &amp; Smart Data Entry</h3>
            <p className="font-vm-body text-vm-body-md text-vm-dark-on-surface-variant">
              Snap a photo of any printed supplier bill or handwritten parchi—VoiceMunshi extracts items, GST, and totals automatically.
            </p>
          </article>

          <article className="bg-vm-dark-surface-container-low border border-vm-dark-outline-variant rounded-[16px] p-7 flex flex-col gap-4">
            <div className="w-11 h-11 rounded-[12px] bg-vm-dark-secondary-container text-vm-dark-secondary flex items-center justify-center">
              <Warehouse className="w-5 h-5" aria-hidden="true" />
            </div>
            <h3 className="font-vm-title text-vm-title-lg text-vm-dark-on-surface">Multi-Warehouse Sync</h3>
            <p className="font-vm-body text-vm-body-md text-vm-dark-on-surface-variant">
              Manage main shop counter, godown, and branch stock transfers from one unified ledger with role-based staff access.
            </p>
          </article>
        </div>
      </div>
    </section>
    </>
  );
}
