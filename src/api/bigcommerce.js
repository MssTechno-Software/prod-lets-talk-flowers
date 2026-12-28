// BigCommerce Storefront GraphQL API.
// The browser calls /api/graphql; the dev/preview server proxy (vite.config.js) forwards the
// request to BigCommerce and adds the secret storefront token, so the token never reaches the browser.

import { excerptFromSummary, prepareArticle } from '../blog/content.js';
import { PRODUCT_COPY } from '../data/productCopy.js';

const ENDPOINT = '/api/graphql';
const CUSTOMER_TOKEN_KEY = 'ltf-customer-token';

export class BigCommerceError extends Error {}

export const getCustomerToken = () => localStorage.getItem(CUSTOMER_TOKEN_KEY);
export const setCustomerToken = (token) =>
  token ? localStorage.setItem(CUSTOMER_TOKEN_KEY, token) : localStorage.removeItem(CUSTOMER_TOKEN_KEY);

export async function gql(query, variables = {}, { customer = true, headers: extraHeaders = {} } = {}) {
  const headers = { 'Content-Type': 'application/json', ...extraHeaders };
  const token = customer ? getCustomerToken() : null;
  if (token) headers['X-Bc-Customer-Access-Token'] = token;

  let res;
  try {
    res = await fetch(ENDPOINT, { method: 'POST', headers, body: JSON.stringify({ query, variables }) });
  } catch {
    throw new BigCommerceError('Could not reach the store. Check your internet connection.');
  }
  if (res.status === 401 || res.status === 403) {
    // Expired customer session: drop it and retry once as a guest.
    if (token) {
      setCustomerToken(null);
      return gql(query, variables, { customer: false });
    }
    throw new BigCommerceError('The store rejected the request (check the storefront token in .env.local).');
  }
  const json = await res.json().catch(() => ({}));
  if (json.errors?.length) throw new BigCommerceError(json.errors.map((e) => e.message).join('; '));
  if (!res.ok) throw new BigCommerceError(`Store request failed (${res.status}).`);
  return json.data;
}

// ---------------------------------------------------------------------------
// Products

const PRODUCT_CARD_FIELDS = `
  entityId
  name
  path
  prices { price { value currencyCode } salePrice { value } basePrice { value } retailPrice { value } }
  defaultImage { url(width: 640) altText }
  reviewSummary { numberOfReviews summationOfRatings }
  inventory { isInStock }
  plainTextDescription(characterLimit: 400)
  requiredCheck: productOptions(first: 10) { edges { node { isRequired } } }
`;

// Exported for server/seoPage.js, which builds product metadata from the same fields and mapProduct().
export const PRODUCT_DETAIL_FIELDS = `
  ${PRODUCT_CARD_FIELDS}
  sku
  description
  fullText: plainTextDescription(characterLimit: 2000)
  seo { metaDescription }
  availabilityV2 { status }
  images(first: 8) { edges { node { url(width: 1200) altText isDefault } } }
  categories(first: 5) { edges { node { entityId name path } } }
  productOptions(first: 20) {
    edges {
      node {
        __typename
        entityId
        displayName
        isRequired
        ... on MultipleChoiceOption {
          displayStyle
          values(first: 30) { edges { node { entityId label isDefault } } }
        }
        ... on CheckboxOption { checkedByDefault label }
        ... on DateFieldOption { earliest latest limitDateBy dateDefault: defaultValue }
        ... on TextFieldOption { textDefault: defaultValue maxLength minLength }
        ... on MultiLineTextFieldOption { textDefault: defaultValue maxLength minLength }
        ... on NumberFieldOption { numberDefault: defaultValue lowest highest isIntegerOnly limitNumberBy }
      }
    }
  }
`;

const edges = (conn) => conn?.edges?.map((e) => e.node) ?? [];
const pathToSlug = (path) => path.replace(/^\/+|\/+$/g, '');

const OPTION_TYPES = {
  MultipleChoiceOption: 'choice',
  CheckboxOption: 'checkbox',
  DateFieldOption: 'date',
  TextFieldOption: 'text',
  MultiLineTextFieldOption: 'multiline',
  NumberFieldOption: 'number',
};

function mapOption(o) {
  return {
    id: o.entityId,
    name: o.displayName,
    required: o.isRequired,
    type: OPTION_TYPES[o.__typename] ?? 'unknown',
    displayStyle: o.displayStyle,
    values: edges(o.values).map((v) => ({ id: v.entityId, label: v.label, isDefault: v.isDefault })),
    checkedByDefault: o.checkedByDefault,
    checkboxLabel: o.label,
    earliest: o.earliest,
    latest: o.latest,
    limitDateBy: o.limitDateBy,
    defaultValue: o.dateDefault ?? o.textDefault ?? o.numberDefault ?? null,
    maxLength: o.maxLength,
    minLength: o.minLength,
    lowest: o.lowest,
    highest: o.highest,
  };
}

// Text left over from setting the store up ("test", "Test Text", "Flowers") is not a description.
const MIN_DESCRIPTION = 20;
const ownText = (text) => ((text ?? '').trim().length >= MIN_DESCRIPTION ? text : '');
const ownAlt = (alt, name) => (alt && alt !== name && !/^test\b/i.test(alt) ? alt : '');

