// Funerals page grouping and the occasions menu. Run with `npm test`.
import { test } from 'node:test';
import assert from 'node:assert/strict';

import { groupProducts } from '../src/components/occasion/productGroups.js';
import { CATEGORIES, CATEGORY_TABS, FOOTER_COLUMNS, MAIN_NAV_ITEMS, getCategory } from '../src/data/navigation.js';

const GROUPS = [
  { id: 'arrangements' },
  { id: 'bouquets', match: /bouquet/i },
  { id: 'wreaths', match: /wreath/i },
];

test('every product appears exactly once, unmatched names in the group without a pattern', () => {
  const products = ['Restful Haven Spray', 'Forever In Bloom Bouquet', 'Family Wreath', 'Something New'].map((name, id) => ({ id, name }));
  const groups = groupProducts(products, GROUPS);
  assert.deepEqual(groups.map((g) => [g.id, g.products.map((p) => p.id)]), [['arrangements', [0, 3]], ['bouquets', [1]], ['wreaths', [2]]]);
});

test('empty groups are left out', () => {
  assert.deepEqual(groupProducts([{ id: 1, name: 'Wreath' }], GROUPS).map((g) => g.id), ['wreaths']);
  assert.deepEqual(groupProducts([], GROUPS), []);
});

test('occasions menu: agreed columns, sympathy link opens the existing route, retired occasions are gone', () => {
  const columns = MAIN_NAV_ITEMS.find((i) => i.id === 'occasions').columns;
  assert.deepEqual(columns.map((c) => [c.heading, c.links.map((l) => l.label)]), [
    ['Celebrations', ['Birthday', 'Anniversary', 'Love & Romance', 'New Baby']],
    ['Thoughtful Gestures', ['Corporate', 'Sympathy, Funerals & Condolence', 'Floral Gift Cards']],
    ['Holidays', ['Thanksgiving', 'Easter', 'Diwali Flowers', 'Eid Flowers']],
  ]);
  assert.equal(columns[1].links[1].to, '/sympathy-funerals');
  assert.doesNotMatch(JSON.stringify([CATEGORIES, CATEGORY_TABS, FOOTER_COLUMNS, MAIN_NAV_ITEMS]), /congratulations|"\/valentines"/i);
  assert.equal(MAIN_NAV_ITEMS.find((i) => i.id === 'sympathy').label, 'Sympathy');
  assert.deepEqual(getCategory('love-and-romance').sources.map((s) => s.path), ['valentines', 'anniversary']);
});
