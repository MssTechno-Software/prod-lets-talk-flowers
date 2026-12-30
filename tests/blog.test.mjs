// Tests for the BigCommerce blog: content preparation (src/blog/content.js), post mapping
// (src/api/bigcommerce.js), search metadata (src/seo/core.js), the server page handler and the
// sitemap. Run with `npm test`. BigCommerce is replaced by a local stub; no network access.

import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import assert from 'node:assert/strict';

import { excerptFromSummary, prepareArticle, questionsAndAnswers, sanitizeHtml, topicLinks } from '../src/blog/content.js';
import { mapBlogPost } from '../src/api/bigcommerce.js';
import { MAIN_NAV_ITEMS } from '../src/data/navigation.js';
import { SITE_URL, blogIndexMeta, blogPostMeta, faqJsonLd, headTags } from '../src/seo/core.js';
import { handleSeoPage } from '../server/seoPage.js';
import { handleSitemap } from '../server/sitemap.js';

const ENV = { BIGCOMMERCE_STORE_HASH: 'abc123', BIGCOMMERCE_CHANNEL_ID: '1', BIGCOMMERCE_STOREFRONT_TOKEN: 'test-token' };
const TEMPLATE = readFileSync('index.html', 'utf8');

// Shaped like the live store's posts (BigCommerce's editor wraps text in <span>; the body starts with an h1).
const node = (entityId, slug, name, h1, extra = {}) => ({
  __typename: 'BlogPost',
  entityId,
  name,
  path: `/blog/${slug}/`,
  author: null,
  tags: [],
  publishedDate: { utc: `2026-11-${String(10 + entityId).padStart(2, '0')}T18:00:00Z` },
  thumbnailImage: {
    urlTemplate: `https://cdn11.bigcommerce.com/s-x/images/stencil/{:size}/uploaded_images/${slug}.jpg`,
    urlOriginal: `https://cdn11.bigcommerce.com/s-x/images/stencil/original/uploaded_images/${slug}.jpg`,
    altText: name,
  },
  seo: { pageTitle: name, metaDescription: '' },
  plainTextSummary: `${h1}\nThe opening paragraph of ${name}, about flowers.`,
  htmlBody:
    `<h1><span>${h1}</span></h1><p><span>The opening paragraph of ${name}, about flowers and the studio on Danforth.</span></p>` +
    '<h2><span>Choose the Right Vase</span></h2><p><span>A vase should suit the stems.</span></p>' +
    '<ul><li><p><strong><span>Water:</span></strong><span> change it daily.</span></p></li></ul>',
  ...extra,
});

const POSTS = [
  node(8, 'seasonal-blooms', 'Seasonal Blooms: Flowers Through the Year', 'Seasonal Blooms: Flowers Through the Year'),
  node(7, 'the-art-of-wedding-florals', 'The Art of Wedding Florals', 'The Art of Wedding Florals: Moments That Last'),
  node(2, 'botanical-architecture', 'BOTANICAL ARCHITECTURE', 'The Architecture of the Spiral Hand-Tied Bouquet'),
];

/** fetch stub for the storefront API: post list, post by path and post by id. */
function blogStore(posts = POSTS, { fail = false } = {}) {
  return async (url, init) => {
    if (fail) return new Response('', { status: 502 });
    const { query, variables } = JSON.parse(init.body);
    let data;
    if (query.includes('query BlogPosts')) {
      const cards = posts.map(({ htmlBody, ...card }) => card);
      data = { site: { content: { blog: { name: 'Blog', path: '/blog/', posts: {
        pageInfo: { hasNextPage: false, endCursor: null },
        collectionInfo: { totalItems: posts.length },
        edges: cards.slice(0, variables.first ?? 50).map((n) => ({ node: n })),
      } } } } };
    } else if (query.includes('query BlogPostById')) {
      data = { site: { content: { blog: { post: posts.find((p) => p.entityId === variables.id) ?? null } } } };
    } else {
      data = { site: { route: { node: posts.find((p) => p.path === variables.path) ?? null } } };
    }
    return new Response(JSON.stringify({ data }), { status: 200, headers: { 'content-type': 'application/json' } });
  };
}

const page = (path, fetchImpl) =>
  handleSeoPage(new Request(`https://www.letstalkflowers.ca/api/page?__seo_path=${encodeURIComponent(path.replace(/^\//, ''))}`), ENV, {
    fetchImpl,
    loadTemplate: async () => TEMPLATE,
  });
