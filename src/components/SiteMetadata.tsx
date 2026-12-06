import { useEffect } from "react";
import { getPageMeta, SHARE_DESCRIPTION, SHARE_TITLE, SITE_URL } from "../lib/site-seo";

const titles: Record<string, string> = { "/login": "Sign In", "/register": "Start Your Free Trial", "/forgot-password": "Reset Password", "/demo": "Voice Billing Demo", "/welcome": "Welcome", "/app/ai": "Munshi AI", "/admin/login": "Team Sign In" };

/** Route changes must not leave marketing metadata on an account screen. */
export function SiteMetadata({ pathname }: { pathname: string }) {
  useEffect(() => {
    const path = pathname.replace(/\/+$/, "") || "/";
    const page = getPageMeta(path, `${titles[path] ?? "Business Workspace"} | VoiceMunshi`);
    document.title = page.title;
    const meta = (name: string, content: string) => {
      let tag = document.head.querySelector<HTMLMetaElement>(`meta[name="${name}"]`);
      if (!tag) { tag = document.createElement("meta"); tag.name = name; document.head.appendChild(tag); }
      tag.content = content;
    };
    meta("description", page.indexable ? page.description : "Sign in to your VoiceMunshi business workspace for billing, stock, customer khata and Munshi AI.");
    meta("robots", page.indexable ? "index, follow, max-image-preview:large, max-snippet:-1" : "noindex, follow");
    let canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonical) { canonical = document.createElement("link"); canonical.rel = "canonical"; document.head.appendChild(canonical); }
    canonical.href = page.url ?? `${SITE_URL}${path}`;
    for (const [property, value] of [["og:url", page.url], ["og:title", path === "/" ? SHARE_TITLE : page.indexable ? page.title : undefined], ["og:description", path === "/" ? SHARE_DESCRIPTION : page.indexable ? page.description : undefined]] as const) {
      if (value) document.head.querySelector<HTMLMetaElement>(`meta[property="${property}"]`)?.setAttribute("content", value);
    }
    let schema = document.getElementById("vm-structured-data");
    if (page.structuredData) {
      if (!schema) { schema = document.createElement("script"); schema.id = "vm-structured-data"; schema.setAttribute("type", "application/ld+json"); document.head.appendChild(schema); }
      schema.textContent = JSON.stringify(page.structuredData);
    } else schema?.remove();
  }, [pathname]);
  return null;
}
