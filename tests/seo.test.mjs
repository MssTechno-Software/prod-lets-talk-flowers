// Tests for search metadata, structured data, per-URL HTML and the sitemap (src/seo/core.js,
// server/seoPage.js, server/sitemap.js). Run with `npm test`. Never calls BigCommerce: fetch is stubbed.
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  CATEGORY_TITLES,
  DELIVERY_H1,
  LOCAL_AREAS,
  MAP_URL,
  SAME_AS,
  STATIC_PAGES,
  businessJsonLd,
  categoryTitle,
  staticPageMeta,
  SITE_URL,
  breadcrumbJsonLd,
  canonicalPath,
  categoryMeta,
  cleanDescription,
  headTags,
  homeMeta,
  injectIntoTemplate,
  isPrivatePath,
  jsonLdText,
  parseAddress,
  parseOpeningHours,
  policyMeta,
  productJsonLd,
  productMeta,
  productTitle,
} from '../src/seo/core.js';
import { handleSeoPage, resetTemplateCache, resolvePage } from '../server/seoPage.js';
import { handleSitemap } from '../server/sitemap.js';

const ENV = { BIGCOMMERCE_STORE_HASH: 'abc123', BIGCOMMERCE_CHANNEL_ID: '1', BIGCOMMERCE_STOREFRONT_TOKEN: 'test-token' };

const TEMPLATE = readFileSync('index.html', 'utf8');

const PRODUCT_NODE = {
  __typename: 'Product',
  entityId: 122,
  name: 'ORCHIDS AND PEARLS',
  path: '/orchids-and-pearls/',
  sku: '',
  description: '<p>White orchids &amp; pearls.</p>',
  fullText: 'White orchids & pearls.',
  plainTextDescription: 'White orchids & pearls.',
  seo: { metaDescription: '' },
  prices: { price: { value: 200, currencyCode: 'CAD' }, salePrice: null, basePrice: { value: 200 }, retailPrice: null },
  defaultImage: { url: 'https://cdn11.bigcommerce.com/x/1200w/122.png', altText: '' },
  images: { edges: [{ node: { url: 'https://cdn11.bigcommerce.com/x/1200w/122.png', altText: '', isDefault: true } }] },
  categories: { edges: [{ node: { entityId: 30, name: 'Anniversary', path: '/anniversary/' } }] },
  reviewSummary: { numberOfReviews: 0, summationOfRatings: 0 },
  inventory: { isInStock: true },
  requiredCheck: { edges: [] },
  productOptions: { edges: [] },
};

/** fetch stub answering BigCommerce route lookups from a { '/path/': node } map. */
function bigcommerce(routes, calls = []) {
  return async (url, init) => {
    calls.push({ url: String(url), init });
    const { variables } = JSON.parse(init.body);
    return new Response(JSON.stringify({ data: { site: { route: { node: routes[variables.path] ?? null } } } }), {
      status: 200,
      headers: { 'content-type': 'application/json' },
    });
  };
}

const page = (path, fetchImpl, method = 'GET') =>
  handleSeoPage(new Request(`https://www.letstalkflowers.ca/api/page?__seo_path=${encodeURIComponent(path.replace(/^\//, ''))}`, { method }), ENV, {
    fetchImpl,
    loadTemplate: async () => TEMPLATE,
  });

const canonicalOf = (html) => /<link data-seo="canonical" rel="canonical" href="([^"]+)"/.exec(html)?.[1] ?? null;
const titleOf = (html) => /<title>([^<]*)<\/title>/.exec(html)?.[1] ?? null;
const jsonLdOf = (html) => JSON.parse(/<script data-seo="jsonld" type="application\/ld\+json">([\s\S]*?)<\/script>/.exec(html)[1]);

// ---------------------------------------------------------------------------------------------
// core

test('canonical paths: one form per page, on the www host', () => {
  assert.equal(canonicalPath('/birthday/'), '/birthday');
  assert.equal(canonicalPath('/birthday?sort=newest#x'), '/birthday');
  assert.equal(canonicalPath('//evil.example/x'), '/evil.example/x');
  assert.equal(canonicalPath(`/${String.fromCharCode(92)}evil.example/`), '/evil.example');
  assert.equal(canonicalPath('/'), '/');
  assert.equal(SITE_URL, 'https://www.letstalkflowers.ca');
});

