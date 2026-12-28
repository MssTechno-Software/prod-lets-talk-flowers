// /sitemap.xml, built on request from the live store (Vercel adapter: api/sitemap.js).
//
// Lists the canonical URL of every indexable page: the app's fixed pages, category pages that
// have products, every product BigCommerce shows on this channel and every published blog post
// (drafts are never returned by the storefront API). A product or category added
// or removed in BigCommerce Admin appears / disappears here without a code change or deploy.
//
// Follows Google's sitemap guidance: absolute canonical URLs on the site's primary host, UTF-8,
// under 50,000 URLs. <lastmod> is omitted because the storefront API doesn't provide a reliable
// modification date (Google uses lastmod only when it is consistently accurate), and
// <priority>/<changefreq> are omitted because Google ignores them.
//
// If BigCommerce can't be reached, the sitemap still lists the fixed pages (a valid, shorter file).

import { CATEGORIES, CATEGORY_TABS, MOVED_PATHS } from '../src/data/navigation.js';
import { POLICIES } from '../src/data/policies.js';
import { loadBlogPosts } from '../src/api/bigcommerce.js';
import { BLOG_PAGE, SITE_URL, STATIC_PAGES, absoluteUrl, escapeHtml, pathToSlug } from '../src/seo/core.js';
import { storefrontQuery } from './seoPage.js';

const PAGE_SIZE = 50;
const MAX_PAGES = 40; // 2,000 products
// Whole catalog fetch must finish well inside the serverless time limit; otherwise the fixed pages are served.
const CATALOG_DEADLINE_MS = 8000;

const CATALOG_QUERY = `query SitemapCatalog($after: String) {
  site {
    products(first: ${PAGE_SIZE}, after: $after) {
      pageInfo { hasNextPage endCursor }
      edges { node { path } }
    }
  }
}`;

const TREE_QUERY = `query SitemapTree {
  site { categoryTree { path productCount children { path productCount children { path productCount } } } }
}`;

const flatten = (nodes) => (nodes ?? []).flatMap((n) => [n, ...flatten(n.children)]);

/** Paths of the app's fixed pages (always listed). */
export function staticPaths() {
  return [
    '/',
    ...Object.keys(STATIC_PAGES),
    '/occasions',
    BLOG_PAGE.path,
    ...CATEGORY_TABS.map((t) => t.href),
    ...Object.keys(POLICIES).map((slug) => `/policies/${slug}`),
  ];
}

/**
 * Category paths with products, and product paths, from BigCommerce. Categories configured in the
 * app (src/data/navigation.js) are listed only while BigCommerce shows products in them, so empty
 * seasonal pages (e.g. Easter out of season) aren't submitted.
 */
export async function catalogPaths(env, opts = {}) {
  const queryOpts = { timeoutMs: 4000, ...opts };
  const run = (query, variables) => storefrontQuery(env, query, variables, queryOpts);
  const [tree, products, posts] = await Promise.all([
    storefrontQuery(env, TREE_QUERY, {}, queryOpts).then((d) => flatten(d?.site?.categoryTree)),
    (async () => {
      const paths = [];
      let after = null;
      for (let page = 0; page < MAX_PAGES; page += 1) {
        // eslint-disable-next-line no-await-in-loop
        const data = await storefrontQuery(env, CATALOG_QUERY, { after }, queryOpts);
        const conn = data?.site?.products;
        paths.push(...(conn?.edges ?? []).map(({ node }) => `/product/${pathToSlug(node.path)}`));
        if (!conn?.pageInfo?.hasNextPage) break;
        after = conn.pageInfo.endCursor;
      }
      return paths;
    })(),
    (async () => {
      const paths = [];
      let after = null;
      for (let page = 0; page < MAX_PAGES; page += 1) {
        // eslint-disable-next-line no-await-in-loop
        const list = await loadBlogPosts(run, { first: PAGE_SIZE, after });
        paths.push(...list.posts.map((p) => p.path));
        if (!list.hasNextPage) break;
        after = list.endCursor;
      }
      return paths;
    })(),
  ]);
  const categories = tree.filter((c) => c.productCount > 0).map((c) => `/${pathToSlug(c.path)}`);
  // App-configured categories BigCommerce reports as empty are left out of the fixed list too.
  const empty = new Set(tree.filter((c) => !(c.productCount > 0)).map((c) => `/${pathToSlug(c.path)}`));
  return { categories, products, posts, empty };
}

export function renderSitemap(paths) {
  const urls = [...new Set(paths.map((p) => absoluteUrl(p)))].sort((a, b) => a.localeCompare(b));
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls.map((u) => `  <url><loc>${escapeHtml(u)}</loc></url>`),
    '</urlset>',
    '',
  ].join('\n');
}

/**
 * @param {Request} request
 * @param {Record<string, string | undefined>} env
 * @param {{ fetchImpl?: typeof fetch, deadlineMs?: number }} [options]
 */
export async function handleSitemap(request, env, options = {}) {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return new Response('Method not allowed.', { status: 405, headers: { Allow: 'GET, HEAD' } });
  }
  const fixed = staticPaths();
  // Category-tab pages that are a single configured category (not a group page).
  const configured = new Set(Object.keys(CATEGORIES).map((k) => `/${k}`));
  let paths = fixed;
  let complete = true;
  try {
    let timer;
    const deadline = new Promise((_, reject) => {
      timer = setTimeout(() => reject(new Error(`catalog took longer than ${CATALOG_DEADLINE_MS} ms`)), options.deadlineMs ?? CATALOG_DEADLINE_MS);
    });
    const { categories, products, posts, empty } = await Promise.race([catalogPaths(env, options), deadline]).finally(() => clearTimeout(timer));
    // Pages made of other categories (Love & Romance), while one of those has products.
    const combined = Object.keys(CATEGORIES).filter((k) => CATEGORIES[k].sources?.some((s) => categories.includes(`/${s.path}`)));
    paths = [
      // The wedding pages are designed pages with content of their own, with or without products.
      ...fixed.filter((p) => p.startsWith('/weddings/') || !(configured.has(p) && empty.has(p))),
      ...combined,
      ...categories,
      ...products,
      ...posts,
    ].filter((p) => !Object.hasOwn(MOVED_PATHS, absoluteUrl(p).slice(SITE_URL.length)));
  } catch (error) {
    complete = false;
    console.error('[sitemap] BigCommerce catalog unavailable; listing fixed pages only:', error?.message);
  }
  return new Response(request.method === 'HEAD' ? null : renderSitemap(paths), {
    status: 200,
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': complete ? 'public, max-age=0, s-maxage=3600, stale-while-revalidate=86400' : 'public, max-age=0, must-revalidate',
    },
  });
}
