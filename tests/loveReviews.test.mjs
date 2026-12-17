// Tests for the homepage "Made with Love, Reviewed with Love" section (Google review invitation).
// Run with `npm test`. No network access.
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import assert from 'node:assert/strict';

import { BUSINESS_INFO } from '../src/data/site.js';
import { safeReviewUrl } from '../src/utils/reviewUrl.js';

const JSX = readFileSync('src/components/home/LoveReviewsSection.jsx', 'utf8');
const CSS = readFileSync('src/styles/love-reviews.css', 'utf8');
const HOME = readFileSync('src/pages/HomePage.jsx', 'utf8');

test('the review button opens the verified Google Business Profile review page', () => {
  assert.equal(BUSINESS_INFO.googleReviewUrl, 'https://g.page/r/CXQxaEtC03asEBM/review');
  assert.equal(safeReviewUrl(), 'https://g.page/r/CXQxaEtC03asEBM/review');
  assert.match(JSX, /target="_blank" rel="noopener noreferrer"/);
  assert.match(JSX, /Write a Google Review/);
});

test('only https Google links are accepted; anything else hides the button', () => {
  assert.equal(safeReviewUrl('https://search.google.com/local/writereview?placeid=x'), 'https://search.google.com/local/writereview?placeid=x');
  for (const bad of ['', null, 'not a url', 'http://g.page/r/x/review', 'https://g.page.evil.example/r', 'https://evilgoogle.com/x', 'javascript:alert(1)']) {
    assert.equal(safeReviewUrl(bad), null, String(bad));
  }
  assert.match(JSX, /\{reviewUrl && \(/, 'the button renders only with a valid link');
});

test('no fake reviews or ratings: stars are decorative only', () => {
  assert.match(JSX, /className="lrv-stars" aria-hidden="true"/);
  const code = JSX.replace(/\/\*[\s\S]*?\*\//g, '');
  assert.ok(!/rating|testimonial|aggregateRating/i.test(code), 'no rating or testimonial content');
});

test('follows all three homepage themes from the existing theme provider', () => {
  assert.match(JSX, /useHomeTheme\(\)/);
  assert.match(JSX, /data-lrv-theme=\{name\}/);
  for (const theme of ['christmas', 'newyear']) assert.match(CSS, new RegExp(`\\.lrv\\[data-lrv-theme='${theme}'\\]`), theme);
  assert.match(CSS, /var\(--home-primary/, 'New Year reuses the theme tokens');
});

test('styles are scoped to the section and respect reduced motion', () => {
  const selectors = CSS.replace(/\/\*[\s\S]*?\*\//g, '').match(/^[^{}@\n][^{}]*(?=\{)/gm).map((s) => s.trim());
  for (const sel of selectors) {
    for (const part of sel.split(',')) assert.match(part.trim(), /^\.lrv/, `scoped selector: ${part}`);
  }
  assert.match(CSS, /@media \(prefers-reduced-motion: reduce\)/);
});

test('placed as the last homepage section, after the Newsletter and just above the footer', () => {
  const at = (s) => HOME.indexOf(s);
  assert.ok(at('<NewsletterSection />') < at('<LoveReviewsSection />'));
  assert.match(HOME, /<LoveReviewsSection \/>\s*<\/div>\s*\);/, 'nothing follows it inside the page');
});

/** WCAG contrast ratio of two #rrggbb colours. */
function contrast(a, b) {
  const lum = (hex) => {
    const [r, g, bl] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

test('button text is readable (WCAG AA) in every theme', () => {
  for (const accent of ['#b0566a', '#93455a', '#b52c3b', '#93222f', '#8a6a2d', '#6e5120']) {
    assert.ok(contrast('#ffffff', accent) >= 4.5, `${accent}: ${contrast('#ffffff', accent).toFixed(2)}`);
  }
});