/**
 * Converts a BigCommerce product into the shape the pages use. What BigCommerce has always comes
 * first; a missing description or photo text is filled from src/data/productCopy.js.
 */
export function mapProduct(p) {
  const slug = pathToSlug(p.path);
  const copy = PRODUCT_COPY[slug];
  const price = p.prices?.price.value ?? 0;
  const was = [p.prices?.basePrice?.value, p.prices?.retailPrice?.value].find((v) => v && v > price);
  const { numberOfReviews = 0, summationOfRatings = 0 } = p.reviewSummary ?? {};
  const imageAlt = ownAlt(p.defaultImage?.altText, p.name) || copy?.alt || p.name;
  // The written photo text describes the main photo only; the others are numbered.
  const images = edges(p.images).map((i, n) => ({
    url: i.url,
    alt: ownAlt(i.altText, p.name) || (i.isDefault ? imageAlt : `${p.name}, photo ${n + 1}`),
  }));
  const options = edges(p.productOptions).map(mapOption);
  return {
    id: p.entityId,
    slug,
    name: p.name,
    price,
    currency: p.prices?.price.currencyCode,
    compareAt: was ?? null,
    image: p.defaultImage?.url ?? images[0]?.url ?? null,
    imageAlt,
    images,
    inStock: p.inventory?.isInStock ?? true,
    /** BigCommerce availability status: 'Available' | 'Preorder' | 'Unavailable' (product detail only). */
    availability: p.availabilityV2?.status ?? null,
    rating: numberOfReviews > 0 ? summationOfRatings / numberOfReviews : null,
    reviews: numberOfReviews,
    sku: p.sku,
    description: ownText(p.fullText ?? p.plainTextDescription) || copy?.text || '',
    descriptionHtml: p.description ?? '',
    /** Meta description set in BigCommerce Admin (product › SEO); empty when not set. */
    metaDescription: p.seo?.metaDescription ?? '',
    categories: edges(p.categories).map((c) => ({ id: c.entityId, name: c.name, slug: pathToSlug(c.path) })),
    options,
    /** Needs choices (e.g. delivery date) on the product page before it can go in the cart. */
    hasRequiredOptions: options.some((o) => o.required) || edges(p.requiredCheck).some((o) => o.isRequired),
  };
}

export const SORT_OPTIONS = {
  featured: { label: 'Featured', value: 'FEATURED' },
  newest: { label: 'Newest', value: 'NEWEST' },
  'best-selling': { label: 'Best selling', value: 'BEST_SELLING' },
  'price-asc': { label: 'Price: low to high', value: 'LOWEST_PRICE' },
  'price-desc': { label: 'Price: high to low', value: 'HIGHEST_PRICE' },
  name: { label: 'Name A–Z', value: 'A_TO_Z' },
};

/**
 * Product listing with server-side filtering, sorting and cursor pagination.
 * filters: { searchTerm, categoryEntityId, minPrice, maxPrice }
 */
export async function searchProducts({ searchTerm, categoryEntityId, minPrice, maxPrice, sort = 'featured', after = null, first = 24 } = {}) {
  const filters = {};
  if (searchTerm) filters.searchTerm = searchTerm;
  if (categoryEntityId) {
    filters.categoryEntityId = categoryEntityId;
    filters.searchSubCategories = true;
  }
  if (minPrice != null || maxPrice != null) {
    filters.price = {};
    if (minPrice != null) filters.price.minPrice = minPrice;
    if (maxPrice != null) filters.price.maxPrice = maxPrice;
  }
  const data = await gql(
    `query Search($filters: SearchProductsFiltersInput!, $sort: SearchProductsSortInput, $first: Int, $after: String) {
      site { search { searchProducts(filters: $filters, sort: $sort) {
        products(first: $first, after: $after) {
          collectionInfo { totalItems }
          pageInfo { hasNextPage endCursor }
          edges { node { ${PRODUCT_CARD_FIELDS} } }
        }
      } } }
    }`,
    { filters, sort: SORT_OPTIONS[sort]?.value ?? 'FEATURED', first, after },
  );
  const conn = data.site.search.searchProducts.products;
  return {
    products: edges(conn).map(mapProduct),
    total: conn.collectionInfo?.totalItems ?? null,
    hasNextPage: conn.pageInfo.hasNextPage,
    endCursor: conn.pageInfo.endCursor,
  };
}

export async function getProductBySlug(slug) {
  const data = await gql(
    `query ProductByPath($path: String!) {
      site { route(path: $path) { node { __typename ... on Product { ${PRODUCT_DETAIL_FIELDS} } } } }
    }`,
    { path: `/${slug}/` },
  );
  const node = data.site.route?.node;
  return node?.__typename === 'Product' ? mapProduct(node) : null;
}

