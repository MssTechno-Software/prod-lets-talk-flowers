// The animated Corporate page: its switch, its words, and the models of its 3D scenes.
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import assert from 'node:assert/strict';

import { websiteConfig } from '../src/config/websiteConfig.js';
import { DYES } from '../src/components/home/newyear/bloomStage.js';
import { FLOORS, PARTS, STOPS, hourAt, liftAt, skyAt } from '../src/components/occasion/floorsModel.js';
import { CHOICES } from '../src/components/occasion/roseBoxModel.js';
import { boxes, ground, merge, oval, sphere, tube } from '../src/components/occasion/officeShapes.js';

const source = (path) => readFileSync(new URL(`../src/${path}`, import.meta.url), 'utf8');
// the page's own part of occasionConfig.js, without the pictures that file imports (Node cannot load them)
const block = source('components/occasion/occasionConfig.js').replaceAll('\r', '').match(/\n  corporate: (\{[\s\S]*?\n  \}),\n/)[1];
const page = new Function('HERO_IMAGES', 'MEDIA', 'sourcesFor', `return ${block};`)({}, { aboutAtelierStudio: { src: 'photo' } }, () => []);

test('one switch, `occasions.corporate`: on is the new page, off the original listing', () => {
  assert.equal(typeof websiteConfig.occasions.corporate, 'boolean');
  assert.match(source('App.jsx'), /path="\/?corporate" element=\{<OccasionLandingPage occasion="corporate" \/>\}/);
  assert.match(source('pages/OccasionLandingPage.jsx'), /CategoryPage/);
  assert.ok(page.hero.image && page.hero.scene, 'the photograph stays for browsers without 3D');
});

test('the story has a part for the whole building and one for each floor, and ends at the flowers', () => {
  assert.equal(page.floors.parts.length, FLOORS + 1);
  assert.equal(PARTS.length, FLOORS + 1);
  assert.deepEqual(page.floors.parts.map((one) => one.floor), [undefined, 'L', '8', '21', 'R']);
  assert.ok(page.floors.parts.at(-1).cta && page.floors.parts.at(-1).secondary.to.startsWith('/'));
});

test('the lift stands at every floor while its words are read, at the hour they name', () => {
  page.floors.parts.slice(1).forEach((one, i) => {
    assert.equal(liftAt(STOPS[i + 1]), i, one.kicker);
    assert.equal(hourAt(i) % 12, Number(one.kicker.match(/^(\d+):00/)[1]) % 12, one.kicker);
    assert.ok(STOPS[i + 1] > PARTS[i + 1]);
  });
  for (let p = 0; p < 1; p += 0.01) assert.ok(liftAt(p + 0.01) >= liftAt(p), 'it only goes up');
  for (const p of [0, 0.5, 1]) for (const colour of skyAt(p)) assert.match(colour, /^rgb\(\d+ \d+ \d+\)$/);
});

test('every choice of flowers has its roses, its words and its link', () => {
  assert.deepEqual(Object.keys(page.roseBox.flowers), Object.keys(CHOICES));
  for (const { roses, box } of Object.values(CHOICES)) {
    for (const rose of roses) assert.ok(rose in DYES, rose);
    assert.equal(box.length, 3);
  }
  for (const one of Object.values(page.roseBox.flowers)) assert.ok(one.name && one.text && one.cta && one.to.startsWith('/'));
  assert.ok(page.roseBox.messages.length >= 3 && page.roseBox.secondary.to.startsWith('/'));
});

test('the models are whole: every face has its corners, every normal its length', () => {
  const box = boxes([{ at: [0, 0, 0], size: [1, 2, 1], turn: 0.4, lean: 0.1 }]);
  const line = tube([[0, 0, 0], [0, 1, 0], [0.4, 1.4, 0]], 0.02);
  for (const { data, faces } of [box, line, sphere(0.2), ground(2, 2), oval([[1, 0], [1, 1]], 0.5, 0.3), merge([[box], [line, { at: [1, 0, 0], turn: 1, size: 2 }]])]) {
    assert.equal(data.length % 8, 0);
    assert.equal(faces.length % 3, 0);
    assert.ok(faces.every((face) => face < data.length / 8));
    for (let i = 0; i < data.length; i += 8) {
      assert.ok(data.subarray(i, i + 8).every(Number.isFinite));
      assert.ok(Math.abs(Math.hypot(data[i + 3], data[i + 4], data[i + 5]) - 1) < 0.02);
    }
  }
});
