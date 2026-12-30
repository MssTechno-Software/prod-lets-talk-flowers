// Serves the app's HTML (dist/index.html) for page URLs with that URL's own <title>, meta
// description, canonical URL, robots directive, Open Graph / X card tags, JSON-LD and a <noscript>
// summary already in it — and with the right HTTP status:
//   200  known pages, live BigCommerce products, categories and published blog posts
//   404  products / categories / blog posts / paths that don't exist (the app still shows its "not found" page)
//   301  /path/ → /path (one URL per page), old BigCommerce product URLs (/orchids-and-pearls/)
//        → /product/orchids-and-pearls, and retired pages (MOVED_PATHS)
//
// The page itself is unchanged: the same index.html and app load for every visitor, crawler or not.
// Only tags in <head> and the page summary inside #root (replaced when the app starts) differ per URL.
// Crawlers that don't run JavaScript, link previews and AI assistants therefore see the right page
// details instead of the home page's.
//
// Safety: if BigCommerce is slow or fails, the page is served with generic tags (status 200) —
// a page is only answered 404 when BigCommerce positively says it doesn't exist. If the HTML
// template can't be read at all, the error is logged and a 503 asks the browser to retry.
//
// Product / category data comes from BigCommerce through the same storefront token, query fields
// and mapProduct() as the app (src/api/bigcommerce.js), so there is no second source of truth.
//
// Standard Request / Response / fetch only (Vercel adapter: api/page.js).

import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { PRODUCT_DETAIL_FIELDS, loadBlogPost, loadBlogPosts, mapProduct } from '../src/api/bigcommerce.js';
import { topicLinks } from '../src/blog/content.js';
import { MOVED_PATHS, getCategory } from '../src/data/navigation.js';
import { pageText } from './pageText.js';
import {
  BODY_END,
  HEAD_END,
  HEAD_START,
  BLOG_PAGE,
  STATIC_PAGES,
  blogIndexMeta,
  blogPostMeta,
  canonicalPath,
  categoryMeta,
  homeMeta,
  injectIntoTemplate,
  isPrivatePath,
  notFoundMeta,
  pathToSlug,
  policyMeta,
  privatePageMeta,
  productMeta,
  staticPageMeta,
  unverifiedMeta,
} from '../src/seo/core.js';

const BIGCOMMERCE_TIMEOUT_MS = 2000; // typical lookup ~0.5 s; outliers ~1 s

// ---------------------------------------------------------------------------------------------
// BigCommerce (server-side; the token never leaves the server)

/** Runs a storefront GraphQL query. Throws on network errors, timeouts, HTTP errors and GraphQL errors. */
export async function storefrontQuery(env, query, variables = {}, { fetchImpl = fetch, timeoutMs = BIGCOMMERCE_TIMEOUT_MS } = {}) {
  const storeHash = (env.BIGCOMMERCE_STORE_HASH || '').trim();
  const channelId = (env.BIGCOMMERCE_CHANNEL_ID || '1').trim();
  const token = (env.BIGCOMMERCE_STOREFRONT_TOKEN || '').trim();
  if (!/^[a-z0-9]+$/i.test(storeHash) || !/^\d+$/.test(channelId) || !token) {
    throw new Error('BigCommerce environment variables are missing or invalid.');
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetchImpl(`https://store-${storeHash}-${channelId}.mybigcommerce.com/graphql`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        Authorization: `Bearer ${token}`,
        'User-Agent': 'letstalk-flowers-storefront-seo',
      },
      body: JSON.stringify({ query, variables }),
      signal: controller.signal,
    });
    if (!res.ok) throw new Error(`BigCommerce responded ${res.status}.`);
    const json = await res.json();
    if (json.errors?.length) throw new Error(json.errors.map((e) => e.message).join('; '));
    return json.data;
  } finally {
    clearTimeout(timer);
  }
}

const LISTED_PRODUCT_FIELDS = 'name path prices { price { value currencyCode } }';

const ROUTE_QUERY = `query SeoRoute($path: String!) {
  site { route(path: $path) { node {
    __typename
    ... on Product { ${PRODUCT_DETAIL_FIELDS} }
    ... on Category {
      entityId name path description
      products(first: 50) { edges { node { ${LISTED_PRODUCT_FIELDS} } } }
    }
  } } }
}`;

/** The BigCommerce node at a URL path ('birthday', 'orchids-and-pearls'), or null if none. */
async function lookupRoute(env, slug, opts) {
  const data = await storefrontQuery(env, ROUTE_QUERY, { path: `/${slug}/` }, opts);
  return data?.site?.route?.node ?? null;
}

const listedProduct = ({ node: p }) => ({
  name: p.name,
  slug: pathToSlug(p.path),
  price: p.prices?.price?.value ?? 0,
  currency: p.prices?.price?.currencyCode ?? '',
});
const categoryProducts = (node) => (node?.products?.edges ?? []).map(listedProduct);

const ALL_PRODUCTS_QUERY = `query SeoAllProducts($after: String) {
  site { products(first: 50, after: $after) { pageInfo { hasNextPage endCursor } edges { node { ${LISTED_PRODUCT_FIELDS} } } } }
}`;

