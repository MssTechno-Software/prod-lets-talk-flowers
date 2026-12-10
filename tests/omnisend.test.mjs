// Tests for the newsletter → Omnisend sync (server/omnisend.js) and its hook in the GraphQL proxy.
// Run with `npm test`. Never calls BigCommerce or Omnisend: fetch is stubbed.
import { test } from 'node:test';
import assert from 'node:assert/strict';

import { handleGraphqlProxy } from '../server/graphqlProxy.js';
import {
  MARKETING_CONSENT_HEADER,
  NEWSLETTER_CONSENT_VALUE,
  NEWSLETTER_TAG,
  OMNISEND_CONTACTS_URL,
  buildContactPayload,
  normalizeEmail,
  subscriptionOutcome,
  syncNewsletterContact,
} from '../server/omnisend.js';

const ENV = {
  BIGCOMMERCE_STORE_HASH: 'abc123',
  BIGCOMMERCE_CHANNEL_ID: '1',
  BIGCOMMERCE_STOREFRONT_TOKEN: 'test-token',
  OMNISEND_API_KEY: 'test-omnisend-key',
};
const EMAIL = 'Jane.Doe@Example.com';
const SUBSCRIBE_QUERY =
  'mutation Subscribe($input: CreateSubscriberInput!) { newsletter { subscribe(input: $input) { errors { __typename ... on Error { message } } } } }';
const BC_NEW = '{"data":{"newsletter":{"subscribe":{"errors":[]}}}}';
const BC_EXISTING =
  '{"data":{"newsletter":{"subscribe":{"errors":[{"__typename":"CreateSubscriberAlreadyExistsError","message":"Already subscribed"}]}}}}';
const BC_FAILED =
  '{"data":{"newsletter":{"subscribe":{"errors":[{"__typename":"ValidationError","message":"Invalid email"}]}}}}';

let ipCounter = 0;
const subscribeRequest = ({ consent = true, email = EMAIL, ip } = {}) =>
  new Request('https://example.test/api/graphql', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-forwarded-for': ip ?? `198.51.100.${(ipCounter += 1)}`, // fresh IP: stay under the Subscribe rate limit
      'user-agent': 'TestBrowser/1.0',
      ...(consent ? { [MARKETING_CONSENT_HEADER]: NEWSLETTER_CONSENT_VALUE } : {}),
    },
    body: JSON.stringify({ query: SUBSCRIBE_QUERY, variables: { input: { email } } }),
  });

/** Stubs fetch: BigCommerce answers `bcBody`; Omnisend answers `omnisendStatuses` in turn. Captures logs. */
async function withStubs({ bcBody = BC_NEW, bcStatus = 200, omnisendStatuses = [200] } = {}, run) {
  const realFetch = globalThis.fetch;
  const calls = { bigcommerce: [], omnisend: [] };
  const logs = [];
  const realConsole = { info: console.info, warn: console.warn, error: console.error };
  for (const level of Object.keys(realConsole)) console[level] = (...args) => logs.push(args.map((a) => JSON.stringify(a)).join(' '));
  const statuses = [...omnisendStatuses];
  globalThis.fetch = async (url, init) => {
    if (url === OMNISEND_CONTACTS_URL) {
      calls.omnisend.push({ url, init, body: JSON.parse(init.body) });
      const status = statuses.length > 1 ? statuses.shift() : statuses[0];
      if (status === 'network-error') throw new TypeError('fetch failed');
      return new Response(JSON.stringify({ contactID: 'c1', email: 'echoed@example.com' }), { status });
    }
    calls.bigcommerce.push({ url, init });
    return new Response(bcBody, { status: bcStatus, headers: { 'content-type': 'application/json' } });
  };
  try {
    await run({ calls, logs });
  } finally {
    globalThis.fetch = realFetch;
    Object.assign(console, realConsole);
  }
}

const assertNoPersonalData = (logs) => {
  const all = logs.join('\n').toLowerCase();
  assert.ok(!all.includes('jane.doe'), 'logs must not contain the email address');
  assert.ok(!all.includes('echoed@example.com'), 'logs must not contain Omnisend response bodies');
  assert.ok(!all.includes('198.51.100.'), 'logs must not contain the IP address');
  assert.ok(!all.includes('test-omnisend-key'), 'logs must not contain the API key');
};

// --- Unit tests ---------------------------------------------------------------------------------

