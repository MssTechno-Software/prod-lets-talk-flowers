// Tests for the checkout server (server/checkout.js): order creation, the Moneris Hosted Tokenization
// purchase (res_purchase_cc), Status Check, duplicate-charge protection and recovery. Run with `npm test`.
// Never calls BigCommerce or Moneris: fetch is replaced by an in-memory fake of both APIs, so these tests
// check OUR logic — not the real sandboxes.
import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  assertCheckoutReady,
  handleCheckout,
  parseReceipt,
  purchaseXml,
  readLedger,
  readPurchase,
  validateDetails,
} from '../server/checkout.js';

const CART = '11111111-2222-4333-8444-555555555555';
const OTHER_CART = '99999999-2222-4333-8444-555555555555';
const ENV = {
  BIGCOMMERCE_STORE_HASH: 'abc123',
  BIGCOMMERCE_CHANNEL_ID: '1',
  BIGCOMMERCE_STOREFRONT_TOKEN: 'sf-token',
  BIGCOMMERCE_ACCESS_TOKEN: 'mgmt-secret',
  MONERIS_STORE_ID: 'store-secret',
  MONERIS_API_TOKEN: 'moneris-secret',
  MONERIS_PROFILE_ID: 'htTESTPROFILE01',
};
const SECRETS = ['mgmt-secret', 'moneris-secret', 'store-secret', 'sf-token'];
const CONTACT = { email: 'pat@example.com', firstName: 'Pat', lastName: 'Lee', phone: '416-555-0123' };
const BILLING = { address1: '1 Main St', address2: '', city: 'Toronto', stateOrProvince: 'Ontario', stateOrProvinceCode: 'ON', countryCode: 'CA', postalCode: 'M4J 1L2' };
const TOKEN = 'ot-mtNKdu8NcxDoChqOJKZJZ1BOB';
const TOKEN2 = 'ot-PLa88dGe5uSy8TwbI9BeMqur1';

const tag = (xml, name) => new RegExp(`<${name}>([^<]*)</${name}>`).exec(xml)?.[1] ?? null;
const receiptXml = (fields) =>
  `<?xml version="1.0" standalone="yes"?><response><receipt>${Object.entries(fields)
    .map(([k, v]) => `<${k}>${v}</${k}>`)
    .join('')}</receipt></response>`;

/** Moneris test-gateway answers, by name. */
const MONERIS = {
  approve: (r) => receiptXml({ ReceiptId: r.orderId, ReferenceNum: '660123450010690030', ResponseCode: '027', ISO: '01', AuthCode: '489642', TransTime: '10:00:00', TransDate: '2026-12-04', TransType: '00', Complete: 'true', Message: 'APPROVED * =', TransAmount: r.amount, CardType: 'V', TransID: '8291-0_20', TimedOut: 'false' }),
  decline: (r) => receiptXml({ ReceiptId: r.orderId, ReferenceNum: '660123450010690031', ResponseCode: '481', ISO: '05', AuthCode: '', Complete: 'true', Message: 'DECLINED * =', TransAmount: r.amount, CardType: 'V', TransID: '8292-0_20', TimedOut: 'false' }),
  error: () => receiptXml({ ReceiptId: 'null', ReferenceNum: 'null', ResponseCode: 'null', Complete: 'false', Message: 'Invalid data key', TransAmount: 'null', TimedOut: 'false' }),
  wrongAmount: (r) => MONERIS.approve({ ...r, amount: '1.00' }),
  found: (r) => MONERIS.approve(r).replace('</receipt>', '<status_code>027</status_code><status_message>Found</status_message></receipt>'),
  notFound: () => receiptXml({ ReceiptId: 'null', ResponseCode: 'null', Complete: 'false', Message: 'null', TimedOut: 'false', status_code: '999', status_message: 'Not found' }),
  timeout: () => {
    throw Object.assign(new Error('The operation was aborted'), { name: 'AbortError' });
  },
};

