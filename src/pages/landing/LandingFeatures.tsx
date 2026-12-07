import type { ReactNode } from "react";
import { FileText, Mic } from "lucide-react";
import { BoriIcon, KhataIcon, KiranaShop, SignPlate, TempoIcon } from "./bazaar";

const daily: { board: ReactNode; icon: ReactNode; title: string; body: string; party: string; status: string; tone: string }[] = [
  {
    board: <><span lang="hi">बही-खाता</span> · Khata</>,
    icon: <KhataIcon />,
    title: "Customer Khata & Udhaar, by Voice",
    body: "Ask who owes you money, record a payment or check a customer balance by voice. Your digital khata keeps customer udhaar and outstanding bills together.",
    party: "Sharma Kirana",
    status: "₹12,400 Due",
    tone: "text-[#a63f22]",
  },
  {
    board: <><span lang="hi">माल</span> · Live Stock</>,
    icon: <BoriIcon />,
    title: "Ask, Update & Track Your Stock",
    body: "Ask what is running low, update an item or correct stock by voice. Confirmed bills and purchases keep inventory in sync, including units such as bori, peti and kg.",
    party: "Basmati 25kg",
    status: "142 Bags In",
    tone: "text-[#3f7a26]",
  },
  {
    board: <><span lang="hi">सप्लायर</span> · Vendors</>,
    icon: <TempoIcon />,
    title: "Purchases & Suppliers, by Voice",
    body: "Tell Munshi to add a supplier, record a purchase or enter a supplier payment. Keep incoming stock, supplier details and purchase records connected.",
    party: "Patel Agro Mills",
    status: "Paid • ₹48,000",
    tone: "text-[#292722]",
  },
];

const insights = [
  { title: "AI Business Insights", body: "See what sold most, who pays late and how this week compares — just ask." },
  { title: "OCR & Smart Data Entry", body: "Click a photo of a supplier bill and Munshi reads the items into your records." },
  { title: "Multi-Warehouse Sync", body: "Shop and godown stock stay in step across every phone." },
];

export function LandingFeatures() {
  return (
    <>
      <section id="features" className="vm-bz-section vm-bz-ivory">
        <div className="vm-container">
          <div className="vm-bz-intro">
            <SignPlate short={<span lang="hi">आपकी आवाज़ से शुरुआत</span>}>
              <span lang="hi">आपकी आवाज़ से शुरुआत</span> · Your voice is the starting point
            </SignPlate>
            <h2 className="vm-bz-title">Bolo, confirm karo, bill taiyaar.</h2>
          </div>

          <div className="vm-bz-feature-grid">
            <article className="vm-bz-card vm-bz-feature vm-bz-feature-voice">
              <span className="vm-bz-tile bg-[#a63f22] text-white"><Mic size={22} aria-hidden="true" /></span>
              <h3>Speak the task. Confirm by voice.</h3>
              <p>Create bills, prepare orders, record purchases or check party balances by speaking to Munshi. Review the details, say “haan” to confirm, or correct a quantity or price in your own words.</p>
              <div className="vm-bz-quote">
                <span lang="hi">“रमेश ट्रेडर्स के नाम 40 बोरी चीनी का बिल बना दो।”</span>
                <span>Say “haan” to confirm</span>
              </div>
            </article>

            <article className="vm-bz-card vm-bz-feature vm-bz-parchi">
              <span className="vm-bz-tile bg-[#fde5dc] text-[#a63f22]"><FileText size={22} aria-hidden="true" /></span>
              <h3>GST billing &amp; WhatsApp bill sharing</h3>
              <p>Speak the items and quantities to prepare GST or non-GST bills. Review tax and payment details, confirm the bill, and share its PDF with your customer on WhatsApp.</p>
              <div className="vm-bz-parchi-foot">
                <strong>INV-2026-0842</strong>
                <span>✓ GST Invoice PDF</span>
              </div>
            </article>
          </div>
        </div>
      </section>

      <section id="bahi-khata" className="vm-bz-section vm-bz-beige vm-bz-ruled">
        <div className="vm-container">
          <div className="vm-bz-daily-head">
            <div>
              <SignPlate>
                <span lang="hi">रोज़ का हिसाब</span> · Daily hisaab
              </SignPlate>
              <h2 className="vm-bz-title">Your daily business,<br className="hidden sm:inline" /> connected by voice.</h2>
              <p className="vm-bz-lead">Bills, stock, purchases and khata — ask your Munshi in your own words.</p>
            </div>
            <KiranaShop />
          </div>

          <div className="vm-bz-three">
            {daily.map(card => (
              <article className="vm-bz-card vm-bz-board-card" key={card.title}>
                <header><i aria-hidden="true" /><span>{card.board}</span><i aria-hidden="true" /></header>
                <div className="vm-bz-board-body">
                  {card.icon}
                  <h3>{card.title}</h3>
                  <p className="text-pretty">{card.body}</p>
                  <div className="vm-bz-board-foot">
                    <span>{card.party}</span>
                    <strong className={card.tone}>{card.status}</strong>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="insights" className="vm-bz-section vm-bz-shutter">
        <div className="vm-container">
          <div className="vm-bz-intro">
            <SignPlate>Business Ka Bharosa, AI Ki Samajh</SignPlate>
            <h2 className="vm-bz-title">Apni dukaan se kuch bhi poochhiye.</h2>
            <p className="vm-bz-lead">Munshi reads your bills, stock and khata to answer in plain words.</p>
          </div>
          <div className="vm-bz-three">
            {insights.map(card => (
              <article className="vm-bz-dark-card" key={card.title}>
                <h3>{card.title}</h3>
                <p>{card.body}</p>
              </article>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
