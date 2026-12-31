// Search metadata (titles, descriptions, canonical URLs, Open Graph / X cards, robots directives)
// and Schema.org structured data (JSON-LD) for every page.
//
// Pure functions with no browser, React or Node APIs, so the same code runs in three places:
//   - the browser (src/seo/Seo.jsx) keeps <head> correct while shoppers navigate the app;
//   - the server (server/seoPage.js) puts the same tags in the HTML each URL is first served with,
//     for crawlers that do not run JavaScript;
//   - the build (vite.config.js) writes the home page's tags into dist/index.html.
//
// Facts come only from existing sources: business details from src/data/site.js, page copy from
// src/data/*.js, and products / categories from BigCommerce. Nothing here invents prices, stock,
// ratings or reviews; a value the source does not have is left out.
//
// References: Google Search Central (title links, snippets, canonicalization, JavaScript SEO,
// structured data: Product, LocalBusiness, Organization, BreadcrumbList) and https://schema.org.

import { BUSINESS_INFO } from '../data/site.js';
import { getActiveTheme } from '../config/websiteConfig.js';
import { OCCASION_PHOTOS, homeOccasionCards } from '../data/homeOccasions.js';
import { CATEGORIES, DELIVERY_LOCATIONS, FOOTER_COLUMNS, MAIN_NAV_ITEMS, MOVED_PATHS, getCategory } from '../data/navigation.js';
import { POLICIES } from '../data/policies.js';

// The site's primary host: https://letstalkflowers.ca permanently redirects (308) here.
// Canonical URLs, sitemap entries and social-preview URLs must all use this exact origin.
export const SITE_URL = 'https://www.letstalkflowers.ca';
export const SITE_NAME = BUSINESS_INFO.brandName;
export const DEFAULT_LOCALE = 'en_CA';

export const DEFAULT_IMAGE = {
  url: `${SITE_URL}/og-image.jpg`,
  width: 1200,
  height: 675,
  type: 'image/jpeg',
  alt: "Let's Talk Flowers — fresh flowers and bouquets, Toronto",
};
// 512×512 logo on a white background (Google: at least 112×112, crawlable, looks right on white).
export const LOGO_URL = `${SITE_URL}/web-app-manifest-512x512.png`;

// Official profiles linked from the site's footer (canonical profile URLs, no tracking parameters).
// (The Facebook link on the site is a share link, not a profile URL, so it is not listed; add the
// page's canonical facebook.com URL here when known.)
export const SAME_AS = [
  'https://www.instagram.com/letstalkflowers.ca/',
  'https://www.tiktok.com/@letstalkflower',
  'https://www.youtube.com/@LTFCanada',
];

/** The same Google Maps link the Contact page uses for directions (one business location everywhere). */
export const MAP_URL = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(BUSINESS_INFO.address)}`;

const HOME_TITLE = "Let's Talk Flowers | Florist & Flower Delivery in Toronto";
const HOME_DESCRIPTION =
  'Florist and flower shop at 803 Danforth Ave, Toronto. Handcrafted bouquets, roses and floral gifts with same-day flower delivery across Toronto & the GTA.';
/** The home page's single <h1> (visually hidden; HomePage.jsx) and its no-JavaScript summary heading. */
export const HOME_H1 = "Let's Talk Flowers — Florist & Flower Shop on Danforth Ave, Toronto";
// The Delivery Areas page's single, visually hidden h1 (its visible heading is an h2).
export const DELIVERY_H1 = 'Flower Delivery Areas & Times in Toronto & the GTA';
const GENERIC_DESCRIPTION =
  "Handcrafted fresh flowers from Let's Talk Flowers, 803 Danforth Ave, Toronto — delivered across Toronto & the GTA.";

// ---------------------------------------------------------------------------------------------
// Helpers

// Google shows about 60–65 characters of a title. Past this length the brand is left off, so the page's
// own words are the ones that are seen (Google shows the site name separately above the title).
const TITLE_MAX = 70;

/** The full <title>. Also used by PageTitle (src/components/Common.jsx), so server and browser titles agree. */
export function formatTitle(title) {
  if (!title) return SITE_NAME;
  if (title.includes(SITE_NAME)) return title;
  const withBrand = `${title} | ${SITE_NAME}`;
  return withBrand.length <= TITLE_MAX ? withBrand : title;
}

/** Collapses whitespace and shortens to about one snippet (Google truncates long descriptions). */
export function cleanDescription(text, max = 160) {
  const s = String(text ?? '').replace(/\s+/g, ' ').trim();
  if (s.length <= max) return s;
  const cut = s.slice(0, max - 1);
  const atWord = cut.slice(0, cut.lastIndexOf(' ') > max * 0.6 ? cut.lastIndexOf(' ') : cut.length);
  return `${atWord.replace(/[\s,;:.–—-]+$/, '')}…`;
}

/** As many whole sentences from the start of the text as fit in `max` characters ('' when the first doesn't). */
function wholeSentences(text, max) {
  let out = '';
  for (const [sentence] of String(text ?? '').replace(/\s+/g, ' ').trim().matchAll(/[^.!?]+(?:[.!?]+(?=\s|$)|[.!?]+)*/g)) {
    const next = out + sentence;
    if (next.trim().length > max) break;
    if (/[.!?]$/.test(next)) out = next;
  }
  return out.trim();
}

/** A meta description: the text itself, else its opening sentences, else a trimmed start ending in "…". */
export function snippet(text, max = 160) {
  const s = String(text ?? '').replace(/\s+/g, ' ').trim();
  if (s.length <= max) return s;
  const whole = wholeSentences(s, max);
  return whole.length >= 70 ? whole : cleanDescription(s, max);
}

/**
 * The canonical form of a path: one leading slash, no trailing slash (except the home page),
 * no query string or fragment. Query strings (sort, filters, tracking) never create a new page.
 */
export function canonicalPath(pathname = '/') {
  // Backslashes count as slashes (as browsers treat them), so a path can never become "//host".
  let p = (String(pathname).split(/[?#]/)[0] || '/').split(String.fromCharCode(92)).join('/');
  if (!p.startsWith('/')) p = `/${p}`;
  p = p.replace(/\/{2,}/g, '/');
  if (p.length > 1) p = p.replace(/\/+$/, '');
  return p || '/';
}

export const absoluteUrl = (path) => (/^https?:\/\//i.test(path) ? path : `${SITE_URL}${canonicalPath(path)}`);

/** The page's current address: a retired one (MOVED_PATHS) becomes the page that replaced it. */
export const currentPath = (path) => (Object.hasOwn(MOVED_PATHS, canonicalPath(path)) ? MOVED_PATHS[canonicalPath(path)] : path);

/** "funerals/baskets/" or "/funerals/baskets/" → "funerals/baskets" (BigCommerce path → app slug). */
export const pathToSlug = (path) => String(path ?? '').replace(/^\/+|\/+$/g, '');

// ---------------------------------------------------------------------------------------------
// Structured data (JSON-LD)

const BUSINESS_ID = `${SITE_URL}/#business`;
const WEBSITE_ID = `${SITE_URL}/#website`;

/** The neighbourhood around the studio (803 Danforth Ave, Toronto's east end). */
export const LOCAL_AREAS = ['Danforth Avenue, Toronto', 'East York, Toronto'];

