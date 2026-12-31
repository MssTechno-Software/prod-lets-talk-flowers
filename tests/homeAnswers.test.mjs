// The home page's answers for search and AI assistants: the opening paragraph, sourced facts, photos,
// HowTo data, and the files for AI systems (llms-full.txt, ai.txt). Run with `npm test`. No network access.
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import assert from 'node:assert/strict';

import { renderLlmsFull } from '../server/llmsFull.js';
import { OCCASION_PHOTOS, homeOccasionCards } from '../src/data/homeOccasions.js';
import { DELIVERY_LOCATIONS } from '../src/data/navigation.js';
import { BUSINESS_INFO } from '../src/data/site.js';
import { HOME_FAQ, HOME_SUMMARY, homeMeta, renderFallbackHtml } from '../src/seo/core.js';

const graph = () => homeMeta().jsonLd['@graph'];
const html = (options) => renderFallbackHtml(homeMeta(options));
const source = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');

test('the first paragraph answers who, what, where and when in 50 to 80 words', () => {
  const first = /<p>([^<]*)<\/p>/.exec(html())[1].replace(/&#39;/g, "'");
  assert.equal(first, HOME_SUMMARY);
  const words = first.split(/\s+/).length;
  assert.ok(words >= 50 && words <= 80, `${words} words`);
  const areas = new Set(DELIVERY_LOCATIONS.map((l) => l.city.replace(/\s*\(.*\)$/, '')));
  assert.ok(first.includes(`${areas.size} areas`), 'the number of areas is counted, not typed');
});

test('every figure that is not the shop’s own says who it is from; no source links on the page', () => {
  const outside = HOME_FAQ.filter((f) => /%|\bstudy\b|according to|\$\d/i.test(f.answer));
  assert.equal(outside.length, 4);
  for (const f of outside) assert.match(f.answer, /University|ASPCApro|Statistics Canada/, f.question);
  assert.doesNotMatch(html(), /Sources?:|<a href="https?:/);
  assert.doesNotMatch(source('src/components/home/HomeFaq.jsx'), /sources/i);
});

test('HowTo data repeats the steps the page shows', () => {
  const howTos = graph().filter((n) => n['@type'] === 'HowTo');
  const shown = HOME_FAQ.filter((f) => f.steps);
  assert.equal(howTos.length, shown.length);
  howTos.forEach((h, i) => assert.deepEqual(h.step.map((s) => s.text), shown[i].steps));
  assert.equal(new Set(howTos.map((h) => h['@id'])).size, howTos.length);
});

test('the occasion cards have real photos, described, in the served HTML', () => {
  const page = html({ photoUrl: (file) => `/assets/${file}` });
  const images = [...page.matchAll(/<img src="([^"]+)" alt="([^"]+)" width="\d+" height="\d+" loading="lazy"/g)];
  assert.equal(images.length, 8);
  for (const [name, photo] of Object.entries(OCCASION_PHOTOS)) {
    assert.ok(existsSync(new URL(`../src/assets/images/brand/${photo.file}`, import.meta.url)), name);
    assert.ok(photo.alt.length >= 25 && photo.alt.length <= 125, name);
    assert.match(source('src/data/media.js'), new RegExp(`^  ${name}: \\{`, 'm'), 'the page has the same photo');
  }
  assert.ok(!html().includes('<img'), 'no broken photo addresses outside the build');
  assert.ok(homeOccasionCards(true).some((o) => o.id === 'christmas-holidays'));
  assert.ok(!homeOccasionCards(false).some((o) => o.id === 'christmas-holidays'));
});

test('llms-full.txt has the site’s facts and nothing unfinished', () => {
  const text = renderLlmsFull();
  for (const fact of [BUSINESS_INFO.address, BUSINESS_INFO.phone, BUSINESS_INFO.email, HOME_SUMMARY, ...HOME_FAQ.map((f) => f.question)]) {
    assert.ok(text.includes(fact), fact);
  }
  assert.doesNotMatch(text, /undefined|\[object|null|<\/?[a-z]+>/);
});

test('ai.txt gives crawlers the same rules as robots.txt', () => {
  const rules = (path) => source(path).split('\n').filter((l) => /^(user-agent|allow|disallow|sitemap):/i.test(l));
  assert.deepEqual(rules('public/.well-known/ai.txt'), rules('public/robots.txt'));
});