export async function getProductsByIds(ids) {
  if (ids.length === 0) return [];
  const data = await gql(
    `query ProductsByIds($ids: [Int!], $first: Int) {
      site { products(entityIds: $ids, first: $first) { edges { node { ${PRODUCT_CARD_FIELDS} } } } }
    }`,
    { ids, first: ids.length },
  );
  const byId = new Map(edges(data.site.products).map((p) => [p.entityId, mapProduct(p)]));
  return ids.map((id) => byId.get(id)).filter(Boolean);
}

/** Featured, newest and best-selling products for the home page. */
export async function getHomeProducts(first = 8) {
  const data = await gql(
    `query Home($first: Int) {
      site {
        featuredProducts(first: $first) { edges { node { ${PRODUCT_CARD_FIELDS} } } }
        newestProducts(first: $first) { edges { node { ${PRODUCT_CARD_FIELDS} } } }
        bestSellingProducts(first: $first) { edges { node { ${PRODUCT_CARD_FIELDS} } } }
      }
    }`,
    { first },
  );
  const s = data.site;
  return {
    featured: edges(s.featuredProducts).map(mapProduct),
    newest: edges(s.newestProducts).map(mapProduct),
    bestSelling: edges(s.bestSellingProducts).map(mapProduct),
  };
}

// ---------------------------------------------------------------------------
// Categories

export async function getCategoryTree() {
  const data = await gql(`query Tree {
    site { categoryTree {
      entityId name path description productCount image { url(width: 640) altText }
      children { entityId name path productCount image { url(width: 640) altText } children { entityId name path } }
    } }
  }`);
  return data.site.categoryTree;
}

/** Category by URL path like 'flowers' or 'flowers/roses'; null if it doesn't exist in BigCommerce. */
export async function getCategoryByPath(path) {
  const data = await gql(
    `query CategoryByPath($path: String!) {
      site { route(path: $path) { node { __typename ... on Category { entityId name path description } } } }
    }`,
    { path: `/${path}/` },
  );
  const node = data.site.route?.node;
  return node?.__typename === 'Category' ? node : null;
}

/**
 * Photos of each category's best-selling products (up to 4, best first), for categories that have no
 * image of their own in BigCommerce. Resolves { [categoryId]: [{ url, altText }] } (missing = no products).
 */
export async function getCategoryCoverImages(ids) {
  const list = [...new Set(ids)].filter((id) => Number.isInteger(id));
  // Each category costs ~2,000 of BigCommerce's 10,000 query-complexity limit, so ask in batches of 4.
  const batches = [];
  for (let i = 0; i < list.length; i += 4) batches.push(list.slice(i, i + 4));
  const out = {};
  await Promise.all(
    batches.map(async (batch) => {
      const fields = batch
        .map(
          (id) => `c${id}: category(entityId: ${id}) {
            products(first: 4, sortBy: BEST_SELLING) { edges { node { name defaultImage { url(width: 640) altText } } } }
          }`,
        )
        .join('\n');
      const data = await gql(`query CategoryCovers { site { ${fields} } }`).catch(() => null);
      for (const id of batch) {
        const photos = (data?.site?.[`c${id}`]?.products?.edges ?? [])
          .map(({ node }) => node.defaultImage?.url && { url: node.defaultImage.url, altText: node.defaultImage.altText || node.name })
          .filter(Boolean);
        if (photos.length) out[id] = photos;
      }
    }),
  );
  return out;
}

// ---------------------------------------------------------------------------
// Blog (BigCommerce Admin › Storefront › Blog)
//
// The Storefront API returns only published posts, newest first — drafts are never sent to the
// site. These queries and mapBlogPost() are also used by the server (server/seoPage.js,
// server/sitemap.js), so the article page, its search metadata and the sitemap read the same data.

export const BLOG_POST_CARD_FIELDS = `
  entityId name path author tags
  publishedDate { utc }
  thumbnailImage { urlTemplate(lossy: true) urlOriginal altText }
  seo { pageTitle metaDescription }
  plainTextSummary(characterLimit: 320)
`;
export const BLOG_POST_FIELDS = `${BLOG_POST_CARD_FIELDS} htmlBody`;

export const BLOG_POSTS_QUERY = `query BlogPosts($first: Int, $after: String) {
  site { content { blog {
    name path
    posts(first: $first, after: $after, sort: NEWEST) {
      pageInfo { hasNextPage endCursor }
      collectionInfo { totalItems }
      edges { node { ${BLOG_POST_CARD_FIELDS} } }
    }
  } } }
}`;
export const BLOG_POST_QUERY = `query BlogPostByPath($path: String!) {
  site { route(path: $path) { node { __typename ... on BlogPost { ${BLOG_POST_FIELDS} } } } }
}`;
const BLOG_POST_BY_ID_QUERY = `query BlogPostById($id: Int!) {
  site { content { blog { post(entityId: $id) { ${BLOG_POST_FIELDS} } } } }
}`;

/** BigCommerce path → this site's article slug (its last segment): "/blog/seasonal-blooms/" → "seasonal-blooms". */
export const blogSlug = (path) => pathToSlug(String(path ?? '')).split('/').pop();

/**
 * A BigCommerce BlogPost as the site uses it. With `htmlBody` (article queries) the body is
 * sanitized and prepared for display (src/blog/content.js).
 */
