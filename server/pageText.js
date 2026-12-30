// The text of the fixed information pages as plain HTML, for the summary each page is first served
// with (renderFallbackHtml in src/seo/core.js). It repeats only what the finished page shows, from
// the same data files. Kept out of core.js so none of it is added to the browser's download.

import { FLOWERS } from '../src/data/flower-gallery/flowers.js';
import { DELIVERY_LOCATIONS } from '../src/data/navigation.js';
import { ABOUT_CARDS, ABOUT_STORY, DELIVERY_INTRO, WEDDING_SERVICES } from '../src/data/pageCopy.js';
import { BUSINESS_INFO } from '../src/data/site.js';
import { escapeHtml as e } from '../src/seo/core.js';

const list = (items) => `<ul>${items.map((i) => `<li>${i}</li>`).join('')}</ul>`;
const cards = (items) => items.map((c) => `<h2>${e(c.title ?? c.name)}</h2><p>${e(c.body ?? c.subtitle)}</p>`).join('');

const visitUs = () =>
  `<h2>Visit our studio</h2>${list([
    `Address: ${e(BUSINESS_INFO.address)}`,
    `Phone: <a href="${e(BUSINESS_INFO.phoneHref)}">${e(BUSINESS_INFO.phone)}</a>`,
    `Email: <a href="${e(BUSINESS_INFO.emailHref)}">${e(BUSINESS_INFO.email)}</a>`,
  ])}<h2>Studio hours</h2>${list(BUSINESS_INFO.hours.map((h) => `${e(h.days)}: ${e(h.time)}`))}`;

const deliveryAreas = () =>
  `<h2>Delivery areas</h2><p>${e(DELIVERY_INTRO)}</p>${list(DELIVERY_LOCATIONS.map((l) => `${e(l.city)}, ${e(l.province)} (${e(l.zoneLabel)})`))}`;

/** One flower-gallery content block (types: see src/data/flower-gallery/flowers.js). */
const flowerBlock = (b) =>
  (b.title ? `<h3>${e(b.title)}</h3>` : '') +
  (b.value ? `<p>${e([b.value, b.label].filter(Boolean).join(' '))}</p>` : '') +
  (b.text ? `<p>${b.type === 'meaning' ? '<strong>Meaning:</strong> ' : ''}${e(b.text)}</p>` : '') +
  (b.items ? list(b.items.map((i) => `<strong>${e(i.name ?? i.title)}</strong>${i.latin ? ` (${e(i.latin)})` : ''}${i.text ? `: ${e(i.text)}` : ''}`)) : '');

const PAGE_TEXT = {
  '/about-us': () =>
    `${cards(ABOUT_CARDS)}<h2>${e(ABOUT_STORY.title)}</h2>${ABOUT_STORY.paragraphs
      .map((p) => `<p>${e(p.before)}<strong>${e(p.strong)}</strong>${e(p.after)}</p>`)
      .join('')}${visitUs()}`,
  '/contact-us': () => visitUs() + deliveryAreas(),
  '/delivery-areas': deliveryAreas,
  '/events': () => cards(WEDDING_SERVICES),
  '/flower-gallery': () =>
    FLOWERS.map((f) => `<h2>${e(f.name)}</h2><p><em>${e(f.botanical)}</em></p>${f.content.map(flowerBlock).join('')}`).join(''),
};

/** The page's text as HTML (every value escaped), or '' for a page that has only its summary. */
export const pageText = (path) => (Object.hasOwn(PAGE_TEXT, path) ? PAGE_TEXT[path]() : '');
