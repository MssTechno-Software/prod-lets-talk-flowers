// Omnisend contact sync for the newsletter signup (server-side only).
//
// The website's newsletter forms subscribe through BigCommerce (the `Subscribe` GraphQL mutation,
// forwarded by server/graphqlProxy.js). After BigCommerce confirms the subscription, the proxy calls
// syncNewsletterContact() so the subscriber also reaches Omnisend, where the Welcome workflow runs.
//
// - The Omnisend API key is read from the server environment (OMNISEND_API_KEY, set in Vercel's
//   Environment Variables / .env.local). It is never sent to the browser.
// - Consent: a contact is marked `subscribed` only when the request carries the newsletter form's
//   consent marker (MARKETING_CONSENT_HEADER, sent only by subscribeNewsletter() when a visitor
//   submits a newsletter signup form) AND BigCommerce accepted the subscription. Anything else is
//   never sent to Omnisend.
// - Duplicates: Omnisend's POST /v5/contacts creates the contact or updates the existing contact
//   with the same email, and emails are normalised (trimmed, lower-case) first, so a person who
//   signs up twice remains one contact.
// - Logging never includes the email address, IP address or Omnisend's response body.
// - Failures never break the signup: BigCommerce's answer is returned to the visitor either way.

export const OMNISEND_CONTACTS_URL = 'https://api.omnisend.com/v5/contacts';

/** Request header the newsletter forms send to record the visitor's explicit marketing consent. */
export const MARKETING_CONSENT_HEADER = 'x-ltf-marketing-consent';
export const NEWSLETTER_CONSENT_VALUE = 'newsletter-signup';

/** Tag added to every contact this integration creates or updates (visible in Omnisend). */
export const NEWSLETTER_TAG = 'source: website-newsletter';
/** Recorded as the consent source on the contact's email identifier. */
export const CONSENT_SOURCE = 'letstalkflowers.ca newsletter form';

const REQUEST_TIMEOUT_MS = 4_000;
const RETRY_DELAY_MS = 300;
const MAX_EMAIL_LENGTH = 254;
const MAX_USER_AGENT_LENGTH = 512;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const log = (level, message, details) => console[level](`[omnisend] ${message}`, details ?? '');

/** Trimmed, lower-case email, or null when it is not a plausible email address. */
export function normalizeEmail(value) {
  if (typeof value !== 'string') return null;
  const email = value.trim().toLowerCase();
  if (!email || email.length > MAX_EMAIL_LENGTH || !EMAIL_PATTERN.test(email)) return null;
  return email;
}

/**
 * Reads BigCommerce's answer to the `Subscribe` mutation.
 * Returns 'new' (subscribed now), 'existing' (already a BigCommerce subscriber) or null (failed).
 */
export function subscriptionOutcome(responseText) {
  let json;
  try {
    json = JSON.parse(responseText);
  } catch {
    return null;
  }
  if (json?.errors?.length) return null;
  const errors = json?.data?.newsletter?.subscribe?.errors;
  if (!Array.isArray(errors)) return null;
  if (errors.length === 0) return 'new';
  return errors.every((e) => e?.__typename === 'CreateSubscriberAlreadyExistsError') ? 'existing' : null;
}

/** Omnisend's date format: YYYY-MM-DDTHH:MM:SSZ. */
const omnisendDate = (date) => date.toISOString().replace(/\.\d{3}Z$/, 'Z');

/**
 * Builds the POST /v5/contacts body for a consenting newsletter subscriber.
 * Only a brand-new BigCommerce subscription asks Omnisend for a welcome email; re-submissions by
 * existing subscribers update the contact without one.
 */
export function buildContactPayload({ email, isNewSubscription, ip, userAgent, now = new Date() }) {
  const date = omnisendDate(now);
  const consent = { source: CONSENT_SOURCE, createdAt: date };
  if (ip) consent.ip = ip;
  if (userAgent) consent.userAgent = userAgent.slice(0, MAX_USER_AGENT_LENGTH);
  return {
    identifiers: [
      {
        type: 'email',
        id: email,
        channels: { email: { status: 'subscribed', statusDate: date } },
        consent,
      },
    ],
    tags: [NEWSLETTER_TAG],
    sendWelcomeEmail: Boolean(isNewSubscription),
  };
}

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const isRetryable = (status) => status === 429 || status >= 500;

/**
 * Creates or updates the subscriber in Omnisend. Never throws.
 * @returns {Promise<{ status: 'synced' | 'skipped' | 'failed', reason?: string, httpStatus?: number }>}
 */
export async function syncNewsletterContact(
  { email: rawEmail, outcome, hasConsent, ip, userAgent },
  env,
  { fetchImpl = fetch, retryDelayMs = RETRY_DELAY_MS, now } = {},
) {
  try {
    if (!hasConsent) return { status: 'skipped', reason: 'no-consent' };
    if (outcome !== 'new' && outcome !== 'existing') return { status: 'skipped', reason: 'not-subscribed' };

    const apiKey = (env?.OMNISEND_API_KEY || '').trim();
    if (!apiKey) {
      log('warn', 'OMNISEND_API_KEY is not set; subscriber not sent to Omnisend.');
      return { status: 'skipped', reason: 'not-configured' };
    }

    const email = normalizeEmail(rawEmail);
    if (!email) {
      log('warn', 'Subscriber email failed validation; not sent to Omnisend.');
      return { status: 'skipped', reason: 'invalid-email' };
    }

    const body = JSON.stringify(
      buildContactPayload({ email, isNewSubscription: outcome === 'new', ip, userAgent, now }),
    );

    let lastStatus;
    for (let attempt = 1; attempt <= 2; attempt += 1) {
      let res;
      try {
        res = await fetchImpl(OMNISEND_CONTACTS_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json', 'X-API-KEY': apiKey },
          body,
          signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
        });
      } catch (error) {
        lastStatus = undefined;
        log('warn', `Omnisend request failed (attempt ${attempt}).`, { error: error?.name || 'Error' });
        if (attempt < 2) await wait(retryDelayMs);
        continue;
      }
      lastStatus = res.status;
      res.body?.cancel?.().catch(() => {}); // the response body may echo the email: never read or log it
      if (res.ok) {
        log('info', 'Subscriber synced.', { subscription: outcome, httpStatus: res.status });
        return { status: 'synced', httpStatus: res.status };
      }
      if (!isRetryable(res.status) || attempt === 2) break;
      log('warn', `Omnisend returned ${res.status} (attempt ${attempt}); retrying.`);
      await wait(retryDelayMs);
    }

    log('error', 'Subscriber could not be synced.', {
      subscription: outcome,
      httpStatus: lastStatus ?? 'network-error',
      hint:
        lastStatus === 401 || lastStatus === 403
          ? 'check OMNISEND_API_KEY and its Contacts permission'
          : 'see Omnisend: Store settings → API → API Issues',
    });
    return { status: 'failed', httpStatus: lastStatus };
  } catch (error) {
    log('error', 'Unexpected error while syncing subscriber.', { error: error?.name || 'Error' });
    return { status: 'failed', reason: 'unexpected' };
  }
}