export function mapBlogPost(p) {
  const slug = blogSlug(p.path);
  const image = p.thumbnailImage
    ? { template: p.thumbnailImage.urlTemplate, url: p.thumbnailImage.urlOriginal, alt: p.thumbnailImage.altText || p.name }
    : null;
  const post = {
    id: p.entityId,
    name: p.name,
    slug,
    path: `/blog/${slug}`,
    author: p.author?.trim() || null,
    tags: p.tags ?? [],
    publishedAt: p.publishedDate?.utc ?? null,
    image,
    seoTitle: p.seo?.pageTitle?.trim() || '',
    seoDescription: p.seo?.metaDescription?.trim() || '',
    excerpt: excerptFromSummary(p.plainTextSummary),
  };
  if (typeof p.htmlBody === 'string') post.article = prepareArticle(p.htmlBody, p.name);
  return post;
}

/**
 * One page of published posts, newest first. `run(query, variables)` sends a storefront query
 * (the browser proxy below, or the server's own client) and resolves its `data`.
 */
export async function loadBlogPosts(run, { first = 12, after = null } = {}) {
  const data = await run(BLOG_POSTS_QUERY, { first, after });
  const conn = data?.site?.content?.blog?.posts;
  return {
    posts: edges(conn).map(mapBlogPost),
    hasNextPage: Boolean(conn?.pageInfo?.hasNextPage),
    endCursor: conn?.pageInfo?.endCursor ?? null,
    total: conn?.collectionInfo?.totalItems ?? null,
  };
}

/**
 * The published post at /blog/:slug, or null if there is none. Posts whose BigCommerce URL isn't
 * under /blog/ are found by their slug in the post list.
 */
export async function loadBlogPost(run, slug) {
  if (!/^[a-z0-9][a-z0-9._~-]*$/i.test(slug ?? '')) return null;
  const data = await run(BLOG_POST_QUERY, { path: `/blog/${slug}/` });
  const node = data?.site?.route?.node;
  if (node?.__typename === 'BlogPost') return mapBlogPost(node);
  let after = null;
  for (let page = 0; page < 10; page += 1) {
    // eslint-disable-next-line no-await-in-loop
    const list = await loadBlogPosts(run, { first: 50, after });
    const match = list.posts.find((p) => p.slug === slug);
    if (match) {
      const byId = await run(BLOG_POST_BY_ID_QUERY, { id: match.id });
      const post = byId?.site?.content?.blog?.post;
      return post ? mapBlogPost(post) : null;
    }
    if (!list.hasNextPage) return null;
    after = list.endCursor;
  }
  return null;
}

const guestQuery = (query, variables) => gql(query, variables, { customer: false });

export const getBlogPosts = (options) => loadBlogPosts(guestQuery, options);
export const getBlogPostBySlug = (slug) => loadBlogPost(guestQuery, slug);

// ---------------------------------------------------------------------------
// Cart & checkout

const CART_FIELDS = `
  entityId
  currencyCode
  isTaxIncluded
  baseAmount { value }
  discountedAmount { value }
  amount { value }
  lineItems {
    totalQuantity
    physicalItems {
      entityId
      productEntityId
      variantEntityId
      name
      path
      quantity
      image { url(width: 300) altText }
      salePrice { value }
      originalPrice { value }
      extendedSalePrice { value }
      selectedOptions {
        __typename
        entityId
        name
        ... on CartSelectedMultipleChoiceOption { value valueEntityId }
        ... on CartSelectedCheckboxOption { value valueEntityId }
        ... on CartSelectedDateFieldOption { date { utc } }
        ... on CartSelectedTextFieldOption { text }
        ... on CartSelectedMultiLineTextFieldOption { text }
        ... on CartSelectedNumberFieldOption { number }
      }
    }
    digitalItems {
      entityId
      productEntityId
      variantEntityId
      name
      path
      quantity
      image { url(width: 300) altText }
      salePrice { value }
      extendedSalePrice { value }
    }
  }
`;

export async function getCart(cartId) {
  const data = await gql(`query Cart($id: String) { site { cart(entityId: $id) { ${CART_FIELDS} } } }`, { id: cartId });
  return data.site.cart;
}

export async function createCart(lineItems) {
  const data = await gql(
    `mutation CreateCart($input: CreateCartInput!) { cart { createCart(input: $input) { cart { ${CART_FIELDS} } } } }`,
    { input: { lineItems } },
  );
  return data.cart.createCart.cart;
}

export async function addCartLineItems(cartId, lineItems) {
  const data = await gql(
    `mutation AddItems($input: AddCartLineItemsInput!) { cart { addCartLineItems(input: $input) { cart { ${CART_FIELDS} } } } }`,
    { input: { cartEntityId: cartId, data: { lineItems } } },
  );
  return data.cart.addCartLineItems.cart;
}

export async function updateCartLineItem(cartId, lineItemId, lineItem) {
  const data = await gql(
    `mutation UpdateItem($input: UpdateCartLineItemInput!) { cart { updateCartLineItem(input: $input) { cart { ${CART_FIELDS} } } } }`,
    { input: { cartEntityId: cartId, lineItemEntityId: lineItemId, data: { lineItem } } },
  );
  return data.cart.updateCartLineItem.cart;
}

