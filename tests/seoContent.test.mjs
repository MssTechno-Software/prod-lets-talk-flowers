// Product descriptions and photo texts, the visible FAQ, local page titles, retired addresses and
// the analytics switch.
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import assert from 'node:assert/strict';

import { isWeddingPageEnabled } from '../src/config/websiteConfig.js';
import { mapProduct } from '../src/api/bigcommerce.js';
import { CATEGORIES, CATEGORY_TABS, MOVED_PATHS, getCategory } from '../src/data/navigation.js';
import { PRODUCT_COPY } from '../src/data/productCopy.js';
import { CATEGORY_TITLES, HOME_FAQ, HOME_SUMMARY, STATIC_PAGES, categoryMeta, homeMeta, productMeta, staticPageMeta } from '../src/seo/core.js';
import { startAnalytics } from '../src/utils/analytics.js';
import { resolvePage } from '../server/seoPage.js';
import { handleSitemap } from '../server/sitemap.js';

const ENV = { BIGCOMMERCE_STORE_HASH: 'abc123', BIGCOMMERCE_CHANNEL_ID: '1', BIGCOMMERCE_STOREFRONT_TOKEN: 'test-token' };
const source = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const node = (over = {}) => ({
  entityId: 1,
  name: 'MI AMOR',
  path: '/mi-amor/',
  prices: { price: { value: 80, currencyCode: 'CAD' } },
  plainTextDescription: '',
  defaultImage: { url: 'https://x/1.jpg', altText: '' },
  images: { edges: [{ node: { url: 'https://x/1.jpg', altText: '', isDefault: true } }, { node: { url: 'https://x/2.jpg', altText: '', isDefault: false } }] },
  ...over,
});

test('a product without a description or photo text in BigCommerce gets the written one', () => {
  for (const placeholder of ['', 'Test', 'Flowers']) {
    const p = mapProduct(node({ plainTextDescription: placeholder }));
    assert.equal(p.description, PRODUCT_COPY['mi-amor'].text);
    assert.equal(p.imageAlt, PRODUCT_COPY['mi-amor'].alt);
    assert.deepEqual(p.images.map((i) => i.alt), [PRODUCT_COPY['mi-amor'].alt, 'MI AMOR, photo 2'], 'only the main photo is described');
  }
  assert.equal(mapProduct(node({ defaultImage: { url: 'x', altText: 'Test Text' } })).imageAlt, PRODUCT_COPY['mi-amor'].alt);
});

test('what is typed in BigCommerce always wins; unknown products invent nothing', () => {
  const own = mapProduct(node({ plainTextDescription: 'Twelve pink roses from our own garden.', defaultImage: { url: 'x', altText: 'Twelve pink roses' } }));
  assert.equal(own.description, 'Twelve pink roses from our own garden.');
  assert.equal(own.imageAlt, 'Twelve pink roses');
  const unknown = mapProduct(node({ name: 'New One', path: '/new-one/' }));
  assert.equal(unknown.description, '');
  assert.equal(unknown.imageAlt, 'New One');
});

test('written product texts are real sentences, all different, with no price, stock or rating claims', () => {
  const entries = Object.entries(PRODUCT_COPY);
  const texts = entries.map(([, c]) => c.text).filter(Boolean);
  assert.equal(new Set(texts).size, texts.length);
  assert.equal(new Set(entries.map(([, c]) => c.alt)).size, entries.length);
  for (const [slug, { alt, text = '' }] of entries) {
    assert.ok(alt.length >= 25 && alt.length <= 110, `${slug} alt`);
    if (text) assert.ok(text.length >= 100 && text.length <= 260 && text.endsWith('.'), `${slug} text`);
    assert.doesNotMatch(`${alt} ${text}`, /\$|\bfree\b|in stock|best[- ]?sell|rated|guarantee/i, slug);
    // The store search looks for parts of words: "red" must not find "gathered".
    assert.doesNotMatch(`${alt} ${text}`, /\wred\b|\bred\w/i, slug);
    const meta = productMeta(mapProduct(node({ name: slug, path: `/${slug}/`, plainTextDescription: '' })));
    assert.ok(meta.description.length <= 160 && /Toronto/.test(meta.description), `${slug} snippet`);
  }
});

test('the FAQ visitors see is the one in the structured data', () => {
  const component = source('src/components/home/HomeFaq.jsx');
  assert.match(component, /HOME_FAQ\.map/);
  assert.match(component, /\{f\.answer\}/);
  assert.match(component, /\{HOME_SUMMARY\}/);
  assert.match(source('src/pages/HomePage.jsx'), /<HomeFaq \/>/);
  const faq = homeMeta().jsonLd['@graph'].find((n) => n['@type'] === 'FAQPage');
  assert.deepEqual(faq.mainEntity.map((q) => q.name), HOME_FAQ.map((f) => f.question));
  assert.ok(HOME_SUMMARY.length > 80);
});

