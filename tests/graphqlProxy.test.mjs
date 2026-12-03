// Tests for the production GraphQL proxy (server/graphqlProxy.js). Run with `npm test`
// (Node's built-in test runner; no dependencies). Never calls BigCommerce: fetch is stubbed.
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import assert from 'node:assert/strict';

import { ALLOWED_OPERATIONS, checkOperation, handleGraphqlProxy, rateLimit } from '../server/graphqlProxy.js';

const ENV = { BIGCOMMERCE_STORE_HASH: 'abc123', BIGCOMMERCE_CHANNEL_ID: '1', BIGCOMMERCE_STOREFRONT_TOKEN: 'test-token' };

const post = (body, headers = {}) =>
  new Request('https://example.test/api/graphql', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-forwarded-for': headers.ip ?? '203.0.113.1', ...headers },
    body: JSON.stringify(body),
  });

test('every operation the site sends is on the allowlist (guards against blocking a new feature)', () => {
  const sources = ['src/api/bigcommerce.js', 'src/api/catalog.js'].map((f) => readFileSync(f, 'utf8')).join('\n');
  const used = [...sources.matchAll(/\b(query|mutation)\s+([A-Za-z_]\w*)\s*[({]/g)].map((m) => m[2]);
  assert.ok(used.length >= 31, `expected to find the site's operations, found ${used.length}`);
  const missing = used.filter((name) => !ALLOWED_OPERATIONS.has(name));
  assert.deepEqual(missing, [], `add these to ALLOWED_OPERATIONS: ${missing.join(', ')}`);
});

test('allows the site’s real query shapes', () => {
  assert.equal(checkOperation({ query: 'query Cart($id: String) { site { cart(entityId: $id) { entityId } } }' }), null);
  assert.equal(
    checkOperation({
      query: `mutation Login($email: String!, $password: String!, $cart: String) {
        login(email: $email, password: $password, guestCartEntityId: $cart) { customer { entityId } }
      }`,
    }),
    null,
  );
  assert.equal(checkOperation({ query: 'mutation Subscribe($input: CreateSubscriberInput!) { newsletter { subscribe(input: $input) { errors { __typename ... on Error { message } } } } }' }), null);
});

test('refuses unknown, anonymous, multiple, subscription and introspection operations', () => {
  assert.ok(checkOperation({ query: 'query Steal { site { settings { storeName } } }' }));
  assert.ok(checkOperation({ query: '{ site { products { edges { node { name } } } } }' }));
  assert.ok(checkOperation({ query: 'query Cart { site { cart { entityId } } } query Other { site { id } }' }));
  assert.ok(checkOperation({ query: 'subscription Cart { x }' }));
  assert.ok(checkOperation({ query: 'query Home { __schema { types { name } } }' }));
  assert.ok(checkOperation({ query: 'query Home { site { id } }', operationName: 'Other' }));
});

test('strings, comments and object literals do not confuse the operation parser', () => {
  assert.equal(checkOperation({ query: '# query Evil { x }\nquery Search($t: String = "{ mutation Evil }") { site { id } }' }), null);
  assert.equal(checkOperation({ query: 'query Search($f: SearchProductsFiltersInput = { searchTerm: "x" }) { site { id } }' }), null);
});

test('rate limits login attempts per IP but not other shoppers', () => {
  const now = 1_000_000;
  for (let i = 0; i < 10; i += 1) assert.equal(rateLimit('198.51.100.7', 'Login', now), 0);
  assert.ok(rateLimit('198.51.100.7', 'Login', now) > 0, '11th login in 10 minutes is refused');
  assert.equal(rateLimit('198.51.100.8', 'Login', now), 0, 'another IP is unaffected');
  assert.equal(rateLimit('198.51.100.7', 'Login', now + 10 * 60 * 1000 + 1), 0, 'window resets');
});

test('allows promo code apply / remove and rate limits promo code attempts per IP', () => {
  assert.equal(
    checkOperation({
      query: `mutation ApplyCoupon($input: ApplyCheckoutCouponInput!) {
        checkout { applyCheckoutCoupon(input: $input) { checkout { entityId } } }
      }`,
    }),
    null,
  );
  assert.equal(
    checkOperation({
      query: `mutation RemoveCoupon($input: UnapplyCheckoutCouponInput!) {
        checkout { unapplyCheckoutCoupon(input: $input) { checkout { entityId } } }
      }`,
    }),
    null,
  );
  const now = 2_000_000;
  for (let i = 0; i < 10; i += 1) assert.equal(rateLimit('198.51.100.20', 'ApplyCoupon', now), 0);
  assert.ok(rateLimit('198.51.100.20', 'ApplyCoupon', now) > 0, '11th promo code attempt in 10 minutes is refused');
  assert.equal(rateLimit('198.51.100.20', 'RemoveCoupon', now), 0, 'removing a code is not limited by attempts');
  assert.equal(rateLimit('198.51.100.21', 'ApplyCoupon', now), 0, 'another IP is unaffected');
});

test('forwards an allowed request unchanged, with the server token and customer token', async () => {
  const realFetch = globalThis.fetch;
  let seen;
  globalThis.fetch = async (url, init) => {
    seen = { url, init };
    return new Response('{"data":{"site":{"cart":null}}}', { status: 200, headers: { 'content-type': 'application/json' } });
  };
  try {
    const body = { query: 'query Cart($id: String) { site { cart(entityId: $id) { entityId } } }', variables: { id: 'c1' } };
    const res = await handleGraphqlProxy(post(body, { 'x-bc-customer-access-token': 'cust' }), ENV);
    assert.equal(res.status, 200);
    assert.equal(await res.text(), '{"data":{"site":{"cart":null}}}');
    assert.equal(seen.url, 'https://store-abc123-1.mybigcommerce.com/graphql');
    assert.equal(seen.init.body, JSON.stringify(body), 'request body forwarded byte-for-byte');
    assert.equal(seen.init.headers.Authorization, 'Bearer test-token');
    assert.equal(seen.init.headers['X-Bc-Customer-Access-Token'], 'cust');
  } finally {
    globalThis.fetch = realFetch;
  }
});

test('refused requests never reach BigCommerce', async () => {
  const realFetch = globalThis.fetch;
  let called = false;
  globalThis.fetch = async () => {
    called = true;
    return new Response('{}');
  };
  try {
    const res = await handleGraphqlProxy(post({ query: 'query Evil { site { id } }' }), ENV);
    assert.equal(res.status, 400);
    assert.match((await res.json()).errors[0].message, /not allowed/);
    const quote = { query: 'mutation SubmitQuote($input: SubmitContactUsInput!) { submitContactUs(input: $input) { errors { __typename } } }' };
    for (let i = 0; i < 5; i += 1) await handleGraphqlProxy(post(quote, { ip: '192.0.2.50' }), ENV); // allowed
    called = false;
    const last = await handleGraphqlProxy(post(quote, { ip: '192.0.2.50' }), ENV); // 6th in 10 minutes
    assert.equal(last.status, 429);
    assert.ok(Number(last.headers.get('Retry-After')) > 0);
    assert.equal(called, false);
  } finally {
    globalThis.fetch = realFetch;
  }
});
