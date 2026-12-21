// Blog article content from BigCommerce (Storefront API `BlogPost.htmlBody`), prepared for display.
//
// Pure string functions with no browser, React or Node APIs, so the browser (the article page) and
// the server (server/seoPage.js: the article in the HTML first served, for crawlers that don't run
// JavaScript) produce exactly the same markup from the same BigCommerce post.
//
// Nothing here writes article content: it only
//   - sanitizes the HTML (allowlisted tags; every attribute dropped except a safe link href and image
//     src/alt), so post HTML can never run script or restyle the site;
//   - fixes the heading outline: the page's single <h1> is the post title, so a leading <h1> that
//     repeats the title is removed (a different one is kept as the article's subtitle) and any other
//     <h1> becomes an <h2>;
//   - derives navigation facts from the text: section anchors (table of contents), reading time,
//     question-and-answer sections (for FAQPage data only when the article really has them), and
//     links to the site's own pages that match the article's topic.

// ---------------------------------------------------------------------------------------------
// Text helpers

const NAMED_ENTITIES = {
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“',
  ndash: '–', mdash: '—', hellip: '…', eacute: 'é', egrave: 'è', agrave: 'à', ccedil: 'ç', middot: '·', copy: '©', reg: '®',
};

/** Decodes the HTML entities text commonly contains (unknown named entities are left as written). */
export function decodeEntities(s) {
  return String(s ?? '').replace(/&(#x[0-9a-f]+|#[0-9]+|[a-z]+);/gi, (m, code) => {
    if (code[0] === '#') {
      const n = code[1] === 'x' || code[1] === 'X' ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
      return Number.isFinite(n) && n > 0 && n < 0x110000 ? String.fromCodePoint(n) : m;
    }
    return NAMED_ENTITIES[code.toLowerCase()] ?? m;
  });
}