const canonicalOf = (html) => /<link data-seo="canonical" rel="canonical" href="([^"]+)"/.exec(html)?.[1] ?? null;
const jsonLdOf = (html) => JSON.parse(/<script data-seo="jsonld" type="application\/ld\+json">([^]*?)<\/script>/.exec(html)[1]);
/** The page's text in the served HTML, for crawlers that don't run JavaScript. */
const textOf = (html) => /<!-- seo:body:start -->([^]*?)<!-- seo:body:end -->/.exec(html)?.[1] ?? '';
const types = (ld) => ld['@graph'].map((n) => n['@type']);

// ---------------------------------------------------------------------------------------------
// Content

test('post HTML is sanitized: no scripts, event handlers, styles, frames or unsafe URLs', () => {
  const dirty =
    '<p onclick="steal()" style="color:red">Hi<script>alert(1)</script></p><style>body{display:none}</style>' +
    '<iframe src="https://evil.test"></iframe><img src="x" onerror="alert(1)"><img src="http://plain.test/a.jpg">' +
    '<a href="javascript:alert(1)">a</a><a href=" jav&#x09;ascript:alert(1)">b</a><a href="//evil.test">c</a>' +
    '<a href="https://example.com/x">d</a><a href="/shop-all">e</a><svg onload="x()"><circle/></svg><div><span>kept text</span></div>';
  const clean = sanitizeHtml(dirty);
  for (const bad of ['script', 'onclick', 'onerror', 'onload', 'style', 'iframe', 'javascript', 'evil.test', 'http://plain', '<svg', '<div', '<span']) {
    assert.ok(!clean.toLowerCase().includes(bad), `${bad} removed: ${clean}`);
  }
  assert.match(clean, /<a href="https:\/\/example\.com\/x" rel="noopener noreferrer">d<\/a>/);
  assert.match(clean, /<a href="\/shop-all">e<\/a>/);
  assert.match(clean, /kept text/);
  assert.equal(sanitizeHtml('a < b & c > d'), 'a &lt; b &amp; c &gt; d');
});

test('the article has one outline: the title is the only h1; a different body h1 becomes the subtitle', () => {
  const same = prepareArticle(POSTS[0].htmlBody, POSTS[0].name);
  assert.equal(same.subtitle, '', 'a body h1 repeating the title is dropped');
  assert.ok(!/<h1/i.test(same.html));
  const different = prepareArticle(POSTS[2].htmlBody, POSTS[2].name);
  assert.equal(different.subtitle, 'The Architecture of the Spiral Hand-Tied Bouquet');
  const extra = prepareArticle('<p>Intro.</p><h1>Later heading</h1><p>Text.</p><h2>Later heading</h2>', 'Title');
  assert.ok(!/<h1/i.test(extra.html), 'later h1s become h2s');
  assert.deepEqual(extra.toc.map((t) => t.id), ['later-heading', 'later-heading-2'], 'section ids are unique');
  assert.equal(extra.intro, 'Intro.');
  assert.ok(same.readingMinutes >= 1 && same.wordCount > 10);
});

test('FAQ data only when the article really has at least two answered questions', () => {
  assert.deepEqual(questionsAndAnswers(prepareArticle(POSTS[0].htmlBody, POSTS[0].name).html), []);
  const faq = questionsAndAnswers('<h2>How long do roses last?</h2><p>Usually five to seven days in fresh water.</p><h2>Should I trim stems?</h2><p>Yes, trim them at an angle every two days.</p>');
  assert.equal(faq.length, 2);
  assert.equal(faq[0].question, 'How long do roses last?');
  assert.equal(faqJsonLd(faq, `${SITE_URL}/blog/x`)['@type'], 'FAQPage');
  assert.equal(faqJsonLd(faq.slice(0, 1), `${SITE_URL}/blog/x`), null);
});

test('card excerpts skip the heading BigCommerce puts at the start of its summary', () => {
  assert.equal(excerptFromSummary('Seasonal Blooms: Discovering\nEvery season brings its own colours.'), 'Every season brings its own colours.');
  assert.equal(excerptFromSummary('Just one sentence.'), 'Just one sentence.');
  assert.equal(
    excerptFromSummary('Heading\nSeasonal flowers offer an ever-changing way to bring nature into our homes and celebrations. Choo'),
    'Seasonal flowers offer an ever-changing way to bring nature into our homes and celebrations.',
    'a summary cut mid-word ends at the last whole word',
  );
});

test('topic links point to real pages of the site', () => {
  const links = topicLinks('The Art of Wedding Florals', 'bridal bouquets and ceremony flowers');
  assert.deepEqual(links.slice(0, 2).map((l) => l.path), ['/weddings', '/events']);
  assert.ok(links.length <= 4);
  const known = ['/weddings', '/events', '/flower-gallery', '/sympathy-funerals', '/occasions', '/christmas-holidays', '/shop-all', '/delivery-areas'];
  assert.ok(topicLinks('x', 'meaning symbol funeral birthday christmas wedding', 10).every((l) => known.includes(l.path)));
});

