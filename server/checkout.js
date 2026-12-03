// Server side of the on-site checkout (/checkout): BigCommerce order + Moneris Hosted Tokenization payment.
//
// Everything privileged happens here, never in the browser:
//   - the BigCommerce management API token (orders, checkouts, carts),
//   - the Moneris store_id / api_token,
//   - the amount charged (always read back from the BigCommerce order, never sent by the browser),
//   - the charge itself and the decision that it succeeded (Moneris Gateway API, server-to-server).
// Card details are typed only into Moneris's Hosted Tokenization iframe; the browser receives a temporary
// token ("data key", valid 15 minutes) and this code charges that token. Card data never reaches us.
//
// Flow (POST /api/checkout, JSON { action, ... }):
//   start    — checks the BigCommerce checkout (items, delivery address + selected delivery option on
//              every item, recipient), saves the billing address, creates the BigCommerce order (status
//              Incomplete = awaiting payment; reused on retries while it still matches). Returns the order
//              total and where to load the Moneris card form (MONERIS_PROFILE_ID).
//   pay      — { cartId, orderId, dataKey }: re-checks owner, order status and total, then sends exactly ONE
//              Moneris "Purchase with Vault" (res_purchase_cc) for the order's total, verifies the receipt
//              and records the payment on the BigCommerce order (Awaiting Fulfillment), then deletes the cart.
//   finalize — { cartId, orderId }: read-only status of an order (refresh / closed tab / "check again").
//
// Duplicate-charge protection without a database — the BigCommerce order's staff notes are the ledger:
//   "[Moneris] attempt <order_no> …" is written (and read back) BEFORE a charge is sent, and one outcome line
//   ("paid" / "declined" / "not-charged" / "UNKNOWN") after it. A new charge is refused while an attempt has
//   no outcome or ended UNKNOWN (only staff, after checking Moneris, can clear that). After a decline or a
//   not-charged result a new attempt (new order_no) is allowed. A paid order is never charged again.
//   An uncertain Moneris answer (timeout / no response) is resolved with Moneris's Status Check — the same
//   transaction resent with <status_check>true</status_check>, which reports the original instead of
//   charging again (Moneris Gateway API guide, ch. 16) — never with a blind retry.
//
// Uses only standard fetch / Request / Response (Node 18+, Vercel).

const MAX_BODY_BYTES = 20_000;
const BC_API = 'https://api.bigcommerce.com/stores';
// Moneris Gateway API, production (live payments only; Moneris-Gateway-API-PHP mpgClasses.php: MONERIS_HOST, MONERIS_FILE).
const GATEWAY_URL = 'https://mpg1.moneris.io:443/gateway2/servlet/MpgRequest';
// Hosted Tokenization card form, production (Moneris Hosted Solutions setup guide).
const TOKENIZATION_ORIGIN = 'https://www3.moneris.com';
const GATEWAY_TIMEOUT_MS = 30_000;
const STATUS_INCOMPLETE = 0;
const STATUS_AWAITING_FULFILLMENT = 11;
// Order statuses that mean "paid / being handled" — an order in one of these is never charged again.
const PAID_STATUSES = new Set([2, 3, 8, 9, 10, 11]);
const ORDER_NO_PREFIX = 'LTF';
// An attempt with no outcome younger than this is treated as still running (a parallel request).
const IN_PROGRESS_MS = 3 * 60 * 1000;

/** Error with an HTTP status and a code the page understands; `message` is safe to show shoppers. */
export class CheckoutError extends Error {
  constructor(status, code, message, extra = {}) {
    super(message);
    this.status = status;
    this.code = code;
    this.extra = extra;
  }
}

// ---------------------------------------------------------------------------------------------
// Configuration

export function readConfig(env) {
  const storeHash = (env.BIGCOMMERCE_STORE_HASH || '').trim();
  const channelId = (env.BIGCOMMERCE_CHANNEL_ID || '1').trim();
  const config = {
    storeHash,
    channelId,
    storefrontToken: (env.BIGCOMMERCE_STOREFRONT_TOKEN || '').trim(),
    accessToken: (env.BIGCOMMERCE_ACCESS_TOKEN || '').trim(),
    moneris: {
      storeId: (env.MONERIS_STORE_ID || '').trim(),
      apiToken: (env.MONERIS_API_TOKEN || '').trim(),
      profileId: (env.MONERIS_PROFILE_ID || '').trim(),
      // Production only: every charge is a live payment.
      environment: 'prod',
    },
  };
  const missing = [];
  if (!/^[a-z0-9]+$/i.test(storeHash)) missing.push('BIGCOMMERCE_STORE_HASH');
  if (!/^\d+$/.test(channelId)) missing.push('BIGCOMMERCE_CHANNEL_ID');
  if (!config.storefrontToken) missing.push('BIGCOMMERCE_STOREFRONT_TOKEN');
  if (!config.accessToken) missing.push('BIGCOMMERCE_ACCESS_TOKEN');
  if (!config.moneris.storeId) missing.push('MONERIS_STORE_ID');
  if (!config.moneris.apiToken) missing.push('MONERIS_API_TOKEN');
  if (!/^[A-Za-z0-9]{6,40}$/.test(config.moneris.profileId)) missing.push('MONERIS_PROFILE_ID');
  config.missing = missing;
  return config;
}

