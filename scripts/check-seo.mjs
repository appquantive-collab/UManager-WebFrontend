import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = file => readFile(path.join(root, file), "utf8");
const origin = "https://voicemunshi.com";
const sitemap = await read("dist/sitemap.xml");
const entries = [...sitemap.matchAll(/<url><loc>([^<]+)<\/loc><lastmod>([^<]+)<\/lastmod><\/url>/g)].map(([, url, updated]) => ({ url, updated }));
assert(sitemap.startsWith('<?xml version="1.0" encoding="UTF-8"?>'));
assert(sitemap.includes('xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"'));
assert(entries.length > 1, "Sitemap must include public content pages");
assert.equal(new Set(entries.map(entry => entry.url)).size, entries.length, "Duplicate canonical URL");
const config = JSON.parse((await read("amplify.jsonc")).replace(/^\s*\/\/.*$/gm, ""));
const llms = await read("dist/llms.txt");
const robots = await read("dist/robots.txt");
assert(robots.includes(`Sitemap: ${origin}/sitemap.xml`));
assert(robots.includes("User-agent: OAI-SearchBot"));
assert(robots.includes("User-agent: PerplexityBot"));
assert(robots.includes("Disallow: /app/"));
const titles = new Set();
const descriptions = new Set();
const decode = value => value.replaceAll("&amp;", "&").replaceAll("&quot;", '"').replaceAll("&#x27;", "'").replaceAll("&#39;", "'").replaceAll("&lt;", "<").replaceAll("&gt;", ">");

for (const { url, updated } of entries) {
  const pagePath = new URL(url).pathname;
  assert(url.startsWith(origin + "/") && !/[?#]/.test(url), `Non-canonical sitemap URL: ${url}`);
  assert(!/^\/(?:app|admin|api|login|register|welcome|c)(?:\/|$)/.test(pagePath), `Account URL in sitemap: ${url}`);
  assert(/^\d{4}-\d{2}-\d{2}$/.test(updated) && !Number.isNaN(Date.parse(updated)), `Invalid lastmod: ${url}`);
  const file = pagePath === "/" ? "index.html" : pagePath.slice(1) + ".html";
  if (pagePath !== "/") assert.equal(config.routes[pagePath]?.to, "/" + file, `Missing static hosting route: ${url}`);
  const html = await read("dist/" + file);
  assert(html.includes(`<link rel="canonical" href="${url}"`), `Wrong canonical: ${url}`);
  assert(/name="robots" content="index, follow/.test(html) && !/name="robots" content="[^"]*noindex/.test(html), `Not indexable: ${url}`);
  assert.equal((html.match(/<h1\b/g) ?? []).length, 1, `Expected one rendered H1: ${url}`);
  const title = html.match(/<title>([^<]+)<\/title>/)?.[1];
  const description = html.match(/name="description" content="([^"]+)"/)?.[1];
  assert(title && !titles.has(title), `Missing or duplicate title: ${url}`);
  assert(description && !descriptions.has(description), `Missing or duplicate description: ${url}`);
  titles.add(title); descriptions.add(description);
  const schema = html.match(/<script id="vm-structured-data" type="application\/ld\+json">([\s\S]*?)<\/script>/)?.[1];
  assert(schema, `Missing static structured data: ${url}`);
  const graph = JSON.parse(schema)["@graph"];
  const webPage = graph.find(node => node["@type"] === "WebPage");
  assert.equal(webPage.url, url);
  assert.equal(webPage.dateModified, updated, `Sitemap and schema dates differ: ${url}`);
  const visible = decode(html.replace(/<script\b[\s\S]*?<\/script>/gi, "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " "));
  assert(visible.length > 2000, `Public content missing from initial HTML: ${url}`);
  for (const question of graph.find(node => node["@type"] === "FAQPage")?.mainEntity ?? []) {
    assert(visible.includes(question.name.replace(/\s+/g, " ")), `Schema question not visible: ${url}: ${question.name}`);
    assert(visible.includes(question.acceptedAnswer.text.replace(/\s+/g, " ")), `Schema answer not visible: ${url}: ${question.name}`);
  }
  assert(llms.includes(`](${url})`), `Reader summary link missing: ${url}`);
}
const home = await read("dist/index.html");
for (const { url } of entries.filter(entry => entry.url !== origin + "/")) assert(home.includes(`href="${new URL(url).pathname}"`), `Page not linked from home: ${url}`);
const shell = await read("dist/app-shell.html");
assert(/name="robots" content="noindex, follow"/.test(shell), "Account shell must remain noindex");
assert(!shell.includes('rel="canonical"'), "Account shell must not inherit the home canonical");
console.log(`SEO checks passed: ${entries.length} public canonical URLs, content dates, hosting routes, static content, visible FAQ schema, internal links and private-page exclusion.`);
