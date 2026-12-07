import { SEO_PAGES } from "./seo-pages.ts";
import { HOME_UPDATED, SITE_URL } from "./site-seo.ts";

/** Use editorial content dates, never the build time, for sitemap lastmod. */
export function renderSeoSitemap(): string {
  const entries = [{ path: "/", updated: HOME_UPDATED }, ...SEO_PAGES];
  const paths = new Set<string>();
  const urls = entries.map(page => {
    if (!/^\/(?:[a-z0-9]+(?:-[a-z0-9]+)*)?$/.test(page.path) || paths.has(page.path)) throw new Error(`Invalid or duplicate sitemap path: ${page.path}`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(page.updated) || new Date(page.updated).toISOString().slice(0, 10) !== page.updated) throw new Error(`Invalid content date: ${page.path}`);
    paths.add(page.path);
    return `  <url><loc>${SITE_URL}${page.path}</loc><lastmod>${page.updated}</lastmod></url>`;
  });
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("\n")}\n</urlset>\n`;
}

/** Keep the optional reader summary linked to the same real pages as the site. */
export function renderLlmsPageIndex(): string {
  return ["## Pages", "", `- [VoiceMunshi home](${SITE_URL}/): features, demo, pricing and FAQ`, ...SEO_PAGES.map(page => `- [${page.label}](${SITE_URL}${page.path}): ${page.description}`)].join("\n") + "\n";
}
