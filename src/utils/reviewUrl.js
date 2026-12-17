import { BUSINESS_INFO } from '../data/site.js';

/**
 * The Google review link to open, or null to hide the button. Only an https link on g.page or
 * google.com is accepted, so a typo or a wrong value in src/data/site.js can never send visitors
 * somewhere else.
 */
export function safeReviewUrl(url = BUSINESS_INFO.googleReviewUrl) {
  try {
    const u = new URL(String(url ?? ''));
    const host = u.hostname.toLowerCase();
    const isGoogle = host === 'g.page' || host === 'google.com' || host.endsWith('.google.com');
    return u.protocol === 'https:' && isGoogle ? u.href : null;
  } catch {
    return null;
  }
}
