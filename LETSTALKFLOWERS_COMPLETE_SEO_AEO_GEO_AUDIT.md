# Let's Talk Flowers — Complete SEO, AEO, GEO & Digital Presence Audit

**Site:** https://www.letstalkflowers.ca · **Business:** Let's Talk Flowers, 803 Danforth Ave, Toronto, ON M4J 1L2
**Audit date:** December 9, 2026 · **Type:** read-only audit (no code, content, configuration or integration was changed)

---

## Update — December 31, 2026

The home page scored 69/100 on websiteaeogeochecker.com (AEO 58, GEO 65, content 73; AI crawlers and technical SEO 100). Fixed in the code, live after the next deployment:

| Finding | Fix |
|---|---|
| Opening paragraph of 24 words | 62 words with address, same-day cut-off and number of delivery areas (`HOME_SUMMARY` in `src/seo/core.js`) |
| No facts, research or external sources | Four questions added to the home page FAQ (flower care, lilies and cats, flowers and mood, flowers grown in Ontario). Each names its source in the text; source links are left out by choice, so the "External Source Citations" check stays open |
| 624 words, 19-word sentences | About 1,060 words, about 15-word sentences |
| No HowTo data | HowTo for ordering and for flower care, the same steps as on the page |
| No images in the served HTML | The eight occasion cards with described photos (`src/data/homeOccasions.js`) |
| No `llms-full.txt`, no `.well-known/ai.txt` | `server/llmsFull.js` (written at build time) and `public/.well-known/ai.txt` (same rules as `robots.txt`) |

The figures in the FAQ were read on their source pages on December 31, 2026. Check them once a year: Statistics Canada publishes new greenhouse figures each April.

## Update — December 30, 2026

The report below is from December 9, 2026. The work it calls "local" has since been deployed: all 108 pages in the live sitemap were checked on December 30, and each has its own title, description and canonical URL, valid structured data and the right status code. The items below are what was still missing.

**Fixed in the code on December 30 (live after the next deployment)**

| Gap | Fix |
|---|---|
| Page text was only in `<noscript>`, which many crawlers and SEO tools skip | It is ordinary HTML on every indexable page, replaced when the app starts (`renderFallbackHtml()` in `src/seo/core.js`) |
| Contact, delivery, about, events and flower gallery pages were served with only a summary | Served with the text they show (`server/pageText.js`, `src/data/pageCopy.js`) |
| `/shop-all` had no crawlable links; 17 pages had no crawlable link to them | Shop All and Love & Romance list their products; every page links to the header and footer pages; the blog links its older posts |
| The home page title changed to "New Year Flowers in Toronto, Canada" after loading | One title and h1 in every theme (section 17, item 10) |
| Product titles were only a name ("Blossom"); 8 blog titles were too long | Product titles name their occasion; the brand is dropped from titles over 70 characters |
| 29 meta descriptions were cut off | Written, or shortened, to whole sentences where the text allows it |
| Product breadcrumbs pointed to the retired `/valentines` | They point to `/love-and-romance` |
| `llms.txt` linked to four wedding pages that are switched off (404) | Links removed, common questions added |
| Structured data | Added: page type and product list on listings, FAQPage on `/policies/faqs`, brand and condition on products |
| Image previews in search and AI results were limited to Google's default size | `max-image-preview:large` |

**Still open — BigCommerce Admin, Vercel or other accounts**

| Item | Where |
|---|---|
| 56 of 61 products have no description, 60 no meta description, and 89 of 97 photos no alt text (the site fills the gaps from `src/data/productCopy.js` or the product name) | BigCommerce › Products |
| Category URL misspelled: `/weddings/cermony-florals` | BigCommerce › Categories |
| 13 empty categories; store name "Lets Talk Flowers"; store phone empty | BigCommerce |
| `http://letstalkflowers.ca` redirects twice | Vercel › Domains |
| `/policies/faqs` shows only 2 questions | Text to be written and approved |
| Google Analytics is ready but has no ID | `googleAnalyticsId` in `src/config/websiteConfig.js` |

## How to read this report

Every finding is labelled with how it was established:

| Label | Meaning |
|---|---|
| **VERIFIED** | Checked directly during this audit: a live request to the website, a public DNS lookup, a read-only BigCommerce API query, a browser measurement, or the automated test suite. |
| **INFERRED** | A reasonable conclusion from verified evidence, but not directly confirmed (for example, a verification record exists, so the property was *probably* verified). |
| **NOT VERIFIED** | No access or no reliable data was available. Nothing is assumed. |

**Access limitations.** This audit had **no access** to Google Search Console, Google Analytics, Google Tag Manager, Google Business Profile, Google Merchant Center, Bing Webmaster Tools, social media dashboards, or any backlink tool (Ahrefs, Semrush, Moz). Findings about those services rely only on public evidence and are labelled accordingly. Google's public PageSpeed Insights API was over its daily quota on the audit day, so real-user (Chrome UX Report) Core Web Vitals could not be retrieved; performance figures below are lab measurements from a throttled headless browser.

### Two versions of the website exist

This is the single most important fact for reading the rest of the report:

