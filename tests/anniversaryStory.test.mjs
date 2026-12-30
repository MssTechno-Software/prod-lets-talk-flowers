// The animated Anniversary page: its switch, its artwork, and the words for every number of years.
import { existsSync, readFileSync, statSync } from 'node:fs';
import { test } from 'node:test';
import assert from 'node:assert/strict';

import { websiteConfig } from '../src/config/websiteConfig.js';
import { splitPack } from '../src/components/occasion/framePack.js';
import { COLOURS, colourOf, layoutOf } from '../src/components/occasion/roseNumber.js';
import { orderSections } from '../src/components/occasion/sectionOrder.js';
import { cardLine, giftOf, ordinal } from '../src/components/occasion/yearsInFlowers.js';

const art = (name) => new URL(`../public/anniversary/${name}`, import.meta.url);
const source = (name) => readFileSync(new URL(`../src/components/occasion/${name}`, import.meta.url), 'utf8');
// the page's own part of occasionConfig.js, without the pictures that file imports (Node cannot load them)
const block = source('occasionConfig.js').replaceAll('\r', '').match(/\n  anniversary: (\{[\s\S]*?\n  \}),\n/)[1];
const page = new Function('HERO_IMAGES', 'MEDIA', 'sourcesFor', `return ${block};`)({ heroJustBecause: { src: 'photo' } }, {}, () => []);

test('one switch, `occasions.anniversary`, for the whole page, and the photograph stays as the other hero', () => {
  assert.equal(typeof websiteConfig.occasions.anniversary, 'boolean');
  assert.ok(!('anniversaryStory' in websiteConfig));
  assert.equal(page.hero.layout, 'banner');
  assert.ok(page.hero.image && page.hero.keepsake && page.hero.scene);
});

test('the sections follow the hero in the order the shop asked for, and each one has its words', () => {
  assert.deepEqual(orderSections(page.sections), ['collection', 'garlandStory', 'favourites', 'years', 'moments', 'yourYears', 'popular', 'inspiration']);
  const layout = source('OccasionRedesign.jsx');
  for (const id of page.sections) {
    assert.match(layout, new RegExp(`\\n    ${id}: \\(\\) =>`), `${id}: the page can draw it`);
    assert.ok(page.copy[id] ?? page[id], `${id}: words`);
  }
});

test('all pictures and films are there, and small enough for a page', () => {
  for (const name of ['ballroom.webp', 'chandelier.webp', 'waltz.mp4', 'waltz.webp', 'couple.bin', 'couple.webp', 'roses.json']) assert.ok(existsSync(art(name)), name);
  for (const colour of COLOURS) for (let d = 0; d < 10; d += 1) assert.ok(statSync(art(`${colour}-${d}.webp`)).size < 120 * 1024, `${colour}-${d}`);
  assert.ok(statSync(art('couple.bin')).size < 5 * 1024 * 1024);
  assert.ok(statSync(art('waltz.mp4')).size < 3 * 1024 * 1024);
});

test('the hero film is complete: the meeting, and then the dance that repeats', () => {
  const file = readFileSync(art('waltz.mp4'));
  const head = file.indexOf('mvhd');
  const seconds = file.readUInt32BE(head + 20) / file.readUInt32BE(head + 16);
  const dance = Number(source('WaltzScene.jsx').match(/DANCE = ([\d.]+);/)[1]);
  assert.ok(seconds > dance + 6, `${seconds} s, the dance starts at ${dance} s`);
});

test('the dance has a picture for every step of the story', () => {
  const file = readFileSync(art('couple.bin'));
  const frames = splitPack(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength));
  const [, from, step] = source('YearsStory.jsx').match(/DANCE = \{ from: (-?\d+), step: (\d+)/).map(Number);
  const last = Math.max(...[...source('YearsStory.jsx').match(/TURNS = (.*);/)[1].matchAll(/, (-?\d+)\]/g)].map((m) => Number(m[1])));
  assert.equal(frames.length, (last - from) / step + 1);
  for (const frame of frames) assert.equal(String.fromCharCode(...frame.subarray(8, 12)), 'WEBP');
});

test('every digit knows the places of its roses', () => {
  const map = JSON.parse(readFileSync(art('roses.json'), 'utf8'));
  assert.deepEqual(Object.keys(map), [...'0123456789']);
  for (const { w, roses } of Object.values(map)) {
    assert.ok(w > 0.5 && w < 1);
    assert.ok(roses.length > 30);
    for (const [x, y, r] of roses) assert.ok(x > 0 && x < 1 && y > 0 && y < 1 && r > 0 && r < 0.1);
  }
  const { middles, width } = layoutOf('25', { 2: 0.8, 5: 0.8 }, 0.3);
  assert.ok(Math.abs(middles[0] + middles[1]) < 1e-9, 'a number stands in the middle');
  assert.ok(Math.abs(width - 1.7) < 1e-9);
});

test('every number of years has its colour, its flowers and words for the card', () => {
  assert.deepEqual([1, 9, 10, 24, 25, 49, 50, 70].map(colourOf), ['blush', 'blush', 'red', 'red', 'silver', 'silver', 'gold', 'gold']);
  for (const colour of COLOURS) assert.ok(page.yourYears.flowers[colour].to.startsWith('/'));
  assert.deepEqual([1, 2, 3, 4, 11, 12, 13, 21, 22, 63].map(ordinal), ['1st', '2nd', '3rd', '4th', '11th', '12th', '13th', '21st', '22nd', '63rd']);
  assert.deepEqual([1, 25, 50, 60].map(giftOf), ['Paper', 'Silver', 'Golden', 'Diamond']);
  assert.equal(giftOf(17), '');
  for (let n = 1; n <= 70; n += 1) assert.ok(cardLine(n).length > 10, `${n} years`);
});

test('the story has its five parts, and the last one leads to the flowers', () => {
  assert.equal(page.years.parts.length, 5);
  assert.ok(page.years.parts.at(-1).cta && page.years.parts.at(-1).secondary.to);
});
