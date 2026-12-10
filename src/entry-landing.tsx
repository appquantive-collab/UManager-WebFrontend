import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { LandingPage } from "./pages/landing/LandingPage";
import { SeoPage } from "./pages/seo/SeoPage";
import { LegalPage } from "./pages/legal/LegalPage";
import { SEO_PAGES } from "./lib/seo-pages";

export { renderSeoHead } from "./lib/site-seo";
export { SEO_PAGES } from "./lib/seo-pages";
export { renderSeoSitemap, renderLlmsPageIndex } from "./lib/seo-assets";

/** Build-time public marketing HTML; no accounts, sessions, or API calls. */
export function renderLandingPage() {
  const client = new QueryClient({ defaultOptions: { queries: { enabled: false, retry: false } } });
  const markup = renderToStaticMarkup(<QueryClientProvider client={client}><MemoryRouter initialEntries={["/"]}><LandingPage /></MemoryRouter></QueryClientProvider>);
  client.clear();
  return markup;
}

/** Build-time HTML for a public keyword page such as /voice-billing-app. */
export function renderSeoPage(path: string) {
  const page = SEO_PAGES.find(item => item.path === path);
  if (!page) throw new Error(`Unknown SEO page ${path}`);
  const client = new QueryClient({ defaultOptions: { queries: { enabled: false, retry: false } } });
  const markup = renderToStaticMarkup(<QueryClientProvider client={client}><MemoryRouter initialEntries={[path]}><SeoPage page={page} /></MemoryRouter></QueryClientProvider>);
  client.clear();
  return markup;
}

/** Build-time HTML for /privacy and /terms, so reviewers and crawlers read the full text without JavaScript. */
export function renderLegalPage(kind: "privacy" | "terms") {
  return renderToStaticMarkup(<MemoryRouter initialEntries={[`/${kind}`]}><LegalPage kind={kind} /></MemoryRouter>);
}