export async function deleteCartLineItem(cartId, lineItemId) {
  const data = await gql(
    `mutation DeleteItem($input: DeleteCartLineItemInput!) { cart { deleteCartLineItem(input: $input) { cart { ${CART_FIELDS} } } } }`,
    { input: { cartEntityId: cartId, lineItemEntityId: lineItemId } },
  );
  // Deleting the last item deletes the cart, which returns null.
  return data.cart.deleteCartLineItem.cart;
}

/** Turns cart-item selected options back into input form (needed when changing quantity). */
export function selectedOptionsToInput(selected = []) {
  const input = {};
  const push = (key, value) => {
    input[key] = [...(input[key] ?? []), value];
  };
  selected.forEach((o) => {
    switch (o.__typename) {
      case 'CartSelectedMultipleChoiceOption':
        push('multipleChoices', { optionEntityId: o.entityId, optionValueEntityId: o.valueEntityId });
        break;
      case 'CartSelectedCheckboxOption':
        push('checkboxes', { optionEntityId: o.entityId, optionValueEntityId: o.valueEntityId });
        break;
      case 'CartSelectedDateFieldOption':
        push('dateFields', { optionEntityId: o.entityId, date: o.date.utc });
        break;
      case 'CartSelectedTextFieldOption':
        push('textFields', { optionEntityId: o.entityId, text: o.text });
        break;
      case 'CartSelectedMultiLineTextFieldOption':
        push('multiLineTextFields', { optionEntityId: o.entityId, text: o.text });
        break;
      case 'CartSelectedNumberFieldOption':
        push('numberFields', { optionEntityId: o.entityId, number: o.number });
        break;
      default:
    }
  });
  return input;
}

// ---------------------------------------------------------------------------
// Delivery (checkout shipping)
//
// In BigCommerce the checkout id is the cart id. Putting a shipping consignment (address + the
// cart's physical items) on the checkout makes BigCommerce return the shipping options its
// configured shipping zones offer for that address, with their real costs. The address and the
// selected option are saved on the checkout, so the hosted checkout opens with them filled in.

// Totals are BigCommerce's own: once a delivery address is on the checkout it calculates the
// delivery charge and the taxes for that destination (store tax settings), and grandTotal is the
// amount the shopper will pay. The cart object itself has no tax or delivery amounts.
const CHECKOUT_SHIPPING_FIELDS = `
  entityId
  subtotal { value currencyCode }
  shippingCostTotal { value }
  handlingCostTotal { value }
  taxTotal { value }
  taxes { name amount { value } }
  coupons { entityId code couponType displayName status discountedAmount { value } }
  orderBasedAutoDiscountTotal { value }
  grandTotal { value currencyCode }
  shippingConsignments {
    entityId
    lineItemIds
    address { firstName lastName phone address1 address2 city stateOrProvince stateOrProvinceCode countryCode postalCode }
    availableShippingOptions { entityId description type transitTime isRecommended cost { value currencyCode } }
    selectedShippingOption { entityId description type transitTime cost { value currencyCode } }
  }
`;

/** The checkout's delivery address and shipping options (null if the cart no longer exists). */
export async function getCheckoutShipping(checkoutId) {
  const data = await gql(
    `query CheckoutShipping($id: String) { site { checkout(entityId: $id) { ${CHECKOUT_SHIPPING_FIELDS} } } }`,
    { id: checkoutId },
  );
  return data.site.checkout;
}

/**
 * Sets the delivery address for the given physical line items ([{ lineItemEntityId, quantity }]).
 * Creates the consignment, or updates it when `consignmentId` is given. Returns the checkout.
 */
export async function setCheckoutShippingAddress(checkoutId, consignmentId, address, lineItems) {
  const consignment = { address: { ...address, shouldSaveAddress: false }, lineItems };
  if (consignmentId) {
    const data = await gql(
      `mutation UpdateConsignment($input: UpdateCheckoutShippingConsignmentInput!) {
        checkout { updateCheckoutShippingConsignment(input: $input) { checkout { ${CHECKOUT_SHIPPING_FIELDS} } } }
      }`,
      { input: { checkoutEntityId: checkoutId, consignmentEntityId: consignmentId, data: { consignment } } },
    );
    return data.checkout.updateCheckoutShippingConsignment.checkout;
  }
  const data = await gql(
    `mutation AddConsignments($input: AddCheckoutShippingConsignmentsInput!) {
      checkout { addCheckoutShippingConsignments(input: $input) { checkout { ${CHECKOUT_SHIPPING_FIELDS} } } }
    }`,
    { input: { checkoutEntityId: checkoutId, data: { consignments: [consignment] } } },
  );
  return data.checkout.addCheckoutShippingConsignments.checkout;
}

