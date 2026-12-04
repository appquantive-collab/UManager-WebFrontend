import type { ComponentProps } from "react";

/** Circular portrait with transparent corners; no white tile behind the logo. */
export function BrandIcon({ className = "", alt = "", ...props }: ComponentProps<"img">) {
  return <img src="/logo-192.png?v=namaste-badge-20261127" alt={alt} className={`shrink-0 rounded-full object-contain ${className}`} {...props} />;
}