/** In-memory BigCommerce + Moneris. `opts.moneris`: list of answers, one per gateway call (last repeats). */
function fakeWorld(opts = {}) {
  const state = {
    customerId: 7,
    checkout: opts.checkout === null ? null : {
      id: CART,
      grand_total: 10,
      cart: { id: CART, customer_id: opts.cartCustomerId ?? 7, line_items: { physical_items: [{ id: 'li-1', quantity: 1 }], digital_items: [] } },
      billing_address: null,
      consignments: [
        {
          id: 'con-1',
          line_item_ids: ['li-1'],
          shipping_address: { first_name: 'Sam', last_name: 'Rose', phone: '4165550000', address1: '2 Elm', city: 'Toronto', state_or_province_code: 'ON', country_code: 'CA', postal_code: 'M4J 1L2' },
          available_shipping_options: [{ id: 'opt-1' }],
          selected_shipping_option: opts.noOption ? null : { id: 'opt-1' },
        },
      ],
    },
    orders: new Map(),
    nextOrderId: 500,
    gatewayCalls: [], // every Moneris request: { orderId, amount, dataKey, statusCheck, xml }
    calls: [],
    cartDeleted: false,
  };
  const answers = [...(opts.moneris ?? ['approve'])];
  const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

  const fetch = async (url, init = {}) => {
    const method = init.method || 'GET';
    const u = new URL(url);
    state.calls.push({ url, method, body: init.body, headers: init.headers });

    if (u.hostname.endsWith('mybigcommerce.com')) {
      const customer = init.headers['X-Bc-Customer-Access-Token'] === 'good-customer' ? { entityId: state.customerId, email: 'pat@example.com' } : null;
      return json({ data: { customer } });
    }
    if (u.hostname.endsWith('moneris.com') || u.hostname.endsWith('moneris.io')) {
      const xml = init.body;
      const request = {
        orderId: tag(xml, 'order_id'),
        amount: tag(xml, 'amount'),
        dataKey: tag(xml, 'data_key'),
        cryptType: tag(xml, 'crypt_type'),
        statusCheck: tag(xml, 'status_check') === 'true',
        url,
        xml,
      };
      state.gatewayCalls.push(request);
      const answer = answers.length > 1 ? answers.shift() : answers[0];
      return new Response(MONERIS[answer](request), { status: 200, headers: { 'content-type': 'text/xml' } });
    }
    // BigCommerce management API
    const body = init.body ? JSON.parse(init.body) : undefined;
    const path = u.pathname.replace('/stores/abc123', '');
    if (path === `/v3/checkouts/${CART}` && method === 'GET') return state.checkout ? json({ data: state.checkout }) : json({ title: 'Not found' }, 404);
    if (path === `/v3/checkouts/${CART}/billing-address` && method === 'POST') {
      state.checkout.billing_address = { id: 'bill-1', ...body };
      return json({ data: state.checkout });
    }
    if (path.startsWith(`/v3/checkouts/${CART}/billing-address/`) && method === 'PUT') {
      state.checkout.billing_address = { id: 'bill-1', ...body };
      return json({ data: state.checkout });
    }
    if (path === `/v3/checkouts/${CART}/orders` && method === 'POST') {
      const id = state.nextOrderId++;
      state.orders.set(id, { id, cart_id: CART, customer_id: state.customerId, status_id: 0, status: 'Incomplete', total_inc_tax: String(state.checkout.grand_total), currency_code: 'CAD', staff_notes: '', billing_address: { first_name: 'Pat', email: 'pat@example.com' }, date_created: 'Fri, 04 Dec 2026 10:00:00 +0000' });
      return json({ data: { id } });
    }
    const orderMatch = /^\/v2\/orders\/(\d+)(\/products|\/shipping_addresses)?$/.exec(path);
    if (orderMatch) {
      const order = state.orders.get(Number(orderMatch[1]));
      if (!order) return json([{ message: 'not found' }], 404);
      if (orderMatch[2] === '/products') return json([{ id: 1, name: 'Roses', quantity: 1, total_inc_tax: '9.0000', product_options: [] }]);
      if (orderMatch[2] === '/shipping_addresses') return json([{ first_name: 'Sam', street_1: '2 Elm', city: 'Toronto', shipping_method: 'Local delivery', cost_inc_tax: '1.00' }]);
      if (method === 'PUT') {
        if (opts.statusUpdateFails && body.status_id) return json([{ message: 'boom' }], 500);
        Object.assign(order, body, body.status_id === 11 ? { status: 'Awaiting Fulfillment' } : {});
        return json(order);
      }
      return json(structuredClone(order));
    }
    if (path === `/v3/carts/${CART}` && method === 'DELETE') {
      state.cartDeleted = true;
      return new Response(null, { status: 204 });
    }
    return json({ title: `unexpected ${method} ${path}` }, 500);
  };
  return { state, fetch };
}