/** "803 Danforth Ave, Toronto, ON M4J 4N5, Canada" → PostalAddress (null if it can't be read). */
export function parseAddress(address = BUSINESS_INFO.address) {
  const m = /^\s*([^,]+),\s*([^,]+),\s*([A-Z]{2})\s+([A-Z]\d[A-Z]\s?\d[A-Z]\d)\s*,\s*Canada\s*$/i.exec(address);
  if (!m) return null;
  return {
    '@type': 'PostalAddress',
    streetAddress: m[1].trim(),
    addressLocality: m[2].trim(),
    addressRegion: m[3].toUpperCase(),
    postalCode: m[4].toUpperCase(),
    addressCountry: 'CA',
  };
}

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

const to24h = (t) => {
  const m = /^(\d{1,2})(?::(\d{2}))?\s*(AM|PM)$/i.exec(t.trim());
  if (!m) return null;
  let h = Number(m[1]) % 12;
  if (m[3].toUpperCase() === 'PM') h += 12;
  return `${String(h).padStart(2, '0')}:${m[2] ?? '00'}`;
};

/**
 * BUSINESS_INFO.hours ("Monday – Saturday", "9:30 AM – 7:00 PM") → OpeningHoursSpecification[].
 * Rows that can't be read are skipped rather than guessed, and so are closed days.
 */
export function parseOpeningHours(hours = BUSINESS_INFO.hours) {
  const out = [];
  for (const row of hours ?? []) {
    const [from, to] = row.days.split(/\s*[–-]\s*/);
    const start = DAYS.indexOf(from?.trim());
    const end = to ? DAYS.indexOf(to.trim()) : start;
    const [opens, closes] = row.time.split(/\s*[–-]\s*/).map((t) => (t ? to24h(t) : null));
    if (start < 0 || end < start || !opens || !closes) continue;
    out.push({ '@type': 'OpeningHoursSpecification', dayOfWeek: DAYS.slice(start, end + 1), opens, closes });
  }
  return out;
}

/** "+1 (437) 247-2958" → "+1-437-247-2958" */
const phoneE164ish = (phone) => {
  const digits = String(phone).replace(/\D/g, '');
  return digits.length === 11 ? `+${digits[0]}-${digits.slice(1, 4)}-${digits.slice(4, 7)}-${digits.slice(7)}` : phone;
};

/** The florist (a Schema.org LocalBusiness subtype) — on every page via @graph. */
export function businessJsonLd() {
  const address = parseAddress();
  const hours = parseOpeningHours();
  const areas = [...new Set(DELIVERY_LOCATIONS.map((l) => l.city.replace(/\s*\(.*\)\s*/, '').trim()))];
  const geo = BUSINESS_INFO.geo;
  return {
    '@type': 'Florist',
    '@id': BUSINESS_ID,
    name: SITE_NAME,
    description: HOME_SUMMARY,
    url: `${SITE_URL}/`,
    logo: { '@type': 'ImageObject', url: LOGO_URL, width: 512, height: 512 },
    image: DEFAULT_IMAGE.url,
    telephone: phoneE164ish(BUSINESS_INFO.phone),
    email: BUSINESS_INFO.email,
    ...(address && { address }),
    ...(Number.isFinite(geo?.latitude) &&
      Number.isFinite(geo?.longitude) && { geo: { '@type': 'GeoCoordinates', latitude: geo.latitude, longitude: geo.longitude } }),
    hasMap: MAP_URL,
    ...(hours.length && { openingHoursSpecification: hours }),
    // The studio's own neighbourhood first, then the delivery cities (src/data/navigation.js).
    areaServed: [
      ...LOCAL_AREAS.map((name) => ({ '@type': 'Place', name })),
      ...areas.map((name) => ({ '@type': 'City', name })),
    ],
    currenciesAccepted: 'CAD',
    sameAs: SAME_AS,
  };
}

export function websiteJsonLd() {
  return {
    '@type': 'WebSite',
    '@id': WEBSITE_ID,
    name: SITE_NAME,
    url: `${SITE_URL}/`,
    inLanguage: 'en-CA',
    publisher: { '@id': BUSINESS_ID },
  };
}

/** items: [{ name, path }] after Home. Needs at least two entries in total (Google). */
export function breadcrumbJsonLd(items) {
  const all = [{ name: 'Home', path: '/' }, ...items].filter((i) => i?.name);
  if (all.length < 2) return null;
  return {
    '@type': 'BreadcrumbList',
    itemListElement: all.map((item, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: item.name,
      ...(item.path && { item: absoluteUrl(currentPath(item.path)) }),
    })),
  };
}

/**
 * The page itself: what it is about and, for a listing, the products on it in order.
 * @param {{ url:string, name:string, description:string, pageType?:string, mainEntityId?:string, items?:{name:string, slug:string}[] }} page
 */
export function webPageJsonLd({ url, name, description, pageType = 'WebPage', mainEntityId, items = [] }) {
  return {
    '@type': pageType,
    '@id': url,
    url,
    name,
    description,
    inLanguage: 'en-CA',
    isPartOf: { '@id': WEBSITE_ID },
    ...(mainEntityId && { mainEntity: { '@id': mainEntityId } }),
    ...(items.length && {
      mainEntity: {
        '@type': 'ItemList',
        numberOfItems: items.length,
        itemListElement: items.map((p, i) => ({ '@type': 'ListItem', position: i + 1, name: p.name, url: absoluteUrl(`/product/${p.slug}`) })),
      },
    }),
  };
}

/** The product's full-size gallery photos (1200px), or its card photo when it has no gallery. */
const productImages = (product) => {
  const gallery = (product.images ?? []).map((i) => i.url).filter(Boolean);
  return [...new Set(gallery.length ? gallery : [product.image].filter(Boolean))];
};

/**
 * A product as mapped by mapProduct() in src/api/bigcommerce.js (or the same fields from the
 * server). Only real BigCommerce values are used: the offer is left out when there is no price, and
 * no rating/review is added because the product pages do not show any (Google: mark up only
 * content that is visible on the page).
 */
export function productJsonLd(product, url) {
  const images = productImages(product);
  const description = cleanDescription(product.description, 5000);
  const price = Number(product.price);
  return {
    '@type': 'Product',
    '@id': `${url}#product`,
    name: product.name,
    url,
    ...(images.length && { image: images }),
    ...(description && { description }),
    ...(product.sku && { sku: product.sku }),
    ...(product.categories?.[0]?.name && { category: product.categories[0].name }),
    // Every arrangement is made by the studio itself, from fresh flowers.
    brand: { '@type': 'Brand', name: SITE_NAME },
    ...(price > 0 &&
      product.currency && {
        offers: {
          '@type': 'Offer',
          url,
          price: price.toFixed(2),
          priceCurrency: product.currency,
          availability: availabilityUrl(product),
          itemCondition: 'https://schema.org/NewCondition',
          seller: { '@id': BUSINESS_ID },
        },
      }),
  };
}

/**
 * Schema.org availability from BigCommerce's own status (availabilityV2) and stock:
 * Preorder → PreOrder; Unavailable (can't be bought) or out of stock → OutOfStock; else InStock.
 */
export function availabilityUrl(product) {
  if (product.availability === 'Preorder') return 'https://schema.org/PreOrder';
  if (product.availability === 'Unavailable' || product.inStock === false) return 'https://schema.org/OutOfStock';
  return 'https://schema.org/InStock';
}

const graph = (...nodes) => ({ '@context': 'https://schema.org', '@graph': nodes.filter(Boolean) });

// ---------------------------------------------------------------------------------------------
// Page metadata

