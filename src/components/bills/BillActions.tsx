import { FileText, MessageCircle, Printer, ReceiptText, PenLine } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { showInfo } from "../../lib/toast";
import { useAuthStore } from "../../lib/auth-store";
import { SignBillDialog } from "../documents/SignBillDialog";
import { useTranslation } from "react-i18next";
import type { Invoice } from "../../lib/invoices-api";
import { billCustomerPhone, billWhatsappText } from "../../lib/bill-share";
import { outT } from "../../lib/output-lang";
import { indianMobile, whatsappLink } from "../../lib/phone";
import { useBillPrinter, useBillSeller } from "./useBillPrinter";

/** Print (A4 / PDF), small receipt (thermal) and WhatsApp — the three ways a bill leaves the shop. */
export function BillActions({ invoice, compact = false }: { invoice: Invoice; compact?: boolean }) {
  const { t } = useTranslation();
  const seller = useBillSeller(invoice);
  const { print, portal, printing } = useBillPrinter();
  const [signing, setSigning] = useState(false);
  const role = useAuthStore(state => state.user?.role);
  const canSign = ["OWNER", "MANAGER", "SUPER_ADMIN"].includes(role ?? "") && invoice.status !== "cancelled";

  const shareOnWhatsapp = () => {
    // The bill itself is always in English, like the printed copy.
    const text = billWhatsappText(invoice, seller, {
      bill: outT("bill.bill"),
      total: outT("bill.total"),
      paid: outT("bill.paid"),
      balance: outT("bill.balance"),
      payByUpi: outT("bill.payByUpi"),
      thanks: outT("bill.thankYou"),
    });
    const mobile = indianMobile(billCustomerPhone(invoice));
    const url = mobile ? whatsappLink(mobile, text) : `https://wa.me/?text=${encodeURIComponent(text)}`;
    window.open(url, "_blank", "noopener");
  };

  // WhatsApp: printed bill / parchi (as a PDF the owner saves and attaches) or plain text.
  const [choosing, setChoosing] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!choosing) return;
    const close = (event: Event) => {
      if (event instanceof KeyboardEvent ? event.key === "Escape" : !menuRef.current?.contains(event.target as Node)) setChoosing(false);
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", close);
    };
  }, [choosing]);
  const sendPdf = (format: "a4" | "thermal") => {
    setChoosing(false);
    showInfo(t("bill.share.webPdfHint"));
    print(invoice, seller, format);
  };
  const shareChoices = [
    { key: "printed", icon: FileText, label: t("bill.share.printed"), hint: t("bill.share.printedHint"), run: () => sendPdf("a4") },
    { key: "parchi", icon: ReceiptText, label: t("bill.share.parchi"), hint: t("bill.share.parchiHint"), run: () => sendPdf("thermal") },
    { key: "text", icon: MessageCircle, label: t("bill.share.text"), hint: t("bill.share.textHint"), run: () => { setChoosing(false); shareOnWhatsapp(); } },
  ];

  const button = compact
    ? "inline-flex min-h-11 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-border bg-surface px-3 text-sm font-semibold text-text outline-none transition-colors hover:bg-surface-muted focus-visible:ring-2 focus-visible:ring-primary/40 disabled:opacity-50"
    : "flex min-h-16 min-w-0 flex-col items-center justify-center gap-1 rounded-xl border border-border bg-surface px-2 py-2 text-xs font-semibold text-text outline-none transition-colors hover:bg-surface-muted focus-visible:ring-2 focus-visible:ring-primary/40 disabled:opacity-50";
  const label = "max-w-full truncate";

  return (
    <>
      <div ref={menuRef} className={compact ? "flex flex-wrap gap-2" : "grid grid-cols-2 gap-2"}>
        <button type="button" className={button} disabled={printing} onClick={() => print(invoice, seller, "a4")}>
          <Printer size={18} className="text-icon" aria-hidden="true" />
          <span className={label}>{t("bill.printPdf")}</span>
        </button>
        <button type="button" className={button} disabled={printing} onClick={() => print(invoice, seller, "thermal")}>
          <ReceiptText size={18} className="text-icon" aria-hidden="true" />
          <span className={label}>{t("bill.smallReceipt")}</span>
        </button>
        <div className={compact ? "flex flex-1" : "flex"}>
          <button type="button" className={`${button} w-full`} aria-haspopup="menu" aria-expanded={choosing} onClick={() => setChoosing(open => !open)}>
            <MessageCircle size={18} className="text-icon" aria-hidden="true" />
            <span className={label}>{t("bill.share.button")}</span>
          </button>
        </div>
        {canSign ? <button type="button" className={button} onClick={() => setSigning(true)}><PenLine size={18} className="text-icon" /><span className={label}>{t("signing.signBill")}</span></button> : null}
          {/* The choices open inside the bill, full width, so none is cut off by the window around it. */}
          {choosing ? (
            <div role="menu" aria-label={t("bill.share.title")} className={compact ? "w-full basis-full rounded-xl border border-border bg-surface p-1.5 shadow-card" : "col-span-2 rounded-xl border border-border bg-surface p-1.5 shadow-card"}>
              <p className="px-3 pb-1 pt-1.5 text-xs font-semibold text-text-muted">{t("bill.share.title")}</p>
              {shareChoices.map(choice => (
                <button key={choice.key} type="button" role="menuitem" onClick={choice.run} disabled={printing && choice.key !== "text"} className="flex w-full items-start gap-3 rounded-lg px-3 py-2.5 text-left outline-none transition-colors hover:bg-surface-muted focus-visible:bg-surface-muted disabled:opacity-50">
                  <choice.icon size={18} className="mt-0.5 shrink-0 text-icon" aria-hidden="true" />
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold text-text">{choice.label}</span>
                    <span className="block text-xs text-text-muted">{choice.hint}</span>
                  </span>
                </button>
              ))}
            </div>
          ) : null}
      </div>
      {portal}
      {signing ? <SignBillDialog invoice={invoice} onClose={() => setSigning(false)} /> : null}
    </>
  );
}