const logs = [];
const call = (world, body, { token = 'good-customer', env = ENV } = {}) =>
  handleCheckout(
    new Request('https://example.test/api/checkout', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-bc-customer-access-token': token, 'x-forwarded-for': `203.0.113.${Math.floor(Math.random() * 250)}` },
      body: JSON.stringify(body),
    }),
    env,
    { fetch: world.fetch, log: (...args) => logs.push(JSON.stringify(args)) },
  );
const start = async (world, extra = {}) => (await call(world, { action: 'start', cartId: CART, contact: CONTACT, billing: BILLING, ...extra })).json();
const pay = (world, orderId, dataKey = TOKEN, extra = {}) => call(world, { action: 'pay', cartId: CART, orderId, dataKey, ...extra });
const charges = (world) => world.state.gatewayCalls.filter((c) => !c.statusCheck);

// ---------------------------------------------------------------------------------------------- config / auth

test('missing configuration answers 503 with variable names only; MONERIS_CHECKOUT_ID is not required', async () => {
  const res = await call(fakeWorld(), { action: 'start' }, { env: { ...ENV, BIGCOMMERCE_ACCESS_TOKEN: '', MONERIS_PROFILE_ID: '' } });
  assert.equal(res.status, 503);
  const text = await res.text();
  assert.match(text, /BIGCOMMERCE_ACCESS_TOKEN/);
  assert.match(text, /MONERIS_PROFILE_ID/);
  assert.doesNotMatch(text, /MONERIS_CHECKOUT_ID/);
  for (const secret of SECRETS) assert.ok(!text.includes(secret));
});

test('requires a signed-in customer (verified server-side)', async () => {
  const res = await call(fakeWorld(), { action: 'pay', cartId: CART, orderId: 500, dataKey: TOKEN }, { token: 'bogus' });
  assert.equal(res.status, 401);
  assert.equal((await res.json()).error.code, 'SIGN_IN_REQUIRED');
});

test('unknown actions are refused', async () => {
  const res = await call(fakeWorld(), { action: 'refund' });
  assert.equal(res.status, 400);
});

// ---------------------------------------------------------------------------------------------- start

test('start: expired / missing cart', async () => {
  const res = await call(fakeWorld({ checkout: null }), { action: 'start', cartId: CART, contact: CONTACT, billing: BILLING });
  assert.equal(res.status, 404);
  assert.equal((await res.json()).error.code, 'CART_NOT_FOUND');
});

test('start: no delivery option selected is refused', async () => {
  const res = await call(fakeWorld({ noOption: true }), { action: 'start', cartId: CART, contact: CONTACT, billing: BILLING });
  assert.equal(res.status, 409);
  assert.equal((await res.json()).error.code, 'DELIVERY_OPTION_REQUIRED');
});

test('start: invalid contact / billing details come back per field', async () => {
  const res = await call(fakeWorld(), { action: 'start', cartId: CART, contact: { ...CONTACT, email: 'nope' }, billing: { ...BILLING, postalCode: '123' } });
  assert.equal(res.status, 422);
  const { error } = await res.json();
  assert.ok(error.fields.email);
  assert.ok(error.fields.billingPostalCode);
});

test('start: a bag on another account is refused', async () => {
  const res = await call(fakeWorld({ cartCustomerId: 0 }), { action: 'start', cartId: CART, contact: CONTACT, billing: BILLING });
  assert.equal(res.status, 403);
});