/** Visible text of an HTML fragment, whitespace collapsed. Block ends become spaces. */
export function htmlToText(html) {
  return decodeEntities(String(html ?? '').replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim();
}

const escapeText = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const escapeAttr = (s) => escapeText(s).replace(/"/g, '&quot;');

/** "Choosing the Right Vase" → "choosing-the-right-vase" (for section anchors). */
export function slugify(text) {
  return htmlToText(text)
    .toLowerCase()
    .normalize('NFKD')
    .replace(COMBINING_MARKS, '')
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

/** Letters and digits only, lower case: compares headings regardless of punctuation and case. */
const normalized = (s) => htmlToText(s).toLowerCase().replace(/[^a-z0-9]+/g, '');

// ---------------------------------------------------------------------------------------------
// Sanitizer

// Removed together with everything inside them.
const DROP_WITH_CONTENT = ['script', 'style', 'iframe', 'object', 'embed', 'noscript', 'template', 'svg', 'math', 'form', 'textarea', 'select', 'button', 'head', 'title', 'video', 'audio', 'canvas'];
// Kept (without attributes, except a[href] and img[src|alt]). Anything else is unwrapped: the tag
// goes, its text stays (e.g. the <span> BigCommerce's editor wraps around every run of text).
const ALLOWED = new Set([
  'p', 'h2', 'h3', 'h4', 'h5', 'h6', 'ul', 'ol', 'li', 'strong', 'b', 'em', 'i', 'u', 's', 'br', 'hr', 'blockquote',
  'a', 'img', 'figure', 'figcaption', 'table', 'thead', 'tbody', 'tr', 'th', 'td', 'sup', 'sub', 'small', 'code', 'pre',
]);
const VOID = new Set(['br', 'hr', 'img']);
// Regular expressions that need backslash escapes are built from character codes on purpose
// (BS = backslash), so no tool or encoding step can alter them.
const BS = String.fromCharCode(92);
const WS = `${BS}s`; // any whitespace
const DROP_RE = new RegExp(`<(${DROP_WITH_CONTENT.join('|')})(?:[^>"']|"[^"]*"|'[^']*')*>[^]*?</${BS}1${WS}*>`, 'gi');
// ASCII control characters, space and DEL (ignored inside link URLs, as browsers do).
const CONTROL_OR_SPACE = new RegExp(`[${String.fromCharCode(0)}-${String.fromCharCode(32)}${String.fromCharCode(127)}]`, 'g');
// Combining accents left by NFKD normalization ("é" → "e" + accent).
const COMBINING_MARKS = new RegExp(`[${String.fromCharCode(0x300)}-${String.fromCharCode(0x36f)}]`, 'g');
const TOKEN_RE = /<!--[^]*?-->|<\/?([a-zA-Z][a-zA-Z0-9-]*)((?:[^>"']|"[^"]*"|'[^']*')*)>|[^<]+|</g;

function attr(attrs, name) {
  const m = new RegExp(`(?:^|[${WS}/])${name}${WS}*=${WS}*(?:"([^"]*)"|'([^']*)'|([^${WS}"'>]+))`, 'i').exec(attrs);
  return m ? decodeEntities(m[1] ?? m[2] ?? m[3] ?? '') : null;
}

/** Only web, mail and phone links, and paths on this site. Control characters and spaces are ignored. */
function safeHref(value) {
  if (value == null) return null;
  const v = value.replace(CONTROL_OR_SPACE, '');
  if (/^(https?:|mailto:|tel:)/i.test(v)) return v;
  if (v.startsWith('/') && !v.startsWith('//')) return v;
  if (v.startsWith('#')) return v;
  return null;
}

const safeSrc = (value) => (value && /^https:\/\//i.test(value.trim()) ? value.trim() : null);

/**
 * Allowlist sanitizer for BigCommerce post HTML. `h1` is passed through as `h1` here so the caller
 * can decide what each one becomes (see prepareArticle).
 */
export function sanitizeHtml(html) {
  const input = String(html ?? '').replace(DROP_RE, '');
  let out = '';
  for (const m of input.matchAll(TOKEN_RE)) {
    const token = m[0];
    if (token.startsWith('<!--')) continue;
    if (token === '<') {
      out += '&lt;';
      continue;
    }
    if (!m[1]) {
      // Text: keep entities as written; escape anything that could start markup.
      out += token.replace(/&(?![a-zA-Z][a-zA-Z0-9]*;|#[0-9]+;|#x[0-9a-fA-F]+;)/g, '&amp;').replace(/>/g, '&gt;');
      continue;
    }
    const name = m[1].toLowerCase();
    const closing = token[1] === '/';
    if (!ALLOWED.has(name) && name !== 'h1') continue;
    if (closing) {
      if (!VOID.has(name)) out += `</${name}>`;
      continue;
    }
    if (name === 'a') {
      const href = safeHref(attr(m[2], 'href'));
      const external = href && /^https?:/i.test(href) && !/^https?:\/\/(www\.)?letstalkflowers\.ca(\/|$)/i.test(href);
      out += href ? `<a href="${escapeAttr(href)}"${external ? ' rel="noopener noreferrer"' : ''}>` : '<a>';
    } else if (name === 'img') {
      const src = safeSrc(attr(m[2], 'src'));
      if (src) out += `<img src="${escapeAttr(src)}" alt="${escapeAttr(attr(m[2], 'alt') ?? '')}" loading="lazy" decoding="async">`;
    } else {
      out += `<${name}>`;
    }
  }
  return out;
}

// ---------------------------------------------------------------------------------------------
// Article preparation

const LEADING_H1_RE = /^\s*(?:<(p|div)>\s*(?:&nbsp;|\s|<br>)*<\/\1>\s*)*<h1>([^]*?)<\/h1>/i;

/**
 * Prepares a post body for display.
 * @param {string} htmlBody  BlogPost.htmlBody from BigCommerce
 * @param {string} title     BlogPost.name (shown as the page's h1)
 * @returns {{ html: string, subtitle: string, toc: {id:string,text:string}[], faq: {question:string,answer:string}[],
 *   text: string, intro: string, wordCount: number, readingMinutes: number }}
 */
export function prepareArticle(htmlBody, title = '') {
  let html = sanitizeHtml(htmlBody);

  // A leading h1 that repeats the title would be a second h1 saying the same thing: drop it. One
  // that says something else (BigCommerce title "BOTANICAL ARCHITECTURE", body h1 "The Architecture
  // of the Spiral Hand-Tied Bouquet") is the author's own subtitle: keep its words, out of the outline.
  let subtitle = '';
  const lead = LEADING_H1_RE.exec(html);
  if (lead) {
    const text = htmlToText(lead[2]);
    const a = normalized(text);
    const b = normalized(title);
    if (text && a !== b && !a.includes(b) && !b.includes(a)) subtitle = text;
    html = html.slice(lead[0].length);
  }
  // Every other h1 becomes a section heading.
  html = html.replace(/<h1>/gi, '<h2>').replace(/<\/h1>/gi, '</h2>');
  // Drop empty paragraphs the editor leaves behind.
  html = html.replace(/<p>(?:\s|&nbsp;|<br>)*<\/p>/gi, '').trim();

  // Section anchors (unique ids) for the table of contents.
  const toc = [];
  const used = new Set();
  html = html.replace(/<h2>([^]*?)<\/h2>/gi, (whole, inner) => {
    const text = htmlToText(inner);
    if (!text) return whole;
    let id = slugify(text) || 'section';
    for (let n = 2; used.has(id); n += 1) id = `${slugify(text) || 'section'}-${n}`;
    used.add(id);
    toc.push({ id, text });
    return `<h2 id="${id}">${inner}</h2>`;
  });

  const text = htmlToText(html);
  const wordCount = text ? text.split(' ').length : 0;
  return {
    html,
    subtitle,
    toc,
    faq: questionsAndAnswers(html),
    text,
    intro: introText(html),
    wordCount,
    readingMinutes: Math.max(1, Math.round(wordCount / 225)),
  };
}

/** The opening paragraphs (before the first section heading): the article's own summary. */
function introText(html) {
  const beforeFirstHeading = html.split(/<h[2-6][ >]/i)[0];
  const paragraphs = [...beforeFirstHeading.matchAll(/<p>([^]*?)<\/p>/gi)].map((p) => htmlToText(p[1])).filter(Boolean);
  if (paragraphs.length) return paragraphs.join(' ');
  const first = /<p>([^]*?)<\/p>/i.exec(html);
  return first ? htmlToText(first[1]) : '';
}

/**
 * Question headings (h2–h4 ending in "?") with the text that follows them, up to the next heading.
 * Returned only when the article has at least two, so FAQPage data is added only to articles that
 * genuinely contain questions and answers — and always with the exact visible wording.
 */
export function questionsAndAnswers(html) {
  const parts = String(html).split(/(<h[2-4](?: [^>]*)?>[^]*?<\/h[2-4]>)/i);
  const out = [];
  for (let i = 1; i < parts.length; i += 2) {
    const question = htmlToText(parts[i]);
    const answer = htmlToText(parts[i + 1] ?? '');
    if (question.endsWith('?') && answer.length >= 20) out.push({ question, answer });
  }
  return out.length >= 2 ? out : [];
}

/**
 * BigCommerce's plain-text summary starts with the body's first heading on its own line
 * ("Seasonal Blooms: …\nEvery season brings …"): use the text after it for card excerpts.
 */
export function excerptFromSummary(summary) {
  let s = String(summary ?? '').trim();
  const nl = s.indexOf('\n');
  if (nl > 0) {
    const first = s.slice(0, nl).trim();
    if (first.length <= 160 && !/[.!?…]$/.test(first)) s = s.slice(nl + 1);
  }
  s = s.replace(/\s+/g, ' ').trim();
  // BigCommerce cuts the summary at a character count, often mid-word: end at the last whole word.
  if (s && !/[.!?…"”)]$/.test(s)) {
    const cut = s.lastIndexOf(' ');
    const whole = (cut > 40 ? s.slice(0, cut) : s).replace(/[\s,;:–—-]+$/, '');
    s = /[.!?”"]$/.test(whole) ? whole : `${whole}…`;
  }
  return s;
}

// ---------------------------------------------------------------------------------------------
// Links to the shop that match the article's topic (internal linking). Every link is a real page
// of this site; the label says plainly what is there.

const TOPIC_LINKS = [
  { test: /wedding|bridal|bride|ceremony|reception/, links: [{ label: 'Wedding florals', path: '/weddings' }, { label: 'Weddings & events: request a custom quote', path: '/events' }] },
  { test: /meaning|symbol|language of flowers/, links: [{ label: 'Flower gallery: what each flower means', path: '/flower-gallery' }] },
  { test: /sympathy|funeral|condolence|remembrance/, links: [{ label: 'Sympathy, funeral & condolence flowers', path: '/sympathy-funerals' }] },
  { test: /birthday|anniversar|celebrat|milestone|gift/, links: [{ label: 'Flowers for every occasion', path: '/occasions' }] },
  { test: /christmas|holiday|festive/, links: [{ label: 'Christmas & holiday flowers', path: '/christmas-holidays' }] },
];
const ALWAYS_LINKS = [
  { label: 'Shop all flowers', path: '/shop-all' },
  { label: 'Flower delivery across Toronto & the GTA', path: '/delivery-areas' },
];

/** Up to `max` links to shop pages related to the article, most specific first. */
export function topicLinks(title, text, max = 4) {
  const haystack = `${title} ${text}`.toLowerCase();
  const picked = [...TOPIC_LINKS.filter((t) => t.test.test(haystack)).flatMap((t) => t.links), ...ALWAYS_LINKS];
  return picked.filter((l, i) => picked.findIndex((x) => x.path === l.path) === i).slice(0, max);
}

// ---------------------------------------------------------------------------------------------
// Images (BigCommerce CDN: `urlTemplate` has a {:size} placeholder; the CDN serves WebP to browsers
// that accept it)

const SIZES = [320, 480, 640, 800, 1024];

/** srcset for a BigCommerce image template, up to `max` pixels wide (the originals are ~1024 px). */
export function srcSet(template, max = 1024) {
  if (!template || !template.includes('{:size}')) return undefined;
  return SIZES.filter((w) => w <= max)
    .map((w) => `${template.replace('{:size}', `${w}w`)} ${w}w`)
    .join(', ');
}

export const sizedUrl = (template, width) => (template && template.includes('{:size}') ? template.replace('{:size}', `${width}w`) : template);

/** "2026-11-29T18:13:50Z" → "November 29, 2026" (Toronto time). */
export function formatPostDate(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'America/Toronto' }).format(d);
}
