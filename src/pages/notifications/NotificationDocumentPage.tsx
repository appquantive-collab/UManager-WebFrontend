import { useParams, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { getInvoice } from "../../lib/invoices-api";
import { getPurchase } from "../../lib/purchases-api";
import { InvoiceDetailModal } from "../../components/orders/InvoiceDetailModal";
import { PurchaseDetailModal } from "../../components/purchases/PurchaseDetailModal";
import { Button } from "../../components/ui/Button";
import { useTranslation } from "react-i18next";

export function NotificationDocumentPage({ kind }: { kind: "invoice" | "purchase" }) {
  const { id = "" } = useParams(); const navigate = useNavigate(); const { t } = useTranslation();
  const invoice = useQuery({ queryKey: ["invoices", "one", id], queryFn: () => getInvoice(id), enabled: kind === "invoice" && !!id });
  const purchase = useQuery({ queryKey: ["purchases", "one", id], queryFn: () => getPurchase(id), enabled: kind === "purchase" && !!id });
  const query = kind === "invoice" ? invoice : purchase;
  const close = () => navigate(kind === "invoice" ? "/app/sales" : "/app/purchases", { replace: true });
  return <><Button variant="ghost" onClick={close}>{t("common.back")}</Button>{query.isPending && <p className="p-8 text-text-muted">{t("khata.loading")}</p>}{query.isError && <p role="alert" className="p-8 text-danger">{t("khata.error")}</p>}<InvoiceDetailModal invoice={kind === "invoice" ? invoice.data ?? null : null} onClose={close} /><PurchaseDetailModal purchase={kind === "purchase" ? purchase.data ?? null : null} onClose={close} /></>;
}