test('start: creates the order and returns its total + the production card form; no charge, no secrets', async () => {
  const world = fakeWorld();
  const body = await start(world, { amount: '0.01' });
  assert.equal(body.status, 'ready');
  assert.equal(body.orderId, 500);
  assert.equal(body.amount, '10.00');
  assert.equal(body.currencyCode, 'CAD');
  assert.equal(body.environment, 'prod');
  assert.equal(body.tokenization.origin, 'https://www3.moneris.com');
  const src = new URL(body.tokenization.src);
  assert.equal(src.origin + src.pathname, 'https://www3.moneris.com/HPPtoken/index.php');
  assert.equal(src.searchParams.get('id'), 'htTESTPROFILE01');
  assert.equal(src.searchParams.get('pmmsg'), 'true');
  assert.equal(src.searchParams.get('enable_exp'), '1');
  assert.equal(src.searchParams.get('enable_cvd'), '1');
  assert.equal(world.state.gatewayCalls.length, 0, 'nothing is sent to Moneris before Pay');
  assert.equal(world.state.checkout.billing_address.email, 'pat@example.com');
  const text = JSON.stringify(body);
  for (const secret of SECRETS) assert.ok(!text.includes(secret));
});

test('start: retry reuses the unpaid order; a changed total gets a new order', async () => {
  const world = fakeWorld();
  const first = await start(world);
  const second = await start(world, { orderId: first.orderId });
  assert.equal(second.orderId, first.orderId);
  assert.equal(world.state.orders.size, 1);
  world.state.checkout.grand_total = 8;
  const third = await start(world, { orderId: first.orderId });
  assert.notEqual(third.orderId, first.orderId);
  assert.equal(third.amount, '8.00');
});

// ---------------------------------------------------------------------------------------------- pay

test('pay: approved → exactly one res_purchase_cc for the ORDER total, order recorded, cart deleted', async () => {
  const world = fakeWorld();
  const { orderId } = await start(world);
  const res = await pay(world, orderId, TOKEN, { amount: '0.01' }); // a browser-sent amount is ignored
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.status, 'complete');
  assert.equal(body.order.orderId, orderId);
  assert.equal(body.order.payment.reference, '660123450010690030');

  const [charge, ...more] = world.state.gatewayCalls;
  assert.equal(more.length, 0, 'one Moneris call');
  assert.equal(charge.url, 'https://mpg1.moneris.io:443/gateway2/servlet/MpgRequest');
  assert.match(charge.xml, /<res_purchase_cc>/);
  assert.equal(charge.amount, '10.00');
  assert.equal(charge.dataKey, TOKEN);
  assert.equal(charge.cryptType, '7');
  assert.match(charge.orderId, /^LTF-500-[a-z0-9]+$/);
  assert.equal(charge.statusCheck, false);

  const order = world.state.orders.get(orderId);
  assert.equal(order.status_id, 11);
  assert.equal(order.payment_provider_id, '660123450010690030');
  assert.deepEqual(readLedger(order.staff_notes).map((a) => a.outcome), ['paid']);
  assert.equal(world.state.cartDeleted, true);
  const text = JSON.stringify(body);
  for (const secret of SECRETS) assert.ok(!text.includes(secret));
});

test('pay twice (double click / replay) on a paid order never charges again', async () => {
  const world = fakeWorld();
  const { orderId } = await start(world);
  await pay(world, orderId);
  const again = await (await pay(world, orderId, TOKEN2)).json();
  assert.equal(again.status, 'complete');
  assert.equal(charges(world).length, 1);
  const restart = await start(world, { orderId }); // and "Continue to payment" again just shows the order
  assert.equal(restart.status, 'complete');
  assert.equal(charges(world).length, 1);
});