/** Every product on the channel ("Shop All"), 50 at a time as BigCommerce allows; 500 is plenty for one page. */
async function allProducts(env, opts) {
  const products = [];
  let after = null;
  for (let page = 0; page < 10; page += 1) {
    // eslint-disable-next-line no-await-in-loop
    const conn = (await storefrontQuery(env, ALL_PRODUCTS_QUERY, { after }, opts))?.site?.products;
    products.push(...(conn?.edges ?? []).map(listedProduct));
    if (!conn?.pageInfo?.hasNextPage) break;
    after = conn.pageInfo.endCursor;
  }
  return products;
}

/**
 * The products of a page that isn't one BigCommerce category itself: "Shop All", and pages made of other
 * categories (Love & Romance, Holidays …). The same `sources` the page lists (getCategory). [] for the rest.
 */
async function sourceProducts(env, known, slug, opts) {
  const sources = (known?.sources ?? []).filter((s) => s.allProducts || s.path !== slug);
  if (sources.some((s) => s.allProducts)) return allProducts(env, opts);
  const nodes = await Promise.all(sources.map((s) => lookupRoute(env, s.path, opts)));
  return [...new Map(nodes.flatMap(categoryProducts).map((p) => [p.slug, p])).values()];
}

// ---------------------------------------------------------------------------------------------
// Route → page


const hasFileExtension = (path) => /\.[a-z0-9]{1,8}$/i.test(path);

/**
 * Decides what a URL is: { status, meta } or { status: 301, location }.
 * Mirrors the routes in src/App.jsx.
 */
export async function resolvePage(rawPath, env, opts = {}) {
  const path = canonicalPath(rawPath);
  // One URL per page: /birthday/ and //birthday → /birthday (query strings are kept by the handler).
  // If the clean path itself redirects (an old product URL like /orchids-and-pearls/), go straight
  // to the final page in one hop.
  if (rawPath !== path) {
    let target = path;
    try {
      const next = await resolvePage(path, env, opts);
      if (next.location) target = next.location;
    } catch {
      // keep the plain trailing-slash redirect
    }
    return { status: 301, location: target };
  }

  const segments = path.split('/').filter(Boolean);
  if (path === '/') return { status: 200, meta: homeMeta() };
  if (Object.hasOwn(MOVED_PATHS, path)) return { status: 301, location: MOVED_PATHS[path] };
  if (isPrivatePath(path)) return { status: 200, meta: privatePageMeta(path) };
  if (STATIC_PAGES[path]) {
    const meta = staticPageMeta(path);
    return { status: 200, meta: { ...meta, fallback: { ...meta.fallback, html: pageText(path) } } };
  }
  if (segments[0] === 'policies' && segments.length === 2) return { status: 200, meta: policyMeta(segments[1]) };
  // A missing file (old script chunk, image …) is a 404, not a page.
  if (hasFileExtension(path) || segments.length > 2) return { status: 404, meta: notFoundMeta(path) };

  if (segments[0] === 'blog') return resolveBlog(path, segments, env, opts);

  if (segments[0] === 'product') {
    if (segments.length !== 2) return { status: 404, meta: notFoundMeta(path) };
    try {
      const node = await lookupRoute(env, segments[1], opts);
      if (node?.__typename !== 'Product') return { status: 404, meta: notFoundMeta(path) };
      return { status: 200, meta: productMeta(mapProduct(node)) };
    } catch (error) {
      console.error('[seo page] product lookup failed:', error?.message);
      return { status: 200, meta: unverifiedMeta(path), degraded: true };
    }
  }

  // Category routes: /:category and /:category/:sub (CategoryPage).
  const slug = segments.join('/');
  if (slug === 'occasions') return { status: 200, meta: categoryMeta('occasions') };
  const known = getCategory(slug);
  let node = null;
  let products = [];
  try {
    [node, products] = await Promise.all([lookupRoute(env, slug, opts), sourceProducts(env, known, slug, opts)]);
    if (!products.length) products = categoryProducts(node);
  } catch (error) {
    console.error('[seo page] category lookup failed:', error?.message);
    // A page the app knows still gets its own tags; an unknown one is served generically.
    return known
      ? { status: 200, meta: categoryMeta(slug), degraded: true }
      : { status: 200, meta: unverifiedMeta(path), degraded: true };
  }
  if (node?.__typename === 'Category') return { status: 200, meta: categoryMeta(slug, node, products) };
  if (known) return { status: 200, meta: categoryMeta(slug, null, products) }; // group pages (occasions, holidays, sympathy-funerals) and "Shop All"
  // An old BigCommerce storefront product URL: send it to the product page.
  if (node?.__typename === 'Product' && segments.length === 1) return { status: 301, location: `/product/${slug}` };
  return { status: 404, meta: notFoundMeta(path) };
}

/**
 * /blog (latest posts) and /blog/:slug (a published post; drafts aren't returned by BigCommerce, so
 * they are 404 like any other missing page). The same loaders as the app (src/api/bigcommerce.js).
 */