test('BigCommerce posts map to /blog/:slug with their own image, date and article', () => {
  const post = mapBlogPost(POSTS[2]);
  assert.equal(post.slug, 'botanical-architecture');
  assert.equal(post.path, '/blog/botanical-architecture');
  assert.equal(post.publishedAt, '2026-11-12T18:00:00Z');
  assert.match(post.image.template, /\{:size\}/);
  assert.equal(post.article.subtitle, 'The Architecture of the Spiral Hand-Tied Bouquet');
  const card = mapBlogPost({ ...POSTS[0], htmlBody: undefined });
  assert.equal(card.article, undefined, 'list queries carry no body');
});

// ---------------------------------------------------------------------------------------------
// Metadata

test('each article has its own title, description, canonical, article tags and BlogPosting data', () => {
  const metas = POSTS.map((n) => blogPostMeta(mapBlogPost(n)));
  assert.equal(new Set(metas.map((m) => m.title)).size, metas.length, 'unique titles');
  assert.equal(new Set(metas.map((m) => m.description)).size, metas.length, 'unique descriptions');
  const meta = metas[2];
  assert.equal(meta.title, "BOTANICAL ARCHITECTURE | Let's Talk Flowers");
  assert.match(meta.description, /^The opening paragraph of BOTANICAL ARCHITECTURE/);
  const tags = headTags(meta);
  const tag = (key) => tags.find((t) => t.key === key)?.attrs;
  assert.equal(tag('canonical').href, `${SITE_URL}/blog/botanical-architecture`);
  assert.equal(tag('og:type').content, 'article');
  assert.equal(tag('article:published_time').content, '2026-11-12T18:00:00Z');
  assert.match(tag('og:image').content, /original\/uploaded_images\/botanical-architecture\.jpg$/);
  assert.equal(tag('twitter:card').content, 'summary_large_image');
  const graph = meta.jsonLd['@graph'];
  assert.deepEqual(graph.map((n) => n['@type']), ['Florist', 'WebSite', 'WebPage', 'BreadcrumbList', 'BlogPosting']);
  const byType = (nodes, type) => nodes.find((n) => n['@type'] === type);
  const article = byType(graph, 'BlogPosting');
  assert.equal(article.headline, 'BOTANICAL ARCHITECTURE');
  assert.equal(article.alternativeHeadline, 'The Architecture of the Spiral Hand-Tied Bouquet');
  assert.equal(article.author['@id'], `${SITE_URL}/#business`, 'no author in BigCommerce: the studio, as the page says');
  assert.equal(article.datePublished, '2026-11-12T18:00:00Z');
  assert.ok(!('dateModified' in article), 'BigCommerce gives no modified date, so none is claimed');
  assert.deepEqual(byType(graph, 'BreadcrumbList').itemListElement.map((i) => i.name), ['Home', 'Blogs', 'BOTANICAL ARCHITECTURE']);
  const withAuthor = byType(blogPostMeta(mapBlogPost({ ...POSTS[0], author: 'Jane Florist' })).jsonLd['@graph'], 'BlogPosting');
  assert.deepEqual(withAuthor.author, { '@type': 'Person', name: 'Jane Florist' });
  assert.ok(!headTags(blogIndexMeta()).some((t) => t.key === 'article:published_time'));
});

test('a BigCommerce SEO title and meta description win when they are set', () => {
  const meta = blogPostMeta(mapBlogPost({ ...POSTS[0], seo: { pageTitle: 'Custom SEO Title', metaDescription: 'Custom description from BigCommerce.' } }));
  assert.equal(meta.title, "Custom SEO Title | Let's Talk Flowers");
  assert.equal(meta.description, 'Custom description from BigCommerce.');
});

test('the blog index describes the Blog and the posts it lists', () => {
  const meta = blogIndexMeta(POSTS.map(mapBlogPost));
  assert.equal(meta.path, '/blog');
  const blog = meta.jsonLd['@graph'].find((n) => n['@type'] === 'Blog');
  assert.equal(blog.blogPost.length, 3);
  assert.equal(blog.blogPost[0].url, `${SITE_URL}/blog/seasonal-blooms`);
});

// ---------------------------------------------------------------------------------------------
// Server (first HTML) and sitemap

test('/blog is served with its own tags, Blog data and links to every listed post', async () => {
  const res = await page('/blog', blogStore());
  assert.equal(res.status, 200);
  const html = await res.text();
  assert.equal(canonicalOf(html), `${SITE_URL}/blog`);
  assert.ok(types(jsonLdOf(html)).includes('Blog'));
  for (const n of POSTS) assert.ok(textOf(html).includes(`href="/blog/${n.path.split('/')[2]}"`), n.path);
});

