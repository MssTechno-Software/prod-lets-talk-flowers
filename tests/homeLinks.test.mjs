// Every link of the homepage and of the header menus leads to a page that exists.
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import assert from 'node:assert/strict';

import { MAIN_NAV_ITEMS, getCategory } from '../src/data/navigation.js';

const source = (path) => readFileSync(new URL(`../src/${path}`, import.meta.url), 'utf8');
const routes = [...source('App.jsx').matchAll(/<Route\s+path="(\/[^"]*)"/g)].map((m) => m[1]).filter((path) => !path.startsWith('/:'));
const known = (to) => {
  const path = to.split(/[?#]/)[0];
  return Boolean(getCategory(path.slice(1))) || routes.some((route) => new RegExp(`^${route.replace(/:\w+/g, '[^/]+')}$`).test(path));
};

test('the homepage cards and the header menus lead to pages that exist', () => {
  const home = [...(source('pages/HomePage.jsx') + source('data/homeOccasions.js')).matchAll(/\bto(?:: '|=")(\/[^'"]*)/g)].map((m) => m[1]);
  const menus = [...JSON.stringify(MAIN_NAV_ITEMS).matchAll(/"to":"(\/[^"]*)"/g)].map((m) => m[1]);
  assert.ok(home.length > 10 && menus.length > 20);
  assert.deepEqual([...new Set([...home, ...menus])].filter((to) => !known(to)), []);
});

test('Thank You opens the Thanksgiving flowers, from the homepage and from its old address', () => {
  assert.match(source('data/homeOccasions.js'), /name: 'Thank You',[^}]*to: '\/thanksgiving'/);
  assert.match(source('App.jsx'), /path="\/thank-you" element=\{<Navigate to="\/thanksgiving" replace \/>\}/);
});
