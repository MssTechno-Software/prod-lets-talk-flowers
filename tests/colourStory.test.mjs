// "Love in Every Colour", the LGBTQ+ section of the Love & Romance page: its page, words and artwork belong together.
import { existsSync, readFileSync, statSync } from 'node:fs';
import { test } from 'node:test';
import assert from 'node:assert/strict';

import { websiteConfig } from '../src/config/websiteConfig.js';
import { splitPack } from '../src/components/occasion/framePack.js';

const art = (name) => new URL(`../public/romance/${name}`, import.meta.url);
const read = (path) => readFileSync(new URL(`../src/${path}`, import.meta.url), 'utf8');

test('the section belongs to the Love & Romance page: one switch, `occasions.romance`, for everything', () => {
  assert.equal(typeof websiteConfig.occasions.romance, 'boolean');
  assert.ok(!('loveInEveryColour' in websiteConfig));
  assert.match(read('components/occasion/OccasionRedesign.jsx'), /\{config\.colourStory && \(/);
});

test('six colours, each with a meaning and a place in the scene', () => {
  const config = read('components/occasion/occasionConfig.js');
  const css = read('styles/colour-story.css');
  const list = config.slice(config.indexOf('colourStory: {')).match(/colours: \[([\s\S]*?)\]/)[1];
  const names = [...list.matchAll(/name: '(\w+)', meaning: '\w+'/g)].map((m) => m[1]);
  assert.deepEqual(names, ['Red', 'Orange', 'Yellow', 'Green', 'Blue', 'Violet']);
  for (const name of names) assert.match(css, new RegExp(`\\.cl-meanings \\.is-${name.toLowerCase()} \\{ --u`));
});

test('every picture and film it asks for is there, and together they stay light', () => {
  const names = ['colour-garden.webp', 'colour-arch.webp', 'colour-bouquet.bin', 'colour-her.mp4', 'colour-him.mp4', 'colour-her.webp', 'colour-him.webp'];
  let total = 0;
  for (const name of names) {
    assert.ok(existsSync(art(name)), `${name} is missing`);
    total += statSync(art(name)).size;
  }
  assert.ok(total < 7 * 1024 * 1024, `${(total / 1e6).toFixed(1)} MB`);
});

test('the bouquet file holds the 46 frames the story winds through', () => {
  const file = readFileSync(art('colour-bouquet.bin'));
  const frames = splitPack(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength));
  assert.equal(frames.length, 46);
});