| | **Live production site** (what Google sees today) | **Local, uncommitted code** (on the developer's machine, `main` branch) |
|---|---|---|
| Where | https://www.letstalkflowers.ca, deployed on Vercel from commit `7b0f0ea` | Working copy of the same repository: 22 modified files, 15 new files, **not committed, not pushed, not deployed** |
| SEO state | Basic: one title/description for every URL, no canonical, no structured data, every URL returns 200 | Full technical SEO, structured data, dynamic sitemap, real 404s, blog section |

Much of the SEO, GEO and AEO work **already exists in code but is not live**. Until it is deployed, Google, Bing and AI assistants see none of it.

---

## 1. Executive summary

**Overall assessment:** Let's Talk Flowers has a modern, secure storefront and a strong technical SEO foundation *in code*. Its **live** search presence, however, is weak, and almost every off-site channel (Google Business Profile, reviews, analytics, Merchant Center) is either unconfigured or unverifiable.

**Top findings**

1. **Critical: the SEO work is not deployed.** The live site serves the same title and description on every URL, has no canonical tags and no structured data, returns `200 OK` for pages that don't exist ("soft 404s"), and its sitemap lists only 22 URLs on the wrong host (`letstalkflowers.ca` instead of `www.letstalkflowers.ca`). The local code fixes all of this (98-URL sitemap, per-page metadata, JSON-LD, real 404s, blog) and passes 76/76 automated tests. **VERIFIED**
2. **Critical: no analytics or conversion tracking of any kind.** No Google Analytics 4, Google Tag Manager, Meta pixel or other tracking exists in the code or on the live site. The business currently cannot measure traffic, organic search performance, or sales from search. **VERIFIED**
3. **High: Google Search Console appears to be set up (domain verification record in DNS),** but no performance or indexing data could be checked. **INFERRED / NOT VERIFIED**
4. **High: Google Business Profile status is unknown.** No public evidence of a Google Maps listing, rating or reviews was found, and the website does not link to a specific Google Business Profile. Yelp shows the shop as new and unrated. **NOT VERIFIED**
5. **High: mobile performance is poor.** Lab measurement of the live homepage on a throttled mobile profile: Largest Contentful Paint ~21 s and Cumulative Layout Shift 0.55 (Google's "good" thresholds are 2.5 s and 0.1). A deliberate 4-second loading screen and ~2 MB of images on the homepage are the main causes. **VERIFIED (lab)**
6. **High: product content is thin.** In BigCommerce, 53 of 60 products have no description, 3 have placeholder text ("Test", "test", "Flowers"), none has an SEO meta description, and only 8 of 96 product images have alt text. **VERIFIED**
7. **Medium: business details (NAP) are inconsistent across the web.** Different postal code on the Greektown directory, different opening hours on Yelp, no phone number in BigCommerce store settings, store name stored as "Lets Talk Flowers" (no apostrophe). An unrelated Australian florist with the same name also appears in search results. **VERIFIED**
8. **Medium: the new blog has good structure but no local relevance.** Seven published posts; none mentions Toronto, the Danforth or the GTA, none contains internal links, and none has an SEO meta description set in BigCommerce. **VERIFIED**
9. **Positive: security is strong.** Valid TLS certificate, HSTS, a strict Content-Security-Policy and a full set of security headers; secrets are kept server-side (secret scan of 328 files: 0 leaks). **VERIFIED**

**Most valuable next steps:** deploy the existing SEO work; install GA4 with ecommerce events; confirm and complete Google Business Profile; resubmit the sitemap in Search Console; fix mobile performance; write product descriptions and alt text.

---

## 2. Overall digital presence assessment

| Area | Rating | Summary |
|---|---|---|
| Technical SEO (live) | 🔴 Weak | Site-wide duplicate metadata, no canonicals, soft 404s, wrong-host sitemap |
| Technical SEO (local code) | 🟢 Strong | Implemented and tested; awaiting deployment |
| Measurement (GA4/GTM/GSC data) | 🔴 Missing | No analytics; Search Console data not accessible |
| Local SEO (Google Business Profile / Maps) | ⚪ Unknown | No public evidence; needs owner check |
| Reviews & reputation | 🔴 Weak | No verified reviews anywhere found (Yelp: new, unrated; BigCommerce: 0 product reviews) |
| E-commerce content | 🟠 Needs work | Prices/stock correct; descriptions, alt text and meta fields mostly empty |
| GEO (AI search readiness) | 🟡 Good in code, not live | Schema, llms.txt, crawler policy, server-rendered summaries all local only |
| AEO (answer readiness) | 🟠 Limited | Small FAQ, no question-led content, no flower-care guide pages |
| Content / blog | 🟡 Started | 7 quality posts; not localized, not interlinked, no meta descriptions |
| Social & brand | 🟠 Partial | Instagram and YouTube exist; Facebook link is a share link; brand-name collision |
| Security & trust | 🟢 Strong | HTTPS, HSTS, CSP, server-side secrets, policies present (no Terms page) |
| Performance | 🔴 Weak on mobile | Lab LCP 8–21 s on key pages under mobile throttling |

---

## 3. Technical SEO audit

### 3.1 Live production site (VERIFIED by direct requests on December 9, 2026)

| Check | Live status | Evidence |
|---|---|---|
| HTTPS & redirects | ✅ Good | All variants end on `https://www.letstalkflowers.ca/` with 308. `http://letstalkflowers.ca/` takes two hops (http→https apex→www). |
| Page titles | ❌ Duplicate | Every URL tested (`/`, `/birthday`, `/product/orchids-and-pearls`, `/about-us`, `/contact-us`, `/flower-gallery`, `/blog`, `/cart`, invalid URLs) serves the same `<title>`. The app changes the title in the browser after JavaScript runs. |
| Meta descriptions | ❌ Duplicate | One description for all URLs. |
| Canonical URLs | ❌ Missing | No `<link rel="canonical">` on any URL. |
| Open Graph / X cards | ⚠️ Site-wide only | Present but identical everywhere; `og:url` and `og:image` use the non-www host (redirects). |
| Structured data (JSON-LD) | ❌ Missing | No JSON-LD on any URL. |
| H1 hierarchy | ❌ Homepage has 9 `h1` | Measured in the rendered live homepage (hero carousel slides). Category, product and gallery pages have 1. |
| Status codes / 404s | ❌ Soft 404s | `/totally-fake-page` and `/product/does-not-exist` return **200**. |
| robots.txt | ⚠️ Outdated | Allows all crawlers; blocks `/cart`, `/account`, `/wishlist`, `/search`, `/api/`; does **not** block `/checkout` or `/order-tracking`; `Sitemap:` line points to the non-www host. |
| XML sitemap | ❌ Incomplete | 22 URLs, all on `https://letstalkflowers.ca/` (non-canonical host), **no product URLs**, no blog URLs. |
| llms.txt | ❌ Not live | `/llms.txt` returns the HTML app (200 text/html). |
| JavaScript rendering | ⚠️ Client-side only | The HTML body is an empty `<div id="root">`. Google renders JavaScript, but most AI crawlers and link previews do not, so they see only the generic head. |
| Image alt attributes (rendered) | ✅ Present | All `<img>` elements on tested pages have an `alt` attribute (5 decorative images on desktop homepage use empty alt). |
| Mobile responsiveness | ✅ Good | Responsive layouts verified in earlier browser checks at 390–1440 px; no horizontal overflow. |
| Duplicate host risk | 🟡 Low | BigCommerce's own storefront (`store-<hash>.mybigcommerce.com`) is publicly reachable (200) with full product and blog pages, but its `robots.txt` has `Disallow: /`, so crawlers should not crawl it. It has no canonical to letstalkflowers.ca. |

### 3.2 Local, uncommitted code (VERIFIED by automated tests and a local production build)

| Feature | Status | Evidence (files) |
|---|---|---|
| Per-URL title, description, canonical (www), OG/X tags served in the first HTML | ✅ Implemented | `server/seoPage.js`, `api/page.js`, `src/seo/core.js`, `vercel.json` rewrites |
| Same tags kept in sync during in-app navigation | ✅ | `src/seo/Seo.jsx` |
| JSON-LD: Florist (LocalBusiness), WebSite, BreadcrumbList, Product/Offer, Blog, BlogPosting | ✅ | `src/seo/core.js`; earlier Schema.org validator run: 0 errors / 0 warnings on 8 page types (before the blog was added) |
| Real HTTP statuses: 404 for missing products/categories/blog posts, 301 for trailing slashes and old BigCommerce URLs | ✅ | Local preview: `/blog/no-such-post` → 404, `/product/no-such` → 404, `/totally-fake-page` → 404, `/blog/x/` → 301 |
| noindex on private pages (cart, checkout, account, wishlist, order tracking, search) | ✅ | `isPrivatePath()` in `src/seo/core.js` |
| Dynamic sitemap from BigCommerce | ✅ | `server/sitemap.js`; local result: **98 URLs**, all www (60 products, 8 blog, 30 pages/categories); empty categories excluded |
| robots.txt (www sitemap, private paths, AI crawlers allowed) | ✅ | `public/robots.txt` |
| Single H1 on homepage and Delivery Areas page | ✅ | `src/pages/HomePage.jsx`, `src/pages/InfoPages.jsx` |
| Page summary for non-JS crawlers: page text in `#root` on the home page, `<noscript>` elsewhere (incl. full article text on blog posts) | ✅ | `renderFallbackHtml()` in `src/seo/core.js` |
| llms.txt | ✅ | `public/llms.txt` |
| Blog (listing + articles) with BlogPosting schema | ✅ | `src/pages/BlogPage.jsx`, `src/pages/BlogPostPage.jsx`, `src/blog/content.js` |
| Automated tests | ✅ 76/76 pass | `tests/seo.test.mjs`, `tests/blog.test.mjs`, `tests/graphqlProxy.test.mjs`, `tests/checkout.test.mjs` |

**Remaining technical issues even after deployment**

- **Homepage title mismatch (Low):** in the Christmas theme, `HomePage.jsx` sets the browser title to "Let's Talk Flowers | Christmas Flowers in Toronto, Canada", while the served HTML and social tags use "Let's Talk Flowers | Fresh Flowers & Bouquets in Toronto, Canada".
- **Pagination SEO (Low):** category and blog "load more" pagination is JavaScript-only; all items are still discoverable through the sitemap, so this is acceptable.
- **Core Web Vitals (High):** see section 16.
- **Broken links:** internal links were crawled in an earlier audit round with no broken internal links found. External: the footer's Facebook link is a share link (`/share/…`) that returns HTTP 400 to non-logged-in clients; the Skip link points to Skip's generic Toronto flower-shops page, not the store's own page.

---

## 4. Google Search Console audit

| Item | Status | Evidence |
|---|---|---|
| Domain property verification | **INFERRED: set up** | Public DNS TXT record on `letstalkflowers.ca`: `google-site-verification=deYsGp…` (token truncated here). This record is what Google asks for to verify a *Domain property*. Whether verification completed cannot be seen publicly. |
| HTML-tag / file verification | Not present | No `google-site-verification` meta tag or verification file on the site. |
| Sitemap submission | **NOT VERIFIED** | No dashboard access. Note: if a sitemap was submitted, it is the live 22-URL non-www sitemap. |
| Indexing status, page indexing report, "Crawled/Discovered – currently not indexed" | **NOT VERIFIED** | No access. Expected issues given the live state: duplicate titles/descriptions, "Duplicate without user-selected canonical", soft 404s. |
| Crawl errors, Core Web Vitals report, mobile usability | **NOT VERIFIED** | No access. |
| Search performance (impressions, clicks, average position, queries) | **NOT VERIFIED** | No access; no exported report provided. |
| Rich results / enhancements | **NOT VERIFIED**; live site has no structured data, so no enhancements are expected today. |
| Bing Webmaster Tools | **Not set up (INFERRED)** | No `msvalidate` meta tag or Bing DNS record found. Bing also powers Microsoft Copilot search and feeds other engines. |

**Actions:** confirm the property in Search Console; after deployment, submit `https://www.letstalkflowers.ca/sitemap.xml`; request indexing for the homepage, `/blog` and top categories; export Performance and Page indexing reports for a baseline. Set up Bing Webmaster Tools (it can import from Search Console).

---

## 5. Google Analytics 4 & Google Tag Manager audit

| Item | Status | Evidence |
|---|---|---|
| GA4 installation / Measurement ID | ❌ **NOT IMPLEMENTED** (VERIFIED) | No `gtag`, `G-…` ID, `googletagmanager.com` or `dataLayer` anywhere in the code or the live HTML. |
| Page view tracking (SPA route changes) | ❌ | — |
| Ecommerce events (`view_item`, `add_to_cart`, `begin_checkout`, `add_shipping_info`, `add_payment_info`, `purchase`) | ❌ | The custom headless checkout (`server/checkout.js`, Moneris) would need explicit `purchase` events. |
| Conversion tracking (orders, quote requests, newsletter sign-ups, phone/WhatsApp clicks) | ❌ | — |
| Traffic acquisition / organic search traffic | ❌ No data possible | — |
| Google Tag Manager | ❌ **NOT IMPLEMENTED** (VERIFIED) | No GTM container in code or live HTML. |
| Other analytics (Meta pixel, Vercel Analytics, Clarity, Plausible) | ❌ None (VERIFIED) | — |
| BigCommerce built-in analytics | **NOT VERIFIED** | The headless storefront bypasses BigCommerce's storefront pages, so BigCommerce's own traffic analytics likely don't see storefront visits (INFERRED). Order data still exists in BigCommerce. |

**Important implementation note:** the site's Content-Security-Policy (`vercel.json`) allows scripts only from the site itself (`script-src 'self'`) and network calls only to listed hosts. Adding GA4 or GTM **requires updating the CSP** (`googletagmanager.com`, `*.google-analytics.com`, `*.analytics.google.com`) or the tags will silently fail. A cookie/consent notice should also be considered (Canada's privacy law, PIPEDA, requires meaningful consent for tracking).

---

## 6. Google Business Profile audit

**Overall: NOT VERIFIED.** No dashboard access, and public web search did not return a Google Maps listing, rating or reviews for "Let's Talk Flowers" at 803 Danforth Ave. This does **not** prove a profile doesn't exist (search snippets rarely include Maps data), so the owner must check directly at business.google.com.

| Item | Completed | Partial | Missing / unknown | Manual action needed |
|---|---|---|---|---|
| Verified profile | | | NOT VERIFIED | Confirm the profile exists and is verified |
| Business name | | | NOT VERIFIED | Use exactly "Let's Talk Flowers" |
| Primary category | | | NOT VERIFIED | "Florist" |
| Secondary categories | | | NOT VERIFIED | e.g. "Flower delivery", "Wedding florist" (only if accurate) |
| Description | | | NOT VERIFIED | 750 characters, Danforth / Greektown, services, delivery areas |
| Address & map pin | | | NOT VERIFIED | Confirm the pin is on 803 Danforth Ave |
| Phone | | | NOT VERIFIED | +1 (437) 247-2958 (as on the website) |
| Website URL | | | NOT VERIFIED | `https://www.letstalkflowers.ca/` (www) |
| Hours / holiday hours | | | NOT VERIFIED | Website: Mon–Sat 9:30–7:00, Sun 10:00–5:00. **Yelp shows different hours** (weekdays 9:00–6:30, Sat 10–5, Sun closed). Decide the correct hours and update everywhere. |
| Products & services | | | NOT VERIFIED | Add bouquet categories, wedding & event florals, sympathy |
| Photos, logo, cover | | | NOT VERIFIED | Storefront, interior, team, arrangements |
| Posts / updates | | | NOT VERIFIED | Seasonal posts (Christmas, Valentine's, Mother's Day) |
| Questions & answers | | | NOT VERIFIED | Monitor and answer |
| Reviews & responses | | | NOT VERIFIED | See section 11 |
| Attributes | | | NOT VERIFIED | e.g. delivery, in-store pickup, wheelchair accessibility (only if true) |
| Social links, order link | | | NOT VERIFIED | Link the website shop and delivery partners |

---

## 7. Google Maps & local SEO audit

| Check | Status | Evidence |
|---|---|---|
| Google Maps listing | **NOT VERIFIED** | See section 6. |
| Website → Maps link | ⚠️ Address search only | `src/pages/ContactPage.jsx` links to `google.com/maps/search/?api=1&query=<address>` rather than a specific business listing (Place ID / share link). |
| LocalBusiness structured data | ✅ in code, ❌ live | `businessJsonLd()` in `src/seo/core.js`: `Florist` with address, phone, email, opening hours, logo, area served (10 GTA cities), Instagram `sameAs`. No `geo` coordinates and no `hasMap` (not required). |
| Local landing pages | ⚠️ Partial | `/delivery-areas` lists 10 delivery areas on one page; no individual area pages (e.g. "Flower delivery Scarborough"). |
| Local keywords on the site | ⚠️ Partial | Toronto / GTA appear in titles and descriptions; the blog has **zero** local references (section 10). |
| NAP consistency | ❌ Inconsistent | **VERIFIED** variations: Greektown business directory postal code M4J 4N5 (site: M4J 1L2); Yelp hours differ from the website; BigCommerce store settings: name "Lets Talk Flowers", address "803 Danforth Ave,Toronto", **phone empty**; Yelp/Skip/Uber Eats use "Lets Talk Flowers" or "Lets Talk Flowers Greektown". |
| Local citations found | ✅ Some | Yelp (yelp.ca/biz/lets-talk-flowers-toronto), MapQuest, Greektown on the Danforth directory, SkipTheDishes, Uber Eats, DoorDash. |
| Missing citations (opportunities) | — | Apple Business Connect (Apple Maps), Bing Places, Yellow Pages Canada (yellowpages.ca), Canada411, BBB, Foursquare, Facebook page with address, local wedding directories (Wedding Wire, The Knot, Weddingbells). |

**Is the business discoverable for local searches?** **NOT VERIFIED.** Without a confirmed Google Business Profile, local "map pack" visibility for searches like "florist near me" or "Danforth florist" cannot be assessed and is likely limited.

---

## 8. GEO audit (Generative Engine Optimization)

### 8.1 AI search readiness

| Signal | Live | Local code | Notes |
|---|---|---|---|
| Server-rendered page facts (title, description, JSON-LD, text summary) | ❌ | ✅ | Most AI crawlers do not run JavaScript; the live site gives them only the generic head and an empty body. |
| Organization / LocalBusiness schema | ❌ | ✅ `Florist` | Consistent name, address, phone, hours, logo. |
| Product schema | ❌ | ✅ `Product` + `Offer` | Price, CAD, availability from BigCommerce; no ratings (none exist). |
| Article schema | ❌ | ✅ `Blog`, `BlogPosting` | Author falls back to the business (no author in BigCommerce). |
| FAQ content | ⚠️ 2 FAQs (live and local) | — | `/policies/faqs` has only two questions. |
| llms.txt | ❌ | ✅ | Advisory only; Google ignores it; some AI tools read it. |
| Entity consistency | ⚠️ | ⚠️ | Name variants ("Lets Talk Flowers", "…Greektown") and an **unrelated Australian florist with the same name** (Facebook @letstalkflowers1) increase the risk of AI systems mixing up businesses. A strong Google Business Profile, consistent citations and `sameAs` links reduce this. |
| Brand mentions on third-party sites | ⚠️ Few | — | Only directory/delivery listings found; no press, blog features or "best florist" lists. |

### 8.2 Crawler access (robots.txt)

| Crawler | Purpose | Live robots.txt | Local robots.txt | Consequence |
|---|---|---|---|---|
| Googlebot | Google Search, AI Overviews, AI Mode | Allowed | Allowed | Needed for all Google visibility. |
| Google-Extended | Gemini model training (not Search) | Not named (allowed) | Not named (allowed) | Blocking it would not affect Search or AI Overviews. Owner decision. |
| Bingbot | Bing, Microsoft Copilot, DuckDuckGo | Allowed | Allowed | Needed for Copilot. |
| OAI-SearchBot | ChatGPT Search results | Allowed | Allowed | Keep allowed for ChatGPT Search visibility. |
| ChatGPT-User | Fetches a page when a ChatGPT user asks | Allowed | Allowed | Keep allowed. |
| GPTBot | OpenAI **model training** | **Blocked** | Allowed (changed 2026-12-30) | Was blocked earlier. Allowed, OpenAI may use the public pages to train future models; ChatGPT Search is not affected either way. |
| PerplexityBot / Perplexity-User | Perplexity answers | Allowed | Allowed | Keep allowed for Perplexity visibility. |
| ClaudeBot, CCBot, Applebot-Extended, Bytespider | Mostly training | Allowed | Allowed | Owner decision; blocking training crawlers has no search-visibility cost. |

### 8.3 Compatibility by platform

| Platform | Readiness | What it depends on |
|---|---|---|
| Google AI Overviews / AI Mode | 🟡 after deploy | Normal Google indexing and ranking; structured data, clear answers, Google Business Profile, reviews. |
| ChatGPT Search | 🟡 after deploy | OAI-SearchBot access (✅), Bing index, server-rendered content (local ✅). |
| Perplexity | 🟡 after deploy | Crawlable server HTML, third-party mentions. |
| Microsoft Copilot | 🔴 | Bing index; **Bing Webmaster Tools not set up**. |

---

## 9. AEO audit (Answer Engine Optimization)

| Check | Status | Evidence |
|---|---|---|
| FAQ section | ⚠️ Minimal | `/policies/faqs`: 2 questions (Christmas pre-orders, greeting cards). |
| Question-based headings | ❌ | 1 question heading across all 7 blog posts ("Why Choose Seasonal Flowers?"); none on shop pages. |
| Direct-answer content | ⚠️ | Delivery page states "order before 2:00 PM for same-day hand delivery" — a good direct answer. Few others. |
| How-to / flower care guides | ⚠️ | One blog post on making flowers last longer; no step-by-step care guide page. |
| Product-related questions (sizes, vase included, substitutions, delivery times, card messages) | ❌ | Not answered on product pages. |
| FAQPage schema eligibility | ⚠️ | Code adds FAQPage only when a page has at least two visible question-and-answer pairs (blog). **Note:** Google no longer shows FAQ rich results for most sites; FAQ content is still valuable for AI answers and users. |
| Voice-search-friendly content | ⚠️ | Short factual answers exist for hours, address and delivery cut-off; little else. |

**Opportunities:** expand the FAQ to 15–25 real customer questions (delivery cut-off, delivery fee, areas, substitutions, sympathy delivery to funeral homes, card messages, care instructions, wedding consultation process, gift cards in-store); add a short "Delivery & care" Q&A block to product pages; publish a flower-care guide with numbered steps.

---

## 10. Backlink & off-page SEO audit

**Backlink counts, referring domains and authority scores: NOT VERIFIED.** No backlink tool or export was available. No numbers are reported or estimated.

| Item | Status | Evidence |
|---|---|---|
| Known inbound references | VERIFIED listings exist (link presence not checked) | Yelp, MapQuest, Greektown on the Danforth directory, SkipTheDishes, Uber Eats, DoorDash, Instagram, YouTube |
| Floral-industry links | NOT VERIFIED | None found in search |
| Toxic / spammy links | NOT VERIFIED | Requires a backlink tool |
| Broken backlinks | NOT VERIFIED | Note: the live site returns 200 for all URLs, so broken inbound links currently land on blank "not found" app pages |
| Unlinked brand mentions | NOT VERIFIED | |
| Competitor opportunities (VERIFIED via search) | — | Competitors appear in **blogTO** "best florists / flower shops by neighbourhood" lists, flowershopnetwork.com, local guides and Yelp "best florists near Danforth" pages. |

**Opportunities:** Greektown on the Danforth BIA (confirm the listing links to the www site and fix the postal code), Danforth/East York community sites, Toronto wedding directories and vendor lists, local event sponsorships, blogTO and Toronto lifestyle features, supplier/grower partner pages (the greenhouse blog post mentions Ontario growers).

---

## 11. Customer reviews & reputation audit

| Platform | Status | Evidence |
|---|---|---|
| Google reviews | **NOT VERIFIED** | No public data found |
| Yelp | ⚠️ Listed, unrated | Search snapshots show "Lets Talk Flowers Greektown" as "New on Yelp", no rating or review count |
| BigCommerce product reviews | ❌ 0 reviews | VERIFIED via the Storefront API (all 60 products) |
| Facebook reviews | NOT VERIFIED | Footer links to a Facebook *share* link, not a page URL |
| Delivery-app ratings (Uber Eats, Skip, DoorDash) | NOT VERIFIED | |
| Review collection strategy | ❌ None found in code | No post-purchase review request, no review widget |
| Nearby competitors (for context) | VERIFIED via search snapshots | Percy Waters Florist (Yelp 4.6, 9 reviews), East of Eliza (Yelp 4.5, 11 reviews) on the Danforth |

**Recommendations (no fake or incentivized reviews):** send a polite post-delivery email asking for an honest Google review (link from Google Business Profile); add a printed QR card in the studio; reply to every review; enable BigCommerce product reviews only if they will be displayed and moderated. Product `aggregateRating` schema should be added **only** when real reviews are visible on the page.

---

## 12. BigCommerce e-commerce SEO audit (VERIFIED via read-only Storefront API, 60 products)

| Item | Status | Detail |
|---|---|---|
| Product titles | ⚠️ | All unique; 11 of 60 are ALL CAPS (e.g. "ORCHIDS AND PEARLS"); no descriptive keywords (e.g. "white orchid arrangement") |
| Product descriptions | ❌ | **53 empty**, 3 placeholders ("Test", "test", "Flowers"), only 4 of 60 have 50+ characters |
| SEO page title (BigCommerce field) | ❌ | 0 of 60 set |
| SEO meta description (BigCommerce field) | ❌ | 0 of 60 set (local code builds a fallback description) |
| Product images | ⚠️ | 96 images; 39 products have only one image |
| Image alt text | ❌ | **8 of 96** images have alt text (local code falls back to the product name) |
| Product URLs | ✅ (local) | `/product/<slug>`; old BigCommerce URLs 301 to them in local code |
| Price & availability | ✅ | All 60 priced in CAD, all available and in stock; values match BigCommerce exactly in the local Product schema |
| Product schema | ✅ local / ❌ live | `Product` + `Offer`, no fabricated ratings |
| Breadcrumbs | ✅ | Visible breadcrumbs + BreadcrumbList schema (local) |
| Canonicals | ✅ local / ❌ live | |
| Sitemap inclusion | ✅ local (60/60) / ❌ live (0) | |
| Duplicate product content | ✅ | No duplicate names or descriptions |
| Categories | ⚠️ | 28 categories; **13 empty** (e.g. `/funerals/baskets/`, `/weddings/arches/`, `/easter/`, `/get-well/`); 14 have descriptions |
| Brand / GTIN / MPN | ⚠️ | All empty (normal for handmade arrangements; Merchant Center needs `identifier_exists = no`) |
| Condition | ⚠️ | Not set (Merchant Center defaults to "new") |
| SKU | ⚠️ | 48 of 60 set |
| BigCommerce store settings | ⚠️ | Store name "Lets Talk Flowers" (no apostrophe); contact phone empty; address "803 Danforth Ave,Toronto" |
| Second storefront | 🟡 | BigCommerce's own Stencil storefront is publicly reachable but blocked by its robots.txt; its meta description claims "fresh flowers online across Canada… Same-day delivery", which is inconsistent with the main site's Toronto/GTA positioning |

---

## 13. Google Merchant Center & free listings audit

| Item | Account status | Website readiness |
|---|---|---|
| Merchant Center account, website claim, verification | **NOT VERIFIED** (no access) | The domain's Search Console verification could be reused to claim the site (INFERRED). |
| Product feed | **NOT VERIFIED** | No feed found in code. BigCommerce offers a Google channel app (NOT VERIFIED whether installed). |
| Approval status / disapprovals | **NOT VERIFIED** | Likely disapproval risks: missing descriptions, placeholder text, missing identifiers flag, image quality. |
| Shipping settings | **NOT VERIFIED** | Delivery fees are calculated at checkout by address; Merchant Center needs a matching shipping configuration (GTA delivery zones). |
| Return policy | ⚠️ Page exists | `/policies/returns-policy` ("Delivery & Return Policy") |
| Tax | **NOT VERIFIED** | Canadian tax is handled in BigCommerce/checkout. |
| Availability & price accuracy | ✅ | Live data from BigCommerce; local Product schema matches the store. |
| Product identifiers | ⚠️ | No GTIN/MPN/brand: set brand "Let's Talk Flowers" and `identifier_exists = no`. |
| Free listings eligibility | ⚠️ | Possible after the feed is approved; perishable/local delivery products may suit **local inventory** or "Shops near you" formats more than nationwide Shopping. |

---

## 14. Blog & content audit (VERIFIED via BigCommerce Storefront API)

| Post (URL) | Words | Meta description | Featured image | Alt text | Local mentions | In-body links |
|---|---|---|---|---|---|---|
| `/blog/seasonal-blooms-discovering` | 506 | none | ✅ | = title | 0 | 0 |
| `/blog/the-art-of-wedding-florals` | 568 | none | ✅ | = title | 0 | 0 |
| `/blog/the-art-of-the-everyday` | 725 | none | ✅ | = title | 0 | 0 |
| `/blog/a-thoughtful-guide-to-floral-symbolism` | 588 | none | ✅ | = title | 0 | 0 |
| `/blog/dawn-at-the-greenhouses` | 612 | none | ✅ | = title | Ontario ×4 | 0 |
| `/blog/sculptural-stems-living-with-flowers-in-modern-interiors` | 673 | none | ✅ | = title | 0 | 0 |
| `/blog/botanical-architecture` | 525 | none | ✅ | = title | 0 | 0 |

- **Live status:** the blog is **not deployed**. Live `/blog` URLs return the generic page with status 200.
- **Local status:** listing and article pages, BlogPosting + Breadcrumb schema, sitemap inclusion, server-rendered article text, related posts and topic links to shop pages are implemented and tested.
- **Content quality:** well written, readable, sensible H2 structure. All seven were published the same day (November 29, 2026), have no author and no tags.
- **Keyword targeting:** none of the posts targets a local search intent ("flower delivery Toronto", "Danforth florist") or a high-intent question ("how long do roses last").
- **Titles:** "BOTANICAL ARCHITECTURE" (ALL CAPS) is weak for search; its body heading "The Architecture of the Spiral Hand-Tied Bouquet" is far more descriptive.
- **Slugs:** "seasonal-blooms-discovering" and "the-art-of-the-everyday" are truncated; acceptable, but future slugs should be descriptive.

**Missing content categories and topic ideas** (validate with Search Console data once available; no search volumes are claimed here):
- How-to & care: "How to make a bouquet last longer: a step-by-step guide", "How to care for orchids at home", "Rose care after delivery".
- Occasion guides: "What flowers to send for sympathy in Toronto (and funeral-home etiquette)", "Birthday flowers by month", "Anniversary flowers by year".
- Local: "Same-day flower delivery in Toronto: how it works and cut-off times", "Flowers for Greek Orthodox Easter on the Danforth", "Diwali and Eid flower traditions in the GTA".
- Weddings: "Hindu wedding mandap florals: planning guide", "Nikah stage flowers", "Wedding flower timeline and budget in Toronto".
- Seasonal: Valentine's Day, Mother's Day, Christmas centrepieces (publish 4–6 weeks ahead).

---

## 15. Social media & brand audit

| Channel | Status | Evidence |
|---|---|---|
| Instagram `@letstalkflowers.ca` | ✅ Exists (VERIFIED URL resolves) | Content and follower data require login: NOT VERIFIED. Listed in schema `sameAs`. |
| Facebook | ⚠️ | Footer links to `facebook.com/share/1FHuS9HZoh/` (a share link, HTTP 400 for logged-out clients). The canonical page URL is unknown; an unrelated Australian "Let's Talk Flowers" Facebook page appears in search results. |
| TikTok `@letstalkflower` | NOT VERIFIED | Could not be checked from the audit network (region redirect). Note the handle differs from Instagram. |
| YouTube `@LTFCanada` | ✅ Exists | Title "Lets Talk Flowers Canada". Not in schema `sameAs`. |
| Social sharing metadata | ⚠️ live / ✅ local | Live: same preview for every page, non-www URLs. Local: per-page title, description and image. |
| Logo consistency | ✅ | Same logo in header, footer, favicon set and schema |

**Opportunities:** replace the Facebook share link with the page's permanent URL and add it, YouTube and TikTok to `sameAs`; unify handles where possible; link to the website and Google Business Profile from every profile bio.

---

## 16. Security, performance & trust audit

### 16.1 Security (VERIFIED)

| Item | Status | Evidence |
|---|---|---|
| HTTPS / TLS | ✅ | Let's Encrypt certificate for `www.letstalkflowers.ca`, valid Dec 3, 2026 – Mar 3, 2027 (auto-renewed by Vercel) |
| Security headers | ✅ | HSTS (2 years, includeSubDomains), CSP, X-Frame-Options DENY, X-Content-Type-Options, Referrer-Policy, Permissions-Policy, COOP |
| CSP hygiene | 🟡 | Lists `checkout.letstalkflowers.ca`, which does not exist in DNS (harmless, stale); will need updating for analytics |
| Credential exposure | ✅ | BigCommerce and Moneris secrets are server-side only; secret scan of 328 files (source, build output, tests): **0 leaks** |
| GraphQL proxy | ✅ | Operation allowlist, rate limiting, no introspection (`server/graphqlProxy.js`) |
| Email authentication | 🟡 | SPF present; DMARC `p=none` (monitoring only). Consider `p=quarantine` once reports are clean. |
| DNS | ℹ️ | DNS hosted by BigCommerce; `www` on Vercel |

### 16.2 Performance (VERIFIED lab measurement, live site)

Measured with headless Microsoft Edge using the browser's own Web Vitals APIs, cache disabled. Mobile profile: simulated slow 4G (150 ms latency, 1.6 Mbps) and 4× CPU slowdown, similar to Lighthouse's mobile settings but **not identical**; treat as indicative. Real-user field data (CrUX) was **NOT VERIFIED** (PageSpeed API quota exhausted).

| Page | Profile | FCP | LCP | CLS | Transfer | Images |
|---|---|---|---|---|---|---|
| Homepage | mobile | 4.7 s | **21.5 s** | **0.55** | 2.5 MB | 2.0 MB |
| /birthday | mobile | 3.9 s | **10.9 s** | 0.34 | 1.6 MB | 1.3 MB |
| /product/orchids-and-pearls | mobile | 3.7 s | 3.7 s | 0.41 | 0.7 MB | 0.4 MB |
| /flower-gallery | mobile | 3.3 s | 8.6 s | 0.34 | 0.9 MB | 0.6 MB |
| Homepage | desktop | 1.4 s | 3.1 s | 0.37 | 4.1 MB | 3.6 MB |
| /birthday | desktop | 1.2 s | 2.9 s | 0.15 | 1.6 MB | 1.3 MB |

**Main causes (VERIFIED in code):** a forced 4-second loading screen on first visit (`MIN_LOADER_MS = 4000` in `src/App.jsx`); large homepage images (≈2–3.6 MB); layout shifts from content appearing after the loader and carousels. JavaScript size is moderate (≈130–175 KB compressed).

### 16.3 Trust & policies

| Item | Status |
|---|---|
| Privacy policy | ✅ `/policies/privacy-policy` |
| Returns / refund policy | ✅ `/policies/returns-policy` |
| Delivery (shipping) information | ✅ `/policies/delivery-information`, `/delivery-areas` |
| FAQs | ⚠️ 2 questions |
| Terms & conditions | ❌ No page |
| Contact info consistency on site | ✅ Same address, phone, email and hours across header, footer, contact page and schema |
| Accessibility | ✅ Basics in place (alt attributes, skip link, labelled navigation, single h1 in local code); a full WCAG audit was not performed |

---

## 17. Complete implementation status table

Status labels: **COMPLETED** (implemented and verified) · **PARTIALLY COMPLETED** · **NOT IMPLEMENTED** · **NOT CONFIGURED EXTERNALLY** · **NOT VERIFIED** · **NEEDS IMPROVEMENT**. "Local" = implemented in uncommitted code, not live.

| # | Category | Feature | Status | Evidence / location | Done | Missing | Next action | Priority |
|---|---|---|---|---|---|---|---|---|
| 1 | Deployment | SEO work live in production | NOT IMPLEMENTED | Live HTML vs local working copy | Code complete, 76/76 tests | Commit + deploy | Review, commit, deploy to Vercel | Critical |
| 2 | Tech SEO | Unique titles & descriptions | PARTIALLY COMPLETED (local) | `src/seo/core.js`, `server/seoPage.js` | Per-URL tags | Live deployment | Deploy | Critical |
| 3 | Tech SEO | Canonical URLs (www) | PARTIALLY COMPLETED (local) | `headTags()` | Implemented | Live | Deploy | Critical |
| 4 | Tech SEO | Real 404 / 301 statuses | PARTIALLY COMPLETED (local) | `resolvePage()` | Implemented | Live | Deploy | Critical |
| 5 | Tech SEO | XML sitemap (all products, blog, www) | PARTIALLY COMPLETED (local) | `server/sitemap.js` (98 URLs) | Dynamic | Live (22 non-www URLs) | Deploy, resubmit in GSC | Critical |
| 6 | Tech SEO | robots.txt | PARTIALLY COMPLETED (local) | `public/robots.txt` | www sitemap, private paths, GPTBot | Live | Deploy | High |
| 7 | Tech SEO | Single H1 per page | PARTIALLY COMPLETED (local) | `HomePage.jsx`, `InfoPages.jsx` | Fixed | Live has 9 on homepage | Deploy | High |
| 8 | Tech SEO | Open Graph / X cards per page | PARTIALLY COMPLETED (local) | `headTags()` | Implemented | Live | Deploy | Medium |
| 9 | Tech SEO | Server-rendered content for non-JS crawlers | PARTIALLY COMPLETED (local) | `renderFallbackHtml()` | `<noscript>` summaries | Live | Deploy | High |
| 10 | Tech SEO | Homepage title consistency | NEEDS IMPROVEMENT | `HomePage.jsx` line ~467 | — | Christmas title differs from served title | Align with `homeMeta()` | Low |
| 11 | Tech SEO | http→https apex double redirect | NEEDS IMPROVEMENT | live 308 chain | — | One-hop redirect | Vercel domain settings | Low |
| 12 | Structured data | Florist / LocalBusiness | PARTIALLY COMPLETED (local) | `businessJsonLd()` | Validated (0 errors) | Live | Deploy; add `sameAs` for YouTube/Facebook | High |
| 13 | Structured data | Product / Offer | PARTIALLY COMPLETED (local) | `productJsonLd()` | Validated | Live; Rich Results Test | Deploy, test | High |
| 14 | Structured data | Blog / BlogPosting | PARTIALLY COMPLETED (local) | `blogPostingJsonLd()` | Unit-tested | Live; Rich Results Test | Deploy, test | Medium |
| 15 | Structured data | FAQPage | NOT IMPLEMENTED (by design) | `faqJsonLd()` (conditional) | Auto when eligible | Eligible content | Write FAQ content | Low |
| 16 | Performance | Mobile Core Web Vitals | NEEDS IMPROVEMENT | Lab: LCP 21.5 s home | — | Faster LCP, lower CLS | Remove/shorten 4 s loader, compress images, reserve space | High |
| 17 | Performance | Real-user CWV data | NOT VERIFIED | PageSpeed quota | — | CrUX / GSC data | Check PSI & GSC CWV report | Medium |
| 18 | Google | Search Console property | NOT VERIFIED (INFERRED set up) | DNS TXT `google-site-verification` | Token in DNS | Confirmation, data | Owner checks GSC | Critical |
| 19 | Google | Sitemap submitted (correct one) | NOT VERIFIED | — | — | Submission of www sitemap | Submit after deploy | High |
| 20 | Google | Bing Webmaster Tools | NOT CONFIGURED EXTERNALLY | No `msvalidate` | — | Account, sitemap | Import from GSC | Medium |
| 21 | Analytics | GA4 + page views | NOT IMPLEMENTED | No tags in code/live | — | Everything | Create property, add tag, update CSP | Critical |
| 22 | Analytics | Ecommerce & conversion events | NOT IMPLEMENTED | — | — | view_item → purchase, quote, newsletter | Implement events in app & checkout | High |
| 23 | Analytics | Google Tag Manager | NOT IMPLEMENTED | — | — | Container | Optional; GA4 directly is enough | Low |
| 24 | Analytics | Consent / cookie notice | NOT IMPLEMENTED | — | — | PIPEDA-compliant consent | Add with analytics | Medium |
| 25 | Local | Google Business Profile | NOT VERIFIED | No public evidence | — | Confirmation, completeness | Owner checks/claims | Critical |
| 26 | Local | NAP consistency | NEEDS IMPROVEMENT | Yelp hours, directory postal code, BigCommerce settings | Website consistent | Third-party fixes | Correct listings & BC settings | High |
| 27 | Local | Website → Google listing link | NEEDS IMPROVEMENT | `ContactPage.jsx` address search | Address link | Place link | Use GBP share link | Low |
| 28 | Local | Citations (Apple, Bing Places, YP, Canada411) | NOT CONFIGURED EXTERNALLY | Not found | Yelp, MapQuest, delivery apps | Others | Create listings | Medium |
| 29 | Local | Area landing pages | PARTIALLY COMPLETED | `/delivery-areas` | One page | Per-area content | Add only with genuine content | Low |
| 30 | GEO | llms.txt | PARTIALLY COMPLETED (local) | `public/llms.txt` | Written | Live | Deploy | Low |
| 31 | GEO | AI crawler policy | COMPLETED (local) | robots.txt | Search and AI bots allowed (GPTBot since 2026-12-30) | Live | Deploy | Medium |
| 32 | GEO | Entity disambiguation | NEEDS IMPROVEMENT | Name variants, AU namesake | Schema | Consistent name everywhere | Fix listings, `sameAs` | Medium |
| 33 | AEO | FAQ content | NEEDS IMPROVEMENT | `/policies/faqs` (2 Q&As) | 2 answers | 15–25 real questions | Write FAQ | High |
| 34 | AEO | Care guides / how-to | NOT IMPLEMENTED | — | 1 related blog post | Step-by-step guides | Publish guides | Medium |
| 35 | Catalog | Product descriptions | NOT IMPLEMENTED | 53/60 empty, 3 placeholders | — | Unique descriptions | Write in BigCommerce | High |
| 36 | Catalog | Product meta descriptions | NOT IMPLEMENTED | 0/60 | Code fallback | BigCommerce SEO fields | Fill for top sellers | Medium |
| 37 | Catalog | Image alt text | NEEDS IMPROVEMENT | 8/96 | Name fallback | Descriptive alt | Add in BigCommerce | Medium |
| 38 | Catalog | Empty categories | NEEDS IMPROVEMENT | 13 of 28 | Excluded from sitemap | Products or hide | Fill or hide in BigCommerce | Low |
| 39 | Catalog | Store settings (name, phone) | NEEDS IMPROVEMENT | Storefront API settings | — | Apostrophe, phone | Update BigCommerce settings | Low |
| 40 | Merchant | Merchant Center account & feed | NOT VERIFIED | — | — | Account, feed, shipping | Set up via BigCommerce Google channel | Medium |
| 41 | Merchant | Identifiers & condition | NEEDS IMPROVEMENT | GTIN/MPN/brand empty | — | Brand, identifier_exists=no | Configure in feed | Medium |
| 42 | Reviews | Google reviews | NOT VERIFIED | — | — | Reviews, responses | Review request process | High |
| 43 | Reviews | On-site product reviews | NOT IMPLEMENTED | 0 reviews | — | Collection & display | Optional | Low |
| 44 | Backlinks | Backlink profile | NOT VERIFIED | No tool access | — | Data | Run Ahrefs/Semrush or GSC Links report | Medium |
| 45 | Backlinks | Local link building | NOT IMPLEMENTED | — | Directory listings | BIA, press, wedding directories | Outreach | Medium |
| 46 | Content | Blog | PARTIALLY COMPLETED (local) | `BlogPage.jsx`, `BlogPostPage.jsx` | 7 posts integrated | Live; meta descriptions; local content; links | Deploy; improve posts | High |
| 47 | Social | Facebook page URL | NEEDS IMPROVEMENT | `SiteFooter.jsx` share link | — | Permanent page URL | Replace link | Low |
| 48 | Social | `sameAs` completeness | NEEDS IMPROVEMENT | `SAME_AS` in `core.js` | Instagram | YouTube, Facebook, TikTok | Add verified profile URLs | Low |
| 49 | Security | HTTPS & headers | COMPLETED | Live headers, TLS cert | All in place | — | Maintain | — |
| 50 | Security | Secret handling | COMPLETED | Secret scan 0 leaks | Server-side tokens | — | Maintain | — |
| 51 | Security | DMARC enforcement | NEEDS IMPROVEMENT | `p=none` | Monitoring | Enforcement | Move to quarantine | Low |
| 52 | Trust | Terms & conditions page | NOT IMPLEMENTED | `src/data/policies.js` | Other policies | Terms page | Add (legal review) | Medium |

---

## 18. Missing tasks (consolidated)

**Code changes (developer)**
1. Commit and deploy the existing local SEO/GEO/AEO and blog work.
2. Install GA4 (or GTM) with SPA page views and ecommerce events; update the CSP; add a consent notice.
3. Reduce mobile LCP/CLS: remove or shorten the forced 4-second loader, compress and resize homepage images, reserve image space, lazy-load below-the-fold carousels.
4. Align the Christmas-theme homepage title with the served title.
5. Add YouTube/Facebook/TikTok profile URLs to schema `sameAs` once confirmed; replace the Facebook share link with the page URL; point the Skip link to the store's own page.
6. Add a Terms & Conditions page (content from the owner/legal); expand the FAQ page.
7. Optionally add a Google Business Profile link on the Contact page.

**External dashboard / content actions (owner or marketing)**
1. Confirm Google Search Console access; submit the www sitemap after deployment; review indexing reports.
2. Confirm, claim or create the Google Business Profile and complete every field.
3. Fix NAP inconsistencies: Yelp hours, Greektown directory postal code, BigCommerce store name and phone.
4. Create Bing Webmaster Tools, Bing Places and Apple Business Connect listings.
5. Write product descriptions, alt text and SEO fields in BigCommerce; remove placeholder text; fill or hide empty categories.
6. Set up Google Merchant Center via the BigCommerce Google channel (brand, identifier_exists = no, shipping zones, return policy).
7. Start a review request process.
8. Improve blog posts: add meta descriptions, local references, internal links; plan new topics.
9. Run a backlink report and start local outreach.

---

## 19. Prioritized action roadmap

### Phase 1 — Critical technical SEO fixes
| Task | Type | Dependencies | Priority | Expected benefit | How to verify |
|---|---|---|---|---|---|
| Review, commit and deploy the local SEO + blog work | Code / deploy | Owner approval | Critical | Unique pages in search, products and blog indexable, correct 404s | `curl` any product URL shows its own title and canonical; `/sitemap.xml` lists ~98 www URLs |
| Test key templates in Google's Rich Results Test and the Schema.org validator | Verification | Deploy | High | Confirms structured data | 0 errors for Product, BreadcrumbList, BlogPosting, LocalBusiness |
| Fix mobile performance (loader, images, layout shift) | Code | — | High | Better Core Web Vitals and conversions | Mobile LCP < 2.5 s, CLS < 0.1 in PageSpeed Insights |
| Align homepage title; one-hop apex redirect | Code / Vercel | — | Low | Consistency | Same title before/after JS; single 308 |

### Phase 2 — Search Console & analytics
| Task | Type | Dependencies | Priority | Expected benefit | How to verify |
|---|---|---|---|---|---|
| Confirm GSC Domain property; submit www sitemap; inspect key URLs | Dashboard | Phase 1 deploy | Critical | Indexing visibility and data | Sitemap "Success"; pages move to "Indexed" |
| Install GA4 with SPA page views + ecommerce events; update CSP; consent notice | Code + dashboard | GA4 property | Critical | Traffic and revenue measurement | GA4 DebugView shows page_view, add_to_cart, purchase |
| Link GA4 ↔ Search Console | Dashboard | Both set up | Medium | Organic query data in GA4 | Search Console reports appear in GA4 |
| Bing Webmaster Tools (import from GSC), submit sitemap | Dashboard | Deploy | Medium | Bing and Copilot visibility | Sitemap processed in Bing |

### Phase 3 — Google Business Profile & Maps
| Task | Type | Dependencies | Priority | Expected benefit | How to verify |
|---|---|---|---|---|---|
| Claim/verify GBP; complete categories, description, hours, photos, products, website (www) | Dashboard | Owner access | Critical | Local map-pack and Maps visibility | Profile "Verified" and 100% complete |
| Fix NAP everywhere (Yelp hours, Greektown postal code, BigCommerce settings) | Dashboard | Correct hours decided | High | Trust signals for local ranking and AI | Same name/address/phone/hours on all listings |
| Bing Places, Apple Business Connect, Yellow Pages, Canada411 | Dashboard | GBP done | Medium | More citations | Listings live and consistent |
| Weekly GBP posts, Q&A, photos | Ongoing | GBP | Medium | Engagement | GBP Performance insights |

### Phase 4 — BigCommerce & Merchant Center
| Task | Type | Dependencies | Priority | Expected benefit | How to verify |
|---|---|---|---|---|---|
| Write unique descriptions (start with best sellers), remove placeholders, add alt text, fill SEO fields | Content (BigCommerce) | — | High | Better product rankings and AI answers | Storefront API: descriptions ≥ 50 chars for all products |
| Fill or hide 13 empty categories; fix store name and phone | BigCommerce | — | Low | Cleaner catalog | Category tree has no empty visible categories |
| Merchant Center via BigCommerce Google channel (brand, identifier_exists=no, GTA shipping, returns) | Dashboard | Descriptions done | Medium | Free product listings | Products "Approved" in Merchant Center |

### Phase 5 — GEO & AEO
| Task | Type | Dependencies | Priority | Expected benefit | How to verify |
|---|---|---|---|---|---|
| Expand FAQ to 15–25 real customer questions | Content + small code | — | High | Direct answers in Google and AI assistants | FAQ page live; questions answered in one or two sentences |
| Add delivery/care Q&A to product pages | Code + content | — | Medium | Answers to product questions | Visible on product pages |
| Complete `sameAs`; consistent brand name everywhere | Code + dashboard | Profiles confirmed | Medium | Entity clarity vs. the Australian namesake | Schema validator shows all profiles |
| Monitor AI answers (ChatGPT, Perplexity, Google AI Mode) for brand queries monthly | Manual | Deploy | Low | Catch misinformation | Logged monthly results |

### Phase 6 — Backlinks, citations & reviews
| Task | Type | Dependencies | Priority | Expected benefit | How to verify |
|---|---|---|---|---|---|
| Baseline backlink report (GSC Links, Ahrefs/Semrush) | Tool | GSC access | Medium | Know the starting point | Exported report |
| Local outreach: Greektown BIA, Danforth community sites, wedding directories, local press (blogTO) | Outreach | — | Medium | Local authority and referral traffic | New referring domains in GSC Links |
| Post-delivery review request (email + in-store QR), respond to all reviews | Process | GBP | High | Ratings and trust | Review count and response rate in GBP |

### Phase 7 — Content marketing & blog SEO
| Task | Type | Dependencies | Priority | Expected benefit | How to verify |
|---|---|---|---|---|---|
| Add meta descriptions, local references and internal links to the 7 posts | Content (BigCommerce) | Deploy | Medium | Better snippets and internal linking | Meta descriptions visible in page source |
| Publish 2 posts/month from the topic list (care guides, occasion guides, local and wedding topics), seasonal posts 4–6 weeks ahead | Content | — | Medium | New search entry points, AI citations | Impressions for new queries in GSC |
| Retitle "BOTANICAL ARCHITECTURE" descriptively | Content | — | Low | Clearer search result | New title in search |

### Phase 8 — Ongoing monitoring
| Task | Type | Frequency | Verify |
|---|---|---|---|
| GSC: indexing, CWV, enhancements, performance | Dashboard | Monthly | Report reviewed |
| GA4: organic sessions, conversion rate, revenue | Dashboard | Monthly | Report reviewed |
| GBP insights, reviews, Q&A | Dashboard | Weekly | Responses within 48 h |
| PageSpeed Insights on homepage, a category, a product | Tool | Monthly / after releases | CWV "Good" |
| Re-run `npm run verify` before every deploy | Code | Each release | 0 failing tests |
| Check NAP and listings | Manual | Quarterly | Consistent details |

---

## 20. Final recommendations

1. **Deploy what is already built.** The largest single SEO improvement available is already coded and tested; it only needs review, commit and deployment.
2. **Start measuring immediately.** Without GA4 and confirmed Search Console access, no SEO investment can be evaluated.
3. **Treat Google Business Profile as the local storefront.** For a single-location florist, the GBP and reviews typically drive more local discovery than the website itself; confirm it exists, complete it, and fix inconsistent business details everywhere.
4. **Fix mobile speed.** The forced 4-second loader and heavy images make the first impression slow on phones, where most flower orders and local searches happen.
5. **Give products and posts real words.** Unique descriptions, alt text and answer-style FAQs feed Google, Merchant Center and AI assistants at once.
6. **Build trust honestly.** Ask real customers for reviews, never incentivize them, and only add rating markup when real reviews are shown.

No rankings, traffic levels or AI citations are promised; these steps align the site with current Google Search Central and AI-crawler guidance and remove the issues found in this audit.

---

### Appendix A — Evidence sources used

- Live HTTP requests to `https://www.letstalkflowers.ca` (headers, HTML head, status codes, robots.txt, sitemap.xml, llms.txt) on December 9, 2026.
- Public DNS (Google DNS-over-HTTPS): TXT, MX, NS, A, CNAME, DMARC records.
- TLS certificate inspection (OpenSSL).
- BigCommerce Storefront GraphQL API (read-only, server-side token): products, categories, blog posts, store settings.
- Headless Microsoft Edge measurements (Web Vitals APIs) under simulated mobile throttling.
- Local repository: source files, `npm run verify` (76/76 tests), local production preview (sitemap and status codes).
- Public web search for listings, reviews and competitors: Yelp, MapQuest, Greektown on the Danforth directory, SkipTheDishes, Uber Eats, blogTO and competitor sites.

### Appendix B — Not available during this audit

Google Search Console, Google Analytics, Google Tag Manager, Google Business Profile, Google Merchant Center and Bing Webmaster dashboards; backlink tools; Chrome UX Report field data (PageSpeed API quota); Instagram/Facebook/TikTok account data (login required or region-blocked); BigCommerce admin data for draft posts (API token lacks the content scope).
