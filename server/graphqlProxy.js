// Production version of the dev proxy in vite.config.js.
//
// The browser POSTs to /api/graphql; this handler forwards the request to the BigCommerce
// Storefront GraphQL API and adds the secret storefront token from the server's environment, so
// the token never reaches the browser. It mirrors the dev proxy's rules: only JSON POSTs, only the
// headers BigCommerce needs (a browser Origin makes BigCommerce reject the private token), and the
// customer's own session token when one is sent.
//
// It uses only standard Request / Response / fetch, so it runs on Node 18+, Vercel, Netlify
// Functions and Cloudflare Workers. Hosts call it through a small adapter (see api/graphql.js).

import { MARKETING_CONSENT_HEADER, NEWSLETTER_CONSENT_VALUE, subscriptionOutcome, syncNewsletterContact } from './omnisend.js';

const MAX_BODY_BYTES = 100_000;

// ---------------------------------------------------------------------------------------------
// Operation allowlist
//
// The storefront token is private, so the proxy only forwards the GraphQL operations this site
// actually sends (src/api/bigcommerce.js and src/api/catalog.js). Every request must contain
// exactly one named query/mutation from this list. When the site adds a new operation, add its
// name here too. Requests are forwarded unchanged — this only decides whether to forward.
export const ALLOWED_OPERATIONS = new Set([
  // queries
  'All', 'BlogPostById', 'BlogPostByPath', 'BlogPosts', 'Cart', 'CategoryByPath', 'CategoryCovers', 'CheckoutShipping', 'ContactPage', 'Countries',
  'Home', 'Me', 'OrderDetails', 'Orders', 'OrdersTracking', 'ProductByPath', 'ProductsByIds', 'Search', 'Tree',
  'Wishlists',
  // mutations
  'AddConsignments', 'AddItems', 'AddWishlistItems', 'ApplyCoupon', 'CreateCart', 'CreateWishlist',
  'DeleteItem', 'DeleteWishlistItems', 'Login', 'Logout', 'Register', 'RemoveCoupon', 'SelectShipping', 'SubmitQuote',
  'Subscribe', 'UpdateConsignment', 'UpdateItem',
]);

/**
 * Finds the top-level definitions of a GraphQL document (ignoring strings, comments and nested
 * selections). Returns [{ type, name }] — e.g. [{ type: 'mutation', name: 'Login' }].
 */
function topLevelDefinitions(query) {
  const defs = [];
  let depth = 0; // selection-set nesting
  let parens = 0; // variable definitions / arguments (may contain `{` object literals)
  let awaitingBody = false; // saw `query Name` / `mutation Name`, its `{` not reached yet
  let i = 0;
  while (i < query.length) {
    const ch = query[i];
    if (ch === '#') {
      while (i < query.length && query[i] !== '\n') i += 1;
      continue;
    }
    if (ch === '"') {
      const block = query.startsWith('"""', i);
      i += block ? 3 : 1;
      while (i < query.length && !(block ? query.startsWith('"""', i) : query[i] === '"')) i += query[i] === '\\' ? 2 : 1;
      i += block ? 3 : 1;
      continue;
    }
    if (ch === '(') parens += 1;
    else if (ch === ')') parens -= 1;
    else if (parens === 0 && ch === '{') {
      if (depth === 0) {
        if (!awaitingBody) defs.push({ type: 'query', name: null }); // anonymous `{ ... }` shorthand
        awaitingBody = false;
      }
      depth += 1;
    } else if (parens === 0 && ch === '}') {
      depth -= 1;
    } else if (depth === 0 && parens === 0 && /[A-Za-z_]/.test(ch)) {
      const word = /^[A-Za-z_]\w*/.exec(query.slice(i))[0];
      if (!awaitingBody && ['query', 'mutation', 'subscription', 'fragment'].includes(word)) {
        const name = /^\s*([A-Za-z_]\w*)?/.exec(query.slice(i + word.length))[1] ?? null;
        defs.push({ type: word, name });
        awaitingBody = true;
      }
      i += word.length;
      continue;
    }
    i += 1;
  }
  return defs;
}

/** Returns null when the request may be forwarded, otherwise the reason it is refused. */
export function checkOperation(payload) {
  const defs = topLevelDefinitions(payload.query);
  const operations = defs.filter((d) => d.type !== 'fragment');
  if (operations.length !== 1) return 'Exactly one GraphQL operation is allowed per request.';
  const [op] = operations;
  if (op.type === 'subscription' || !op.name || !ALLOWED_OPERATIONS.has(op.name)) return 'This operation is not allowed.';
  if (payload.operationName != null && payload.operationName !== op.name) return 'This operation is not allowed.';
  if (/__schema|__type\b/.test(payload.query)) return 'Introspection is not allowed.'; // __typename is fine
  return null;
}

// ---------------------------------------------------------------------------------------------
// Rate limiting (per client IP, per server instance)
//
// Best-effort protection against abuse of the private token: brute-forcing logins, mass account
// creation, spamming the newsletter / quote-request email, and guessing promo codes. Limits are
// generous for real shoppers. Serverless instances don't share memory, so for hard guarantees also enable your
// host's rate limiting / firewall (e.g. Vercel Firewall rules on /api/graphql).
const WINDOW_MS = 10 * 60 * 1000;
const LIMITS = {
  Login: 10, // per IP per 10 minutes
  Register: 5,
  Subscribe: 5,
  SubmitQuote: 5,
  ApplyCoupon: 10, // promo code attempts (stops code guessing)
  '*': 600, // all operations combined
};
const hits = new Map(); // `${ip}|${bucket}` -> { count, resetAt }

