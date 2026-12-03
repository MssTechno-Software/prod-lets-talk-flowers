// Product listings for the pages — always live BigCommerce data.
//
// Category pages show the live BigCommerce category contents. If BigCommerce doesn't return the
// category (e.g. no category tree is assigned to this storefront's channel), the listing reports
// `unavailable` instead of inventing a product list. "Shop All" is every product on the channel.
// Search uses BigCommerce search, then a word match over the channel's live products.

import {
  gql,
  getCategoryByPath,
  getCategoryCoverImages,
  getCategoryTree,
  mapProduct,
  searchProducts,
} from './bigcommerce.js';

const ALL_PRODUCTS_FIELDS = `
  entityId name path
  prices { price { value currencyCode } salePrice { value } basePrice { value } retailPrice { value } }
  defaultImage { url(width: 640) altText }
  reviewSummary { numberOfReviews summationOfRatings }
  inventory { isInStock }
  plainTextDescription(characterLimit: 400)

  
  customFields(first: 20) {
  edges {
    node {
      name
      value
    }
  }
}

  requiredCheck: productOptions(first: 10) { edges { node { isRequired } } }
`;

// Catalog data is cached briefly so pages stay fast, then re-fetched so products and categories
// added, removed or reassigned in BigCommerce Admin show up without a code change or full reload.
const CACHE_TTL_MS = 5 * 60 * 1000;
const fresh = (at) => Date.now() - at < CACHE_TTL_MS;

let allProductsPromise = null;
let allProductsAt = 0;

/** Every product on the channel (paged 50 at a time), loaded once per visit. */
export function getAllProducts() {
  if (!allProductsPromise || !fresh(allProductsAt)) {
    allProductsAt = Date.now();
    allProductsPromise = (async () => {
      const all = [];
      let after = null;
      for (let page = 0; page < 20; page += 1) {
        // eslint-disable-next-line no-await-in-loop
        const data = await gql(
          `query All($after: String) { site { products(first: 50, after: $after) {
            pageInfo { hasNextPage endCursor }
            edges { node { ${ALL_PRODUCTS_FIELDS} } }
          } } }`,
          { after },
        );
        const conn = data.site.products;
        all.push(...conn.edges.map((e) => mapProduct(e.node)));
        if (!conn.pageInfo.hasNextPage) break;
        after = conn.pageInfo.endCursor;
      }
      return all;
    })().catch((e) => {
      allProductsPromise = null; // allow retry
      throw e;
    });
  }
  return allProductsPromise;
}

// Singular/plural variants so "lily" finds "lilies" and "roses" finds "rose".
const wordVariants = (word) => {
  const v = new Set([word]);
  if (word.endsWith('ies')) v.add(`${word.slice(0, -3)}y`);
  else if (word.endsWith('y')) v.add(`${word.slice(0, -1)}ies`);
  if (word.endsWith('s')) v.add(word.slice(0, -1));
  else v.add(`${word}s`);
  return [...v];
};

const haystack = (p) => `${p.name} ${p.description}`.toLowerCase();

const SORTERS = {
  featured: () => 0,
  newest: (a, b) => b.id - a.id,
  'best-selling': () => 0,
  'price-asc': (a, b) => a.price - b.price,
  'price-desc': (a, b) => b.price - a.price,
  name: (a, b) => a.name.localeCompare(b.name),
};

function filterLocally(products, { searchTerm, minPrice, maxPrice, sort }) {
  let list = products;
  if (searchTerm) {
    const words = searchTerm.toLowerCase().split(/\s+/).filter(Boolean);
    list = list.filter((p) => words.every((w) => wordVariants(w).some((v) => haystack(p).includes(v))));
  }
  if (minPrice != null) list = list.filter((p) => p.price >= minPrice);
  if (maxPrice != null) list = list.filter((p) => p.price <= maxPrice);
  return [...list].sort(SORTERS[sort] ?? SORTERS.featured);
}

/**
 * Every product matching a BigCommerce search, following the cursor 50 at a time (BigCommerce's page
 * limit), so categories with more than 50 products are complete. Category searches include the
 * category's subcategories (see searchProducts).
 */