test('every shopping page has a title people search for, short enough for Google', () => {
  const listed = [...Object.keys(CATEGORIES), ...CATEGORY_TABS.map((t) => t.href.slice(1))];
  assert.deepEqual([...new Set(listed)].filter((slug) => !CATEGORY_TITLES[slug]), []);
  const titles = [...new Set(listed)].map((slug) => categoryMeta(slug, { name: 'X' }).title);
  assert.equal(new Set(titles).size, titles.length, 'no two pages share a title');
  for (const title of [...titles, ...Object.keys(STATIC_PAGES).map((p) => staticPageMeta(p).title)]) assert.ok(title.length <= 68, title);
});

test('info pages use the same title in the browser as on the server', () => {
  for (const [path, file] of [['/delivery-areas', 'InfoPages'], ['/events', 'EventsPage'], ['/gift-cards', 'GiftCardsPage'], ['/flower-gallery', 'FlowerGalleryPage']]) {
    assert.ok(source(`src/pages/${file}.jsx`).includes(`<PageTitle title={STATIC_PAGES['${path}'].title} />`), path);
  }
  assert.match(source('src/pages/CategoryPage.jsx'), /<PageTitle title=\{categoryTitle\('occasions'\)\} \/>/);
});

test('retired addresses answer 301, go where the app goes, and are not in the sitemap', async () => {
  const app = source('src/App.jsx') + source('src/pages/WeddingsPage.jsx');
  for (const [from, to] of Object.entries(MOVED_PATHS)) {
    assert.deepEqual(await resolvePage(from, ENV), { status: 301, location: to });
    assert.equal((await resolvePage(`${from}/`, ENV)).location, to, 'one hop with a trailing slash too');
    assert.ok(getCategory(to.slice(1)), `${to} exists`);
    assert.ok(app.includes(`<Navigate to="${to}" replace />`), `the app sends ${from} to ${to}`);
  }
  const fetchImpl = async (url, init) => {
    const { query } = JSON.parse(init.body);
    const site = query.includes('categoryTree')
      ? { categoryTree: [
          { path: '/valentines/', productCount: 6, children: [] },
          { path: '/congratulations/', productCount: 9, children: [] },
          { path: '/weddings/', productCount: 9, children: [{ path: '/weddings/cermony-florals/', productCount: 1, children: [] }, { path: '/weddings/arches/', productCount: 0, children: [] }] },
        ] }
      : { products: { pageInfo: { hasNextPage: false }, edges: [] } };
    return new Response(JSON.stringify({ data: { site } }), { status: 200 });
  };
  const xml = await (await handleSitemap(new Request('https://www.letstalkflowers.ca/sitemap.xml'), ENV, { fetchImpl })).text();
  const paths = [...xml.matchAll(/<loc>https:\/\/www\.letstalkflowers\.ca([^<]*)/g)].map((m) => m[1]);
  assert.deepEqual(paths.filter((p) => Object.hasOwn(MOVED_PATHS, p)), []);
  assert.ok(paths.includes('/love-and-romance'));
  for (const slug of ['ceremony-florals', 'arches', 'vivaha']) assert.equal(paths.includes(`/weddings/${slug}`), isWeddingPageEnabled(slug), slug);
});

test('Google Analytics loads only with an ID, only on the live site, and the security policy allows it', () => {
  const win = (hostname) => {
    const added = [];
    return { location: { hostname }, added, document: { createElement: () => ({}), head: { appendChild: (el) => added.push(el) } } };
  };
  const live = win('www.letstalkflowers.ca');
  assert.equal(startAnalytics('', live), false);
  assert.equal(live.added.length, 0);
  for (const host of ['localhost', 'letstalkflowers.ca.example.com', 'my-letstalkflowers.ca']) assert.equal(startAnalytics('G-TEST123456', win(host)), false, host);
  assert.equal(startAnalytics('G-TEST123456', live), true);
  assert.equal(live.added[0].src, 'https://www.googletagmanager.com/gtag/js?id=G-TEST123456');
  assert.equal(live.dataLayer.length, 2);
  const csp = JSON.parse(source('vercel.json')).headers[0].headers[0].value;
  assert.match(csp, /script-src 'self' https:\/\/www\.googletagmanager\.com;/);
  assert.match(csp, /connect-src [^;]*https:\/\/\*\.google-analytics\.com/);
});