test('pay: declined → not charged, order unpaid, bag kept; retry with a new card is allowed', async () => {
  const world = fakeWorld({ moneris: ['decline', 'approve'] });
  const { orderId } = await start(world);
  const declined = await (await pay(world, orderId)).json();
  assert.equal(declined.status, 'declined');
  assert.match(declined.message, /declined/);
  assert.equal(world.state.orders.get(orderId).status_id, 0);
  assert.equal(world.state.cartDeleted, false);

  const retry = await (await pay(world, orderId, TOKEN2)).json();
  assert.equal(retry.status, 'complete');
  const [first, second] = charges(world);
  assert.notEqual(first.orderId, second.orderId, 'each attempt has its own Moneris order_id');
  assert.deepEqual(readLedger(world.state.orders.get(orderId).staff_notes).map((a) => a.outcome), ['declined', 'paid']);
});

test('pay: Moneris did not process it (ResponseCode null) → not_charged, retry allowed', async () => {
  const world = fakeWorld({ moneris: ['error', 'approve'] });
  const { orderId } = await start(world);
  assert.equal((await (await pay(world, orderId)).json()).status, 'not_charged');
  assert.equal((await (await pay(world, orderId, TOKEN2)).json()).status, 'complete');
});

test('pay: timeout → ONE Status Check (same order_id) finds the approval → recorded, no second charge', async () => {
  const world = fakeWorld({ moneris: ['timeout', 'found'] });
  const { orderId } = await start(world);
  const body = await (await pay(world, orderId)).json();
  assert.equal(body.status, 'complete');
  const [charge, check] = world.state.gatewayCalls;
  assert.equal(world.state.gatewayCalls.length, 2);
  assert.equal(check.statusCheck, true);
  assert.equal(check.orderId, charge.orderId);
  assert.equal(check.amount, charge.amount);
});

test('pay: timeout → Status Check "Not found" → not_charged; a new attempt is allowed', async () => {
  const world = fakeWorld({ moneris: ['timeout', 'notFound', 'approve'] });
  const { orderId } = await start(world);
  assert.equal((await (await pay(world, orderId)).json()).status, 'not_charged');
  assert.equal((await (await pay(world, orderId, TOKEN2)).json()).status, 'complete');
});

test('pay: result still unknown after the Status Check → blocked from charging again until staff check', async () => {
  const world = fakeWorld({ moneris: ['timeout', 'timeout'] });
  const { orderId } = await start(world);
  const body = await (await pay(world, orderId)).json();
  assert.equal(body.status, 'payment_unknown');
  assert.match(world.state.orders.get(orderId).staff_notes, /\[Moneris\] UNKNOWN LTF-500-/);

  const before = world.state.gatewayCalls.length;
  const again = await pay(world, orderId, TOKEN2);
  assert.equal(again.status, 409);
  assert.equal((await again.json()).error.code, 'PAYMENT_UNKNOWN');
  assert.equal(world.state.gatewayCalls.length, before, 'no new Moneris call');
  const startAgain = await call(world, { action: 'start', cartId: CART, orderId, contact: CONTACT, billing: BILLING });
  assert.equal(startAgain.status, 409);
  const status = await (await call(world, { action: 'finalize', cartId: CART, orderId })).json();
  assert.equal(status.status, 'payment_unknown');
});

test('pay: Status Check not enabled (no status fields) + decline → treated as unknown, never as "not charged"', async () => {
  const world = fakeWorld({ moneris: ['timeout', 'decline'] });
  const { orderId } = await start(world);
  assert.equal((await (await pay(world, orderId)).json()).status, 'payment_unknown');
});

test('pay: approval for a different amount → not recorded as paid, flagged unknown', async () => {
  const world = fakeWorld({ moneris: ['wrongAmount'] });
  const { orderId } = await start(world);
  assert.equal((await (await pay(world, orderId)).json()).status, 'payment_unknown');
  assert.equal(world.state.orders.get(orderId).status_id, 0);
});

test('pay: total changed after "Continue to payment" → refused before any charge', async () => {
  const world = fakeWorld();
  const { orderId } = await start(world);
  world.state.checkout.grand_total = 12;
  const res = await pay(world, orderId);
  assert.equal(res.status, 409);
  assert.equal((await res.json()).error.code, 'TOTAL_CHANGED');
  assert.equal(world.state.gatewayCalls.length, 0);
});