async function searchAllProducts(params) {
  const products = [];
  let after = null;
  for (let page = 0; page < 40; page += 1) {
    // eslint-disable-next-line no-await-in-loop
    const r = await searchProducts({ ...params, first: 50, after });
    products.push(...r.products);
    if (!r.hasNextPage || !r.endCursor) break;
    after = r.endCursor;
  }
  return products;
}

// ---------------------------------------------------------------------------
// Categories

let flatTreePromise = null;
let flatTreeAt = 0;
const flatten = (nodes, out = []) => {
  for (const n of nodes ?? []) {
    out.push(n);
    flatten(n.children, out);
  }
  return out;
};

/** Every BigCommerce category on this channel (empty while no category tree is assigned). */
function getFlatCategories() {
  if (!flatTreePromise || !fresh(flatTreeAt)) {
    flatTreeAt = Date.now();
    flatTreePromise = getCategoryTree()
      .then((tree) => flatten(tree))
      .catch((e) => {
        flatTreePromise = null;
        throw e;
      });
  }
  return flatTreePromise;
}

const norm = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

/** The live BigCommerce category for a path ('weddings'), matched by URL, then by name; null if none. */
export async function findCategory({ path, name }) {
  const flat = await getFlatCategories();

  return (
    flat.find((c) => c.path === `/${path}/`) ??
    (name
      ? flat.find((c) => norm(c.name) === norm(name))
      : undefined) ??
    (await getCategoryByPath(path))
  );
}
/**
 * @param {object} q
 * @param {{path: string, name?: string, allProducts?: boolean}[]} [q.sources]
 *   categories to show (several for a group page). `allProducts` = every product on the channel
 *   when BigCommerce has no such category ("Shop All").
 * @param {string} [q.searchTerm]
 * @param {number} [q.minPrice] @param {number} [q.maxPrice] @param {string} [q.sort]
 * @returns {Promise<{products, source: 'category'|'all'|'search'|'local', category, unavailable: string[]}>}
 *   `category` = the live BigCommerce category (single-category listings only);
 *   `unavailable` = paths of requested categories BigCommerce did not return.
 */
export async function listProducts({ sources, searchTerm, minPrice, maxPrice, sort = 'featured' }) {
  if (sources?.length) {
    const live = await Promise.all(sources.map(findCategory));
    const lists = await Promise.all(
      sources.map(async (src, i) => {
        if (live[i]) {
          return searchAllProducts({ categoryEntityId: live[i].entityId, minPrice, maxPrice, sort });
        }
        if (src.allProducts) return getAllProducts();
        return [];
      }),
    );
    const seen = new Set();
    const merged = lists.flat().filter((p) => !seen.has(p.id) && seen.add(p.id));
    const single = sources.length === 1 && live[0];
    const unavailable = sources.filter((src, i) => !live[i] && !src.allProducts).map((src) => src.path);
    if (unavailable.length) {
      // Not a code fallback: BigCommerce returned no category for these URLs on this storefront's
      // channel. Most often the category tree is not assigned to the channel (BIGCOMMERCE_CHANNEL_ID).
      console.warn(
        `[catalog] BigCommerce returned no category for: ${unavailable.map((p) => `/${p}/`).join(', ')}. ` +
          'Check that the category exists and that its category tree is assigned to this storefront channel.',
      );
    }
    return {
      // a single live category is already filtered and sorted by BigCommerce
      products: single ? merged : filterLocally(merged, { minPrice, maxPrice, sort }),
      source: live.some(Boolean) ? 'category' : unavailable.length ? 'unavailable' : 'all',
      category: sources.length === 1 ? live[0] : null,
      unavailable,
    };
  }

  if (searchTerm) {
    const products = await searchAllProducts({ searchTerm, minPrice, maxPrice, sort });
    if (products.length > 0) return { products, source: 'search', category: null, unavailable: [] };
  }

  const all = await getAllProducts();
  return {
    products: filterLocally(all, { searchTerm, minPrice, maxPrice, sort }),
    source: 'local',
    category: null,
    unavailable: [],
  };
}