test('normalizeEmail trims, lower-cases and rejects invalid values', () => {
  assert.equal(normalizeEmail('  Jane.Doe@Example.COM '), 'jane.doe@example.com');
  for (const bad of ['', 'no-at-sign', 'a@b', 'a b@c.com', null, undefined, 42, {}, `${'x'.repeat(250)}@a.com`]) {
    assert.equal(normalizeEmail(bad), null, `rejects ${String(bad).slice(0, 20)}`);
  }
});

test('subscriptionOutcome reads BigCommerce’s Subscribe answer', () => {
  assert.equal(subscriptionOutcome(BC_NEW), 'new');
  assert.equal(subscriptionOutcome(BC_EXISTING), 'existing');
  assert.equal(subscriptionOutcome(BC_FAILED), null);
  assert.equal(subscriptionOutcome('{"errors":[{"message":"boom"}]}'), null);
  assert.equal(subscriptionOutcome('{"data":null}'), null);
  assert.equal(subscriptionOutcome('not json'), null);
});

test('buildContactPayload marks the email subscribed with consent details, tag and welcome flag', () => {
  const now = new Date('2026-12-10T15:04:05.678Z');
  const payload = buildContactPayload({ email: 'a@b.co', isNewSubscription: true, ip: '203.0.113.9', userAgent: 'UA', now });
  assert.deepEqual(payload, {
    identifiers: [
      {
        type: 'email',
        id: 'a@b.co',
        channels: { email: { status: 'subscribed', statusDate: '2026-12-10T15:04:05Z' } },
        consent: { source: 'letstalkflowers.ca newsletter form', createdAt: '2026-12-10T15:04:05Z', ip: '203.0.113.9', userAgent: 'UA' },
      },
    ],
    tags: [NEWSLETTER_TAG],
    sendWelcomeEmail: true,
  });
  assert.equal(buildContactPayload({ email: 'a@b.co', isNewSubscription: false }).sendWelcomeEmail, false);
  assert.equal('ip' in buildContactPayload({ email: 'a@b.co' }).identifiers[0].consent, false, 'no empty consent fields');
});

test('syncNewsletterContact never sends without consent, a confirmed subscription, a key or a valid email', async () => {
  let called = false;
  const fetchImpl = async () => {
    called = true;
    return new Response('{}');
  };
  const quiet = { info: console.info, warn: console.warn };
  console.info = console.warn = () => {};
  try {
    const base = { email: EMAIL, outcome: 'new', hasConsent: true };
    assert.equal((await syncNewsletterContact({ ...base, hasConsent: false }, ENV, { fetchImpl })).reason, 'no-consent');
    assert.equal((await syncNewsletterContact({ ...base, outcome: null }, ENV, { fetchImpl })).reason, 'not-subscribed');
    assert.equal((await syncNewsletterContact(base, { OMNISEND_API_KEY: '  ' }, { fetchImpl })).reason, 'not-configured');
    assert.equal((await syncNewsletterContact({ ...base, email: 'nope' }, ENV, { fetchImpl })).reason, 'invalid-email');
  } finally {
    Object.assign(console, quiet);
  }
  assert.equal(called, false);
});

// --- Through the proxy (production path) -------------------------------------------------------

test('new signup with consent: BigCommerce answer unchanged, contact sent to Omnisend with welcome email', async () => {
  await withStubs({}, async ({ calls, logs }) => {
    const res = await handleGraphqlProxy(subscribeRequest({ ip: '198.51.100.200' }), ENV);
    assert.equal(res.status, 200);
    assert.equal(await res.text(), BC_NEW, 'visitor gets BigCommerce’s response byte-for-byte');

    assert.equal(calls.bigcommerce.length, 1);
    assert.equal(calls.bigcommerce[0].init.headers['X-Ltf-Marketing-Consent'], undefined);
    assert.ok(
      !Object.keys(calls.bigcommerce[0].init.headers).some((h) => h.toLowerCase() === MARKETING_CONSENT_HEADER),
      'consent marker is not forwarded to BigCommerce',
    );

    assert.equal(calls.omnisend.length, 1);
    const { init, body } = calls.omnisend[0];
    assert.equal(init.method, 'POST');
    assert.equal(init.headers['X-API-KEY'], 'test-omnisend-key');
    const [identifier] = body.identifiers;
    assert.equal(identifier.id, 'jane.doe@example.com', 'email normalised so repeat signups match one contact');
    assert.equal(identifier.channels.email.status, 'subscribed');
    assert.equal(identifier.consent.ip, '198.51.100.200');
    assert.equal(identifier.consent.userAgent, 'TestBrowser/1.0');
    assert.deepEqual(body.tags, [NEWSLETTER_TAG]);
    assert.equal(body.sendWelcomeEmail, true);
    assert.ok(logs.some((l) => l.includes('Subscriber synced')));
    assertNoPersonalData(logs);
  });
});