/**
 * Where the browser loads the Moneris card form (the profile ID is not a secret).
 *
 * Look only: the form is styled through Moneris's own Hosted Tokenization parameters (display_labels,
 * *_label, css_*). Its markup is a flat list — label, input, label, input, label, input — directly in
 * <body>, so css_body makes <body> a two-column grid: the card number spans both columns, and expiry +
 * security code sit side by side on row 4 (their labels auto-place on row 3). The page sets the iframe
 * height to match (.co-ht-frame in checkout.css). display_labels=1 shows visible labels; Moneris has no
 * option for labels and placeholders together, so the expected format is part of the label text.
 */
export function tokenizationForm(config) {
  const origin = TOKENIZATION_ORIGIN;
  const params = new URLSearchParams({
    id: config.moneris.profileId,
    pmmsg: 'true', // only accept the "tokenize" message
    enable_exp: '1',
    enable_cvd: '1',
    display_labels: '1',
    pan_label: 'Card number',
    exp_label: 'Expiry (MM/YY)',
    cvd_label: 'Security code (CVV)',
    enable_exp_formatting: '1',
    enable_cc_formatting: '1',
    css_body:
      'font-family:-apple-system,BlinkMacSystemFont,Segoe UI,Roboto,Helvetica,Arial,sans-serif;margin:0;padding:2px 2px 4px;' +
      'background:transparent;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);column-gap:12px;',
    css_input_label:
      'display:block;margin:0 0 7px;font-size:12.5px;line-height:16px;font-weight:600;color:#3c423e;' +
      'white-space:nowrap;overflow:hidden;text-overflow:ellipsis;',
    css_textbox:
      'box-sizing:border-box;width:100%;height:50px;padding:0 14px;font-size:16px;letter-spacing:0.02em;' +
      'border:1px solid #d9d2c3;border-radius:12px;background:#fff;color:#1f2421;' +
      'outline-color:#5a6216;caret-color:#5a6216;box-shadow:0 1px 2px rgba(31,36,33,0.04);',
    css_textbox_pan: 'grid-column:1/-1;margin-bottom:18px;',
    css_textbox_exp: 'grid-column:1;grid-row:4;',
    css_textbox_cvd: 'grid-column:2;grid-row:4;',
  });
  return { src: `${origin}/HPPtoken/index.php?${params}`, origin };
}

// ---------------------------------------------------------------------------------------------
// Helpers

const cents = (v) => Math.round(Number.parseFloat(v) * 100);
const money = (c) => (c / 100).toFixed(2);
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
// Hosted Tokenization temporary tokens look like "ot-mtNKdu8NcxDoChqOJKZJZ1BOB".
const DATA_KEY = /^ot-[A-Za-z0-9_-]{8,64}$/;
const EMAIL = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/;

const str = (v, max = 255) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

/** Validates the shopper's contact + billing details (the browser checks too; this is the authority). */
export function validateDetails(contact = {}, billing = {}) {
  const errors = {};
  const c = {
    email: str(contact.email, 255),
    firstName: str(contact.firstName, 60),
    lastName: str(contact.lastName, 60),
    phone: str(contact.phone, 30),
  };
  if (!EMAIL.test(c.email)) errors.email = 'Enter a valid email address.';
  if (!c.firstName) errors.firstName = 'Enter your first name.';
  if (!c.lastName) errors.lastName = 'Enter your last name.';
  if (c.phone.replace(/\D/g, '').length < 10) errors.phone = 'Enter a phone number with area code.';

  const b = {
    address1: str(billing.address1, 100),
    address2: str(billing.address2, 100),
    city: str(billing.city, 60),
    stateOrProvince: str(billing.stateOrProvince, 60),
    stateOrProvinceCode: str(billing.stateOrProvinceCode, 10),
    countryCode: str(billing.countryCode, 2).toUpperCase(),
    postalCode: str(billing.postalCode, 20),
  };
  if (!b.address1) errors.billingAddress1 = 'Enter the billing street address.';
  if (!b.city) errors.billingCity = 'Enter the billing city.';
  if (!/^[A-Z]{2}$/.test(b.countryCode)) errors.billingCountry = 'Choose the billing country.';
  if (!b.postalCode) errors.billingPostalCode = 'Enter the billing postal code.';
  if (b.countryCode === 'CA' && !/^[A-Z]\d[A-Z] ?\d[A-Z]\d$/i.test(b.postalCode)) {
    errors.billingPostalCode = 'Enter a valid Canadian postal code.';
  }
  return { errors, contact: c, billing: b };
}

// ---------------------------------------------------------------------------------------------
// BigCommerce (management REST API + storefront GraphQL for the customer check)

