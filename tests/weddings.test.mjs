// Wedding pages: one switch per page and menu, page metadata, and "Coming Soon" cards that can
// never be bought. Run with `npm test`.
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import assert from 'node:assert/strict';

import { isWeddingPageEnabled, websiteConfig } from '../src/config/websiteConfig.js';

const SERVICES = ['arches', 'bridesmaids-bouquets', 'ceremony-florals'];
const KEYS = ['vivaha', 'nikah', 'christian', 'mehndi'];
const read = (p) => readFileSync(new URL(`../src/${p}`, import.meta.url), 'utf8');

const PAGES = { vivaha: 'vivaha', nikah: 'nikah', christian: 'christian', mehndi: 'mehndi', arches: 'arches', bridesmaidsBouquets: 'bridesmaids-bouquets', ceremonyFlorals: 'ceremony-florals' };
const SWITCHES = ['megaMenu', 'homeCard', 'mainPage', ...Object.keys(PAGES)];
const all = (on) => Object.fromEntries(SWITCHES.map((name) => [name, on]));

/** navigation.js evaluated with these wedding switches (the query string gives a fresh module). */
let run = 0;
async function navigation(switches) {
  const before = websiteConfig.weddings;
  websiteConfig.weddings = switches;
  try {
    run += 1;
    return await import(`../src/data/navigation.js?weddings=${run}`);
  } finally {
    websiteConfig.weddings = before;
  }
}
const weddingMenu = (nav) => nav.MAIN_NAV_ITEMS.find((i) => i.id === 'weddings');

test('every wedding page, the menu and the card have a switch of their own, and there is no shared one', () => {
  assert.deepEqual(Object.keys(websiteConfig.weddings).sort(), [...SWITCHES].sort());
  for (const name of SWITCHES) assert.equal(typeof websiteConfig.weddings[name], 'boolean', name);
  assert.ok(!('wedding' in websiteConfig.occasions), 'one switch for everything is gone');
  for (const [name, slug] of Object.entries(PAGES)) {
    const before = websiteConfig.weddings;
    websiteConfig.weddings = { ...all(false), [name]: true };
    assert.deepEqual(Object.values(PAGES).filter(isWeddingPageEnabled), [slug]);
    websiteConfig.weddings = before;
  }
});

test('the pages never change the menu: megaMenu false is the original menu, whatever else is on', async () => {
  const original = weddingMenu(await navigation(all(false)));
  assert.deepEqual(original.columns.map((c) => c.heading), ['Wedding Services']);
  assert.equal(original.featuredCard.title, 'Bespoke Wedding Florals');
  assert.deepEqual(original.columns[0].links.filter((l) => /^\/weddings\//.test(l.to)), []);
  assert.deepEqual(weddingMenu(await navigation({ ...all(true), megaMenu: false })), original);
});

test('the menu never changes the pages: with it off, every page stays open', async () => {
  const nav = await navigation({ ...all(true), megaMenu: false });
  for (const slug of Object.values(PAGES)) assert.ok(nav.getCategory(`weddings/${slug}`), slug);
});

test('switching one page off closes that page only, and the new menu stops linking to it', async () => {
  for (const [name, slug] of Object.entries(PAGES)) {
    const nav = await navigation({ ...all(true), [name]: false });
    assert.deepEqual(Object.values(PAGES).filter((s) => !nav.getCategory(`weddings/${s}`)), [slug]);
    assert.ok(!JSON.stringify([nav.MAIN_NAV_ITEMS, nav.CATEGORY_TABS, nav.FOOTER_COLUMNS]).includes(`/weddings/${slug}"`), `no link to /weddings/${slug}`);
    const [services, experiences] = weddingMenu(nav).columns;
    assert.equal(services.links.length, 5, 'the services keep their place in the menu');
    assert.equal(experiences.cards.length, KEYS.includes(slug) ? 3 : 4);
    assert.equal(Object.hasOwn(nav.MOVED_PATHS, '/weddings/cermony-florals'), slug !== 'ceremony-florals');
  }
});

test('the new menu has no empty "Wedding Experiences" row, and /weddings off lists no new pages', async () => {
  const nav = await navigation({ ...all(true), vivaha: false, nikah: false, christian: false, mehndi: false });
  assert.deepEqual(weddingMenu(nav).columns.map((c) => c.heading), ['Wedding Services']);
  const listing = await navigation({ ...all(true), mainPage: false });
  assert.deepEqual(listing.getCategory('weddings').children, []);
  assert.equal(listing.getCategory('weddings/vivaha').parent.path, 'weddings');
});

test('pages and cards read their own switch', () => {
  const page = read('pages/WeddingsPage.jsx');
  assert.match(page, /!experience && isWeddingEnabled\('mainPage'\)/);
  assert.match(page, /experience && isWeddingPageEnabled\(experience\)/);
  for (const file of ['data/homeOccasions.js', 'pages/CategoryPage.jsx']) assert.match(read(file), /isWeddingEnabled\('homeCard'\)/, file);
  for (const file of ['pages/WeddingsPage.jsx', 'components/wedding/WeddingExperience.jsx', 'components/wedding/WeddingService.jsx']) {
    assert.doesNotMatch(read(file), /Object\.values\(WEDDING_/, `${file} links only to pages that are on`);
  }
});

test('everything on: the menu lists the original services first, then one card per experience in the menu, each with its own page', async () => {
  const nav = await navigation(all(true));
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
  const nav = await navigation(all(true));
  const { links } = nav.MAIN_NAV_ITEMS.find((i) => i.id === 'weddings').columns[0];
  assert.deepEqual(links.filter((l) => l.to.startsWith('/events')).map((l) => l.label), ['Events & Custom Quotes']);
  for (const key of SERVICES) {
    assert.ok(links.some((l) => l.to === `/weddings/${key}`), key);
    assert.equal(nav.getCategory(`weddings/${key}`).sources.length, 1, key);
  }
});

test('everything off: the original menu and listing', async () => {
  const nav = await navigation(all(false));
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