/**
 * @typedef {object} PageMeta
 * @property {string} title        full <title> text
 * @property {string} description  meta description
 * @property {string} path         canonical path ('/birthday')
 * @property {boolean} [noindex]   keep out of search results (still follow links)
 * @property {'website'|'product'|'article'} [type]
 * @property {string} [publishedTime]  articles: ISO publication date (article:published_time)
 * @property {{url:string,width?:number,height?:number,type?:string,alt?:string}} [image]
 * @property {object|null} [jsonLd]
 * @property {{title:string,text?:string,html?:string,links?:{label:string,path:string,note?:string}[],inPage?:boolean}} [fallback]
 *   plain-text summary of the page for clients without JavaScript (server HTML only): ordinary page
 *   content (`inPage`) on every page search engines may list, in <noscript> on the others
 */

const page = ({ title, description, path, noindex = false, type = 'website', image = DEFAULT_IMAGE, pageType, mainEntityId, items, crumbs, extra = [], fallback }) => {
  const canonical = canonicalPath(path);
  const name = formatTitle(title);
  const summary = snippet(description || GENERIC_DESCRIPTION);
  return {
    title: name,
    description: summary,
    path: canonical,
    noindex,
    type,
    image,
    jsonLd: noindex
      ? null
      : graph(
          businessJsonLd(),
          websiteJsonLd(),
          webPageJsonLd({ url: absoluteUrl(canonical), name, description: summary, pageType, mainEntityId, items }),
          crumbs ? breadcrumbJsonLd(crumbs) : null,
          ...extra,
        ),
    fallback: fallback && { inPage: !noindex, ...fallback },
  };
};

// ---------------------------------------------------------------------------------------------
// Home page answers (AEO): a short summary, who the site is for, and FAQs with direct answers.
// The summary and the FAQs are shown on the home page (components/home/HomeFaq.jsx) and repeated in
// the HTML it is first served with (renderFallbackHtml) and its FAQPage / HowTo JSON-LD. Every fact about
// the shop comes from src/data (site.js, policies.js, navigation.js, pageCopy.js). Every other fact names
// who says it in the answer itself; the "Source" comments are where it can be checked (31 December 2026).
// They are not shown on the page. Never add a figure here without a source that says it.

const DELIVERY_ZONES = DELIVERY_LOCATIONS.map((l) => ({ city: l.city, zone: l.zoneLabel }));
/** Every delivery area except "Toronto" itself. */
const OUTSIDE_TORONTO = DELIVERY_LOCATIONS.map((l) => l.city.replace(/\s*\(.*\)$/, '')).filter((city) => city !== 'Toronto');
const CLOSED_DAYS = BUSINESS_INFO.hours.filter((h) => h.time === 'Closed').map((h) => h.days);
const HOURS_TEXT =
  BUSINESS_INFO.hours.filter((h) => h.time !== 'Closed').map((h) => `${h.days}: ${h.time}`).join('; ') +
  (CLOSED_DAYS.length ? `, and closed on ${CLOSED_DAYS.join(' and ')}` : '');

export const HOME_SUMMARY =
  `Let's Talk Flowers is a florist and flower shop at ${BUSINESS_INFO.street}, Toronto. The studio designs fresh bouquets, roses and floral gifts by hand and delivers them across Toronto and the GTA. Orders placed before 2:00 PM EST qualify for same-day delivery. The shop delivers to ${OUTSIDE_TORONTO.length + 1} areas, from ${OUTSIDE_TORONTO[0]} to ${OUTSIDE_TORONTO.at(-1)}. Every floral order includes a complimentary handwritten card.`;

export const HOME_FAQ = [
  {
    question: "What is Let's Talk Flowers?",
    answer: `Let's Talk Flowers is a local flower shop and florist studio at ${BUSINESS_INFO.address}. We hand-select fresh blooms and design every arrangement in the studio. We deliver it chilled in water, never shipped in a cardboard box.`,
  },
  {
    question: 'Where is your flower shop in Toronto?',
    answer: `Our flower shop is at ${BUSINESS_INFO.address}, on Danforth Avenue in Toronto's east end, close to East York. You can visit the studio during opening hours. You can also call ${BUSINESS_INFO.phone} or order online for delivery.`,
  },
  {
    question: 'Do you offer same-day flower delivery in Toronto?',
    answer: 'Yes. Orders placed before 2:00 PM EST qualify for same-day hand delivery across Toronto and the Greater Toronto Area.',
  },
  {
    question: 'Which areas do you deliver flowers to?',
    answer: `We deliver across Toronto and the GTA, including ${OUTSIDE_TORONTO.slice(0, -1).join(', ')} and ${OUTSIDE_TORONTO.at(-1)}.`,
    table: {
      caption: 'Delivery zones by area',
      head: ['Area', 'Delivery zone'],
      rows: DELIVERY_ZONES.map((z) => [z.city, z.zone]),
    },
  },
  {
    question: 'How much does flower delivery cost?',
    answer: 'The delivery fee depends on your address and is calculated and shown at checkout before you pay.',
  },
  {
    question: 'How do I order flowers online for delivery?',
    howTo: 'How to order flowers online for delivery',
    answer: 'Choose a bouquet, set your delivery area, add it to your cart and check out securely. Order before 2:00 PM EST for same-day delivery.',
    steps: [
      'Browse Shop All or shop by occasion and pick a bouquet.',
      'Choose your delivery area so the right delivery zone is applied.',
      'Add the arrangement to your cart.',
      'Check out securely with Moneris; your delivery fee is shown at checkout.',
    ],
  },
  {
    question: 'Can I include a personalized card with my flowers?',
    answer: 'Yes. Every floral order includes a complimentary handwritten studio greeting card.',
  },
  {
    question: 'What should I do if my flowers arrive damaged?',
    answer: 'Contact us within 24 hours of delivery with a photo and we will gladly replace the damaged stems.',
  },
  {
    question: 'Should I choose a bouquet online or request a custom quote?',
    answer:
      'Choose a bouquet online for birthdays, anniversaries, love, sympathy and everyday gifts. Request a custom quote for weddings and events. That covers bridal and bridesmaids bouquets, ceremony and reception styling, Hindu mandaps and Muslim nikah stages.',
  },
  {
    question: 'Do you offer Christmas holiday pre-orders?',
    answer: 'Yes. You can pre-order Christmas holiday arrangements and custom corporate holiday pieces directly online.',
  },
  {
    question: 'What are your store hours?',
    answer: `Our studio at ${BUSINESS_INFO.street} is open ${HOURS_TEXT}. Call ${BUSINESS_INFO.phone} for help with an order.`,
    table: {
      caption: 'Studio hours',
      head: ['Days', 'Hours'],
      rows: BUSINESS_INFO.hours.map((h) => [h.days, h.time]),
    },
  },
  {
    question: 'How do I make cut flowers last longer?',
    howTo: 'How to make cut flowers last longer',
    answer:
      "Change the water every two days, trim the stems and keep the vase in a cool spot. According to the University of Illinois Extension, the right care can extend a bouquet's vase life by days or weeks.",
    steps: [
      'Wash the vase with hot, soapy water.',
      'Trim the stems at an angle with clean, sharp scissors.',
      'Remove any leaves that would sit below the water line.',
      'Fill the vase with clean water and mix in the flower food as the packet says.',
      'Change the water every two days and trim the stems again each time.',
      'Keep the flowers away from direct sunlight, heat and ripening fruit.',
    ],
    // Source: https://extension.illinois.edu/blogs/good-growing/2026-02-13-bright-blooms-how-care-flower-bouquets
    // Source: https://extension.psu.edu/give-your-fresh-flowers-some-love
  },
  {
    question: 'Are lilies safe for homes with cats?',
    answer: `No. True lilies and daylilies can cause severe kidney injury in cats, and every part of the plant is toxic, even the pollen. In one study cited by ASPCApro, 73% of owners whose cats were exposed to a lily did not realize it was toxic. For a home with a cat, choose an arrangement without lilies. Call ${BUSINESS_INFO.phone} if you are not sure what is in a bouquet.`,
    // Source: https://www.aspcapro.org/resource/how-spot-which-lilies-are-dangerous-cats-plan-treatment
  },
  {
    question: 'Do flowers really make people happier?',
    answer:
      'Research suggests they do. In a 2005 Rutgers University study, 147 women were given flowers, a candle or a basket of fruit and sweets. Everyone who received flowers smiled. By comparison, 23% of those given a candle and 10% of those given fruit did not.',
    // Source: https://doi.org/10.1177/147470490500300109
    // Source: https://www.sciencedaily.com/releases/2005/05/050525160735.htm
  },
  {
    question: 'Are fresh flowers grown in Ontario?',
    answer:
      "Yes. Ontario accounted for 50.7% of Canada's floriculture production in 2022, according to Agriculture and Agri-Food Canada. Statistics Canada reports that cut flower sales by Canadian growers rose 9.8% in 2025, to $252.7 million. Many flowers also come from abroad: you will find Ecuadorian roses in our studio.",
    // Source: https://agriculture.canada.ca/en/sector/horticulture/reports/statistical-overview-canadian-ornamental-industry-2024
    // Source: https://www150.statcan.gc.ca/n1/daily-quotidien/260422/dq260422c-eng.htm
  },
];

