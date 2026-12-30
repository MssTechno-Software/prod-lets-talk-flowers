// The flower studio on the homepage: its own switch, its words, its pictures and its links.
import { readFileSync, statSync } from 'node:fs';
import { test } from 'node:test';
import assert from 'node:assert/strict';

import { websiteConfig, isHomeSectionEnabled } from '../src/config/websiteConfig.js';
import { getCategory } from '../src/data/navigation.js';
import { HOME_FAQ, HOME_H1 } from '../src/seo/core.js';

const read = (path) => readFileSync(new URL(`../src/${path}`, import.meta.url), 'utf8').replaceAll('\r', '');
const data = read('components/home/flowerStudioData.js');
const section = read('components/home/FlowerStudio.jsx');
const home = read('pages/HomePage.jsx');

test('the section has a switch of its own and stands above the quote form in every theme', () => {
  assert.equal(typeof websiteConfig.homePage.flowerStudio, 'boolean');
  assert.equal(isHomeSectionEnabled('flowerStudio'), websiteConfig.homePage.flowerStudio);
  assert.equal(isHomeSectionEnabled('something else'), false);
  const place = home.indexOf("{isHomeSectionEnabled('flowerStudio') && (");
  assert.ok(place > home.indexOf('className={`home-sym${') && place < home.indexOf('<section className="home-quote">'));
});

test('four kinds of work, each with a photograph and words, and every link leads to a page that exists', () => {
  const routes = [...read('App.jsx').matchAll(/path="(\/[^":]*)"/g)].map((m) => m[1]);
  const links = [...`${data}${section}`.matchAll(/\bto(?:: '|=")(\/[^'"]*)/g)].map((m) => m[1]);
  assert.deepEqual([...data.matchAll(/\n    id: '(\w+)'/g)].map((m) => m[1]), ['weddings', 'events', 'brands', 'appointments']);
  for (const field of ['photo', 'alt', 'text']) assert.equal(data.match(new RegExp(`\\n    ${field}: `, 'g')).length, 4, field);
  assert.deepEqual(links, ['/contact-us', '/shop-all'], 'the button and the flower shop; none under the four kinds of work');
  assert.deepEqual(links.filter((to) => !routes.includes(to) && !getCategory(to.slice(1))), []);
});

test('every picture is there, and light enough for the homepage', () => {
  const pictures = [...`${data}${section}`.matchAll(/from '\.\.\/\.\.\/(assets\/[^']+)'/g)].map((m) => m[1]);
  assert.equal(pictures.length, 3);
  for (const picture of pictures) assert.ok(statSync(new URL(`../src/${picture}`, import.meta.url)).size < 450 * 1024, picture);
});

test('it says how the studio works, and the flower shop keeps its place in the words of the site', () => {
  for (const words of [/private, design-focused workspace/, /No walk-in display cases/, /by appointment, online order or scheduled pickup/]) assert.match(section, words);
  assert.match(HOME_H1, /Florist & Flower Shop on Danforth Ave/);
  assert.ok(HOME_FAQ.some((f) => f.question === 'Where is your flower shop in Toronto?'));
  assert.match(section, /Our flower shop at \{BUSINESS_INFO\.street\} is here for you/);
});
