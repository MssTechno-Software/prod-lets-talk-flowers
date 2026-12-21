// Wedding experiences: the `wedding` switch, menu, page metadata, and "Coming Soon" cards that can
// never be bought. Run with `npm test`.
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import assert from 'node:assert/strict';

import { websiteConfig } from '../src/config/websiteConfig.js';

const SERVICES = ['arches', 'bridesmaids-bouquets', 'ceremony-florals'];
const KEYS = ['vivaha', 'nikah', 'christian', 'mehndi'];
const read = (p) => readFileSync(new URL(`../src/${p}`, import.meta.url), 'utf8');

/** navigation.js evaluated with the switch on / off (the query string gives a fresh module). */
async function navigation(enabled) {
  const before = websiteConfig.occasions.wedding;
  websiteConfig.occasions.wedding = enabled;
  try {
    return await import(`../src/data/navigation.js?wedding=${enabled}`);
  } finally {
    websiteConfig.occasions.wedding = before;
  }
}

test('wedding: true lists the original services first, then one card per experience in the menu, each with its own page', async () => {
  const nav = await navigation(true);
  const item = nav.MAIN_NAV_ITEMS.find((i) => i.id === 'weddings');
  assert.equal(item.columns[1].heading, 'Wedding Experiences');
  assert.deepEqual(item.columns[1].cards.map((g) => [g.label, g.to]), [
    ['Vivaha', '/weddings/vivaha'],
    ['Nikah', '/weddings/nikah'],
    ['Christian', '/weddings/christian'],
    ['Mehndi', '/weddings/mehndi'],
  ]);
  assert.equal(item.columns[0].heading, 'Wedding Services');
  assert.equal(nav.getCategory('weddings').sources[0].path, 'weddings', 'live wedding products stay on /weddings');
  assert.equal(item.featuredCard.title, 'Celebrate Your Wedding');
  for (const key of KEYS) {
    const page = nav.getCategory(`weddings/${key}`);
    assert.equal(page.parent.path, 'weddings');
    assert.deepEqual(page.sources, [], 'no product listing behind a wedding page');
  }
  assert.deepEqual(nav.getCategory('weddings').children.map((c) => c.path), [...SERVICES, ...KEYS].map((k) => `weddings/${k}`));
});

test('service links open their own page with live products, not the quote form', async () => {
  const nav = await navigation(true);
  const { links } = nav.MAIN_NAV_ITEMS.find((i) => i.id === 'weddings').columns[0];
  assert.deepEqual(links.filter((l) => l.to.startsWith('/events')).map((l) => l.label), ['Events & Custom Quotes']);
  for (const key of SERVICES) {
    assert.ok(links.some((l) => l.to === `/weddings/${key}`), key);
    assert.equal(nav.getCategory(`weddings/${key}`).sources.length, 1, key);
  }
});

test('wedding: false restores the original menu and listing', async () => {
  const nav = await navigation(false);
  const item = nav.MAIN_NAV_ITEMS.find((i) => i.id === 'weddings');
  assert.deepEqual(item.columns.map((c) => c.heading), ['Wedding Services']);
  assert.equal(item.featuredCard.title, 'Bespoke Wedding Florals');
  assert.equal(nav.getCategory('weddings').sources[0].path, 'weddings');
  assert.doesNotMatch(JSON.stringify([nav.MAIN_NAV_ITEMS, nav.CATEGORIES, nav.CATEGORY_TABS, nav.FOOTER_COLUMNS]), /weddings\/(vivaha|nikah|christian|mehndi)/);
  for (const key of KEYS) assert.equal(nav.getCategory(`weddings/${key}`), undefined);
});

test('experience pages never request products, and their cards have no price or cart', () => {
  for (const file of ['weddingConfig.js', 'WeddingExperience.jsx']) {
    const source = read(`components/wedding/${file}`);
    assert.doesNotMatch(source, /api\/|addToCart|ProductCard|WeddingProducts|formatPrice|price:/, file);
  }
  const config = read('components/wedding/weddingConfig.js');
  assert.equal(config.match(/collection: \[/g).length, 4);
});