function bigcommerce(config, fetchImpl) {
  const base = `${BC_API}/${config.storeHash}`;
  async function call(method, path, body) {
    let res;
    try {
      res = await fetchImpl(`${base}${path}`, {
        method,
        headers: {
          'X-Auth-Token': config.accessToken,
          Accept: 'application/json',
          'Content-Type': 'application/json',
        },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
    } catch (e) {
      throw new CheckoutError(502, 'STORE_UNREACHABLE', 'We couldn’t reach the store. Please try again.', { cause: e?.message });
    }
    if (res.status === 204) return null;
    const text = await res.text();
    let json = null;
    try {
      json = text ? JSON.parse(text) : null;
    } catch {
      json = null;
    }
    if (!res.ok) {
      // Log status + BigCommerce's error title only (no tokens, no customer data).
      const title = Array.isArray(json) ? json[0]?.message : json?.title || json?.message;
      const err = new CheckoutError(res.status === 404 ? 404 : 502, `BC_${res.status}`, 'The store couldn’t process this step.');
      err.upstream = { status: res.status, path: path.replace(/[0-9a-f-]{36}/gi, ':id'), title };
      throw err;
    }
    return json;
  }
  return {
    getCheckout: (id) => call('GET', `/v3/checkouts/${id}?include=consignments.available_shipping_options`).then((r) => r?.data ?? null),
    addBillingAddress: (id, address) => call('POST', `/v3/checkouts/${id}/billing-address`, address),
    updateBillingAddress: (id, addressId, address) => call('PUT', `/v3/checkouts/${id}/billing-address/${addressId}`, address),
    createOrder: (id) => call('POST', `/v3/checkouts/${id}/orders`).then((r) => r?.data?.id),
    getOrder: (orderId) => call('GET', `/v2/orders/${orderId}`),
    getOrderProducts: (orderId) => call('GET', `/v2/orders/${orderId}/products?limit=250`),
    getOrderShipping: (orderId) => call('GET', `/v2/orders/${orderId}/shipping_addresses`),
    updateOrder: (orderId, data) => call('PUT', `/v2/orders/${orderId}`, data),
    deleteCart: (id) => call('DELETE', `/v3/carts/${id}`),
  };
}

/** The signed-in customer for a storefront customer access token (null if none / expired). */
async function getCustomer(config, customerToken, fetchImpl) {
  if (!customerToken) return null;
  let res;
  try {
    res = await fetchImpl(`https://store-${config.storeHash}-${config.channelId}.mybigcommerce.com/graphql`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        Authorization: `Bearer ${config.storefrontToken}`,
        'X-Bc-Customer-Access-Token': customerToken,
        'User-Agent': 'letstalk-flowers-checkout',
      },
      body: JSON.stringify({ query: 'query Me { customer { entityId email } }' }),
    });
  } catch {
    throw new CheckoutError(502, 'STORE_UNREACHABLE', 'We couldn’t reach the store. Please try again.');
  }
  if (!res.ok) return null;
  const json = await res.json().catch(() => null);
  return json?.data?.customer ?? null;
}

// ---------------------------------------------------------------------------------------------
// Moneris Gateway API (server-to-server XML)

const xmlEscape = (v) =>
  String(v ?? '').replace(/[<>&'"]/g, (ch) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' })[ch]);

/** Text Moneris accepts in cust_id: drops the characters it refuses (<>$%=?^{}[]\) and trims to `max`. */
const monerisText = (v, max) =>
  String(v ?? '')
    .replace(/[<>$%=?^"{}[\]\\]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max);

/** The Purchase with Vault (res_purchase_cc) request; `statusCheck` resends it as a Status Check. */
export function purchaseXml({ storeId, apiToken }, { dataKey, orderNo, custId, amount }, statusCheck = false) {
  return (
    '<?xml version="1.0" encoding="UTF-8"?>' +
    '<request>' +
    `<store_id>${xmlEscape(storeId)}</store_id>` +
    `<api_token>${xmlEscape(apiToken)}</api_token>` +
    (statusCheck ? '<status_check>true</status_check>' : '') +
    '<res_purchase_cc>' +
    `<data_key>${xmlEscape(dataKey)}</data_key>` +
    `<order_id>${xmlEscape(orderNo)}</order_id>` +
    `<cust_id>${xmlEscape(custId)}</cust_id>` +
    `<amount>${xmlEscape(amount)}</amount>` +
    '<crypt_type>7</crypt_type>' +
    '</res_purchase_cc>' +
    '</request>'
  );
}

/** The receipt fields of a Moneris XML response ("null" → null). */
export function parseReceipt(xml) {
  const field = (name) => {
    const m = new RegExp(`<${name}>([^<]*)</${name}>`).exec(xml);
    if (!m) return null;
    const v = m[1].trim();
    return v === '' || v.toLowerCase() === 'null' ? null : v;
  };
  return {
    receiptId: field('ReceiptId'),
    referenceNum: field('ReferenceNum'),
    responseCode: field('ResponseCode'),
    iso: field('ISO'),
    authCode: field('AuthCode'),
    transTime: field('TransTime'),
    transDate: field('TransDate'),
    message: field('Message'),
    complete: field('Complete'),
    transAmount: field('TransAmount'),
    cardType: field('CardType'),
    transId: field('TransID'),
    timedOut: field('TimedOut'),
    statusCode: field('status_code') ?? field('StatusCode'),
    statusMessage: field('status_message') ?? field('StatusMessage'),
  };
}

/**
 * Sends one Moneris request. Resolves { receipt } — or { uncertain: true } when we can't know what Moneris
 * did (network error, timeout, unreadable answer, or Moneris's own TimedOut flag).
 */
async function gateway(config, xml, fetchImpl) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), GATEWAY_TIMEOUT_MS);
  let text;
  try {
    const res = await fetchImpl(GATEWAY_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/xml', 'User-Agent': 'letstalk-flowers-checkout NODE - 1.0' },
      body: xml,
      signal: controller.signal,
    });
    text = await res.text();
    if (!res.ok) return { uncertain: true, why: `http ${res.status}` };
  } catch (e) {
    return { uncertain: true, why: e?.name === 'AbortError' ? 'timeout' : 'network' };
  } finally {
    clearTimeout(timer);
  }
  if (!/<receipt>/i.test(text || '')) return { uncertain: true, why: 'no receipt' };
  const receipt = parseReceipt(text);
  if (receipt.timedOut === 'true') return { uncertain: true, why: 'moneris timed out', receipt };
  return { receipt };
}