test('pay: malformed token / someone else’s order / other bag → refused before any charge', async () => {
  const world = fakeWorld();
  const { orderId } = await start(world);
  assert.equal((await pay(world, orderId, '4242424242424242')).status, 400);
  assert.equal((await call(world, { action: 'pay', cartId: OTHER_CART, orderId, dataKey: TOKEN })).status, 403);
  world.state.orders.get(orderId).customer_id = 99;
  assert.equal((await pay(world, orderId)).status, 403);
  assert.equal(world.state.gatewayCalls.length, 0);
});

test('pay: an attempt already running for this order → PAYMENT_IN_PROGRESS, no second charge', async () => {
  const world = fakeWorld();
  const { orderId } = await start(world);
  world.state.orders.get(orderId).staff_notes = `[Moneris] attempt LTF-${orderId}-abc $10.00 LIVE at ${new Date().toISOString()}`;
  const res = await pay(world, orderId);
  assert.equal(res.status, 409);
  assert.equal((await res.json()).error.code, 'PAYMENT_IN_PROGRESS');
  assert.equal(world.state.gatewayCalls.length, 0);
});

test('pay: approved but BigCommerce won’t record it → paid_unrecorded with the reference; never charged again', async () => {
  const world = fakeWorld({ statusUpdateFails: true });
  const { orderId } = await start(world);
  const body = await (await pay(world, orderId)).json();
  assert.equal(body.status, 'paid_unrecorded');
  assert.equal(body.payment.reference, '660123450010690030');
  assert.equal(world.state.cartDeleted, false, 'bag only cleared after the order is recorded');
  const again = await pay(world, orderId, TOKEN2);
  assert.equal(again.status, 409);
  assert.equal(charges(world).length, 1);
});

// ---------------------------------------------------------------------------------------------- finalize

test('finalize: read-only status — not_paid before paying, complete after; someone else’s cart refused', async () => {
  const world = fakeWorld();
  const { orderId } = await start(world);
  assert.equal((await (await call(world, { action: 'finalize', cartId: CART, orderId })).json()).status, 'not_paid');
  assert.equal((await call(world, { action: 'finalize', cartId: OTHER_CART, orderId })).status, 403);
  await pay(world, orderId);
  assert.equal((await (await call(world, { action: 'finalize', cartId: CART, orderId })).json()).status, 'complete');
  assert.equal(world.state.gatewayCalls.length, 1);
});

// ---------------------------------------------------------------------------------------------- helpers / logs

test('helpers: XML request escaping, receipt parsing, readiness and validation', () => {
  const xml = purchaseXml({ storeId: 's<1>', apiToken: 't&2' }, { dataKey: TOKEN, orderNo: 'LTF-1-a', custId: 'bc-7', amount: '1.00' }, true);
  assert.match(xml, /<store_id>s&lt;1&gt;<\/store_id><api_token>t&amp;2<\/api_token><status_check>true<\/status_check><res_purchase_cc>/);
  const r = parseReceipt(MONERIS.approve({ orderId: 'LTF-1-a', amount: '1.00' }));
  assert.equal(readPurchase(r, { orderNo: 'LTF-1-a', totalCents: 100 }).state, 'approved');
  assert.equal(readPurchase(r, { orderNo: 'LTF-1-b', totalCents: 100 }).state, 'mismatch');
  assert.equal(readPurchase(parseReceipt(MONERIS.decline({ orderId: 'x', amount: '1.00' })), { orderNo: 'x', totalCents: 100 }).state, 'declined');
  assert.equal(readPurchase(parseReceipt(MONERIS.error()), { orderNo: 'x', totalCents: 100 }).state, 'not_charged');
  assert.throws(() => assertCheckoutReady(null), /expired/);
  assert.deepEqual(validateDetails(CONTACT, BILLING).errors, {});
});

test('logs never contain tokens, API secrets or card tokens', () => {
  const all = logs.join('\n');
  for (const secret of [...SECRETS, TOKEN, TOKEN2]) assert.ok(!all.includes(secret), `log leaked ${secret}`);
});