async function resolveBlog(path, segments, env, opts) {
  const run = (query, variables) => storefrontQuery(env, query, variables, opts);
  if (segments.length === 1) {
    try {
      const { posts } = await loadBlogPosts(run, { first: 50 });
      return { status: 200, meta: blogIndexMeta(posts.slice(0, BLOG_PAGE.firstPageSize), posts.slice(BLOG_PAGE.firstPageSize)) };
    } catch (error) {
      console.error('[seo page] blog lookup failed:', error?.message);
      return { status: 200, meta: blogIndexMeta(), degraded: true };
    }
  }
  try {
    const [post, latest] = await Promise.all([
      loadBlogPost(run, segments[1]),
      loadBlogPosts(run, { first: BLOG_PAGE.relatedCount + 1 }).catch(() => null),
    ]);
    if (!post) return { status: 404, meta: notFoundMeta(path) };
    const related = (latest?.posts ?? []).filter((p) => p.id !== post.id).slice(0, BLOG_PAGE.relatedCount);
    return { status: 200, meta: blogPostMeta(post, { topics: topicLinks(post.name, post.article.text), related }) };
  } catch (error) {
    console.error('[seo page] blog post lookup failed:', error?.message);
    return { status: 200, meta: unverifiedMeta(path), degraded: true };
  }
}

// ---------------------------------------------------------------------------------------------
// HTML template

let templatePromise = null;

const isTemplate = (html) =>
  typeof html === 'string' && html.includes(HEAD_START) && html.includes(HEAD_END) && html.includes(BODY_END) && html.includes('id="root"');

/** dist/index.html: from the function bundle (vercel.json includeFiles), else from this deployment's static files. */
async function defaultLoadTemplate(request, fetchImpl) {
  try {
    const html = await readFile(join(process.cwd(), 'dist', 'index.html'), 'utf8');
    if (isTemplate(html)) return html;
  } catch {
    // not bundled with the function; fall through to the static file
  }
  // The visitor's cookie is passed on so protected preview deployments can serve their own file.
  const headers = { Accept: 'text/html' };
  const cookie = request.headers.get('cookie');
  if (cookie) headers.Cookie = cookie;
  const res = await fetchImpl(new URL('/index.html', request.url), { headers });
  const html = res.ok ? await res.text() : null;
  if (!isTemplate(html)) throw new Error(`index.html template unavailable (status ${res.status}).`);
  return html;
}

// ---------------------------------------------------------------------------------------------
// Handler

const CACHE = {
  200: 'public, max-age=0, s-maxage=300, stale-while-revalidate=3600',
  404: 'public, max-age=0, s-maxage=60',
  degraded: 'public, max-age=0, must-revalidate',
};

/** The page path the visitor asked for: the rewrite passes it as ?__seo_path=, otherwise the URL's own. */
function requestedPath(url) {
  const fromRewrite = url.searchParams.get('__seo_path');
  if (fromRewrite != null) return `/${fromRewrite.replace(/^\/+/, '')}`;
  return url.pathname;
}

function visitorQuery(url) {
  const params = new URLSearchParams(url.searchParams);
  params.delete('__seo_path');
  const q = params.toString();
  return q ? `?${q}` : '';
}

/**
 * @param {Request} request
 * @param {Record<string, string | undefined>} env  BIGCOMMERCE_STORE_HASH, BIGCOMMERCE_CHANNEL_ID, BIGCOMMERCE_STOREFRONT_TOKEN
 * @param {{ fetchImpl?: typeof fetch, loadTemplate?: (request: Request) => Promise<string>, timeoutMs?: number }} [options]
 */
export async function handleSeoPage(request, env, options = {}) {
  const { fetchImpl = fetch, timeoutMs } = options;
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return new Response('Method not allowed.', { status: 405, headers: { Allow: 'GET, HEAD', 'Content-Type': 'text/plain; charset=utf-8' } });
  }
  const url = new URL(request.url);
  const path = requestedPath(url);

  let page;
  try {
    page = await resolvePage(path, env, { fetchImpl, timeoutMs });
  } catch (error) {
    console.error('[seo page] could not resolve', path, error?.message);
    page = { status: 200, meta: unverifiedMeta(path), degraded: true };
  }

  if (page.location) {
    return new Response(null, {
      status: page.status,
      headers: { Location: page.location + visitorQuery(url), 'Cache-Control': CACHE[200] },
    });
  }

  let template;
  try {
    const load = options.loadTemplate ?? ((req) => defaultLoadTemplate(req, fetchImpl));
    templatePromise ??= load(request).catch((e) => {
      templatePromise = null; // try again on the next request
      throw e;
    });
    template = await templatePromise;
  } catch (error) {
    console.error('[seo page] template unavailable:', error?.message);
    return new Response('Temporarily unavailable. Please refresh the page.', {
      status: 503,
      headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store', 'Retry-After': '5' },
    });
  }

  const html = injectIntoTemplate(template, page.meta) ?? template;
  return new Response(request.method === 'HEAD' ? null : html, {
    status: page.status,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': page.degraded ? CACHE.degraded : CACHE[page.status] ?? CACHE[404],
    },
  });
}

/** For tests: forget the cached template. */
export function resetTemplateCache() {
  templatePromise = null;
}