/**
 * Interprets a receipt for OUR attempt. ResponseCode < 50 approved, >= 50 declined, null = not sent for
 * authorization (Gateway API guide, "Financial transaction response codes").
 */
export function readPurchase(receipt, { orderNo, totalCents }) {
  if (!receipt) return { state: 'uncertain' };
  const code = receipt.responseCode == null ? null : Number.parseInt(receipt.responseCode, 10);
  if (code == null || Number.isNaN(code)) return { state: 'not_charged', message: receipt.message };
  if (code >= 50) return { state: 'declined', responseCode: receipt.responseCode, message: receipt.message };
  if (receipt.complete !== 'true') return { state: 'uncertain' };
  if (receipt.receiptId !== orderNo) return { state: 'mismatch', reason: 'order_id' };
  if (cents(receipt.transAmount) !== totalCents) return { state: 'mismatch', reason: 'amount' };
  return {
    state: 'approved',
    orderNo,
    transactionNo: receipt.transId || '',
    referenceNo: receipt.referenceNum || '',
    approvalCode: receipt.authCode || '',
    amount: money(cents(receipt.transAmount)),
    cardType: receipt.cardType || '',
    responseCode: receipt.responseCode,
    dateTime: [receipt.transDate, receipt.transTime].filter(Boolean).join(' '),
  };
}

/** Reads a Status Check answer: Found (0–49) → the original receipt; Not found → nothing was charged. */
export function readStatusCheck(receipt, attempt) {
  if (!receipt) return { state: 'uncertain' };
  const message = (receipt.statusMessage || '').toLowerCase();
  if (message === 'found') return readPurchase(receipt, attempt);
  if (message === 'not found' || (receipt.statusCode != null && Number(receipt.statusCode) >= 50)) {
    return { state: 'not_charged', message: 'Status Check: not found' };
  }
  // No status fields: Status Check isn't enabled for this store, so Moneris treated the resend as a new
  // transaction with the same order_id. Only an approval of exactly this attempt is conclusive; a decline or
  // error here could be Moneris refusing the duplicate order_id of a charge that DID go through.
  const r = readPurchase(receipt, attempt);
  return r.state === 'approved' ? r : { state: 'uncertain' };
}

// ---------------------------------------------------------------------------------------------
// Payment ledger (lines in the BigCommerce order's staff notes)

const LEDGER_LINE = /^\[Moneris\] (attempt|paid|declined|not-charged|UNKNOWN) (LTF-\d+-[a-z0-9]+)(?: .*?)?(?: at (\S+))?[ \t]*\r?$/gm;

/** { attempts: [{ orderNo, at, outcome }] } in note order. */
export function readLedger(notes) {
  const attempts = new Map();
  for (const m of String(notes || '').matchAll(LEDGER_LINE)) {
    const [, kind, orderNo, at] = m;
    if (kind === 'attempt') attempts.set(orderNo, { orderNo, at: at ? Date.parse(at) : 0, outcome: null });
    else if (attempts.has(orderNo)) attempts.get(orderNo).outcome = kind;
    else attempts.set(orderNo, { orderNo, at: 0, outcome: kind });
  }
  return [...attempts.values()];
}

/** Throws unless a new charge may start on this order (nothing open, nothing unknown). */
export function assertNoOpenAttempt(notes, now = Date.now()) {
  for (const a of readLedger(notes)) {
    if (a.outcome === 'UNKNOWN' || (a.outcome == null && now - a.at >= IN_PROGRESS_MS)) {
      throw new CheckoutError(
        409,
        'PAYMENT_UNKNOWN',
        'We couldn’t confirm the result of an earlier payment attempt for this order, so we won’t charge your card again. Please call us so we can check it with our payment provider.',
        { orderNo: a.orderNo },
      );
    }
    if (a.outcome == null) {
      throw new CheckoutError(409, 'PAYMENT_IN_PROGRESS', 'A payment for this order is already being processed. Please wait a moment.');
    }
  }
}

const appendNote = (notes, line) => `${notes ? `${notes}\n` : ''}${line}`;

// ---------------------------------------------------------------------------------------------
// Checkout state checks

