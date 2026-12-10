import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { build } from "vite";
import react from "@vitejs/plugin-react";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const temporary = path.join(root, "node_modules/.cache/voicemunshi-seo");
await build({
  root, configFile: false, plugins: [react()], logLevel: "warn",
  build: { ssr: path.join(root, "src/entry-landing.tsx"), outDir: temporary, emptyOutDir: true, rollupOptions: { output: { entryFileNames: "landing.mjs" } } },
});
const { renderLandingPage, renderLegalPage, renderSeoHead, renderSeoPage, SEO_PAGES, renderSeoSitemap, renderLlmsPageIndex } = await import(pathToFileURL(path.join(temporary, "landing.mjs")).href);
const index = path.join(root, "dist/index.html");
const html = await readFile(index, "utf8");
if (!html.includes('<div id="root"></div>') || !html.includes("<!-- vm:seo-start -->")) throw new Error("Expected Vite HTML shell and SEO metadata");

// Keep the account shell empty and noindex; it is served only by account routes.
const appShell = html.replace(/<!-- vm:seo-start -->[\s\S]*?<!-- vm:seo-end -->/, renderSeoHead(false));
await writeFile(path.join(root, "dist/app-shell.html"), appShell);
const markup = renderLandingPage();
if (!markup.includes('id="faq"') || !markup.includes('id="features"') || !markup.includes("voice-first")) throw new Error("Voice-first marketing content was not rendered");
// Public keyword pages: their own head (title, canonical, schema) and full content.
for (const page of SEO_PAGES) {
  const pageMarkup = renderSeoPage(page.path);
  if (!pageMarkup.includes("<h1") || !pageMarkup.includes('id="faq"')) throw new Error(`SEO page ${page.path} did not render`);
  const pageHtml = html
    .replace(/<!-- vm:seo-start -->[\s\S]*?<!-- vm:seo-end -->/, renderSeoHead(page.path))
    .replace('<html lang="en">', `<html lang="${page.lang}" class="vm-website">`)
    .replace('<div id="root"></div>', `<div id="root">${pageMarkup}</div>`);
  // Served by the amplify.jsonc route for the clean URL (e.g. /munshi-ai).
  await writeFile(path.join(root, `dist${page.path}.html`), pageHtml);
}
// Privacy Policy and Terms: full text in the HTML (Google's OAuth review reads it without JavaScript).
for (const kind of ["privacy", "terms"]) {
  const legal = renderLegalPage(kind);
  if (!legal.includes("<h1") || legal.length < 5000) throw new Error(`Legal page /${kind} did not render`);
  if (kind === "privacy" && !legal.includes("Limited Use")) throw new Error("Privacy Policy must state the Google API Limited Use commitment");
  await writeFile(path.join(root, `dist/${kind}.html`), html
    .replace(/<!-- vm:seo-start -->[\s\S]*?<!-- vm:seo-end -->/, renderSeoHead(`/${kind}`))
    .replace('<div id="root"></div>', `<div id="root">${legal}</div>`));
}
console.log(`Pre-rendered ${SEO_PAGES.length} keyword pages: ${SEO_PAGES.map(page => page.path).join(", ")}`);
await writeFile(index, html.replace('<html lang="en">', '<html lang="en" class="vm-website">').replace('<div id="root"></div>', `<div id="root">${markup}</div>`));
console.log(`Pre-rendered public landing page (${Math.round(Buffer.byteLength(markup) / 1024)} KB); account shell remains noindex.`);
await writeFile(path.join(root, "dist/sitemap.xml"), renderSeoSitemap());
const llms = await readFile(path.join(root, "public/llms.txt"), "utf8");
if (!llms.includes("## Pages")) throw new Error("LLM summary must include a public page index");
await writeFile(path.join(root, "dist/llms.txt"), llms.replace(/^## Pages[\s\S]*$/m, renderLlmsPageIndex()));
console.log(`Generated sitemap and reader page index from ${SEO_PAGES.length + 1} canonical public pages.`);
