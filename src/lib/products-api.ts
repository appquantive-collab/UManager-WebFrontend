import { apiFetch, apiUpload } from "./api";

export interface BomLine {
  rawMaterialId: string;
  quantity: number;
  unit: string;
}

export interface Product {
  _id: string;
  tenantId: string;
  name: string;
  sku: string;
  barcode?: string;
  category?: string;
  brand?: string;
  imageUrl?: string;
  /** All photos, main one first. */
  images?: string[];
  unit: string;
  hsn?: string;
  gstPercent?: number;
  purchasePrice: number;
  wholesalePrice: number;
  retailPrice: number;
  minimumPrice?: number;
  reorderLevel: number;
  isActive: boolean;
  isRawMaterial: boolean;
  bom: BomLine[];
  altUnit?: { name: string; factor: number } | null;
  trackBatch?: boolean;
  trackSerial?: boolean;
  /** false: no stock kept for this item (made to order, services). */
  trackStock?: boolean;
  variantGroup?: string;
  size?: string;
  color?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ProductInput {
  name: string;
  sku?: string;
  barcode?: string;
  category?: string;
  brand?: string;
  imageUrl?: string;
  /** All photos, main one first. */
  images?: string[];
  unit: string;
  hsn?: string;
  gstPercent?: number;
  purchasePrice: number;
  wholesalePrice: number;
  retailPrice: number;
  minimumPrice?: number;
  reorderLevel: number;
  isRawMaterial?: boolean;
  bom?: BomLine[];
  altUnit?: { name: string; factor: number } | null;
  trackBatch?: boolean;
  trackSerial?: boolean;
  /** false: no stock kept for this item (made to order, services). */
  trackStock?: boolean;
  /** New items only: stock already in hand. */
  openingStock?: number;
  variantGroup?: string;
  size?: string;
  color?: string;
}

export function listProducts(options?: { rawMaterial?: boolean }): Promise<Product[]> {
  const qs = options?.rawMaterial !== undefined ? `?rawMaterial=${options.rawMaterial}` : "";
  return apiFetch<Product[]>(`/products${qs}`);
}

/** Items removed with history: kept for old bills, out of the normal lists. */
export function listArchivedProducts(): Promise<Product[]> {
  return apiFetch<Product[]>("/products?archived=only");
}

/** Puts an archived item back into the lists. */
export function restoreProduct(id: string): Promise<Product> {
  return apiFetch<Product>(`/products/${id}/restore`, { method: "POST" });
}

export function getProduct(id: string): Promise<Product> {
  return apiFetch<Product>(`/products/${id}`);
}

export function createProduct(input: ProductInput): Promise<Product> {
  return apiFetch<Product>("/products", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function updateProduct(id: string, input: Partial<ProductInput>): Promise<Product> {
  return apiFetch<Product>(`/products/${id}`, {
    method: "PATCH",
    body: JSON.stringify(input),
  });
}

export function deleteProduct(id: string): Promise<void> {
  return apiFetch<void>(`/products/${id}`, { method: "DELETE" });
}

export function uploadProductImage(file: File): Promise<{ url: string }> {
  const formData = new FormData();
  formData.append("image", file);
  return apiUpload<{ url: string }>("/uploads/product-image", formData);
}

export function getProductQr(id: string): Promise<{ sku: string; qrDataUrl: string }> {
  return apiFetch(`/products/${id}/qr`);
}

export interface ImportResult {
  created: number;
  updated: number;
  skipped: number;
  errors: { row: number; message: string }[];
  errorCount: number;
}

export function importProducts(rows: Record<string, unknown>[], mode: "update" | "skip" = "update"): Promise<ImportResult> {
  return apiFetch("/products/import", { method: "POST", body: JSON.stringify({ rows, mode }) });
}

export function createVariants(input: {
  baseName: string;
  sizes: string[];
  colors: string[];
  unit?: string;
  category?: string;
  hsn?: string;
  gstPercent?: number;
  purchasePrice: number;
  wholesalePrice: number;
  retailPrice: number;
  reorderLevel?: number;
}): Promise<Product[]> {
  return apiFetch("/products/variants", { method: "POST", body: JSON.stringify(input) });
}
