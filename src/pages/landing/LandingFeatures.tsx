import { BookOpen, CheckCircle2, FileText, MessageSquareQuote, Mic, Package, ScanLine, Sparkles, Truck, Warehouse } from "lucide-react";

export function LandingFeatures() {
  return (
    <>

    <section id="features" className="py-[64px] bg-vm-light-surface">
      <div className="vm-container flex flex-col gap-12">
        <div className="max-w-2xl flex flex-col gap-3">
          <span className="font-vm-label text-vm-label-lg text-vm-light-primary">Apna Hisaab, Ab Digital</span>
          <h2 className="font-vm-headline text-vm-headline-lg-mobile lg:text-vm-headline-lg text-vm-light-on-surface text-balance">
            GST billing software built for Indian shops.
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
              <h3 className="font-vm-headline text-vm-headline-sm text-vm-light-on-surface">Voice Billing in Hindi and English</h3>
              <p className="font-vm-body text-vm-body-md text-vm-light-on-surface-variant max-w-[65ch]">
                Record sales, check party balances, or create bills hands-free while managing your counter. Understands natural Indian accents, Hindi, Hinglish, and regional trade terms.
              </p>
            </div>
            <div className="bg-vm-light-surface border border-vm-light-outline-variant rounded-[12px] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <MessageSquareQuote className="w-5 h-5 text-vm-light-primary shrink-0" aria-hidden="true" />
                <span className="font-vm-body text-vm-hindi-body font-vm-devanagari text-vm-light-on-surface">“रमेश ट्रेडर्स के नाम 40 बोरी चीनी का बिल बना दो।”</span>
              </div>
              <span className="font-vm-label text-vm-label-sm px-2.5 py-1 rounded-full bg-vm-light-secondary-container text-vm-light-on-secondary-container self-start sm:self-center shrink-0">Auto-Posted</span>
            </div>
          </article>

          <article className="lg:col-span-5 bg-vm-light-surface border border-vm-light-outline-variant rounded-[16px] p-8 flex flex-col justify-between gap-6">
            <div className="flex flex-col gap-4">
              <div className="w-12 h-12 rounded-[12px] bg-vm-light-primary-container text-vm-light-primary flex items-center justify-center">
                <FileText className="w-6 h-6" aria-hidden="true" />
              </div>
              <h3 className="font-vm-headline text-vm-headline-sm text-vm-light-on-surface">GST Invoices &amp; WhatsApp Bill Sharing</h3>
              <p className="font-vm-body text-vm-body-md text-vm-light-on-surface-variant">
                Generate HSN-accurate GST invoices in seconds, calculate CGST/SGST automatically, and send PDF bills directly to customers on WhatsApp.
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
              Billing, Inventory and Digital Khata in One Place.
            </h2>
            <p className="font-vm-body text-vm-body-lg text-vm-light-on-surface-variant">
              Har entry par nazar. Har hisaab par control.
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
              <h3 className="font-vm-title text-vm-title-lg text-vm-light-on-surface">Digital Khata Book &amp; Customer Udhaar</h3>
              <p className="font-vm-body text-vm-body-md text-vm-light-on-surface-variant text-pretty">
                Track customer udhaar, outstanding bills and payments in a digital khata book. Share payment reminders in Hindi or English.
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
              <h3 className="font-vm-title text-vm-title-lg text-vm-light-on-surface">Inventory &amp; Stock Management</h3>
              <p className="font-vm-body text-vm-body-md text-vm-light-on-surface-variant text-pretty">
                Track SKUs, units (bori, peti, kg), expiry dates, and low-stock alerts automatically as every voice bill is created.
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
              <h3 className="font-vm-title text-vm-title-lg text-vm-light-on-surface">Supplier Management</h3>
              <p className="font-vm-body text-vm-body-md text-vm-light-on-surface-variant text-pretty">
                Compare mandi purchase rates, record incoming stock challans, and never miss a supplier settlement date.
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
              AI business insights for retailers and wholesalers.
            </h2>
          </div>
          <p className="font-vm-body text-vm-body-md text-vm-dark-on-surface-variant max-w-sm">
            From handwritten parchi scanning to multi-godown stock sync.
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