export async function selectCheckoutShippingOption(checkoutId, consignmentId, shippingOptionId) {
  const data = await gql(
    `mutation SelectShipping($input: SelectCheckoutShippingOptionInput!) {
      checkout { selectCheckoutShippingOption(input: $input) { checkout { ${CHECKOUT_SHIPPING_FIELDS} } } }
    }`,
    {
      input: {
        checkoutEntityId: checkoutId,
        consignmentEntityId: consignmentId,
        data: { shippingOptionEntityId: shippingOptionId },
      },
    },
  );
  return data.checkout.selectCheckoutShippingOption.checkout;
}

// ---------------------------------------------------------------------------
// Promo codes (coupon codes created in BigCommerce › Marketing)
//
// BigCommerce does all the work: it checks the code (exists, enabled, dates, usage limits, minimum
// order, eligible products, customer groups) and calculates the discount. A refused code comes back
// as a GraphQL error, which gql() throws with BigCommerce's message. Both return the updated checkout.

export async function applyCoupon(checkoutId, couponCode) {
  const data = await gql(
    `mutation ApplyCoupon($input: ApplyCheckoutCouponInput!) {
      checkout { applyCheckoutCoupon(input: $input) { checkout { ${CHECKOUT_SHIPPING_FIELDS} } } }
    }`,
    { input: { checkoutEntityId: checkoutId, data: { couponCode } } },
  );
  return data.checkout.applyCheckoutCoupon.checkout;
}

export async function removeCoupon(checkoutId, couponCode) {
  const data = await gql(
    `mutation RemoveCoupon($input: UnapplyCheckoutCouponInput!) {
      checkout { unapplyCheckoutCoupon(input: $input) { checkout { ${CHECKOUT_SHIPPING_FIELDS} } } }
    }`,
    { input: { checkoutEntityId: checkoutId, data: { couponCode } } },
  );
  return data.checkout.unapplyCheckoutCoupon.checkout;
}

// ---------------------------------------------------------------------------
// Payment + order (server-side: /api/checkout, see server/checkout.js)
//
// The browser never sends an amount and never decides that a payment succeeded: the server creates the
// BigCommerce order, charges the Moneris card token for that order's total, and verifies the result.

export class CheckoutApiError extends Error {
  constructor(message, { status = 0, code = 'NETWORK', fields = null, details = null } = {}) {
    super(message);
    this.status = status;
    this.code = code;
    this.fields = fields;
    this.details = details;
  }
}

async function checkoutApi(body, { timeoutMs = 45_000 } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  const token = getCustomerToken();
  if (token) headers['X-Bc-Customer-Access-Token'] = token;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  let res;
  try {
    res = await fetch('/api/checkout', { method: 'POST', headers, body: JSON.stringify(body), signal: controller.signal });
  } catch (e) {
    throw new CheckoutApiError(
      e?.name === 'AbortError'
        ? 'The store is taking too long to respond. Please check your connection and try again.'
        : 'We couldn’t reach the store. Please check your internet connection and try again.',
      { code: e?.name === 'AbortError' ? 'TIMEOUT' : 'NETWORK' },
    );
  } finally {
    clearTimeout(timer);
  }
  const json = await res.json().catch(() => null);
  if (!res.ok) {
    const err = json?.error ?? {};
    throw new CheckoutApiError(err.message || 'Something went wrong. Please try again.', {
      status: res.status,
      code: err.code || 'UNEXPECTED',
      fields: err.fields ?? null,
      details: err,
    });
  }
  return json;
}

/**
 * Saves billing details and creates (or reuses) the BigCommerce order. Resolves
 * { status: 'ready', orderId, amount, currencyCode, environment, tokenization: { src, origin } }
 * — or { status: 'complete', order } if this bag's earlier order turns out to be paid already.
 */
export const startPayment = ({ cartId, orderId, contact, billing }) =>
  checkoutApi({ action: 'start', cartId, orderId: orderId ?? null, contact, billing });

/**
 * Charges the order with the Moneris Hosted Tokenization temporary token (server-side; the server uses the
 * order's own total). Resolves { status }: 'complete' | 'declined' | 'not_charged' | 'payment_unknown' |
 * 'paid_unrecorded'. Never charges an order that is already paid.
 */
export const payWithToken = ({ cartId, orderId, dataKey }) =>
  checkoutApi({ action: 'pay', cartId, orderId, dataKey }, { timeoutMs: 90_000 });

/**
 * Read-only check of an order's payment: 'complete' | 'not_paid' | 'in_progress' | 'payment_unknown'.
 */
export const finalizePayment = ({ cartId, orderId }) => checkoutApi({ action: 'finalize', cartId, orderId });

/** Countries (with provinces/states) as configured in the store's BigCommerce geography settings. */
export async function getCountries() {
  const data = await gql(
    'query Countries { geography { countries { code name stateRequired statesOrProvinces { name abbreviation } } } }',
    {},
    { customer: false },
  );
  return data.geography.countries ?? [];
}

// ---------------------------------------------------------------------------
// Wishlist (signed-in customers only — BigCommerce stores it on the customer account)

const WISHLIST_FIELDS = 'entityId name items(first: 50) { edges { node { entityId productEntityId } } }';

