import { websiteConfig } from '../config/websiteConfig.js';

/** The GA4 measurement ID from websiteConfig, or '' when it is missing or mistyped. */
export const ANALYTICS_ID = /^G-[A-Z0-9]{6,}$/.test(websiteConfig.googleAnalyticsId) ? websiteConfig.googleAnalyticsId : '';

/**
 * Loads Google Analytics on the live site only (never on localhost or previews), without
 * advertising features. GA4 counts the page changes inside the app itself (enhanced measurement).
 * The Google addresses it needs are allowed in the Content-Security-Policy (vercel.json).
 */
export function startAnalytics(id = ANALYTICS_ID, win = window) {
  if (!id || !/(^|\.)letstalkflowers\.ca$/.test(win.location.hostname)) return false;
  win.dataLayer = win.dataLayer || [];
  function gtag() {
    win.dataLayer.push(arguments); // eslint-disable-line prefer-rest-params
  }
  gtag('js', new Date());
  gtag('config', id, { allow_google_signals: false, allow_ad_personalization_signals: false });
  const script = win.document.createElement('script');
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${id}`;
  win.document.head.appendChild(script);
  return true;
}