/** Throws a shopper-friendly error unless the checkout is ready to become an order. */
export function assertCheckoutReady(checkout) {
  if (!checkout) throw new CheckoutError(404, 'CART_NOT_FOUND', 'Your shopping bag has expired or was already ordered.');
  const items = checkout.cart?.line_items ?? {};
  const physical = items.physical_items ?? [];
  const all = [...physical, ...(items.digital_items ?? []), ...(items.gift_certificates ?? []), ...(items.custom_items ?? [])];
  if (all.length === 0) throw new CheckoutError(409, 'CART_EMPTY', 'Your shopping bag is empty.');
  if (physical.length > 0) {
    const consignments = checkout.consignments ?? [];
    const covered = new Set(consignments.flatMap((c) => c.line_item_ids ?? []));
    if (consignments.length === 0 || physical.some((i) => !covered.has(i.id))) {
      throw new CheckoutError(409, 'DELIVERY_ADDRESS_REQUIRED', 'Please confirm the delivery address for every item.');
    }
    for (const c of consignments) {
      if (!c.selected_shipping_option?.id) {
        throw new CheckoutError(409, 'DELIVERY_OPTION_REQUIRED', 'Please choose a delivery option.');
      }
      const options = c.available_shipping_options;
      if (Array.isArray(options) && options.length && !options.some((o) => o.id === c.selected_shipping_option.id)) {
        throw new CheckoutError(409, 'DELIVERY_OPTION_INVALID', 'Your delivery option is no longer available. Please choose again.');
      }
      const a = c.shipping_address ?? {};
      if (!a.first_name || !a.last_name || !a.phone) {
        throw new CheckoutError(409, 'RECIPIENT_REQUIRED', 'Please add the recipient’s name and phone number.');
      }
    }
  }
  return checkout;
}

function bcBillingAddress(contact, billing) {
  return {
    first_name: contact.firstName,
    last_name: contact.lastName,
    email: contact.email,
    phone: contact.phone,
    address1: billing.address1,
    address2: billing.address2,
    city: billing.city,
    state_or_province: billing.stateOrProvince,
    state_or_province_code: billing.stateOrProvinceCode,
    country_code: billing.countryCode,
    postal_code: billing.postalCode,
  };
}

/** The confirmation the page shows — built only from BigCommerce's recorded order. */
async function orderConfirmation(bc, orderId, payment) {
  const [order, products, shipping] = await Promise.all([
    bc.getOrder(orderId),
    bc.getOrderProducts(orderId).catch(() => []),
    bc.getOrderShipping(orderId).catch(() => []),
  ]);
  const b = order.billing_address ?? {};
  return {
    orderId: order.id,
    dateCreated: order.date_created,
    status: order.status,
    statusId: order.status_id,
    paymentStatus: order.payment_status || null,
    currencyCode: order.currency_code || 'CAD',
    customer: { firstName: b.first_name, lastName: b.last_name, email: b.email, phone: b.phone },
    billingAddress: {
      address1: b.street_1, address2: b.street_2, city: b.city, state: b.state, postalCode: b.zip, country: b.country,
    },
    shipping: (shipping ?? []).map((s) => ({
      firstName: s.first_name,
      lastName: s.last_name,
      phone: s.phone,
      address1: s.street_1,
      address2: s.street_2,
      city: s.city,
      state: s.state,
      postalCode: s.zip,
      country: s.country,
      method: s.shipping_method,
      cost: s.cost_inc_tax ?? s.base_cost ?? null,
    })),
    items: (products ?? []).map((p) => ({
      id: p.id,
      name: p.name,
      quantity: p.quantity,
      total: p.total_inc_tax ?? p.total_ex_tax,
      options: (p.product_options ?? []).map((o) => ({ name: o.display_name, value: o.display_value })),
    })),
    totals: {
      subtotal: order.subtotal_inc_tax ?? order.subtotal_ex_tax,
      shipping: order.shipping_cost_inc_tax ?? order.shipping_cost_ex_tax,
      handling: order.handling_cost_inc_tax ?? null,
      discount: order.discount_amount ?? null,
      coupon: order.coupon_discount ?? null,
      tax: order.total_tax,
      total: order.total_inc_tax,
    },
    payment: payment
      ? { provider: 'Moneris', status: 'Approved', reference: payment.referenceNo || payment.transactionNo, card: payment.cardType }
      : { provider: 'Moneris', status: order.payment_status || 'Paid', reference: order.payment_provider_id || null },
  };
}

/** Loads an order and checks it is this bag's and this customer's. */
async function ownOrder(ctx, cartId, orderId) {
  const order = await ctx.bc.getOrder(orderId).catch((e) => {
    if (e.status === 404) throw new CheckoutError(404, 'ORDER_NOT_FOUND', 'We couldn’t find this order.');
    throw e;
  });
  if (order.cart_id !== cartId || order.customer_id !== ctx.customer.entityId) {
    throw new CheckoutError(403, 'NOT_YOUR_ORDER', 'We couldn’t identify this order.');
  }
  return order;
}