const mapWishlist = (w) =>
  w ? { id: w.entityId, items: edges(w.items).map((i) => ({ itemId: i.entityId, productId: i.productEntityId })) } : null;

/** The customer's first wishlist, or null if they have none yet. */
export async function getCustomerWishlist() {
  const data = await gql(`query Wishlists { customer { wishlists(first: 1) { edges { node { ${WISHLIST_FIELDS} } } } } }`);
  return mapWishlist(edges(data.customer?.wishlists)[0]);
}

export async function createWishlist(productIds) {
  const data = await gql(
    `mutation CreateWishlist($input: CreateWishlistInput!) { wishlist { createWishlist(input: $input) { result { ${WISHLIST_FIELDS} } } } }`,
    { input: { name: 'My Wishlist', isPublic: false, items: productIds.map((id) => ({ productEntityId: id })) } },
  );
  return mapWishlist(data.wishlist.createWishlist.result);
}

export async function addWishlistItems(wishlistId, productIds) {
  const data = await gql(
    `mutation AddWishlistItems($input: AddWishlistItemsInput!) { wishlist { addWishlistItems(input: $input) { result { ${WISHLIST_FIELDS} } } } }`,
    { input: { entityId: wishlistId, items: productIds.map((id) => ({ productEntityId: id })) } },
  );
  return mapWishlist(data.wishlist.addWishlistItems.result);
}

export async function deleteWishlistItems(wishlistId, itemIds) {
  const data = await gql(
    `mutation DeleteWishlistItems($input: DeleteWishlistItemsInput!) { wishlist { deleteWishlistItems(input: $input) { result { ${WISHLIST_FIELDS} } } } }`,
    { input: { entityId: wishlistId, itemEntityIds: itemIds } },
  );
  return mapWishlist(data.wishlist.deleteWishlistItems.result);
}

// ---------------------------------------------------------------------------
// Newsletter

/**
 * Subscribes an email to the BigCommerce newsletter. Throws BigCommerceError with the store's message.
 * Called only when a visitor submits a newsletter signup form, so it sends the marketing-consent
 * marker: after BigCommerce accepts the signup, the server (server/graphqlProxy.js →
 * server/omnisend.js) also adds the subscriber to Omnisend. The marker is never sent to BigCommerce.
 */
export async function subscribeNewsletter(email) {
  const data = await gql(
    `mutation Subscribe($input: CreateSubscriberInput!) {
      newsletter { subscribe(input: $input) { errors { __typename ... on Error { message } } } }
    }`,
    { input: { email } },
    { customer: false, headers: { 'X-LTF-Marketing-Consent': 'newsletter-signup' } },
  );
  const errors = data.newsletter.subscribe.errors;
  if (errors.length) {
    const already = errors.some((e) => e.__typename === 'CreateSubscriberAlreadyExistsError');
    if (already) return { alreadySubscribed: true };
    throw new BigCommerceError(errors.map((e) => e.message).join('; '));
  }
  return { alreadySubscribed: false };
}

// ---------------------------------------------------------------------------
// Custom quote requests
//
// Sent with BigCommerce's own contact-form email (submitContactUs). BigCommerce emails each
// submission to the address in the "Email Questions to" field of the store's Contact Form web page
// (Storefront → Web Pages), so the recipient is set there — no email keys exist in this app.

let contactPageIdPromise = null;

/** Entity id of the store's Contact Form web page (submitContactUs requires one), or null. */
function getContactPageId() {
  contactPageIdPromise ??= gql(
    `query ContactPage {
      site { content { pages(first: 50) { edges { node { __typename ... on ContactPage { entityId } } } } } }
    }`,
    {},
    { customer: false },
  )
    .then((data) => edges(data.site.content.pages).find((p) => p.__typename === 'ContactPage')?.entityId ?? null)
    .catch((e) => {
      contactPageIdPromise = null; // retry on the next request
      throw e;
    });
  return contactPageIdPromise;
}

/**
 * Sends a custom quote request through BigCommerce. Resolves only when BigCommerce accepts it
 * (returns no errors); otherwise throws BigCommerceError with the reason.
 */
export async function submitQuoteRequest({ name, email, phone, eventType, eventDate, budget, message }) {
  const pageEntityId = await getContactPageId();
  if (!pageEntityId) {
    contactPageIdPromise = null; // the page may be created later
    throw new BigCommerceError('Online quote requests aren’t set up yet (the store has no Contact Form page).');
  }
  const comments = [
    'CUSTOM QUOTE REQUEST',
    '',
    `Customer name: ${name}`,
    `Customer email: ${email}`,
    `Phone number: ${phone || 'Not provided'}`,
    `Event / Service: ${eventType}`,
    `Event date: ${eventDate || 'Not provided'}`,
    `Estimated budget: ${budget}`,
    '',
    'Colour palette, venue & floral vision:',
    message || 'Not provided',
  ].join('\n');

  const data = await gql(
    `mutation SubmitQuote($input: SubmitContactUsInput!) {
      submitContactUs(input: $input) { errors { __typename ... on Error { message } } }
    }`,
    {
      input: {
        pageEntityId,
        data: { fullName: name, email, phoneNumber: phone || null, comments },
      },
    },
    { customer: false },
  );
  const errors = data.submitContactUs.errors;
  if (errors.length) throw new BigCommerceError(errors.map((e) => e.message).join('; '));
}

