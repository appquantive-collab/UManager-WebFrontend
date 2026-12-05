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
const { renderLandingPage, renderSeoHead } = await import(pathToFileURL(path.join(temporary, "landing.mjs")).href);
const index = path.join(root, "dist/index.html");
const html = await readFile(index, "utf8");
if (!html.includes('<div id="root"></div>') || !html.includes("<!-- vm:seo-start -->")) throw new Error("Expected Vite HTML shell and SEO metadata");

// Keep the account shell empty and noindex; it is served only by account routes.
const appShell = html.replace(/<!-- vm:seo-start -->[\s\S]*?<!-- vm:seo-end -->/, renderSeoHead(false));
await writeFile(path.join(root, "dist/app-shell.html"), appShell);
const markup = renderLandingPage();
if (!markup.includes('id="faq"') || !markup.includes('id="features"') || !markup.includes("voice-first")) throw new Error("Voice-first marketing content was not rendered");
await writeFile(index, html.replace('<html lang="en">', '<html lang="en" class="vm-website">').replace('<div id="root"></div>', `<div id="root">${markup}</div>`));
console.log(`Pre-rendered public landing page (${Math.round(Buffer.byteLength(markup) / 1024)} KB); account shell remains noindex.`);