test('already-subscribed signup with consent: contact upserted without another welcome email', async () => {
  await withStubs({ bcBody: BC_EXISTING }, async ({ calls }) => {
    const res = await handleGraphqlProxy(subscribeRequest(), ENV);
    assert.equal(await res.text(), BC_EXISTING);
    assert.equal(calls.omnisend.length, 1);
    assert.equal(calls.omnisend[0].body.sendWelcomeEmail, false);
    assert.equal(calls.omnisend[0].body.identifiers[0].channels.email.status, 'subscribed');
  });
});

test('no consent marker: BigCommerce still subscribes, Omnisend is never called', async () => {
  await withStubs({}, async ({ calls }) => {
    const res = await handleGraphqlProxy(subscribeRequest({ consent: false }), ENV);
    assert.equal(await res.text(), BC_NEW);
    assert.equal(calls.omnisend.length, 0);
  });
});

test('wrong consent value is treated as no consent', async () => {
  await withStubs({}, async ({ calls }) => {
    const req = subscribeRequest({ consent: false });
    req.headers.set(MARKETING_CONSENT_HEADER, 'yes');
    await handleGraphqlProxy(req, ENV);
    assert.equal(calls.omnisend.length, 0);
  });
});

test('BigCommerce rejects the signup (or fails): Omnisend is never called', async () => {
  await withStubs({ bcBody: BC_FAILED }, async ({ calls }) => {
    assert.equal(await (await handleGraphqlProxy(subscribeRequest(), ENV)).text(), BC_FAILED);
    assert.equal(calls.omnisend.length, 0);
  });
  await withStubs({ bcBody: '{"errors":[{"message":"Server error"}]}', bcStatus: 500 }, async ({ calls }) => {
    assert.equal((await handleGraphqlProxy(subscribeRequest(), ENV)).status, 500);
    assert.equal(calls.omnisend.length, 0);
  });
});

test('other operations never reach Omnisend, even with the consent marker', async () => {
  await withStubs({ bcBody: '{"data":{"site":{"cart":null}}}' }, async ({ calls }) => {
    const req = new Request('https://example.test/api/graphql', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-forwarded-for': '192.0.2.77', [MARKETING_CONSENT_HEADER]: NEWSLETTER_CONSENT_VALUE },
      body: JSON.stringify({ query: 'query Cart($id: String) { site { cart(entityId: $id) { entityId } } }', variables: { id: 'x' } }),
    });
    await handleGraphqlProxy(req, ENV);
    assert.equal(calls.omnisend.length, 0);
  });
});

test('missing OMNISEND_API_KEY: signup still succeeds, nothing sent, warning logged', async () => {
  const { OMNISEND_API_KEY, ...noKey } = ENV;
  await withStubs({}, async ({ calls, logs }) => {
    const res = await handleGraphqlProxy(subscribeRequest(), noKey);
    assert.equal(await res.text(), BC_NEW);
    assert.equal(calls.omnisend.length, 0);
    assert.ok(logs.some((l) => l.includes('OMNISEND_API_KEY is not set')));
  });
});

test('Omnisend outage: one retry, then the signup still succeeds and the log has no personal data', async () => {
  await withStubs({ omnisendStatuses: [503, 500] }, async ({ calls, logs }) => {
    const res = await handleGraphqlProxy(subscribeRequest(), ENV);
    assert.equal(res.status, 200);
    assert.equal(await res.text(), BC_NEW);
    assert.equal(calls.omnisend.length, 2, 'retried once');
    assert.ok(logs.some((l) => l.includes('could not be synced') && l.includes('500')));
    assertNoPersonalData(logs);
  });
});

test('transient Omnisend error then success: contact synced on the retry', async () => {
  await withStubs({ omnisendStatuses: ['network-error', 200] }, async ({ calls, logs }) => {
    await handleGraphqlProxy(subscribeRequest(), ENV);
    assert.equal(calls.omnisend.length, 2);
    assert.ok(logs.some((l) => l.includes('Subscriber synced')));
    assertNoPersonalData(logs);
  });
});

test('invalid API key (401/403) is not retried and logs a configuration hint', async () => {
  await withStubs({ omnisendStatuses: [401] }, async ({ calls, logs }) => {
    const res = await handleGraphqlProxy(subscribeRequest(), ENV);
    assert.equal(await res.text(), BC_NEW);
    assert.equal(calls.omnisend.length, 1);
    assert.ok(logs.some((l) => l.includes('check OMNISEND_API_KEY')));
    assertNoPersonalData(logs);
  });
});
