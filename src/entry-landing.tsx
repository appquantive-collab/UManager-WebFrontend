import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { LandingPage } from "./pages/landing/LandingPage";

export { renderSeoHead } from "./lib/site-seo";

/** Build-time public marketing HTML; no accounts, sessions, or API calls. */
export function renderLandingPage() {
  const client = new QueryClient({ defaultOptions: { queries: { enabled: false, retry: false } } });
  const markup = renderToStaticMarkup(<QueryClientProvider client={client}><MemoryRouter initialEntries={["/"]}><LandingPage /></MemoryRouter></QueryClientProvider>);
  client.clear();
  return markup;
}