test('business details are read from src/data/site.js without guessing', () => {
  assert.deepEqual(parseAddress(), {
    '@type': 'PostalAddress',
    streetAddress: '803 Danforth Ave',
    addressLocality: 'Toronto',
    addressRegion: 'ON',
    postalCode: 'M4J 4N5',
    addressCountry: 'CA',
  });
  assert.deepEqual(parseOpeningHours(), [
    { '@type': 'OpeningHoursSpecification', dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'], opens: '10:00', closes: '18:00' },
    { '@type': 'OpeningHoursSpecification', dayOfWeek: ['Saturday'], opens: '12:00', closes: '18:00' },
  ], 'a closed day has no hours');
  assert.deepEqual(parseOpeningHours([{ days: 'Weekdays', time: 'by appointment' }]), [], 'unreadable rows are skipped');
  assert.equal(parseAddress('somewhere'), null);
});

test('product JSON-LD uses only real values: no offer without a price, never ratings', () => {
  const product = { name: 'Rose', slug: 'rose', price: 80, currency: 'CAD', inStock: false, image: 'https://x/1.jpg', images: [], description: 'Red', sku: 'R-1', categories: [], reviews: 3, rating: 5 };
  const ld = productJsonLd(product, `${SITE_URL}/product/rose`);
  assert.equal(ld.offers.price, '80.00');
  assert.equal(ld.offers.priceCurrency, 'CAD');
  assert.equal(ld.offers.availability, 'https://schema.org/OutOfStock');
  assert.equal(ld.sku, 'R-1');
  assert.equal(ld.aggregateRating, undefined, 'ratings are not shown on the page, so not marked up');
  assert.equal(ld.review, undefined);
  assert.equal(productJsonLd({ ...product, price: 0 }, 'u').offers, undefined);
  assert.equal(productJsonLd({ ...product, sku: '' }, 'u').sku, undefined);
});

test('availability follows BigCommerce status and stock', () => {
  const base = { name: 'Rose', slug: 'rose', price: 80, currency: 'CAD', inStock: true, images: [], categories: [] };
  const avail = (p) => productJsonLd({ ...base, ...p }, 'u').offers.availability;
  assert.equal(avail({ availability: 'Available' }), 'https://schema.org/InStock');
  assert.equal(avail({ availability: 'Preorder' }), 'https://schema.org/PreOrder');
  assert.equal(avail({ availability: 'Unavailable' }), 'https://schema.org/OutOfStock');
  assert.equal(avail({ availability: 'Available', inStock: false }), 'https://schema.org/OutOfStock');
});

test('the home page has exactly one h1 (hero slide headings are h2)', () => {
  const home = readFileSync('src/pages/HomePage.jsx', 'utf8');
  const hero = readFileSync('src/components/home/HeroCarousel.jsx', 'utf8');
  assert.equal((home.match(/<h1[ >]/g) ?? []).length, 1);
  assert.equal((hero.match(/<h1[ >]/g) ?? []).length, 0);
});

test('the delivery areas page has exactly one, visually hidden h1', () => {
  const src = readFileSync('src/pages/InfoPages.jsx', 'utf8');
  const start = src.indexOf('export function DeliveryPage');
  assert.ok(start >= 0);
  const next = src.indexOf('export function', start + 1);
  const page = src.slice(start, next === -1 ? undefined : next);
  const h1s = page.match(/<h1[ >][^]*?<\/h1>/g) ?? [];
  assert.equal(h1s.length, 1);
  assert.match(h1s[0], /className="ltf-sr-only"/);
  assert.match(h1s[0], /DELIVERY_H1/);
  assert.ok(DELIVERY_H1.length > 10);
});

test('footer links point at pages that exist', () => {
  const nav = readFileSync('src/data/navigation.js', 'utf8');
  assert.ok(!nav.includes('wedding-cermonies'), 'the old /weddings/*-wedding-cermonies links resolved to Page Not Found');
});

test('breadcrumbs need two items; the last may omit its URL', () => {
  assert.equal(breadcrumbJsonLd([]), null);
  const ld = breadcrumbJsonLd([{ name: 'Birthday', path: '/birthday' }, { name: 'Rose' }]);
  assert.deepEqual(ld.itemListElement.map((i) => [i.position, i.name, i.item]), [
    [1, 'Home', `${SITE_URL}/`],
    [2, 'Birthday', `${SITE_URL}/birthday`],
    [3, 'Rose', undefined],
  ]);
});

test('noindex pages have no canonical; indexable pages have exactly one absolute canonical', () => {
  for (const p of ['/cart', '/checkout', '/account/orders/5', '/search', '/wishlist', '/order-tracking']) assert.ok(isPrivatePath(p), p);
  assert.ok(!isPrivatePath('/cartier'));
  const home = headTags(homeMeta());
  assert.equal(home.filter((t) => t.key === 'canonical').length, 1);
  assert.equal(home.find((t) => t.key === 'canonical').attrs.href, `${SITE_URL}/`);
  assert.match(home.find((t) => t.key === 'robots').attrs.content, /^index, follow, max-image-preview:large/);
});

test('descriptions are trimmed to snippet length at a word boundary', () => {
  const d = cleanDescription('word '.repeat(80));
  assert.ok(d.length <= 160);
  assert.ok(d.endsWith('…'));
  assert.equal(cleanDescription('  a\n b  '), 'a b');
});

test('JSON-LD text cannot close its script element', () => {
  const text = jsonLdText({ name: '</script><script>alert(1)</script>' });
  assert.ok(!text.includes('</script'));
  assert.equal(JSON.parse(text).name, '</script><script>alert(1)</script>');
});

test('titles match the pages’ own PageTitle; unknown policy slugs point at the page they show', () => {
  assert.equal(categoryMeta('birthday', { name: 'Birthday' }).title, "Birthday Flowers Toronto | Let's Talk Flowers");
  assert.equal(categoryMeta('new-baby', { name: 'New Baby' }).title, "New Baby Flowers Toronto | Let's Talk Flowers");
  assert.equal(categoryMeta('funerals/baskets', { name: 'Baskets' }).title, "Baskets | Let's Talk Flowers", 'pages without a local title keep their name');
  assert.equal(policyMeta('faqs').path, '/policies/faqs');
  assert.equal(policyMeta('nope').path, '/policies/delivery-information');
  const meta = productMeta({ name: 'MI AMOR', slug: 'mi-amor', price: 80, currency: 'CAD', inStock: true, image: null, images: [], description: '', categories: [] });
  assert.equal(meta.title, "MI AMOR – Flower Delivery Toronto | Let's Talk Flowers");
  const inCategory = (slug, name = 'MI AMOR') => productTitle({ name, categories: [{ name: 'x', slug }] });
  assert.equal(inCategory('birthday'), 'MI AMOR – Birthday Flowers Toronto');
  assert.equal(inCategory('valentines'), 'MI AMOR – Flower Delivery Toronto', 'a retired category is read as the page that replaced it');
  const long = 'A Very Long Arrangement Name That Fills The Title By Itself';
  assert.equal(inCategory('birthday', long), long);
  assert.match(meta.description, /MI AMOR/);
  const placeholder = productMeta({ name: 'WEEKEND TREAT', slug: 'w', price: 80, currency: 'CAD', inStock: true, image: null, images: [], description: 'test', categories: [] });
  assert.match(placeholder.description, /WEEKEND TREAT, handcrafted by/, 'placeholder descriptions are not used as the snippet');
});

test('the template injection replaces only the marked blocks, and does so repeatably', () => {
  const once = injectIntoTemplate(TEMPLATE, homeMeta());
  const twice = injectIntoTemplate(once, categoryMeta('birthday', { name: 'Birthday' }));
  assert.equal((twice.match(/<title>/g) ?? []).length, 1);
  assert.equal((twice.match(/rel="canonical"/g) ?? []).length, 1);
  assert.equal((twice.match(/class="ltf page-text"/g) ?? []).length, 1);
  assert.equal(canonicalOf(twice), `${SITE_URL}/birthday`);
  // Everything outside the markers is untouched.
  const strip = (html) => html.replace(/<!-- seo:head:start -->[\s\S]*?<!-- seo:head:end -->/, '').replace(/<!-- seo:body:start -->[\s\S]*?<!-- seo:body:end -->/, '');
  assert.equal(strip(twice), strip(TEMPLATE));
  assert.equal(injectIntoTemplate('<html></html>', homeMeta()), null);
});

test('the home page has 800+ words of text for crawlers that skip scripts and <noscript>', () => {
  const html = injectIntoTemplate(TEMPLATE, homeMeta());
  const root = /<div id="root">([^]*)<\/div>\s*<script/.exec(html)[1];
  const text = root
    .replace(/<(script|style|noscript)\b[^]*?<\/\1>/g, ' ')
    .replace(/<!--[^]*?-->|<[^>]+>/g, ' ')
    .trim();
  assert.ok(text.split(/\s+/).length >= 800, `${text.split(/\s+/).length} words`);
  assert.equal((root.match(/<h1>/g) ?? []).length, 1);
  // The first screen stays as it was while the app loads; the text starts below it.
  assert.match(root, /class="ltf page-text" style="padding-top:100vh"/);
});

// ---------------------------------------------------------------------------------------------
// server/seoPage.js

test('product URLs get the product’s own tags, JSON-LD and a 200', async () => {
  const calls = [];
  const res = await page('/product/orchids-and-pearls', bigcommerce({ '/orchids-and-pearls/': PRODUCT_NODE }, calls));
  assert.equal(res.status, 200);
  const html = await res.text();
  assert.equal(titleOf(html), 'ORCHIDS AND PEARLS – Anniversary Flowers Toronto | Let&#39;s Talk Flowers');
  assert.equal(canonicalOf(html), `${SITE_URL}/product/orchids-and-pearls`);
  const graph = jsonLdOf(html)['@graph'];
  const product = graph.find((n) => n['@type'] === 'Product');
  assert.equal(product.offers.price, '200.00');
  assert.equal(product.offers.priceCurrency, 'CAD');
  assert.ok(graph.some((n) => n['@type'] === 'Florist'));
  assert.deepEqual(graph.find((n) => n['@type'] === 'BreadcrumbList').itemListElement.map((i) => i.name), ['Home', 'Anniversary', 'ORCHIDS AND PEARLS']);
  assert.equal(product.brand.name, "Let's Talk Flowers");
  assert.equal(product.offers.itemCondition, 'https://schema.org/NewCondition');
  assert.match(html, /<div id="root"><!-- seo:body:start --><div class="ltf page-text"[^>]*>[^]*<!-- seo:body:end --><\/div>/, 'only the summary is inside #root');
  assert.match(html, /<h1>ORCHIDS AND PEARLS<\/h1>/);
  assert.match(html, /<img src="https:\/\/cdn11\.bigcommerce\.com\/x\/1200w\/122\.png" alt="[^"]+"/);
  assert.ok(!html.includes('Frequently asked questions'), 'the home page text is on the home page only');
  // Token stays server-side, sent only to BigCommerce.
  assert.equal(calls[0].url, 'https://store-abc123-1.mybigcommerce.com/graphql');
  assert.equal(calls[0].init.headers.Authorization, 'Bearer test-token');
  assert.ok(!html.includes('test-token'));
});

test('missing products and unknown paths answer 404 with noindex (no soft 404s)', async () => {
  for (const path of ['/product/does-not-exist', '/totally-fake-page', '/a/b/c', '/assets-old/x.js']) {
    const res = await page(path, bigcommerce({}));
    assert.equal(res.status, 404, path);
    const html = await res.text();
    assert.match(html, /<meta data-seo="robots" name="robots" content="noindex, follow" \/>/, path);
    assert.equal(canonicalOf(html), null, path);
  }
});

test('BigCommerce errors never turn a real page into a 404', async () => {
  const down = async () => new Response('oops', { status: 502 });
  const product = await page('/product/orchids-and-pearls', down);
  assert.equal(product.status, 200);
  assert.equal(product.headers.get('cache-control'), 'public, max-age=0, must-revalidate');
  const productHtml = await product.text();
  assert.equal(canonicalOf(productHtml), null, 'an unconfirmed page asserts no canonical');
  assert.ok(!productHtml.includes('noindex'), 'and is never noindexed because of an outage');
  assert.equal(titleOf(productHtml), 'Let&#39;s Talk Flowers');
  const known = await page('/birthday', down);
  assert.equal(known.status, 200);
  assert.equal(canonicalOf(await known.text()), `${SITE_URL}/birthday`);
  const timeout = await handleSeoPage(new Request('https://www.letstalkflowers.ca/api/page?__seo_path=product/x'), ENV, {
    fetchImpl: (url, init) => new Promise((_, reject) => init.signal.addEventListener('abort', () => reject(new Error('aborted')))),
    loadTemplate: async () => TEMPLATE,
    timeoutMs: 20,
  });
  assert.equal(timeout.status, 200);
});

test('categories: live BigCommerce categories, app group pages, and product links in the served HTML', async () => {
  const birthday = { __typename: 'Category', entityId: 5, name: 'Birthday', path: '/birthday/', description: '', products: { edges: [{ node: { name: 'MI AMOR', path: '/mi-amor/' } }] } };
  const res = await page('/birthday', bigcommerce({ '/birthday/': birthday }));
  assert.equal(res.status, 200);
  const html = await res.text();
  assert.equal(titleOf(html), 'Birthday Flowers Toronto | Let&#39;s Talk Flowers');
  assert.match(html, /<a href="\/product\/mi-amor">MI AMOR<\/a>/);
  for (const group of ['/occasions', '/holidays', '/sympathy-funerals', '/shop-all']) {
    assert.equal((await page(group, bigcommerce({}))).status, 200, group);
  }
  const sub = await page('/funerals/baskets', bigcommerce({ '/funerals/baskets/': { ...birthday, name: 'Baskets', path: '/funerals/baskets/' } }));
  assert.equal(sub.status, 200);
});

test('Shop All and pages made of other categories link to and list their products', async () => {
  const product = (slug) => ({ node: { name: slug.toUpperCase(), path: `/${slug}/`, prices: { price: { value: 80, currencyCode: 'CAD' } } } });
  const category = (path, ...slugs) => ({ __typename: 'Category', entityId: 1, name: path, path, description: '', products: { edges: slugs.map(product) } });
  const routes = { '/valentines/': category('/valentines/', 'mi-amor', 'passion'), '/anniversary/': category('/anniversary/', 'passion', 'forever') };
  const store = async (url, init) => {
    const { query, variables } = JSON.parse(init.body);
    if (!query.includes('SeoAllProducts')) return bigcommerce(routes)(url, init);
    const products = variables.after
      ? { pageInfo: { hasNextPage: false, endCursor: null }, edges: [product('holly')] }
      : { pageInfo: { hasNextPage: true, endCursor: 'c1' }, edges: [product('mi-amor')] };
    return new Response(JSON.stringify({ data: { site: { products } } }), { status: 200 });
  };
  for (const [path, slugs] of [['/shop-all', ['mi-amor', 'holly']], ['/love-and-romance', ['mi-amor', 'passion', 'forever']]]) {
    const html = await (await page(path, store)).text();
    for (const slug of slugs) assert.ok(html.includes(`<li><a href="/product/${slug}">${slug.toUpperCase()}</a> – 80.00 CAD</li>`), `${path} ${slug}`);
    const listing = jsonLdOf(html)['@graph'].find((n) => n['@type'] === 'CollectionPage');
    assert.deepEqual(listing.mainEntity.itemListElement.map((i) => i.url), slugs.map((s) => `${SITE_URL}/product/${s}`), path);
  }
});

test('no page links to a retired address, in its text or its breadcrumbs', () => {
  const product = { name: 'MI AMOR', slug: 'mi-amor', price: 80, currency: 'CAD', inStock: true, image: null, images: [], description: '', categories: [{ name: 'Valentines', slug: 'valentines' }] };
  const html = injectIntoTemplate(TEMPLATE, productMeta(product));
  assert.ok(!html.includes('/valentines'));
  assert.match(html, /<a href="\/love-and-romance">Valentines<\/a>/);
});

test('every page can be reached from any page without JavaScript', () => {
  const linksOf = (meta) => [...injectIntoTemplate(TEMPLATE, meta).matchAll(/<a href="(\/[^"]*)"/g)].map((m) => m[1]);
  const everywhere = linksOf(staticPageMeta('/about-us'));
  for (const path of ['/shop-all', '/occasions', '/blog', '/gift-cards', '/flower-gallery', '/contact-us', '/policies/faqs', '/policies/returns-policy', '/policies/privacy-policy', '/weddings', '/events']) {
    assert.ok(everywhere.includes(path), path);
  }
  assert.ok(linksOf(categoryMeta('thanksgiving')).includes('/holidays'), 'a page links up to its group');
  assert.ok(linksOf(policyMeta('faqs')).includes('/policies/delivery-information'));
});

test('information pages are served with the text they show', async () => {
  const { FLOWERS } = await import('../src/data/flower-gallery/flowers.js');
  const text = async (path) => (await (await page(path, bigcommerce({}))).text()).split('seo:body:start')[1];
  assert.match(await text('/contact-us'), /Monday – Friday: 10:00 AM – 6:00 PM/);
  assert.match(await text('/delivery-areas'), /Scarborough, ON/);
  assert.match(await text('/events'), /Hindu Wedding Decorations/);
  assert.match(await text('/about-us'), /Where Every Stem Tells a Personal Story/);
  const gallery = await text('/flower-gallery');
  assert.equal((gallery.match(/<h2>/g) ?? []).length, FLOWERS.length);
  assert.ok(!/undefined|\[object/.test(gallery));
});

test('the FAQs page says in structured data what it shows', async () => {
  const { POLICIES } = await import('../src/data/policies.js');
  const faq = policyMeta('faqs').jsonLd['@graph'].find((n) => n['@type'] === 'FAQPage');
  assert.deepEqual(faq.mainEntity.map((q) => [q.name, q.acceptedAnswer.text]), POLICIES.faqs.sections.map((s) => [s.heading, s.body]));
  assert.ok(!policyMeta('returns-policy').jsonLd['@graph'].some((n) => n['@type'] === 'FAQPage'));
});

test('snippets are whole sentences, never cut off, on every page written here', async () => {
  const { CATEGORIES } = await import('../src/data/navigation.js');
  const { POLICIES } = await import('../src/data/policies.js');
  const metas = [homeMeta(), ...Object.keys(STATIC_PAGES).map(staticPageMeta), ...Object.keys(POLICIES).map(policyMeta),
    ...[...Object.keys(CATEGORIES), 'occasions', 'holidays', 'sympathy-funerals'].map((slug) => categoryMeta(slug))];
  for (const m of metas) assert.ok(m.description.length >= 70 && m.description.length <= 160 && /[.!?]$/.test(m.description), `${m.path}: ${m.description}`);
  assert.equal(new Set(metas.map((m) => m.description)).size, metas.length, 'no two pages share one');
});

test('llms.txt links only to pages that exist', async () => {
  const { getCategory } = await import('../src/data/navigation.js');
  const { POLICIES } = await import('../src/data/policies.js');
  const paths = [...readFileSync('public/llms.txt', 'utf8').matchAll(/https:\/\/www\.letstalkflowers\.ca(\/[^)\s]*)/g)].map((m) => m[1]);
  assert.ok(paths.length > 10);
  for (const p of paths) {
    assert.ok(['/blog', '/sitemap.xml', '/llms-full.txt'].includes(p) || STATIC_PAGES[p] || POLICIES[p.replace('/policies/', '')] || getCategory(p.slice(1)), p);
  }
});

test('redirects: trailing slashes and old BigCommerce product URLs (query kept, no open redirect)', async () => {
  const slash = await page('/birthday/', bigcommerce({}));
  assert.equal(slash.status, 301);
  assert.equal(slash.headers.get('location'), '/birthday');
  const legacy = await handleSeoPage(new Request('https://www.letstalkflowers.ca/api/page?__seo_path=orchids-and-pearls&utm_source=x'), ENV, {
    fetchImpl: bigcommerce({ '/orchids-and-pearls/': { __typename: 'Product' } }),
    loadTemplate: async () => TEMPLATE,
  });
  assert.equal(legacy.status, 301);
  assert.equal(legacy.headers.get('location'), '/product/orchids-and-pearls?utm_source=x');
  // Old URLs usually end in "/": still one hop to the product page.
  const legacySlash = await page('/orchids-and-pearls/', bigcommerce({ '/orchids-and-pearls/': { __typename: 'Product' } }));
  assert.equal(legacySlash.status, 301);
  assert.equal(legacySlash.headers.get('location'), '/product/orchids-and-pearls');
  const sneaky = await page(`/${String.fromCharCode(92)}evil.example/`, bigcommerce({}));
  assert.ok(!sneaky.headers.get('location')?.startsWith('//'));
});

test('private pages are served normally but marked noindex', async () => {
  for (const path of ['/cart', '/checkout', '/account', '/search', '/wishlist']) {
    const res = await page(path, bigcommerce({}));
    assert.equal(res.status, 200, path);
    assert.match(await res.text(), /content="noindex, follow"/, path);
  }
});

test('static and policy pages need no BigCommerce call', async () => {
  const calls = [];
  for (const path of ['/about-us', '/contact-us', '/delivery-areas', '/events', '/gift-cards', '/flower-gallery', '/policies/faqs']) {
    const res = await page(path, bigcommerce({}, calls));
    assert.equal(res.status, 200, path);
    assert.equal(canonicalOf(await res.text()), `${SITE_URL}${path}`, path);
  }
  assert.equal(calls.length, 0);
});

test('HEAD gets headers only; other methods are refused; missing template → 503, not a blank page', async () => {
  const head = await page('/about-us', bigcommerce({}), 'HEAD');
  assert.equal(head.status, 200);
  assert.equal(await head.text(), '');
  const post = await handleSeoPage(new Request('https://www.letstalkflowers.ca/api/page', { method: 'POST' }), ENV, {});
  assert.equal(post.status, 405);
  resetTemplateCache();
  const broken = await handleSeoPage(new Request('https://www.letstalkflowers.ca/api/page?__seo_path=about-us'), ENV, {
    loadTemplate: async () => {
      throw new Error('gone');
    },
  });
  assert.equal(broken.status, 503);
  resetTemplateCache();
});

test('resolvePage mirrors the app routes', async () => {
  const none = bigcommerce({});
  assert.equal((await resolvePage('/', ENV, { fetchImpl: none })).status, 200);
  assert.equal((await resolvePage('/product', ENV, { fetchImpl: none })).status, 404);
  assert.equal((await resolvePage('/policies/unknown', ENV, { fetchImpl: none })).meta.path, '/policies/delivery-information');
});

// ---------------------------------------------------------------------------------------------
// server/sitemap.js

test('sitemap lists canonical www URLs of pages, non-empty categories and products', async () => {
  const fetchImpl = async (url, init) => {
    const { query, variables } = JSON.parse(init.body);
    const data = query.includes('categoryTree')
      ? { site: { categoryTree: [
          { path: '/birthday/', productCount: 13, children: [] },
          { path: '/easter/', productCount: 0, children: [] },
          { path: '/funerals/', productCount: 6, children: [{ path: '/funerals/baskets/', productCount: 2, children: [] }] },
        ] } }
      : variables.after
        ? { site: { products: { pageInfo: { hasNextPage: false, endCursor: null }, edges: [{ node: { path: '/with-love/' } }] } } }
        : { site: { products: { pageInfo: { hasNextPage: true, endCursor: 'c1' }, edges: [{ node: { path: '/mi-amor/' } }] } } };
    return new Response(JSON.stringify({ data }), { status: 200 });
  };
  const res = await handleSitemap(new Request('https://www.letstalkflowers.ca/sitemap.xml'), ENV, { fetchImpl });
  assert.equal(res.status, 200);
  assert.match(res.headers.get('content-type'), /application\/xml/);
  const xml = await res.text();
  const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  assert.ok(locs.every((u) => u.startsWith('https://www.letstalkflowers.ca/')), 'all on the primary host');
  assert.equal(new Set(locs).size, locs.length, 'no duplicates');
  for (const u of ['/', '/about-us', '/birthday', '/funerals/baskets', '/product/mi-amor', '/product/with-love', '/policies/faqs']) {
    assert.ok(locs.includes(u === '/' ? `${SITE_URL}/` : `${SITE_URL}${u}`), u);
  }
  assert.ok(!locs.includes(`${SITE_URL}/easter`), 'empty categories are left out');
  assert.ok(!locs.some((u) => /\/(cart|checkout|account|search|wishlist)/.test(u)), 'no private pages');
  assert.ok(!xml.includes('<lastmod>') && !xml.includes('<priority>'));
});

test('sitemap falls back to the fixed pages when the catalog is too slow', async () => {
  const hang = (url, init) => new Promise((_, reject) => init.signal.addEventListener('abort', () => reject(new Error('aborted'))));
  const res = await handleSitemap(new Request('https://www.letstalkflowers.ca/sitemap.xml'), ENV, { fetchImpl: hang, deadlineMs: 30 });
  assert.equal(res.status, 200);
  assert.match(await res.text(), /<loc>https:\/\/www\.letstalkflowers\.ca\/about-us<\/loc>/);
});

test('sitemap still lists the fixed pages when BigCommerce is down', async () => {
  const res = await handleSitemap(new Request('https://www.letstalkflowers.ca/sitemap.xml'), ENV, { fetchImpl: async () => new Response('', { status: 500 }) });
  assert.equal(res.status, 200);
  const xml = await res.text();
  assert.match(xml, /<loc>https:\/\/www\.letstalkflowers\.ca\/about-us<\/loc>/);
  assert.equal(res.headers.get('cache-control'), 'public, max-age=0, must-revalidate');
});

// Split robots.txt into { agent -> [rule lines] } groups (comments and blank lines ignored).
function robotsGroups(text) {
  const groups = new Map();
  let current = null;
  for (const raw of text.split('\n')) {
    const line = raw.split('#')[0].trim();
    if (!line) continue;
    const [field, ...rest] = line.split(':');
    const value = rest.join(':').trim();
    if (field.toLowerCase() === 'user-agent') {
      current = [];
      groups.set(value.toLowerCase(), current);
    } else if (field.toLowerCase() !== 'sitemap' && current) {
      current.push(field.toLowerCase() + ': ' + value);
    }
  }
  return groups;
}

test('robots.txt allows crawlers, blocks only private pages, and names the www sitemap', () => {
  const robots = readFileSync('public/robots.txt', 'utf8');
  const groups = robotsGroups(robots);
  const all = groups.get('*');
  assert.ok(all, 'a * group exists');
  assert.ok(all.includes('allow: /'));
  assert.ok(!all.includes('disallow: /'), 'the site is not blocked for other crawlers');
  for (const path of ['/cart', '/checkout', '/account', '/wishlist', '/order-tracking', '/search', '/api/']) {
    assert.ok(all.includes('disallow: ' + path), path);
  }
  assert.match(robots, /^Sitemap: https:\/\/www\.letstalkflowers\.ca\/sitemap\.xml$/m);
  // Search engines and AI crawlers all fall under the * group (no group of their own, so none is blocked).
  for (const bot of ['gptbot', 'oai-searchbot', 'chatgpt-user', 'claudebot', 'perplexitybot', 'google-extended', 'googlebot', 'bingbot']) {
    assert.ok(!groups.has(bot), bot + ' has no separate group');
  }
});

// ---------------------------------------------------------------------------------------------
// Local business (Google Maps relevance): one consistent name, address, phone and location

test('Florist JSON-LD carries the Google Business Profile NAP, map pin, hours and official profiles', async () => {
  const { BUSINESS_INFO } = await import('../src/data/site.js');
  const b = businessJsonLd();
  assert.equal(b['@type'], 'Florist');
  assert.equal(b.name, "Let's Talk Flowers");
  assert.equal(b.url, 'https://www.letstalkflowers.ca/');
  assert.equal(b.telephone, '+1-437-247-2958');
  assert.deepEqual(b.address, {
    '@type': 'PostalAddress',
    streetAddress: '803 Danforth Ave',
    addressLocality: 'Toronto',
    addressRegion: 'ON',
    postalCode: 'M4J 4N5',
    addressCountry: 'CA',
  });
  assert.equal(b.geo['@type'], 'GeoCoordinates');
  assert.equal(b.geo.latitude, BUSINESS_INFO.geo.latitude);
  assert.equal(b.geo.longitude, BUSINESS_INFO.geo.longitude);
  // The pin is on Danforth Ave in Toronto's east end (guards against a swapped or mistyped value).
  assert.ok(b.geo.latitude > 43.67 && b.geo.latitude < 43.69 && b.geo.longitude > -79.35 && b.geo.longitude < -79.33);
  assert.equal(b.hasMap, MAP_URL);
  assert.ok(MAP_URL.includes(encodeURIComponent(BUSINESS_INFO.address)));
  assert.equal(b.openingHoursSpecification.length, 2);
  assert.deepEqual(b.sameAs, SAME_AS);
  for (const url of b.sameAs) {
    assert.match(url, /^https:\/\/www\.(instagram|tiktok|youtube)\.com\/[^?#]+$/, 'canonical profile URLs only');
  }
  const areaNames = b.areaServed.map((a) => a.name);
  for (const area of LOCAL_AREAS) assert.ok(areaNames.includes(area), area);
  assert.ok(areaNames.includes('Toronto'));
  assert.equal(b.aggregateRating, undefined, 'no invented ratings');
  assert.equal(b.review, undefined, 'no invented reviews');
});

test('the address is the same everywhere it is published (site data, JSON-LD, llms.txt)', async () => {
  const { BUSINESS_INFO } = await import('../src/data/site.js');
  assert.equal(BUSINESS_INFO.address, '803 Danforth Ave, Toronto, ON M4J 4N5, Canada');
  const llms = readFileSync('public/llms.txt', 'utf8');
  assert.ok(llms.includes(BUSINESS_INFO.address.replace(', Canada', '')), 'llms.txt address');
  assert.ok(llms.includes(BUSINESS_INFO.phone), 'llms.txt phone');
  assert.ok(!/M4J 1L2/.test(llms), 'no old postal code in llms.txt');
  assert.ok(staticPageMeta('/contact-us').description.includes(BUSINESS_INFO.address));
  assert.ok(staticPageMeta('/contact-us').description.length <= 160, 'contact snippet keeps the full address and phone');
});

test('home page targets local florist searches without keyword stuffing', () => {
  const meta = homeMeta();
  assert.equal(meta.title, "Let's Talk Flowers | Florist & Flower Delivery in Toronto");
  assert.ok(meta.title.length <= 60);
  assert.ok(meta.description.length <= 160);
  assert.match(meta.description, /Danforth Ave, Toronto/);
  const faq = meta.jsonLd['@graph'].find((n) => n['@type'] === 'FAQPage');
  assert.ok(faq.mainEntity.some((q) => q.name === 'Where is your flower shop in Toronto?'));
  assert.match(meta.fallback.html, /Where is your flower shop in Toronto\?/, 'the FAQ is also in the page HTML');
  // "Toronto" at most once in the title, at most twice in the description.
  assert.ok((meta.title.match(/Toronto/g) ?? []).length <= 1);
  assert.ok((meta.description.match(/Toronto/g) ?? []).length <= 2);
});

test('local category titles: one place name each, same text for the server and the page', () => {
  for (const [slug, title] of Object.entries(CATEGORY_TITLES)) {
    assert.equal((title.match(/Toronto/g) ?? []).length, 1, slug);
    assert.equal(categoryMeta(slug, { name: 'Anything' }).title, `${title} | Let's Talk Flowers`, slug);
    assert.equal(categoryTitle(`/${slug}/`, 'x'), title, 'slashes are ignored');
  }
  assert.equal(categoryTitle('funerals/baskets', 'Baskets'), 'Baskets');
});

test('info pages link to the delivery and location pages for crawlers without JavaScript', () => {
  for (const path of Object.keys(STATIC_PAGES)) {
    const links = staticPageMeta(path).fallback.links.map((l) => l.path);
    assert.ok(!links.includes(path), `${path} does not link to itself`);
    if (path !== '/delivery-areas') assert.ok(links.includes('/delivery-areas'), path);
    if (path !== '/contact-us') assert.ok(links.includes('/contact-us'), path);
  }
});

test('no static sitemap.xml shadows the live one (canonical www URLs with products and posts)', async () => {
  const { existsSync } = await import('node:fs');
  assert.equal(existsSync('public/sitemap.xml'), false);
});

test('the same delivery areas are named everywhere (navigation.js, delivery page, llms.txt)', async () => {
  const { DELIVERY_LOCATIONS } = await import('../src/data/navigation.js');
  const cities = [...new Set(DELIVERY_LOCATIONS.map((l) => l.city.replace(/\s*\(.*\)$/, '')))];
  const llms = readFileSync('public/llms.txt', 'utf8').match(/^Delivery areas: (.*?)\./m)[1];
  assert.deepEqual(llms.split(/, | and /), cities);
  const page = STATIC_PAGES['/delivery-areas'].description;
  for (const city of cities) assert.ok(page.includes(city), city);
  assert.equal(new Set(DELIVERY_LOCATIONS.map((l) => l.postalCode)).size, DELIVERY_LOCATIONS.length, 'the picker tells areas apart by postal code');
});

test('a typed postal code is only promised delivery where it is switched on', async () => {
  const { DELIVERY_LOCATIONS } = await import('../src/data/navigation.js');
  const { validateCanadianPostalCode } = await import('../src/utils/postal.js');
  const label = (code) => validateCanadianPostalCode(code).zoneLabel;
  for (const l of DELIVERY_LOCATIONS) assert.match(label(l.postalCode), /^(Toronto|GTA) Same-Day/, l.city);
  // Richmond Hill, Oakville, Brampton, Aurora, Whitby, Montreal: switched off in BigCommerce.
  for (const code of ['L4C 3B5', 'L6H 1A1', 'L6T 4E5', 'L4G 1A1', 'L1N 1A1', 'H2X 1Y4']) {
    assert.equal(label(code), 'Delivery availability checked at checkout', code);
  }
});