/** The paid order's confirmation; the cart (now an order) is removed. */
async function completed(ctx, cartId, orderId, payment) {
  await ctx.bc.deleteCart(cartId).catch((e) => {
    if (e.status !== 404) ctx.log('warn', 'cart could not be deleted after the order', { orderId, upstream: e.upstream });
  });
  return { status: 'complete', order: await orderConfirmation(ctx.bc, orderId, payment) };
}

// ---------------------------------------------------------------------------------------------
// Actions

async function start(ctx, body) {
  const { bc, config, customer } = ctx;
  const cartId = str(body.cartId, 36);
  if (!UUID.test(cartId)) throw new CheckoutError(400, 'BAD_REQUEST', 'Your shopping bag could not be found.');
  const { errors, contact, billing } = validateDetails(body.contact, body.billing);
  if (Object.keys(errors).length) throw new CheckoutError(422, 'INVALID_DETAILS', 'Please check the highlighted details.', { fields: errors });

  // An order from an earlier attempt on this bag (the browser remembers its id).
  const previousId = Number.parseInt(body.orderId, 10);
  let previous = null;
  if (Number.isInteger(previousId) && previousId > 0) {
    previous = await bc.getOrder(previousId).catch((e) => {
      if (e.status === 404) return null;
      throw e;
    });
    if (previous && (previous.cart_id !== cartId || previous.customer_id !== customer.entityId)) previous = null;
  }
  // Already paid (e.g. the page closed before the confirmation showed): show it, never charge again.
  if (previous && PAID_STATUSES.has(previous.status_id)) return completed(ctx, cartId, previous.id);
  // An earlier attempt whose result is unknown: don't take another payment until it is resolved.
  if (previous) assertNoOpenAttempt(previous.staff_notes);

  let checkout = await bc.getCheckout(cartId).catch((e) => {
    if (e.status === 404) return null;
    throw e;
  });
  assertCheckoutReady(checkout);
  // The bag must be on this customer's account (signing in attaches it), so the order is theirs.
  if (checkout.cart?.customer_id !== customer.entityId) {
    throw new CheckoutError(403, 'NOT_YOUR_CART', 'This shopping bag belongs to a different account. Please sign in again.');
  }

  // Save the billing address (BigCommerce needs it before an order can be created).
  const address = bcBillingAddress(contact, billing);
  if (checkout.billing_address?.id) await bc.updateBillingAddress(cartId, checkout.billing_address.id, address);
  else await bc.addBillingAddress(cartId, address);
  checkout = assertCheckoutReady(await bc.getCheckout(cartId));
  const checkoutTotal = cents(checkout.grand_total);
  if (!(checkoutTotal > 0)) throw new CheckoutError(409, 'NOTHING_TO_PAY', 'There is nothing to pay for this order. Please contact us.');

  // Reuse the earlier unpaid order if it still matches this bag's total; otherwise create a new one.
  let order = previous && previous.status_id === STATUS_INCOMPLETE && cents(previous.total_inc_tax) === checkoutTotal ? previous : null;
  if (!order) {
    const orderId = await bc.createOrder(cartId);
    if (!orderId) throw new CheckoutError(502, 'ORDER_CREATE_FAILED', 'We couldn’t prepare your order. Please try again.');
    order = await bc.getOrder(orderId);
  }
  const totalCents = cents(order.total_inc_tax);
  if (!(totalCents > 0)) throw new CheckoutError(409, 'NOTHING_TO_PAY', 'There is nothing to pay for this order. Please contact us.');

  return {
    status: 'ready',
    orderId: order.id,
    amount: money(totalCents),
    currencyCode: order.currency_code || 'CAD',
    environment: config.moneris.environment,
    tokenization: tokenizationForm(config),
  };
}