function clientIp(request) {
  const forwarded = request.headers.get('x-forwarded-for');
  return (forwarded ? forwarded.split(',')[0] : request.headers.get('x-real-ip') || 'unknown').trim();
}

/** Returns the number of seconds to wait when over the limit, otherwise 0. */
export function rateLimit(ip, operationName, now = Date.now()) {
  if (hits.size > 10_000) {
    for (const [k, v] of hits) if (v.resetAt <= now) hits.delete(k);
  }
  const buckets = LIMITS[operationName] ? ['*', operationName] : ['*'];
  for (const bucket of buckets) {
    const k = `${ip}|${bucket}`;
    let entry = hits.get(k);
    if (!entry || entry.resetAt <= now) {
      entry = { count: 0, resetAt: now + WINDOW_MS };
      hits.set(k, entry);
    }
    entry.count += 1;
    if (entry.count > LIMITS[bucket]) return Math.ceil((entry.resetAt - now) / 1000);
  }
  return 0;
}

function reply(status, message, extraHeaders = {}) {
  return new Response(JSON.stringify({ errors: [{ message }] }), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...extraHeaders },
  });
}

/**
 * @param {Request} request
 * @param {Record<string, string | undefined>} env  BIGCOMMERCE_STORE_HASH, BIGCOMMERCE_CHANNEL_ID,
 *   BIGCOMMERCE_STOREFRONT_TOKEN, and optionally OMNISEND_API_KEY (newsletter sync, server/omnisend.js)
 * @returns {Promise<Response>}
 */
export async function handleGraphqlProxy(request, env) {
  if (request.method !== 'POST') {
    const res = reply(405, 'Method not allowed.');
    res.headers.set('Allow', 'POST');
    return res;
  }

  const storeHash = (env.BIGCOMMERCE_STORE_HASH || '').trim();
  const channelId = (env.BIGCOMMERCE_CHANNEL_ID || '1').trim();
  const token = (env.BIGCOMMERCE_STOREFRONT_TOKEN || '').trim();
  // Validated because they become part of the upstream host name.
  if (!/^[a-z0-9]+$/i.test(storeHash) || !/^\d+$/.test(channelId) || !token) {
    console.error('[graphql proxy] BigCommerce environment variables are missing or invalid.');
    return reply(500, 'The store connection is not configured.');
  }

  if (!(request.headers.get('content-type') || '').toLowerCase().includes('application/json')) {
    return reply(415, 'Expected a JSON request.');
  }
  const declared = Number(request.headers.get('content-length') || 0);
  if (declared > MAX_BODY_BYTES) return reply(413, 'Request too large.');

  const body = await request.text();
  if (body.length > MAX_BODY_BYTES) return reply(413, 'Request too large.');
  let payload;
  try {
    payload = JSON.parse(body);
  } catch {
    return reply(400, 'Invalid JSON.');
  }
  if (!payload || typeof payload.query !== 'string') return reply(400, 'Missing GraphQL query.');

  const refused = checkOperation(payload);
  if (refused) return reply(400, refused);

  const operationName = topLevelDefinitions(payload.query).find((d) => d.type !== 'fragment').name;
  const retryAfter = rateLimit(clientIp(request), operationName);
  if (retryAfter) {
    return reply(429, 'Too many requests. Please wait a few minutes and try again.', { 'Retry-After': String(retryAfter) });
  }

  const headers = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
    Authorization: `Bearer ${token}`,
    'User-Agent': 'letstalk-flowers-storefront-proxy',
  };
  const customerToken = request.headers.get('x-bc-customer-access-token');
  if (customerToken) headers['X-Bc-Customer-Access-Token'] = customerToken;

  let upstream;
  try {
    upstream = await fetch(`https://store-${storeHash}-${channelId}.mybigcommerce.com/graphql`, {
      method: 'POST',
      headers,
      body,
    });
  } catch (error) {
    console.error('[graphql proxy] Could not reach BigCommerce:', error?.message);
    return reply(502, 'Could not reach the store.');
  }

  const responseText = await upstream.text();

  // Newsletter signup: once BigCommerce has accepted it, also send the subscriber to Omnisend
  // (Welcome workflow). Awaited so serverless hosts don't stop it mid-request; it never throws and
  // never changes the response, so the visitor gets BigCommerce's answer either way.
  if (operationName === 'Subscribe' && upstream.ok) {
    const outcome = subscriptionOutcome(responseText);
    if (outcome) {
      const ip = clientIp(request);
      await syncNewsletterContact(
        {
          email: payload.variables?.input?.email,
          outcome,
          hasConsent: request.headers.get(MARKETING_CONSENT_HEADER) === NEWSLETTER_CONSENT_VALUE,
          ip: ip === 'unknown' ? undefined : ip,
          userAgent: request.headers.get('user-agent') || undefined,
        },
        env,
      );
    }
  }

  return new Response(responseText, {
    status: upstream.status,
    headers: {
      'Content-Type': upstream.headers.get('content-type') || 'application/json',
      'Cache-Control': 'no-store',
    },
  });
}
