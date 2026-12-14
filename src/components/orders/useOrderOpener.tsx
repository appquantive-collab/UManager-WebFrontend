import { useState } from "react";
import { useTranslation } from "react-i18next";
import { getOrder, type Order } from "../../lib/orders-api";
import { errorMessage } from "../../lib/api-errors";
import { showError } from "../../lib/toast";
import { OrderDetailModal } from "./OrderDetailModal";

/**
 * Opens an order's detail popup from just its id (lists that only carry a summary).
 * Render `modal` once; call `open(id)` from a row.
 */
export function useOrderOpener() {
  const { t } = useTranslation();
  const [order, setOrder] = useState<Order | null>(null);
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const open = async (id: string) => {
    if (loadingId) return;
    setLoadingId(id);
    try {
      setOrder(await getOrder(id));
    } catch (err) {
      showError(errorMessage(err, t));
    } finally {
      setLoadingId(null);
    }
  };
  const modal = <OrderDetailModal order={order} onClose={() => setOrder(null)} />;
  return { open, loadingId, modal };
}
