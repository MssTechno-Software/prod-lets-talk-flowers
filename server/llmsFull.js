// /llms-full.txt: the text of the site's information pages in one Markdown file, for AI assistants
// (public/llms.txt is the short version that links to the pages). Written at build time (vite.config.js)
// from the same data files as the pages, so it can't say anything the site doesn't.
// Products, prices and blog posts change without a build; they are linked, not copied.

import { FLOWERS } from '../src/data/flower-gallery/flowers.js';
import { DELIVERY_LOCATIONS } from '../src/data/navigation.js';
import { ABOUT_CARDS, ABOUT_STORY, DELIVERY_INTRO, WEDDING_SERVICES } from '../src/data/pageCopy.js';
import { POLICIES } from '../src/data/policies.js';
import { BUSINESS_INFO } from '../src/data/site.js';
import { HOME_FAQ, HOME_SUMMARY, SAME_AS, SITE_NAME, SITE_URL } from '../src/seo/core.js';

const bullets = (items) => items.map((i) => `- ${i}`).join('\n');
const section = (title, ...blocks) => [`## ${title}`, ...blocks].filter(Boolean).join('\n\n');
const link = (label, path) => `[${label}](${SITE_URL}${path})`;

const faq = (f) =>
  [
    `### ${f.question}`,
    f.answer,
    f.steps && f.steps.map((s, i) => `${i + 1}. ${s}`).join('\n'),
    f.table && bullets(f.table.rows.map((r) => r.join(': '))),
  ]
    .filter(Boolean)
    .join('\n\n');

const policy = (key) =>
  section(
    POLICIES[key].title,
    ...POLICIES[key].sections.map((s) => [`### ${s.heading}`, s.body, s.list && bullets(s.list)].filter(Boolean).join('\n\n')),
  );

/** One flower-gallery content block (types: see src/data/flower-gallery/flowers.js). */
const flowerBlock = (b) =>
  [
    b.title && `**${b.title}**`,
    b.value && [b.value, b.label].filter(Boolean).join(' '),
    b.text && `${b.type === 'meaning' ? 'Meaning: ' : ''}${b.text}`,
    b.items && bullets(b.items.map((i) => `${i.name ?? i.title}${i.latin ? ` (${i.latin})` : ''}${i.text ? `: ${i.text}` : ''}`)),
  ]
    .filter(Boolean)
    .join('\n\n');

export function renderLlmsFull() {
  return `${[
    `# ${SITE_NAME}`,
    `> ${HOME_SUMMARY}`,
    `Short version: ${SITE_URL}/llms.txt. Products, prices and availability change: the product pages are the current source, listed at ${SITE_URL}/shop-all and in ${SITE_URL}/sitemap.xml. Prices are in Canadian dollars (CAD).`,
    section(
      'Contact and hours',
      bullets([
        `Address: ${BUSINESS_INFO.address}`,
        `Phone: ${BUSINESS_INFO.phone}`,
        `Email: ${BUSINESS_INFO.email}`,
        ...BUSINESS_INFO.hours.map((h) => `${h.days}: ${h.time}`),
        ...SAME_AS.map((url) => `Profile: ${url}`),
      ]),
    ),
    section(
      `About ${SITE_NAME}`,
      ...ABOUT_CARDS.map((c) => `### ${c.title}\n\n${c.body}`),
      `### ${ABOUT_STORY.title}`,
      ...ABOUT_STORY.paragraphs.map((p) => `${p.before}${p.strong}${p.after}`),
    ),
    section('Delivery areas', DELIVERY_INTRO, bullets(DELIVERY_LOCATIONS.map((l) => `${l.city}, ${l.province}`))),
    policy('delivery-information'),
    policy('returns-policy'),
    section('Weddings and events', `By custom quote: ${link('Weddings & events', '/events')}.`, bullets(WEDDING_SERVICES.map((s) => `${s.name}: ${s.subtitle}`))),
    section('Frequently asked questions', ...HOME_FAQ.map(faq)),
    section(
      'Flower guide',
      `From the ${link('flower gallery', '/flower-gallery')}.`,
      ...FLOWERS.map((f) => [`### ${f.name}`, f.botanical, ...f.content.map(flowerBlock)].filter(Boolean).join('\n\n')),
    ),
    section(
      'More pages',
      bullets([
        link('Shop all flowers', '/shop-all'),
        link('Shop by occasion', '/occasions'),
        link('Blog', '/blog'),
        link('Floral gift cards', '/gift-cards'),
        link('Privacy policy', '/policies/privacy-policy'),
        link('Contact & visit us', '/contact-us'),
      ]),
    ),
  ].join('\n\n')}\n`;
}
