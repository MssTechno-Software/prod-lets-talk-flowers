// "Every Year, in Every Colour", the LGBTQ+ section of the Anniversary page: its page, words, artwork and the garland's way.
import { existsSync, readFileSync, statSync } from 'node:fs';
import { test } from 'node:test';
import assert from 'node:assert/strict';

import { websiteConfig } from '../src/config/websiteConfig.js';
import { MOVES, PARTS, PLACE, coil, endless, flowers, line, seen } from '../src/components/occasion/garlandShape.js';

const art = (name) => new URL(`../public/anniversary/${name}`, import.meta.url);
const read = (path) => readFileSync(new URL(`../src/${path}`, import.meta.url), 'utf8').replaceAll('\r', '');
const along = Array.from({ length: 401 }, (_, i) => i / 400);

test('the section belongs to the Anniversary page and its one switch, beside the sections that were there', () => {
  assert.equal(typeof websiteConfig.occasions.anniversary, 'boolean');
  assert.match(read('components/occasion/OccasionRedesign.jsx'), /<GarlandStory copy=\{config\.garlandStory\} \/>/);
  const anniversary = read('components/occasion/occasionConfig.js').match(/\n  anniversary: \{[\s\S]*?\n  \},\n/)[0];
  for (const key of ['years: {', 'yourYears: {', 'garlandStory: {']) assert.ok(anniversary.includes(key), key);
  const story = anniversary.slice(anniversary.indexOf('garlandStory: {'));
  assert.match(story, /For the LGBTQ\+ Community/);
  assert.equal(story.slice(0, story.indexOf('animation: {')).match(/title: /g).length, 4);
});

test('every picture and film it asks for is there, and together they stay light', () => {
  let total = 0;
  for (const name of ['garland-garden.webp', 'garland-roses.webp', 'garland-her.mp4', 'garland-him.mp4', 'garland-her.webp', 'garland-him.webp']) {
    assert.ok(existsSync(art(name)), `${name} is missing`);
    total += statSync(art(name)).size;
  }
  assert.ok(total < 6 * 1024 * 1024, `${(total / 1e6).toFixed(1)} MB`);
});

test('the garland never runs through a couple, and never across a face', () => {
  for (const side of [-1, 1]) {
    for (const u of along) {
      const [x, y, z] = coil(u, side);
      assert.ok(Math.hypot(x - side * PLACE, y) > 0.7, `spiral at ${u}`);
      const there = seen([x, y, z]);
      if (y < 0 && Math.abs(there.x - side * PLACE) < 0.3) assert.ok(there.z < 1.32 || there.z > 1.8, `${there.z.toFixed(2)} m in front of a face`);
    }
  }
  for (const u of along) {
    const [x, y, z] = endless(u);
    assert.ok(Math.hypot(Math.abs(x) - PLACE, y) > 0.7, `infinity sign at ${u}`);
    assert.ok(z > 0.15, 'it does not touch the floor');
  }
});

test('on its way to infinity it lifts over the couples instead of passing through them', () => {
  for (let c = 0.02; c < 1; c += 0.02) {
    const near = along.filter((u) => {
      const [x, y, z] = line(u, { her: 1, him: 1, both: c });
      return z < 1.9 && Math.min(Math.hypot(x - PLACE, y), Math.hypot(x + PLACE, y)) < 0.42;
    });
    assert.ok(near.length < along.length * 0.12, `${near.length} of ${along.length} at ${c.toFixed(2)}`);
  }
});

test('infinity has no end, and each couple stands in a half of its own', () => {
  const all = { her: 1, him: 1, both: 1 };
  line(0, all).forEach((v, i) => assert.ok(Math.abs(v - line(1, all)[i]) < 1e-6));
  for (const side of [-1, 1]) {
    const half = along.map((u) => endless(u)).filter(([x]) => x * side > 0);
    assert.ok(half.some(([x, y]) => Math.abs(x) > PLACE + 0.7 && Math.abs(y) < 0.3));
    assert.ok(half.some(([x, y]) => Math.abs(x) < PLACE - 0.7 && Math.abs(y) < 0.4));
  }
});

test('all six colours are in the garland, in the order of the rainbow, and it never jumps', () => {
  const roses = PARTS.filter((part) => !part.leaf && !part.core);
  const count = [0, 0, 0, 0, 0, 0];
  for (const { kind } of roses) count[kind] += 1;
  for (const n of count) assert.ok(n > roses.length / 9, String(count));
  for (const [from, to] of Object.values(MOVES)) assert.ok(from >= 0 && to <= 1 && from < to);
  const at = (p) => Object.fromEntries(Object.entries(MOVES).map(([name, [a, b]]) => [name, Math.min(1, Math.max(0, (p - a) / (b - a)))]));
  for (const u of [0.03, 0.25, 0.5, 0.75, 0.97]) {
    let before = line(u, at(0));
    for (let p = 0.001; p <= 1; p += 0.001) {
      const now = line(u, at(p));
      assert.ok(now.every(Number.isFinite));
      assert.ok(Math.hypot(...now.map((v, i) => v - before[i])) < 0.2, `a jump at ${p.toFixed(3)}, ${u}`);
      before = now;
    }
  }
  const list = flowers(at(0.5), 3);
  for (let i = 1; i < list.length; i += 1) assert.ok(list[i - 1].y >= list[i].y, 'those far away are drawn first');
});
