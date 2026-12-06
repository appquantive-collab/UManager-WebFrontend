# Landing-page SEO and sharing

Updated 5 December 2026. Canonical website: https://voicemunshi.com/.

## Keyword choices

The primary positioning is **India's voice-first AI business assistant** and
**voice-first AI Munshi**. Supporting topics are voice billing, GST billing
software, inventory, digital khata, purchases and payments by voice, and Hindi,
Hinglish and English business commands. The title, H1, introduction, feature
headings, FAQs, structured data, sharing metadata and web-app manifest use this
positioning consistently. GST billing remains an important capability within
the broader voice-first business workflow.

The owner supplied a website launch date of 2 December 2026, recorded as
`WebSite.datePublished`. A launch date does not establish priority over other
products, so the published copy uses "India's voice-first AI Munshi" rather
than a first-to-market claim. Descriptions name the supported business tasks;
they do not claim that authentication, every setting, or every file operation
works entirely by voice.

Voice task and confirmation wording follows the existing AI workflow types and
spoken yes/haan confirmations in the backend. The visible FAQ and its schema
explain prepared actions, review, confirmation and voice corrections together.

Current first-party category research:

- [myBillBook GST billing](https://mybillbook.in/s/features/gst-billing-and-invoicing/)
- [myBillBook inventory management](https://mybillbook.in/s/inventory-management-app/)
- [Vyapar grocery/kirana billing](https://x.vyaparapp.in/free/billing-software-for-retail-shop/grocery-store)

These sources show current category terminology, not verified search volumes
or the ranking of one keyword against another. Google Trends' public India
comparison returned HTTP 429 during research. No volume, difficulty score, or
"fastest growing" claim is invented. Search Console query data should guide
later adjustments after the page is crawled.

## Crawlable content and metadata

`src/lib/site-seo.ts` is the source for titles, descriptions, Open Graph tags,
schema and FAQ copy. Vite emits the tags into the initial document. The build
also runs `scripts/prerender-landing.mjs`, which renders the real React landing
page as static HTML without calling the backend or reading customer records.
The browser application takes over using its existing client renderer.

This follows [Google's JavaScript SEO guidance](https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics).
The structured data describes the organization, website, software and visible
questions. It includes no fabricated reviews, ratings, prices or government
filing integration. FAQ markup is kept in sync with the visible answers;
[Google restricts FAQ rich results](https://developers.google.com/search/blog/2023/08/howto-faq-changes),
so their appearance is not promised.

`robots.txt` points to the sitemap and blocks the private app/admin areas.
`sitemap.xml` lists only the canonical marketing URL. Update its lastmod when
the landing content changes. Submit https://voicemunshi.com/sitemap.xml in the
owner's Google Search Console property; submission and account verification
have not been performed by this source change.

The `amplify.jsonc` account-route rewrites serve `app-shell.html`, which is
empty and noindex in the raw response. They preserve direct login and app
links while keeping marketing HTML out of account pages. `SiteMetadata`
updates the title, canonical and robots tag during client navigation.

## WhatsApp and social previews

The preview image is
`public/social/voicemunshi-voice-first-v2.jpg` (1200 × 630, about 67 KB).
Its editable layout is `branding/social-preview.html`. It uses the existing
mascot, reference typography and website colors.

The HTML includes absolute HTTPS image URLs, image type, dimensions and alt
text, plus title/description and a large Twitter card. No JavaScript or login
is needed to fetch the metadata or image. This follows
[Meta's sharing metadata guidance](https://developers.facebook.com/docs/sharing/webmasters/).
Use a new versioned image filename when replacing the artwork, because social
services cache images by URL. Old messages and previously cached link previews
may retain the old preview until the service fetches the page again.

Validation includes JavaScript-disabled HTML, matching FAQ/schema, noindex
account HTML, responsive interaction, and HTTP responses for WhatsApp and Meta
crawler user agents. Actual WhatsApp client rendering and third-party cache
refresh timing are outside the website's control.

## Keyword pages and AI search (added 5 December 2026)

Target queries: voice billing app, awaz se hisaab, suno munshi ji, bolo munshi
ji, munshi app, new munshi app, AI munshi app, Munshi AI. Each has a dedicated,
pre-rendered page with its own title, description, canonical, H1, FAQ and
`WebPage` + `BreadcrumbList` + `FAQPage` schema:

| Path | Main queries |
| --- | --- |
| `/voice-billing-app` | voice billing app, bolkar bill, GST bill by voice |
| `/awaz-se-hisaab` | awaz se hisaab, hisaab-kitab app (Hinglish copy, `hi-Latn`) |
| `/munshi-ai` | Munshi AI, AI munshi app, munshi app, new munshi app |
| `/suno-munshi-ji` | suno munshi ji, voice commands list |
| `/bolo-munshi-ji` | bolo munshi ji, ask business questions by voice |

All page copy lives in `src/lib/seo-pages.ts`; `site-seo.ts#getPageMeta`
derives the server head and the client `SiteMetadata` from it. Voice examples
are limited to real `STEP_TYPES` in `backend/src/modules/ai-chat/workflow.ts`
and question examples to facts in `business-context.ts`. There is no wake word,
so the pages say "tap the mic" rather than implying hands-free activation.

The build writes `dist/<slug>.html`; `amplify.jsonc` (and the classic
`amplify-rewrites.json` / `vercel.json`) map each clean URL to that file.
When adding a page: add it to `SEO_PAGES`, the three hosting files, the
sitemap and `public/llms.txt`.

Home title/description now include "AI Munshi App", "Munshi AI" and "awaz se
hisaab"; schema adds `alternateName` values. `robots.txt` explicitly allows
AI search crawlers (OpenAI, Anthropic, Perplexity, Google-Extended, Apple,
Bing, DuckDuckGo, Meta) on public pages. `public/llms.txt` summarises the
product for LLM crawlers; its plan prices come from `FALLBACK_PRICES` and
must be updated if live prices change.

Owner actions outside the code: submit the sitemap in Google Search Console
and Bing Webmaster Tools (Bing feeds ChatGPT search and Copilot), request
indexing for the five URLs, create a Google Business Profile, and publish
genuine mentions on YouTube (tutorial videos titled with these phrases),
Instagram/Facebook pages, and Play Store/listing sites that link back.
