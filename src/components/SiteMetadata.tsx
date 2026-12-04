import { useEffect } from "react";
import { HOME_DESCRIPTION, HOME_STRUCTURED_DATA, HOME_TITLE, SITE_URL } from "../lib/site-seo";

const titles: Record<string, string> = { "/login": "Sign In", "/register": "Start Your Free Trial", "/forgot-password": "Reset Password", "/demo": "Voice Billing Demo", "/welcome": "Welcome", "/app/ai": "Munshi AI", "/admin/login": "Team Sign In" };

/** Route changes must not leave marketing metadata on an account screen. */
export function SiteMetadata({ pathname }: { pathname: string }) {
  useEffect(() => {
    const path = pathname.replace(/\/+$/, "") || "/";
    const home = path === "/";
    document.title = home ? HOME_TITLE : `${titles[path] ?? "Business Workspace"} | VoiceMunshi`;
    const meta = (name: string, content: string) => {
      let tag = document.head.querySelector<HTMLMetaElement>(`meta[name="${name}"]`);
      if (!tag) { tag = document.createElement("meta"); tag.name = name; document.head.appendChild(tag); }
      tag.content = content;
    };
    meta("description", home ? HOME_DESCRIPTION : "Sign in to your VoiceMunshi business workspace for billing, stock, customer khata and Munshi AI.");
    meta("robots", home ? "index, follow, max-image-preview:large" : "noindex, follow");
    let canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonical) { canonical = document.createElement("link"); canonical.rel = "canonical"; document.head.appendChild(canonical); }
    canonical.href = home ? `${SITE_URL}/` : `${SITE_URL}${path}`;
    let schema = document.getElementById("vm-structured-data");
    if (home) {
      if (!schema) { schema = document.createElement("script"); schema.id = "vm-structured-data"; schema.setAttribute("type", "application/ld+json"); document.head.appendChild(schema); }
      schema.textContent = JSON.stringify(HOME_STRUCTURED_DATA);
    } else schema?.remove();
  }, [pathname]);
  return null;
}
