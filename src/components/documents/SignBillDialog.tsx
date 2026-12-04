import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Dialog } from "../ui/Dialog";
import { Button } from "../ui/Button";
import { SignaturePad } from "./SignaturePad";
import { signInvoice, type Invoice } from "../../lib/invoices-api";
import { showError, showSuccess } from "../../lib/toast";

export function SignBillDialog({ invoice, onClose }: { invoice: Invoice; onClose: () => void }) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [image, setImage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const save = async () => {
    if (!image) return;
    setBusy(true);
    try {
      const updated = await signInvoice(invoice._id, image);
      queryClient.setQueryData(["invoices", "one", invoice._id], updated);
      await queryClient.invalidateQueries({ queryKey: ["invoices"] });
      showSuccess(t("signing.saved")); onClose();
    } catch { showError(t("signing.failed")); } finally { setBusy(false); }
  };
  return <Dialog open title={t("signing.signBill")} onClose={() => { if (!busy) onClose(); }} footer={<Button disabled={!image || busy} isLoading={busy} onClick={() => void save()}>{t("signing.saveBill")}</Button>}>
    <p className="mb-3 text-sm font-semibold">{invoice.invoiceNumber}</p>
    <SignaturePad onChange={setImage} />
    <p className="mt-3 text-xs text-text-muted">{t("signing.billHint")}</p>
  </Dialog>;
}