async function pay(ctx, body) {
  const { bc, config, customer, fetchImpl, log } = ctx;
  const cartId = str(body.cartId, 36);
  const orderId = Number.parseInt(body.orderId, 10);
  const dataKey = str(body.dataKey, 80);
  if (!UUID.test(cartId) || !(orderId > 0)) throw new CheckoutError(400, 'BAD_REQUEST', 'We couldn’t identify this payment.');
  if (!DATA_KEY.test(dataKey)) {
    throw new CheckoutError(400, 'CARD_TOKEN_INVALID', 'Your card details couldn’t be read. Please re-enter them and try again.');
  }

  let order = await ownOrder(ctx, cartId, orderId);
  if (PAID_STATUSES.has(order.status_id)) return completed(ctx, cartId, orderId); // never charge twice
  if (order.status_id !== STATUS_INCOMPLETE) {
    throw new CheckoutError(409, 'ORDER_NOT_PAYABLE', 'This order can no longer be paid online. Please call us.');
  }
  assertNoOpenAttempt(order.staff_notes);

  // The bag must still be exactly this order: same owner, ready, and the same total.
  const checkout = await bc.getCheckout(cartId).catch((e) => {
    if (e.status === 404) return null;
    throw e;
  });
  assertCheckoutReady(checkout);
  if (checkout.cart?.customer_id !== customer.entityId) {
    throw new CheckoutError(403, 'NOT_YOUR_CART', 'This shopping bag belongs to a different account. Please sign in again.');
  }
  const totalCents = cents(order.total_inc_tax);
  if (!(totalCents > 0) || cents(checkout.grand_total) !== totalCents) {
    throw new CheckoutError(409, 'TOTAL_CHANGED', 'Your order total has changed. Please review your order and continue to payment again. You have not been charged.');
  }

  // Record the attempt BEFORE charging, then read it back: if another request wrote at the same time,
  // only the one whose line survived goes ahead.
  const orderNo = `${ORDER_NO_PREFIX}-${orderId}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;
  const env = 'LIVE';
  const amount = money(totalCents);
  let notes = appendNote(order.staff_notes, `[Moneris] attempt ${orderNo} $${amount} ${env} at ${new Date().toISOString()}`);
  await bc.updateOrder(orderId, { staff_notes: notes });
  order = await bc.getOrder(orderId);
  const open = readLedger(order.staff_notes).filter((a) => a.outcome == null);
  if (!open.some((a) => a.orderNo === orderNo) || open.length !== 1 || order.status_id !== STATUS_INCOMPLETE) {
    throw new CheckoutError(409, 'PAYMENT_IN_PROGRESS', 'A payment for this order is already being processed. Please wait a moment.');
  }
  notes = order.staff_notes;

  // Exactly one purchase. An uncertain answer is resolved with one Status Check, never a blind retry.
  const attempt = { dataKey, orderNo, custId: monerisText(`bc-${customer.entityId}`, 50), amount };
  const expect = { orderNo, totalCents };
  const first = await gateway(config,purchaseXml(config.moneris, attempt), fetchImpl);
  let result = first.uncertain ? { state: 'uncertain' } : readPurchase(first.receipt, expect);
  if (result.state === 'uncertain') {
    log('warn', 'uncertain Moneris answer; running Status Check', { orderId, orderNo, why: first.why });
    const check = await gateway(config, purchaseXml(config.moneris, attempt, true), fetchImpl);
    result = check.uncertain ? { state: 'uncertain' } : readStatusCheck(check.receipt, expect);
  }

  const writeOutcome = async (line, extra = {}) => {
    const latest = await bc.getOrder(orderId).catch(() => null);
    const update = { staff_notes: appendNote(latest?.staff_notes ?? notes, line), ...extra };
    try {
      await bc.updateOrder(orderId, update);
    } catch {
      await bc.updateOrder(orderId, update); // one retry; a second failure is reported by the caller
    }
  };

  if (result.state === 'declined' || result.state === 'not_charged') {
    const line =
      result.state === 'declined'
        ? `[Moneris] declined ${orderNo} code ${result.responseCode}`
        : `[Moneris] not-charged ${orderNo} ${monerisText(result.message, 80)}`;
    await writeOutcome(line).catch((e) => log('error', 'could not record the payment outcome', { orderId, orderNo, upstream: e.upstream }));
    if (result.state === 'not_charged') log('warn', 'Moneris did not process the purchase', { orderId, orderNo, message: result.message });
    return {
      status: result.state,
      message:
        result.state === 'declined'
          ? 'Your payment was declined, so you have not been charged. Please check your card details or try another card.'
          : 'Your payment couldn’t be processed, so you have not been charged. Please check your card details and try again.',
    };
  }

  if (result.state === 'uncertain' || result.state === 'mismatch') {
    log('error', 'payment result unknown — check Moneris before taking another payment', { orderId, orderNo, reason: result.reason });
    await writeOutcome(`[Moneris] UNKNOWN ${orderNo} — check this order_id in Moneris before taking another payment`).catch(() => {});
    return { status: 'payment_unknown', orderId, orderNo };
  }

  // Approved: record it on the BigCommerce order (Awaiting Fulfillment). If that fails the shopper gets
  // the recovery screen with the payment reference — the open attempt line blocks any second charge.
  const line = [
    `[Moneris] paid ${orderNo}`,
    `txn ${result.transactionNo}`,
    `ref ${result.referenceNo}`,
    `approval ${result.approvalCode}`,
    `$${result.amount}`,
    env,
    result.dateTime,
  ].filter(Boolean).join(' · ').replace(/ · /, ' ');
  try {
    await writeOutcome(line, {
      status_id: STATUS_AWAITING_FULFILLMENT,
      payment_method: 'Credit Card',
      payment_provider_id: result.referenceNo || result.transactionNo,
    });
    const recorded = await bc.getOrder(orderId);
    if (recorded.status_id !== STATUS_AWAITING_FULFILLMENT) throw new Error(`status is ${recorded.status_id}`);
  } catch (e) {
    log('error', 'payment approved but the order could not be recorded', {
      orderId,
      orderNo,
      transactionNo: result.transactionNo,
      referenceNo: result.referenceNo,
      upstream: e.upstream ?? e.message,
    });
    return {
      status: 'paid_unrecorded',
      orderId,
      payment: { reference: result.referenceNo || result.transactionNo, orderNo, amount: result.amount },
    };
  }
  return completed(ctx, cartId, orderId, result);
}

/** Read-only: how did this order's payment end? (refresh / closed tab / "check again") */
async function finalize(ctx, body) {
  const cartId = str(body.cartId, 36);
  const orderId = Number.parseInt(body.orderId, 10);
  if (!UUID.test(cartId) || !(orderId > 0)) throw new CheckoutError(400, 'BAD_REQUEST', 'We couldn’t identify this payment.');
  const order = await ownOrder(ctx, cartId, orderId);
  if (PAID_STATUSES.has(order.status_id)) return completed(ctx, cartId, orderId);
  try {
    assertNoOpenAttempt(order.staff_notes);
  } catch (e) {
    if (e.code === 'PAYMENT_IN_PROGRESS') return { status: 'in_progress', orderId };
    if (e.code === 'PAYMENT_UNKNOWN') return { status: 'payment_unknown', orderId, orderNo: e.extra.orderNo };
    throw e;
  }
  const last = readLedger(order.staff_notes).at(-1);
  return { status: 'not_paid', orderId, lastOutcome: last?.outcome ?? null };
}

// ---------------------------------------------------------------------------------------------
// Rate limiting (per IP, per instance — best effort, as in graphqlProxy.js)

const WINDOW_MS = 10 * 60 * 1000;
const LIMITS = { start: 20, pay: 10, finalize: 40 };
const hits = new Map();
export function checkoutRateLimit(ip, action, now = Date.now()) {
  if (hits.size > 10_000) for (const [k, v] of hits) if (v.resetAt <= now) hits.delete(k);
  const k = `${ip}|${action}`;
  let entry = hits.get(k);
  if (!entry || entry.resetAt <= now) {
    entry = { count: 0, resetAt: now + WINDOW_MS };
    hits.set(k, entry);
  }
  entry.count += 1;
  return entry.count > (LIMITS[action] ?? 20) ? Math.ceil((entry.resetAt - now) / 1000) : 0;
}

// ---------------------------------------------------------------------------------------------
// HTTP handler

function reply(status, body, headers = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...headers },
  });
}

const defaultLog = (level, message, details) => console[level === 'error' ? 'error' : 'warn'](`[checkout] ${message}`, details ?? '');
const ACTIONS = { start, pay, finalize };

/**
 * @param {Request} request
 * @param {Record<string, string | undefined>} env
 * @param {{ fetch?: typeof fetch, log?: Function }} [deps]  injectable for tests
 */
export async function handleCheckout(request, env, deps = {}) {
  const fetchImpl = deps.fetch ?? globalThis.fetch;
  const log = deps.log ?? defaultLog;
  if (request.method !== 'POST') return reply(405, { error: { code: 'METHOD', message: 'Method not allowed.' } }, { Allow: 'POST' });
  if (!(request.headers.get('content-type') || '').toLowerCase().includes('application/json')) {
    return reply(415, { error: { code: 'BAD_REQUEST', message: 'Expected a JSON request.' } });
  }
  const text = await request.text();
  if (text.length > MAX_BODY_BYTES) return reply(413, { error: { code: 'BAD_REQUEST', message: 'Request too large.' } });
  let body;
  try {
    body = JSON.parse(text);
  } catch {
    return reply(400, { error: { code: 'BAD_REQUEST', message: 'Invalid request.' } });
  }
  const action = body?.action;
  if (!Object.hasOwn(ACTIONS, action ?? '')) {
    return reply(400, { error: { code: 'BAD_REQUEST', message: 'Unknown checkout action.' } });
  }

  const config = readConfig(env);
  if (config.missing.length) {
    log('error', 'checkout is not configured; missing environment variables', { missing: config.missing });
    return reply(503, {
      error: {
        code: 'NOT_CONFIGURED',
        message: 'Online payment isn’t available right now. Please call us to place your order.',
        // Variable *names* only, never values — lets the site owner see what to set up.
        missing: config.missing,
      },
    });
  }

  const forwarded = request.headers.get('x-forwarded-for');
  const ip = (forwarded ? forwarded.split(',')[0] : request.headers.get('x-real-ip') || 'unknown').trim();
  const wait = checkoutRateLimit(ip, action);
  if (wait) {
    return reply(429, { error: { code: 'RATE_LIMITED', message: 'Too many attempts. Please wait a few minutes and try again.' } }, { 'Retry-After': String(wait) });
  }

  try {
    // Checkout is for signed-in customers (the store has no guest checkout); verified here, server-side.
    const customer = await getCustomer(config, request.headers.get('x-bc-customer-access-token'), fetchImpl);
    if (!customer?.entityId) throw new CheckoutError(401, 'SIGN_IN_REQUIRED', 'Please sign in again to complete your order.');
    const ctx = { bc: bigcommerce(config, fetchImpl), config, customer, fetchImpl, log };
    return reply(200, await ACTIONS[action](ctx, body));
  } catch (e) {
    if (e instanceof CheckoutError) {
      if (e.status >= 500 || e.upstream) log('error', `${action} failed: ${e.code}`, e.upstream ?? e.extra?.cause ?? '');
      return reply(e.status, { error: { code: e.code, message: e.message, ...e.extra, cause: undefined } });
    }
    log('error', `${action} failed unexpectedly`, e?.message);
    return reply(500, { error: { code: 'UNEXPECTED', message: 'Something went wrong. Please try again.' } });
  }
}