const HOME_AUDIENCE = {
  intro:
    "This site is for anyone in Toronto or the GTA who wants to send or buy fresh flowers. Use it when you need a same-day gift, flowers for a special occasion, or florals planned for an event. It's best for:",
  uses: [
    'Birthdays, anniversaries and romantic gifts',
    'Sympathy and funeral flowers',
    'Weddings and events (custom quote)',
    'Christmas holiday and corporate holiday arrangements',
  ],
};

/**
 * The home page's text for the HTML it is first served with. All text is escaped here.
 * @param {(file:string) => string} [photoUrl]  address of a photo in src/assets/images/brand (its built name is
 *   known only to the build, vite.config.js); without it the occasions are listed without photos
 */
function homeAnswersHtml(photoUrl) {
  const e = escapeHtml;
  const table = (t) =>
    `<table><caption>${e(t.caption)}</caption><thead><tr>${t.head.map((h) => `<th scope="col">${e(h)}</th>`).join('')}</tr></thead>` +
    `<tbody>${t.rows.map((r) => `<tr>${r.map((c) => `<td>${e(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  const faq = HOME_FAQ.map(
    (f) =>
      `<h3>${e(f.question)}</h3><p>${e(f.answer)}</p>` +
      (f.steps ? `<ol>${f.steps.map((s) => `<li>${e(s)}</li>`).join('')}</ol>` : '') +
      (f.table ? table(f.table) : ''),
  ).join('');
  // The cards of the page, with the same photos. Last, so a browser doesn't load them before the app replaces this text.
  const occasions = homeOccasionCards(getActiveTheme() === 'christmas')
    .map((o) => {
      const { file, width, height, alt } = OCCASION_PHOTOS[o.photo];
      const photo = photoUrl
        ? `<img src="${e(photoUrl(file))}" alt="${e(alt)}" width="${width}" height="${height}" loading="lazy" decoding="async">`
        : '';
      return `<li>${photo}<a href="${e(o.to)}">${e(o.name)}</a></li>`;
    })
    .join('');
  return [
    `<section><h2>Who is Let's Talk Flowers for?</h2><p>${e(HOME_AUDIENCE.intro)}</p><ul>${HOME_AUDIENCE.uses.map((u) => `<li>${e(u)}</li>`).join('')}</ul></section>`,
    `<section id="faq"><h2>Frequently asked questions</h2>${faq}</section>`,
    `<section><h2>Shop by occasion</h2><ul>${occasions}</ul></section>`,
  ].join('');
}

const homeFaqJsonLd = () =>
  faqJsonLd(
    HOME_FAQ.map((f) => ({ question: f.question, answer: f.steps ? `${f.answer} ${f.steps.join(' ')}` : f.answer })),
    `${SITE_URL}/`,
  );

/** The FAQs with numbered steps, as schema.org HowTo: the same steps, in the same order, as on the page. */
const homeHowToJsonLd = () =>
  HOME_FAQ.filter((f) => f.howTo).map((f) => ({
    '@type': 'HowTo',
    '@id': `${SITE_URL}/#${f.howTo.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
    name: f.howTo,
    description: f.answer,
    inLanguage: 'en-CA',
    step: f.steps.map((text, i) => ({ '@type': 'HowToStep', position: i + 1, text })),
  }));

/** @param {{ photoUrl?: (file:string) => string }} [options]  see homeAnswersHtml() */
export const homeMeta = ({ photoUrl } = {}) =>
  page({
    title: HOME_TITLE,
    description: HOME_DESCRIPTION,
    path: '/',
    mainEntityId: BUSINESS_ID,
    extra: [homeFaqJsonLd(), ...homeHowToJsonLd()],
    fallback: {
      title: HOME_H1,
      text: HOME_SUMMARY,
      html: homeAnswersHtml(photoUrl),
      links: [
        { label: 'Shop all flowers', path: '/shop-all' },
        { label: 'Shop by occasion', path: '/occasions' },
        { label: 'Christmas holidays', path: '/christmas-holidays' },
        { label: 'Weddings & events', path: '/events' },
        { label: 'Sympathy, Funerals & Condolence', path: '/sympathy-funerals' },
        { label: 'Delivery areas', path: '/delivery-areas' },
        { label: 'About us', path: '/about-us' },
        { label: 'Contact & visit us', path: '/contact-us' },
      ],
    },
  });

// Pages whose content is fixed in the app. Titles match each page’s PageTitle.
// Descriptions summarize what the page itself says.
export const STATIC_PAGES = {
  '/about-us': {
    title: "About Let's Talk Flowers",
    description:
      'Family-owned Toronto florist at 803 Danforth Ave. Hand-selected fresh blooms, designed by hand in our studio and delivered across Toronto and the GTA.',
    crumb: "About Let's Talk Flowers",
    pageType: 'AboutPage',
  },
  '/contact-us': {
    title: "Contact Let's Talk Flowers",
    // Kept under ~160 characters so the address and phone are never cut from the snippet.
    description: `Visit our Danforth Avenue flower shop at ${BUSINESS_INFO.address} or call ${BUSINESS_INFO.phone}. Hours, directions and Toronto flower delivery.`,
    crumb: 'Contact & Visit Us',
    pageType: 'ContactPage',
  },
  '/delivery-areas': {
    title: 'Flower Delivery Areas in Toronto & the GTA',
    description:
      'Flower delivery from our Danforth Ave studio: Toronto, East York, York, North York, Scarborough, Etobicoke, Mississauga, Markham, Vaughan, Pickering and Ajax.',
    crumb: 'Delivery Price & Time',
  },
  '/events': {
    title: 'Wedding & Event Florist in Toronto',
    description:
      'Wedding and event florals in Toronto: bridal bouquets, ceremony and reception styling, Hindu mandaps and Muslim nikah stages. Request a custom quote.',
    crumb: 'Weddings & Events',
  },
  '/gift-cards': {
    title: 'Floral Gift Cards in Toronto',
    description: `Floral gift cards from Let's Talk Flowers, redeemable in-store at ${BUSINESS_INFO.street}, Toronto. Not sold online yet: call or email the studio to arrange one.`,
    crumb: 'Floral Gift Cards',
  },
  '/flower-gallery': {
    title: 'Flower Gallery: Flowers & Their Meanings',
    description:
      'A guide to flowers and their meanings: roses, peonies, orchids, lilies, hydrangeas, dahlias, carnations and more — what each flower and colour symbolizes.',
    crumb: 'Flower Gallery',
  },
};

export function staticPageMeta(path) {
  const p = STATIC_PAGES[canonicalPath(path)];
  if (!p) return null;
  return page({
    title: p.title,
    description: p.description,
    path,
    pageType: p.pageType,
    mainEntityId: p.pageType && BUSINESS_ID,
    crumbs: [{ name: p.crumb }],
    fallback: {
      title: p.title,
      text: p.description,
      links: [
        { label: 'Home', path: '/' },
        { label: 'Shop all flowers', path: '/shop-all' },
        { label: 'Flower delivery areas in Toronto & the GTA', path: '/delivery-areas' },
        { label: 'Visit our Danforth Ave flower shop', path: '/contact-us' },
      ].filter((l) => canonicalPath(l.path) !== canonicalPath(path)),
    },
  });
}

// Written for search results: the policies themselves are longer than a snippet.
const POLICY_DESCRIPTIONS = {
  'delivery-information':
    'Same-day flower delivery across Toronto and the GTA for orders placed before 2:00 PM EST. The delivery fee for your address is shown at checkout.',
  'returns-policy':
    'If your flowers arrive damaged, contact us within 24 hours of delivery with a photo and we will gladly replace them. How we handle seasonal substitutions.',
  faqs: 'Questions we are often asked at our Toronto flower shop, answered: Christmas holiday pre-orders and the handwritten card included with every floral order.',
};

/** A policy's sections as HTML, with the headings and lists of the page (PolicyPage.jsx). All text is escaped here. */
function policyHtml(policy) {
  const e = escapeHtml;
  const sections = policy.sections.map(
    (s) =>
      `<h2>${e(s.heading)}</h2>` +
      (s.body ? `<p>${e(s.body)}</p>` : '') +
      (s.list ? `<ul>${s.list.map((i) => `<li>${e(i)}</li>`).join('')}</ul>` : ''),
  );
  return sections.join('') + (policy.closing ? `<p><strong>${e(policy.closing.lead)}</strong> ${e(policy.closing.text)}</p>` : '');
}

/** /policies/:slug — an unknown slug shows the delivery page, so its canonical is that page. */
export function policyMeta(slug) {
  const key = POLICIES[slug] ? slug : 'delivery-information';
  const policy = POLICIES[key];
  return page({
    title: policy.title,
    description: POLICY_DESCRIPTIONS[key] || policy.intro,
    path: `/policies/${key}`,
    crumbs: [{ name: policy.title }],
    // The FAQs page shows each question with its answer, so it may say so in structured data.
    extra: key === 'faqs' ? [faqJsonLd(policy.sections.map((s) => ({ question: s.heading, answer: s.body })), `${SITE_URL}/policies/faqs`)] : [],
    fallback: {
      title: policy.title,
      text: policy.intro,
      html: policyHtml(policy),
      links: [
        ...Object.entries(POLICIES).filter(([k]) => k !== key).map(([k, p]) => ({ label: p.title, path: `/policies/${k}` })),
        { label: 'Contact us', path: '/contact-us' },
      ],
    },
  });
}

/** Pages that are personal, transactional or internal search results: never indexed. */
const PRIVATE_PREFIXES = ['/cart', '/checkout', '/wishlist', '/account', '/order-tracking', '/search'];

export function isPrivatePath(path) {
  const p = canonicalPath(path);
  return PRIVATE_PREFIXES.some((prefix) => p === prefix || p.startsWith(`${prefix}/`));
}

const PRIVATE_TITLES = {
  '/cart': 'Shopping Bag',
  '/checkout': 'Secure Checkout',
  '/wishlist': 'Your Saved Wishlist',
  '/account': 'Account',
  '/order-tracking': 'Track Your Order',
  '/search': 'Search Flowers',
};

export function privatePageMeta(path, title) {
  const p = canonicalPath(path);
  const prefix = PRIVATE_PREFIXES.find((x) => p === x || p.startsWith(`${x}/`));
  return page({ title: title || PRIVATE_TITLES[prefix] || SITE_NAME, description: GENERIC_DESCRIPTION, path: p, noindex: true });
}

/**
 * For a URL whose page couldn't be confirmed (BigCommerce slow or down): neutral site-level tags and
 * no canonical, so nothing wrong is asserted about the page. The app sets the real tags once it
 * loads the data (Google: a canonical may be set by JavaScript when the HTML has none).
 */
export const unverifiedMeta = (path) => ({
  ...page({ title: '', description: GENERIC_DESCRIPTION, path }),
  canonical: false,
  jsonLd: graph(businessJsonLd(), websiteJsonLd()),
});

export const notFoundMeta = (path) =>
  page({
    title: 'Page Not Found',
    description: 'The floral collection you are looking for has moved or is no longer available.',
    path,
    noindex: true,
    fallback: {
      title: 'Page Not Found',
      text: 'The floral collection you are looking for has moved or is no longer available.',
      links: [{ label: 'Back to home', path: '/' }, { label: 'Shop all flowers', path: '/shop-all' }],
    },
  });

/**
 * <title> text for the main shopping pages, phrased the way people search locally (one place name
 * per title, no keyword lists). Pages not listed keep their category name. Used by categoryMeta()
 * (server HTML) and by PageTitle in CategoryPage / OccasionRedesign, so both always agree.
 */
export const CATEGORY_TITLES = {
  'shop-all': 'Shop All Flowers & Bouquets in Toronto',
  birthday: 'Birthday Flowers Toronto',
  anniversary: 'Anniversary Flowers Toronto',
  'love-and-romance': 'Valentine’s & Romantic Rose Bouquets Toronto',
  'new-baby': 'New Baby Flowers Toronto',
  corporate: 'Corporate Flowers Toronto',
  occasions: 'Flowers for Every Occasion in Toronto',
  holidays: 'Holiday Flowers Toronto',
  thanksgiving: 'Thanksgiving Flowers Toronto',
  easter: 'Easter Flowers Toronto',
  'diwali-flowers': 'Diwali Flowers Toronto',
  'eid-flowers': 'Eid Flowers Toronto',
  'our-summer-collection': 'Summer Flowers & Bouquets Toronto',
  weddings: 'Wedding Flowers Toronto',
  'weddings/arches': 'Floral Wedding Arches Toronto',
  'weddings/bridesmaids-bouquets': 'Bridesmaids Bouquets Toronto',
  'weddings/ceremony-florals': 'Wedding Ceremony Flowers Toronto',
  'weddings/vivaha': 'Hindu Wedding Flowers & Mandap Decor Toronto',
  'weddings/nikah': 'Nikah & Muslim Wedding Flowers Toronto',
  'weddings/christian': 'Christian & Church Wedding Flowers Toronto',
  'weddings/mehndi': 'Mehndi Flowers & Floral Jewellery Toronto',
  'sympathy-funerals': 'Sympathy, Funeral & Condolence Flowers Toronto',
  sympathy: 'Sympathy Flowers Toronto',
  funerals: 'Funeral Flowers & Wreaths Toronto',
  'christmas-holidays': 'Christmas Flowers Toronto',
};

/** The <title> text (before " | Let's Talk Flowers") of the category page at `path`. */
export const categoryTitle = (path, name) => CATEGORY_TITLES[pathToSlug(path)] || name || SITE_NAME;

/**
 * <title> text of a product page: its name and what it is for, in the words of its category's own
 * title ("Blossom – Birthday Flowers Toronto"). Names alone say nothing to a searcher. A name too long
 * for that stays as it is. Used by productMeta() (server HTML) and by PageTitle in ProductPage.
 */
export function productTitle(product) {
  const categoryText = CATEGORY_TITLES[pathToSlug(currentPath(`/${product.categories?.[0]?.slug ?? ''}`))] ?? '';
  const topic = categoryText.endsWith(' Flowers Toronto') ? categoryText : 'Flower Delivery Toronto';
  const title = `${product.name} – ${topic}`;
  return formatTitle(title) === title ? product.name : title;
}

/** A category's meta description, always whole sentences: what it is, then where it is made and delivered. */
function categoryDescription(name, text) {
  const intro = `${name} — fresh flower arrangements handcrafted at our ${BUSINESS_INFO.street} studio in Toronto and delivered across the GTA.`;
  if (!text || `${intro} ${text}`.length <= 160) return [intro, text].filter(Boolean).join(' ');
  const lead = wholeSentences(text, 158 - name.length);
  if (!lead) return intro;
  const endings = [
    ` Handcrafted at our ${BUSINESS_INFO.street} studio in Toronto and delivered across the GTA.`,
    ' Handcrafted in Toronto and delivered across the GTA.',
    '',
  ];
  return endings.map((ending) => `${name}: ${lead}${ending}`).find((d) => d.length <= 160);
}

/**
 * Category listing pages (/birthday, /occasions, /funerals/baskets …).
 * @param {string} path  app path without slashes ('birthday', 'funerals/baskets')
 * @param {{name?:string, description?:string, seo?:{pageTitle?:string, metaDescription?:string}}|null} [live]
 *   the BigCommerce category, when known (its name and SEO fields win, as on the page itself)
 * @param {{name:string, slug:string, price?:number, currency?:string}[]} [products]  products listed on the
 *   page (for the structured data and the fallback links)
 */
export function categoryMeta(path, live = null, products = []) {
  const slug = pathToSlug(path);
  if (slug === 'occasions') {
    return page({
      title: categoryTitle('occasions'),
      description:
        'Flowers for every occasion from our Toronto studio: birthday, anniversary, romance, new baby, corporate, sympathy and holidays, delivered across the GTA.',
      path: '/occasions',
      pageType: 'CollectionPage',
      crumbs: [{ name: 'Occasions' }],
      fallback: {
        title: 'Flowers for Every Occasion',
        links: ['birthday', 'anniversary', 'weddings', 'new-baby', 'corporate', 'love-and-romance', 'christmas-holidays', 'sympathy-funerals']
          .filter((p) => getCategory(p))
          .map((p) => ({ label: getCategory(p)?.label ?? CATEGORIES[p]?.name ?? p, path: `/${p}` })),
      },
    });
  }
  const nav = getCategory(slug);
  const isWeddingPage = Boolean(nav) && slug.startsWith('weddings/'); // designed page: its own name and description
  const name = (isWeddingPage ? nav.label : live?.name) || nav?.label || '';
  const visibleDescription =
    slug === 'sympathy-funerals'
      ? 'Thoughtful floral tributes to honour memories and express heartfelt condolences.'
      : nav?.description || '';
  // The title is the one the page itself sets (PageTitle with the name), so server and browser agree.
  // The meta description prefers the one set in BigCommerce Admin (Category › SEO).
  const seoDescription = live?.seo?.metaDescription?.trim();
  const liveDescription = cleanDescription(String(live?.description ?? '').replace(/<[^>]*>/g, ' '));
  const title = categoryTitle(slug, name);
  const description =
    (isWeddingPage && nav.description) ||
    seoDescription ||
    (name ? categoryDescription(name, liveDescription || visibleDescription) : liveDescription || visibleDescription);
  const crumbs = nav?.parent
    ? [{ name: nav.parent.label, path: `/${nav.parent.path}` }, { name }]
    : [{ name }];
  return page({
    title,
    description,
    path: `/${slug}`,
    pageType: 'CollectionPage',
    items: products,
    crumbs,
    fallback: {
      title: name || SITE_NAME,
      text: visibleDescription || liveDescription || GENERIC_DESCRIPTION,
      links: [
        ...products.map((p) => ({ label: p.name, path: `/product/${p.slug}`, note: p.price > 0 && p.currency ? `${p.price.toFixed(2)} ${p.currency}` : '' })),
        ...[nav?.parent, ...(nav?.children ?? [])].filter((c) => c && c.path !== slug).map((c) => ({ label: c.label, path: `/${c.path}` })),
      ],
    },
  });
}

/**
 * Product detail pages. `product` is the mapProduct() shape from src/api/bigcommerce.js (its
 * metaDescription is the one set in BigCommerce Admin, when there is one).
 */
export function productMeta(product) {
  const path = `/product/${product.slug}`;
  const url = absoluteUrl(path);
  const category = product.categories?.[0];
  // Same title the page sets (PageTitle with productTitle); description prefers BigCommerce's SEO field.
  const title = productTitle(product);
  // The product's own first sentence when it fits, else a trimmed start; then where it is delivered.
  // A BigCommerce description shorter than a sentence (e.g. placeholder text) isn't used as the snippet.
  const text = cleanDescription(product.description, 5000);
  const [sentence = ''] = /^.*?[.!?](?=\s|$)/.exec(text) ?? [];
  const summary = sentence.length >= 50 && sentence.length <= 120 ? sentence : cleanDescription(text, 120);
  const usableSummary = summary.length >= 50 ? `${summary} Flower delivery in Toronto & the GTA.` : '';
  const description =
    product.metaDescription?.trim() ||
    usableSummary ||
    `${product.name}, handcrafted by Let's Talk Flowers in Toronto. Order online for delivery across Toronto & the GTA.`;
  const [firstImage] = productImages(product);
  const image = firstImage ? { url: firstImage, alt: product.imageAlt || product.name } : DEFAULT_IMAGE;
  const crumbs = [
    category ? { name: category.name, path: `/${category.slug}` } : { name: 'Shop All', path: '/shop-all' },
    { name: product.name },
  ];
  const price = Number(product.price);
  return page({
    title,
    description,
    path,
    type: 'product',
    image,
    mainEntityId: `${url}#product`,
    crumbs,
    extra: [productJsonLd(product, url)],
    fallback: {
      title: product.name,
      text: [
        price > 0 && product.currency ? `Price: ${price.toFixed(2)} ${product.currency}.` : '',
        product.inStock === false ? 'Currently unavailable.' : '',
        cleanDescription(product.description, 1000),
      ]
        .filter(Boolean)
        .join(' '),
      // The product's main photo and the "Delivery Information" text shown on the page.
      html:
        (firstImage ? `<img src="${escapeHtml(firstImage)}" alt="${escapeHtml(product.imageAlt || product.name)}" loading="lazy" decoding="async">` : '') +
        `<h2>Delivery Information</h2><p>${escapeHtml(`Handcrafted fresh at ${BUSINESS_INFO.street}, Toronto with same-day GTA courier delivery. The delivery fee for your address is shown at checkout.`)}</p>`,
      links: [crumbs[0].path && { label: crumbs[0].name, path: crumbs[0].path }].filter(Boolean),
    },
  });
}

// ---------------------------------------------------------------------------------------------
// Blog (posts are published in BigCommerce Admin › Storefront › Blog; see mapBlogPost() in
// src/api/bigcommerce.js for the post shape used here)

const BLOG_ID = `${SITE_URL}/blog#blog`;

/** The blog listing page. `h1` is its visible heading; `title` its <title> (PageTitle) text. */
export const BLOG_PAGE = {
  path: '/blog',
  title: 'Blog — Floral Stories & Flower Care Tips',
  h1: 'Stories That Bloom',
  firstPageSize: 13, // the featured story + 12 cards
  pageSize: 12, // "Load more stories"
  relatedCount: 3,
  intro:
    'Notes from our Danforth Avenue studio: the flowers of each season, how to care for them, what they mean, and the ideas behind the arrangements we make for gifts, homes and celebrations.',
  description:
    "Flower care advice, flower meanings, seasonal blooms, wedding florals and styling ideas from Let's Talk Flowers, a florist at 803 Danforth Ave in Toronto.",
};

const postUrl = (post) => absoluteUrl(post.path);

/** BlogPosting summary (listing pages) or full entry (article pages). Only BigCommerce values are used. */
export function blogPostingJsonLd(post, { full = false, description } = {}) {
  const url = postUrl(post);
  const article = post.article;
  return {
    '@type': 'BlogPosting',
    '@id': `${url}#article`,
    headline: post.name.length > 110 ? cleanDescription(post.name, 110) : post.name,
    url,
    ...(post.publishedAt && { datePublished: post.publishedAt }),
    ...(post.image?.url && { image: [post.image.url] }),
    ...(full && {
      ...(article?.subtitle && { alternativeHeadline: article.subtitle }),
      ...(description && { description }),
      mainEntityOfPage: { '@type': 'WebPage', '@id': url },
      // A post with no author in BigCommerce is the studio's own writing (the page says "By Let's Talk Flowers").
      author: post.author ? { '@type': 'Person', name: post.author } : { '@id': BUSINESS_ID },
      publisher: { '@id': BUSINESS_ID },
      isPartOf: { '@id': BLOG_ID },
      inLanguage: 'en-CA',
      ...(article?.wordCount && { wordCount: article.wordCount }),
      ...(post.tags?.length && { keywords: post.tags.join(', ') }),
    }),
  };
}

/** The blog itself, listing the posts shown on the page. */
export function blogJsonLd(posts = []) {
  return {
    '@type': 'Blog',
    '@id': BLOG_ID,
    name: `${SITE_NAME} Blog`,
    url: absoluteUrl(BLOG_PAGE.path),
    description: BLOG_PAGE.description,
    inLanguage: 'en-CA',
    publisher: { '@id': BUSINESS_ID },
    ...(posts.length && { blogPost: posts.map((p) => blogPostingJsonLd(p)) }),
  };
}

/** FAQPage data only for an article whose visible text contains real questions and answers. */
export function faqJsonLd(faq = [], url) {
  if (faq.length < 2) return null;
  return {
    '@type': 'FAQPage',
    '@id': `${url}#faq`,
    mainEntity: faq.map((f) => ({ '@type': 'Question', name: f.question, acceptedAnswer: { '@type': 'Answer', text: f.answer } })),
  };
}

/**
 * @param {object[]} posts  posts listed on the page (for structured data and the no-JavaScript summary)
 * @param {object[]} [older]  posts behind "Load more stories", which crawlers can't press: linked in the summary
 */
export function blogIndexMeta(posts = [], older = []) {
  return page({
    title: BLOG_PAGE.title,
    description: BLOG_PAGE.description,
    path: BLOG_PAGE.path,
    crumbs: [{ name: 'Blogs' }],
    extra: [blogJsonLd(posts)],
    fallback: {
      title: BLOG_PAGE.h1,
      text: BLOG_PAGE.intro,
      links: [...posts, ...older].map((p) => ({ label: p.name, path: p.path })),
    },
  });
}

/** The meta description of a post: BigCommerce's SEO field, else the article's opening paragraphs. */
export function blogPostDescription(post) {
  return (
    post.seoDescription ||
    snippet(post.article?.intro || post.excerpt) ||
    `${post.name} — from the Let's Talk Flowers blog, a florist on Danforth Ave in Toronto.`
  );
}

/**
 * An article page (/blog/:slug). `post` has `article` (mapBlogPost with htmlBody).
 * @param {{ topics?: {label:string,path:string}[], related?: object[] }} [links]  shop pages and other
 *   posts linked from the article (repeated in the no-JavaScript version)
 */
export function blogPostMeta(post, { topics = [], related = [] } = {}) {
  const url = postUrl(post);
  const description = blogPostDescription(post);
  return {
    ...page({
      // BigCommerce's "page title" SEO field when set, else the post's title.
      title: post.seoTitle || post.name,
      description,
      path: post.path,
      type: 'article',
      image: post.image?.url ? { url: post.image.url, alt: post.image.alt || post.name } : DEFAULT_IMAGE,
      crumbs: [{ name: 'Blogs', path: BLOG_PAGE.path }, { name: post.name }],
      extra: [blogPostingJsonLd(post, { full: true, description }), faqJsonLd(post.article?.faq, url)],
      fallback: {
        title: post.name,
        text: [post.article?.subtitle, post.publishedAt && `Published ${post.publishedAt.slice(0, 10)}`, `By ${post.author || SITE_NAME}`]
          .filter(Boolean)
          .join(' · '),
        html: post.article?.html,
        links: [
          ...topics,
          ...related.map((p) => ({ label: p.name, path: p.path })),
          { label: 'All stories on the blog', path: BLOG_PAGE.path },
        ],
      },
    }),
    publishedTime: post.publishedAt || undefined,
  };
}

// ---------------------------------------------------------------------------------------------
// Tags

/**
 * The <head> tags for a page as plain descriptors: { tag, attrs, text? }. `key` identifies the tag
 * so the browser can update it in place. Rendered to HTML by renderHeadHtml() (server/build) and
 * applied to the DOM by Seo.jsx (browser).
 */
export function headTags(meta) {
  const url = absoluteUrl(meta.path);
  const img = meta.image ?? DEFAULT_IMAGE;
  const tags = [
    { key: 'description', tag: 'meta', attrs: { name: 'description', content: meta.description } },
    // A noindex page names no canonical (Google: don't mix the two signals).
    !meta.noindex && meta.canonical !== false && { key: 'canonical', tag: 'link', attrs: { rel: 'canonical', href: url } },
    meta.noindex && { key: 'robots', tag: 'meta', attrs: { name: 'robots', content: 'noindex, follow' } },
    // Allows large photos and full-length text in results, Discover and AI answers (Google's default is a small photo).
    !meta.noindex && meta.canonical !== false && { key: 'robots', tag: 'meta', attrs: { name: 'robots', content: 'index, follow, max-image-preview:large, max-snippet:-1' } },
    { key: 'og:type', tag: 'meta', attrs: { property: 'og:type', content: meta.type === 'product' || meta.type === 'article' ? meta.type : 'website' } },
    meta.type === 'article' && meta.publishedTime && { key: 'article:published_time', tag: 'meta', attrs: { property: 'article:published_time', content: meta.publishedTime } },
    { key: 'og:site_name', tag: 'meta', attrs: { property: 'og:site_name', content: SITE_NAME } },
    { key: 'og:locale', tag: 'meta', attrs: { property: 'og:locale', content: DEFAULT_LOCALE } },
    { key: 'og:title', tag: 'meta', attrs: { property: 'og:title', content: meta.title } },
    { key: 'og:description', tag: 'meta', attrs: { property: 'og:description', content: meta.description } },
    { key: 'og:url', tag: 'meta', attrs: { property: 'og:url', content: url } },
    { key: 'og:image', tag: 'meta', attrs: { property: 'og:image', content: img.url } },
    img.width && { key: 'og:image:width', tag: 'meta', attrs: { property: 'og:image:width', content: String(img.width) } },
    img.height && { key: 'og:image:height', tag: 'meta', attrs: { property: 'og:image:height', content: String(img.height) } },
    img.type && { key: 'og:image:type', tag: 'meta', attrs: { property: 'og:image:type', content: img.type } },
    img.alt && { key: 'og:image:alt', tag: 'meta', attrs: { property: 'og:image:alt', content: img.alt } },
    { key: 'twitter:card', tag: 'meta', attrs: { name: 'twitter:card', content: 'summary_large_image' } },
    { key: 'twitter:title', tag: 'meta', attrs: { name: 'twitter:title', content: meta.title } },
    { key: 'twitter:description', tag: 'meta', attrs: { name: 'twitter:description', content: meta.description } },
    { key: 'twitter:image', tag: 'meta', attrs: { name: 'twitter:image', content: img.url } },
    img.alt && { key: 'twitter:image:alt', tag: 'meta', attrs: { name: 'twitter:image:alt', content: img.alt } },
    meta.jsonLd && { key: 'jsonld', tag: 'script', attrs: { type: 'application/ld+json' }, text: jsonLdText(meta.jsonLd) },
  ];
  return tags.filter(Boolean);
}

// "<" and the U+2028 / U+2029 separators become JSON unicode escapes (backslash-u + 4 hex digits),
// so JSON-LD text can never close its <script> element. Built from char codes on purpose.
const UNSAFE_IN_SCRIPT = new RegExp(`[<${String.fromCharCode(0x2028)}${String.fromCharCode(0x2029)}]`, 'g');
const JSON_UNICODE_ESCAPE = `${String.fromCharCode(92)}u`;
export const jsonLdText = (data) =>
  JSON.stringify(data).replace(UNSAFE_IN_SCRIPT, (c) => JSON_UNICODE_ESCAPE + c.charCodeAt(0).toString(16).padStart(4, '0'));

export const escapeHtml = (s) =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

/** <title> + head tags as HTML. Every tag carries data-seo so Seo.jsx can find and update it. */
export function renderHeadHtml(meta) {
  const lines = [`<title>${escapeHtml(meta.title)}</title>`];
  for (const t of headTags(meta)) {
    const attrs = Object.entries({ 'data-seo': t.key, ...t.attrs })
      .map(([k, v]) => `${k}="${escapeHtml(v)}"`)
      .join(' ');
    lines.push(t.tag === 'script' ? `<script ${attrs}>${t.text}</script>` : `<${t.tag} ${attrs} />`);
  }
  return lines.join('\n    ');
}

/** The pages linked from the header and footer of every page (searches and #sections left out). */
const SITE_LINKS = [
  ...new Map(
    [...MAIN_NAV_ITEMS, ...FOOTER_COLUMNS.flatMap((c) => c.links)]
      .filter((l) => !/[?#]/.test(l.to))
      .map((l) => [l.to, { label: l.label, path: l.to }]),
  ).values(),
];

/**
 * Plain-HTML summary of the page, inside #root until the app starts and replaces it. Gives
 * non-rendering crawlers and assistive tools the page's main facts and links.
 *
 * With `fallback.inPage` (every page search engines may list) it is ordinary content, because many
 * crawlers and SEO tools skip <noscript> and would see an empty page. It starts one screen down, so
 * the first screen looks the same while the app loads; without JavaScript it starts at the top.
 * It also carries the links of the header and footer, so every page can be reached from every other.
 * Styles: .page-text in ltf-base.css. On other pages (not found) it is in <noscript>.
 */
export function renderFallbackHtml(meta) {
  const f = meta.fallback;
  if (!f) return '';
  const listed = (f.links ?? []).map((l) => ({ ...l, path: canonicalPath(currentPath(l.path)) }));
  const seen = new Set([canonicalPath(meta.path), ...listed.map((l) => l.path)]);
  const list = (items) =>
    items.map((l) => `<li><a href="${escapeHtml(l.path)}">${escapeHtml(l.label)}</a>${l.note ? ` – ${escapeHtml(l.note)}` : ''}</li>`).join('');
  const links = list(listed);
  const siteLinks = f.inPage ? list(SITE_LINKS.filter((l) => !seen.has(l.path))) : '';
  const [open, close] = f.inPage
    ? [
        '<div class="ltf page-text" style="padding-top:100vh"><div class="page-text-wrap">',
        '</div></div><noscript><style>.page-text{padding-top:32px!important}</style></noscript>',
      ]
    : ['<noscript>', '</noscript>'];
  return [
    open,
    `<h1>${escapeHtml(f.title)}</h1>`,
    f.text ? `<p>${escapeHtml(f.text)}</p>` : '',
    // Article body: already sanitized by prepareArticle() (src/blog/content.js); never raw input.
    f.html ? `<article>${f.html}</article>` : '',
    links ? `<ul>${links}</ul>` : '',
    siteLinks ? `<nav aria-label="Site"><ul>${siteLinks}</ul></nav>` : '',
    `<p>${escapeHtml(SITE_NAME)} · ${escapeHtml(BUSINESS_INFO.address)} · <a href="${escapeHtml(BUSINESS_INFO.phoneHref)}">${escapeHtml(BUSINESS_INFO.phone)}</a></p>`,
    close,
  ].join('');
}

// Markers around the replaceable head block and the page summary (inside #root) in index.html.
export const HEAD_START = '<!-- seo:head:start -->';
export const HEAD_END = '<!-- seo:head:end -->';
export const BODY_START = '<!-- seo:body:start -->';
export const BODY_END = '<!-- seo:body:end -->';

const replaceBetween = (html, startMarker, endMarker, content) => {
  const start = html.indexOf(startMarker);
  const end = html.indexOf(endMarker, start + startMarker.length);
  if (start < 0 || end < 0) return null;
  return html.slice(0, start + startMarker.length) + content + html.slice(end);
};

/** Puts a page's tags into the HTML template (between the markers). Returns null if the markers are missing. */
export function injectIntoTemplate(html, meta) {
  const withHead = replaceBetween(html, HEAD_START, HEAD_END, `\n    ${renderHeadHtml(meta)}\n    `);
  if (!withHead) return null;
  return replaceBetween(withHead, BODY_START, BODY_END, renderFallbackHtml(meta)) ?? withHead;
}
