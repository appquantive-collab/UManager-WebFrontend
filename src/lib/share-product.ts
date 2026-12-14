import i18n from "./i18n";
import type { Product } from "./products-api";

/** Share an item (name, price, photo) through the phone's share sheet, or WhatsApp on a computer. */
export async function shareProduct(product: Pick<Product, "name" | "retailPrice" | "unit" | "imageUrl" | "images">) {
  const price = `₹${product.retailPrice.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
  const photo = product.images?.[0] ?? product.imageUrl;
  const text = [i18n.t("productPage.shareText", { name: product.name, price, unit: product.unit }), photo].filter(Boolean).join("\n");
  if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
    try {
      await navigator.share({ title: product.name, text });
      return;
    } catch (err) {
      if ((err as Error).name === "AbortError") return;
    }
  }
  window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener,noreferrer");
}