const toCard = (c, covers = {}) => ({
  id: c.entityId,
  name: c.name,
  path: trimSlashes(c.path),
  // The category's own BigCommerce image; otherwise the photo of its best-selling product.
  image: c.image?.url ?? covers[c.entityId]?.url ?? null,
  imageAlt: c.image?.altText || covers[c.entityId]?.altText || c.name,
  productCount: c.productCount ?? null,
  children: (c.children ?? []).map((k) => toCard(k, covers)),
});
const trimSlashes = (s = '') => s.replace(/^\/+|\/+$/g, '');

let categoryTreePromise = null;
let categoryTreeAt = 0;

/**
 * Top-level BigCommerce categories of this channel as cards: { id, name, path, image, children }.
 * Empty when no category tree is assigned to the channel.
 */
export function getStoreCategories() {
  if (!categoryTreePromise || !fresh(categoryTreeAt)) {
    categoryTreeAt = Date.now();
    categoryTreePromise = getCategoryTree()
      .then(async (tree) => {
        const needCover = flatten(tree ?? [])
          .filter((c) => !c.image?.url && c.productCount !== 0)
          .map((c) => c.entityId);
        // Cover photos are decoration: if that request fails, cards fall back to the gift placeholder.
        const photos = await getCategoryCoverImages(needCover).catch(() => ({}));
        // One photo per category, avoiding a photo another card already uses where possible.
        const covers = {};
        const used = new Set();
        for (const id of needCover) {
          const list = photos[id] ?? [];
          const pick = list.find((ph) => !used.has(ph.url)) ?? list[0];
          if (pick) {
            covers[id] = pick;
            used.add(pick.url);
          }
        }
        return (tree ?? []).map((c) => toCard(c, covers));
      })
      .catch((e) => {
        categoryTreePromise = null;
        throw e;
      });
  }
  return categoryTreePromise;
}

// Small cached lookups for menus (several menus can ask for the same category).
const categoryProductsCache = new Map();

/** Live products of one category path; resolves `{ products, available }` (available=false if BigCommerce has no such category). */
export function getCategoryProducts(path) {
  if (!categoryProductsCache.has(path) || !fresh(categoryProductsCache.get(path).at)) {
    const allProducts = path === 'shop-all';
    const p = listProducts({ sources: [{ path, allProducts }] })
      .then((r) => ({ products: r.products, available: r.unavailable.length === 0 }))
      .catch((e) => {
        categoryProductsCache.delete(path);
        throw e;
      });
    categoryProductsCache.set(path, { promise: p, at: Date.now() });
  }
  return categoryProductsCache.get(path).promise;
}

/** Categories worth showing as cards: those BigCommerce reports products for (or whose count is unknown). */
export const hasProducts = (card) => card.productCount == null || card.productCount > 0;

/**
 * The store's Christmas category, found by name or URL in the live category tree (top level first).
 * Resolves a category card, or null when BigCommerce has none.
 */
export async function findChristmasCategory() {
  const tree = await getStoreCategories();

  const isXmas = (c) =>
    /christmas|xmas|holiday season/i.test(`${c.name} ${c.path}`);

  const matched = flatten(tree ?? []).find(isXmas);

  if (matched) return matched;

  // Fallback: resolve the actual BigCommerce category by URL.
  const category = await getCategoryByPath('christmas-holidays');

  if (!category) return null;

  return {
    id: category.entityId,
    name: category.name,
    path: trimSlashes(category.path),
    image: null,
    productCount: null,
    children: [],
  };
}

let christmasPromise = null;
let christmasAt = 0;

/**
 * Best-selling products of the Christmas category, its subcategories included (BigCommerce
 * BEST_SELLING sort). Resolves { category, products }; category is null when the store has none.
 */
export function getChristmasCollection() {
  if (!christmasPromise || !fresh(christmasAt)) {
    christmasAt = Date.now();
    christmasPromise = findChristmasCategory()
      .then(async (category) => {
        if (!category) return { category: null, products: [] };
        const r = await searchProducts({ categoryEntityId: category.id, sort: 'best-selling', first: 24 });
        return { category, products: r.products };
      })
      .catch((e) => {
        christmasPromise = null;
        throw e;
      });
  }
  return christmasPromise;
}
