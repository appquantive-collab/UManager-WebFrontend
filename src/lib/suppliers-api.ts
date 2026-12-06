import { apiFetch } from "./api";

export interface Supplier {
  _id: string;
  tenantId: string;
  name: string;
  phone?: string;
  email?: string;
  gstin?: string;
  /** What is bought from them ("lakdi, polish"). */
  supplies?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  // Purchase totals (from purchase bills); optional for older backends.
  totalPurchased?: number;
  outstanding?: number;
  purchaseCount?: number;
  lastPurchaseAt?: string | null;
}

export interface CreateSupplierInput {
  name: string;
  phone?: string;
  email?: string;
  gstin?: string;
  supplies?: string;
}

export function listSuppliers(query?: string): Promise<Supplier[]> {
  const qs = query ? `?q=${encodeURIComponent(query)}` : "";
  return apiFetch(`/suppliers${qs}`);
}

export function createSupplier(input: CreateSupplierInput): Promise<Supplier> {
  return apiFetch("/suppliers", {
    method: "POST",
    body: JSON.stringify(input),
  });
}
