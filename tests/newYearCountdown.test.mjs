// The countdown of the New Year homepage: midnight in Toronto for every visitor, with a switch of its own.
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import assert from 'node:assert/strict';

import { inWords, midnightOf, timeLeft } from '../src/components/home/newyear/countdown.js';
import { isNewYearPartEnabled, websiteConfig } from '../src/config/websiteConfig.js';

const source = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

test('it counts to midnight in Toronto, wherever the visitor is', () => {
  const inToronto = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Toronto', dateStyle: 'short', timeStyle: 'medium', hourCycle: 'h23' });
  for (const year of [2027, 2028, 2031]) assert.match(inToronto.format(midnightOf(year)), new RegExp(`^${year}-01-01, 00:00:00`));
});

test('days, hours, minutes and seconds add up, and the last second is shown in full', () => {
  const midnight = midnightOf(2027);
  const { days, hours, minutes, seconds, over } = timeLeft(2027, midnight - ((3 * 24 + 1) * 3600 + 27 * 60 + 9) * 1000);
  assert.deepEqual([days, hours, minutes, seconds, over], [3, 1, 27, 9, false]);
  assert.equal(timeLeft(2027, midnight - 1).seconds, 1);
  assert.equal(timeLeft(2027, midnight - 1).over, false);
});

test('at midnight and after it the year has begun, and nothing goes below zero', () => {
  for (const later of [0, 1, 5 * 86400000]) {
    const left = timeLeft(2027, midnightOf(2027) + later);
    assert.deepEqual([left.over, left.total, left.days, left.seconds], [true, 0, 0, 0]);
  }
});

test('the time left is said in plain words', () => {
  const at = (seconds) => inWords(timeLeft(2027, midnightOf(2027) - seconds * 1000));
  assert.equal(at(3 * 86400 + 3600 + 27 * 60), '3 days, 1 hour and 27 minutes');
  assert.equal(at(86400), '1 day');
  assert.equal(at(3660), '1 hour and 1 minute');
  assert.equal(at(1), '1 second');
});

test('the countdown has a switch of its own', () => {
  assert.equal(typeof websiteConfig.newYearHome.countdown, 'boolean');
  assert.equal(isNewYearPartEnabled('something else'), false);
  assert.match(source('src/pages/HomePage.jsx'), /isNewYearPartEnabled\('countdown'\) && \(\s*<Suspense.*\s*<MidnightDoors \/>/);
});