test('an article is served with its own tags and the full sanitized article for non-JavaScript readers', async () => {
  const res = await page('/blog/botanical-architecture', blogStore());
  assert.equal(res.status, 200);
  const html = await res.text();
  assert.equal(canonicalOf(html), `${SITE_URL}/blog/botanical-architecture`);
  assert.ok(types(jsonLdOf(html)).includes('BlogPosting'));
  const fallback = textOf(html);
  assert.equal((fallback.match(/<h1[ >]/g) ?? []).length, 1);
  assert.match(fallback, /<h2 id="choose-the-right-vase">Choose the Right Vase<\/h2>/);
  assert.ok(!/<span/.test(fallback));
  assert.match(fallback, /href="\/blog\/seasonal-blooms"/, 'related stories are linked');
  assert.match(fallback, /href="\/shop-all"/, 'shop pages are linked');
});

test('missing or unpublished posts are 404; slashes redirect; a BigCommerce outage never 404s', async () => {
  const missing = await page('/blog/a-draft-post', blogStore());
  assert.equal(missing.status, 404);
  assert.match(await missing.text(), /<meta data-seo="robots" name="robots" content="noindex, follow" \/>/);
  const slash = await page('/blog/botanical-architecture/', blogStore());
  assert.equal(slash.status, 301);
  assert.equal(slash.headers.get('location'), '/blog/botanical-architecture');
  const down = await page('/blog/botanical-architecture', blogStore(POSTS, { fail: true }));
  assert.equal(down.status, 200);
  assert.equal(canonicalOf(await down.text()), null, 'unconfirmed page: no canonical asserted');
  const indexDown = await page('/blog', blogStore(POSTS, { fail: true }));
  assert.equal(indexDown.status, 200);
  assert.equal(canonicalOf(await indexDown.text()), `${SITE_URL}/blog`);
  assert.equal((await page('/blog/a/b', blogStore())).status, 404);
});

test('the sitemap lists /blog and every published post', async () => {
  const store = blogStore();
  const fetchImpl = async (url, init) => {
    const { query } = JSON.parse(init.body);
    if (query.includes('BlogPost')) return store(url, init);
    const data = query.includes('categoryTree')
      ? { site: { categoryTree: [] } }
      : { site: { products: { pageInfo: { hasNextPage: false, endCursor: null }, edges: [] } } };
    return new Response(JSON.stringify({ data }), { status: 200 });
  };
  const xml = await (await handleSitemap(new Request('https://www.letstalkflowers.ca/sitemap.xml'), ENV, { fetchImpl })).text();
  for (const p of ['/blog', '/blog/seasonal-blooms', '/blog/the-art-of-wedding-florals', '/blog/botanical-architecture']) {
    assert.ok(xml.includes(`<loc>${SITE_URL}${p}</loc>`), p);
  }
});

// ---------------------------------------------------------------------------------------------
// Navigation, pages and crawling

test('Blog sits immediately before Flower Gallery; the other menu items keep their order', () => {
  const ids = MAIN_NAV_ITEMS.map((i) => i.id);
  assert.deepEqual(ids, ['christmas', 'flowers', 'occasions', 'weddings', 'sympathy', 'blog', 'gallery', 'about']);
  const blog = MAIN_NAV_ITEMS.find((i) => i.id === 'blog');
  assert.equal(blog.label, 'Blogs', 'the menu says Blogs');
  assert.equal(blog.to, '/blog');
  assert.equal(blog.hasDropdown, false);
});

test('each blog page renders exactly one h1', () => {
  assert.equal((readFileSync('src/pages/BlogPage.jsx', 'utf8').match(/<h1[ >]/g) ?? []).length, 1);
  // The article page has two mutually exclusive states (the article, or "Story Not Found"), one h1 each.
  const post = readFileSync('src/pages/BlogPostPage.jsx', 'utf8');
  const notFound = post.slice(post.indexOf('if (!state.data)'), post.indexOf('function BlogArticle'));
  const article = post.slice(post.indexOf('function BlogArticle'), post.indexOf('function ArticleSkeleton'));
  assert.equal((notFound.match(/<h1[ >]/g) ?? []).length, 1);
  assert.equal((article.match(/<h1[ >]/g) ?? []).length, 1);
  assert.equal((readFileSync('src/components/blog/BlogParts.jsx', 'utf8').match(/<h1[ >]/g) ?? []).length, 0);
});

test('robots.txt lets crawlers reach the blog', () => {
  const robots = readFileSync('public/robots.txt', 'utf8');
  assert.ok(!/^Disallow: \/blog/m.test(robots));
});
