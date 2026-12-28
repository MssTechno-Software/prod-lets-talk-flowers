// Section order of the redesigned occasion pages: Hero → complete collection → remaining sections.
// Run with `npm test`. occasionConfig.js imports images (Vite-only), so its `sections` lists are
// read from the source text instead of importing the module.
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import assert from 'node:assert/strict';

import { orderSections } from '../src/components/occasion/sectionOrder.js';

const OCCASIONS = ['birthday', 'wedding', 'sympathy', 'romance', 'anniversary', 'newBaby', 'corporate'];
const configSource = readFileSync(new URL('../src/components/occasion/occasionConfig.js', import.meta.url), 'utf8');

function sectionsFor(key) {
  const start = configSource.indexOf(`key: '${key}'`);
  assert.ok(start >= 0, `${key}: config entry found`);
  const match = /sections:\s*\[([^\]]*)\]/.exec(configSource.slice(start));
  assert.ok(match, `${key}: sections list found`);
  return [...match[1].matchAll(/'([^']+)'/g)].map((m) => m[1]);
}

test('every occasion page puts the complete collection first and keeps all other sections in order', () => {
  for (const key of OCCASIONS) {
    const sections = sectionsFor(key);
    assert.ok(sections.includes('collection'), `${key}: has a complete collection`);
    const ordered = orderSections(sections);
    assert.equal(ordered[0], 'collection', `${key}: collection must follow the hero`);
    assert.deepEqual(ordered.slice(1), sections.filter((id) => id !== 'collection'), `${key}: remaining order kept`);
    assert.equal(ordered.length, sections.length, `${key}: no section added or removed`);
    assert.equal(new Set(ordered).size, ordered.length, `${key}: no duplicated section`);
  }
});

test('orderSections leaves lists without a collection unchanged', () => {
  assert.deepEqual(orderSections(['favourites', 'roses']), ['favourites', 'roses']);
  assert.deepEqual(orderSections(), []);
});

test('the occasion page renders sections through orderSections, and the hero Shop link targets the collection', () => {
  const page = readFileSync(new URL('../src/components/occasion/OccasionRedesign.jsx', import.meta.url), 'utf8');
  assert.match(page, /orderSections\(config\.sections\)\.map/);
  assert.match(page, /id="ocx-shop" className="ocx-section is-collection"/);
  assert.equal(page.match(/id="ocx-shop"/g).length, 1, 'one #ocx-shop anchor');
});
