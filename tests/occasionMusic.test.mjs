// Background music of the occasion pages: one track of its own for each page, and the visitor's volume and mute choice.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import assert from 'node:assert/strict';

import { DEFAULT_PREFS, OCCASION_MUSIC, readPrefs, writePrefs } from '../src/components/occasion/occasionMusic.js';

const fileFor = (src) => readFileSync(new URL(`../public${src}`, import.meta.url));

function memoryStorage(initial = {}) {
  const data = new Map(Object.entries(initial));
  return { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => data.set(k, String(v)) };
}

test('Birthday, New Baby, Sympathy, Love & Romance, Anniversary and Corporate each have their own music', () => {
  assert.deepEqual(Object.keys(OCCASION_MUSIC).sort(), ['anniversary', 'birthday', 'corporate', 'newBaby', 'romance', 'sympathy']);
  const tracks = Object.values(OCCASION_MUSIC);
  assert.equal(new Set(tracks.map((t) => t.src)).size, tracks.length, 'no shared file');
  assert.equal(new Set(tracks.map((t) => t.title)).size, tracks.length, 'no shared title');
  const contents = tracks.map((t) => createHash('sha256').update(fileFor(t.src)).digest('hex'));
  assert.equal(new Set(contents).size, tracks.length, 'no copied audio under another name');
});

test('the tracks are compressed MP3 files small enough for a page', () => {
  for (const { src } of Object.values(OCCASION_MUSIC)) {
    const file = fileFor(src);
    assert.equal(file.readUInt16BE(0) & 0xffe0, 0xffe0, `${src}: starts with an MPEG audio frame`);
    assert.ok(file.length < 2 * 1024 * 1024, `${src}: under 2 MB`);
  }
});

test('volume and mute are remembered, and playing is not', () => {
  const storage = memoryStorage();
  writePrefs({ volume: 0.35, muted: true, playing: true }, () => storage);
  assert.deepEqual(readPrefs(() => storage), { volume: 0.35, muted: true });
});

test('missing, broken or blocked storage falls back to the defaults', () => {
  assert.deepEqual(readPrefs(() => memoryStorage()), DEFAULT_PREFS);
  assert.deepEqual(readPrefs(() => memoryStorage({ 'ltf-music': '{broken' })), DEFAULT_PREFS);
  assert.deepEqual(readPrefs(() => memoryStorage({ 'ltf-music': '{"volume":"loud","muted":"yes"}' })), DEFAULT_PREFS);
  assert.equal(readPrefs(() => memoryStorage({ 'ltf-music': '{"volume":7}' })).volume, 1);
  const blocked = () => {
    throw new Error('SecurityError');
  };
  assert.deepEqual(readPrefs(blocked), DEFAULT_PREFS);
  assert.doesNotThrow(() => writePrefs({ volume: 0.5, muted: false }, blocked));
});
