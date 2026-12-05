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