// ---------------------------------------------------------------------------
// Customers

const CUSTOMER_FIELDS = 'entityId firstName lastName email phone';

export async function login(email, password, guestCartId) {
  const data = await gql(
    `mutation Login($email: String!, $password: String!, $cart: String) {
      login(email: $email, password: $password, guestCartEntityId: $cart) {
        customerAccessToken { value expiresAt }
        customer { ${CUSTOMER_FIELDS} }
        cart { entityId }
      }
    }`,
    { email, password, cart: guestCartId ?? null },
    { customer: false },
  );
  const result = data.login;
  setCustomerToken(result.customerAccessToken?.value ?? null);
  return { customer: result.customer, cartId: result.cart?.entityId ?? null };
}

export async function logout() {
  try {
    await gql('mutation Logout { logout { result } }');
  } finally {
    setCustomerToken(null);
  }
}

export async function registerCustomer({ firstName, lastName, email, password }) {
  const data = await gql(
    `mutation Register($input: RegisterCustomerInput!) {
      customer { registerCustomer(input: $input) {
        customer { ${CUSTOMER_FIELDS} }
        errors { __typename ... on Error { message } }
      } }
    }`,
    { input: { firstName, lastName, email, password } },
    { customer: false },
  );
  const result = data.customer.registerCustomer;
  if (result.errors?.length) throw new BigCommerceError(result.errors.map((e) => e.message).join('; '));
  return result.customer;
}

export async function getCustomer() {
  if (!getCustomerToken()) return null;
  const data = await gql(`query Me { customer { ${CUSTOMER_FIELDS} } }`);
  return data.customer;
}

export async function getCustomerOrders(first = 20) {
  const data = await gql(
    `query Orders($first: Int) {
      customer { orders(first: $first) { edges { node {
        entityId
        orderedAt { utc }
        status { label }
        totalIncTax { value currencyCode }
        totalProductQuantity
      } } } }
    }`,
    { first },
  );
  return edges(data.customer?.orders);
}

// Order tracking. Everything is read through `customer.orders`, which BigCommerce scopes to the
// signed-in customer's own access token — a customer can only ever see their own orders. (The
// site-level `site.order` lookup is deliberately not used.) Status, shipments, carrier and tracking
// are exactly what BigCommerce has on the order; nothing is generated here.
const ORDER_DETAIL_FIELDS = `
  entityId
  orderedAt { utc }
  updatedAt { utc }
  status { value label }
  totalProductQuantity
  isTaxIncluded
  subTotal { value currencyCode }
  shippingCostTotal { value }
  handlingCostTotal { value }
  taxTotal { value }
  totalIncTax { value currencyCode }
  customerMessage
  consignments {
    shipping(first: 10) { edges { node {
      entityId
      shippingMethodName
      shippingAddress { firstName lastName company address1 address2 city stateOrProvince postalCode country }
      lineItems(first: 50) { edges { node {
        entityId name quantity
        image { url(width: 160) altText }
        subTotalSalePrice { value }
        productOptions { name value }
      } } }
      shipments(first: 10) { edges { node {
        entityId
        shippedAt { utc }
        shippingProviderName
        shippingMethodName
        tracking {
          __typename
          ... on OrderShipmentNumberAndUrlTracking { number url }
          ... on OrderShipmentNumberOnlyTracking { number }
          ... on OrderShipmentUrlOnlyTracking { url }
        }
      } } }
    } } }
  }
`;

/**
 * One of the signed-in customer's orders with delivery and tracking details, or null when the
 * customer has no such order (or isn't signed in). `customer.orders` can't be filtered by id, so
 * this pages through the customer's own orders (newest first) until it finds it.
 */
export async function getCustomerOrderDetails(orderId, { pageSize = 25, maxPages = 8 } = {}) {
  let after = null;
  for (let page = 0; page < maxPages; page += 1) {
    const data = await gql(
      `query OrderDetails($first: Int, $after: String) {
        customer { orders(first: $first, after: $after) {
          pageInfo { hasNextPage endCursor }
          edges { node { ${ORDER_DETAIL_FIELDS} } }
        } }
      }`,
      { first: pageSize, after },
    );
    const orders = data.customer?.orders;
    if (!orders) return null; // not signed in
    const match = edges(orders).find((o) => o.entityId === Number(orderId));
    if (match) return match;
    if (!orders.pageInfo?.hasNextPage) return null;
    after = orders.pageInfo.endCursor;
  }
  return null;
}

/** The signed-in customer's recent orders with shipment/tracking details (newest first). */
export async function getCustomerOrdersWithTracking(first = 20) {
  const data = await gql(
    `query OrdersTracking($first: Int) {
      customer { orders(first: $first) { edges { node { ${ORDER_DETAIL_FIELDS} } } } }
    }`,
    { first },
  );
  return data.customer ? edges(data.customer.orders) : null;
}
