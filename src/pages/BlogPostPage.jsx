import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, ChevronDown } from 'lucide-react';
import { getBlogPostBySlug, getBlogPosts } from '../api/bigcommerce.js';
import { topicLinks } from '../blog/content.js';
import { PageTitle } from '../components/Common.jsx';
import { BlogGrid, BlogImage, PostMeta } from '../components/blog/BlogParts.jsx';
import { SkeletonBox } from '../components/common/SkeletonLoader.jsx';
import { Breadcrumbs, EmptyState, ErrorState } from '../components/common/StateFeedback.jsx';
import { Seo } from '../seo/Seo.jsx';
import { BLOG_PAGE, blogPostMeta, notFoundMeta } from '../seo/core.js';
import { useAsync } from '../utils/useAsync.js';

// /blog/:slug — one published BigCommerce blog post. The body is BigCommerce's HTML, sanitized
// and given a clean heading outline by prepareArticle() (src/blog/content.js).

export default function BlogPostPage() {
  const { slug } = useParams();
  const state = useAsync(() => getBlogPostBySlug(slug), [slug]);
  // Published posts, newest first: "More Stories" takes the newest few (other than this one), and
  // the previous / next story links come from this post's place in the list.
  const latest = useAsync(() => getBlogPosts({ first: 50 }), []);

  if (state.loading && state.data?.slug !== slug) return <ArticleSkeleton />;
  if (state.error) {
    return (
      <div className="ltf blog-wrap is-narrow">
        <ErrorState onRetry={state.retry} message="We couldn’t load this story right now. Please try again." />
      </div>
    );
  }
  if (!state.data) {
    return (
      <div className="ltf blog-wrap is-narrow">
        <PageTitle title="Story Not Found" />
        <Seo meta={notFoundMeta(`/blog/${slug}`)} />
        {/* The page's h1 (visually hidden; the message below repeats it as the panel heading). */}
        <h1 className="ltf-sr-only">Story Not Found</h1>
        <EmptyState
          title="Story Not Found"
          description="This story may have moved or is no longer published. Browse our latest stories instead."
          actionLabel="Back to all stories"
          actionTo="/blog"
        />
      </div>
    );
  }
  const all = latest.data?.posts ?? [];
  const related = all.filter((p) => p.id !== state.data.id).slice(0, BLOG_PAGE.relatedCount);
  const index = all.findIndex((p) => p.id === state.data.id);
  const siblings = index < 0 ? {} : { newer: all[index - 1], older: all[index + 1] };
  return <BlogArticle key={state.data.id} post={state.data} related={related} siblings={siblings} />;
}

function BlogArticle({ post, related, siblings }) {
  const { article } = post;
  const topics = useMemo(() => topicLinks(post.name, article.text), [post.name, article.text]);
  const meta = blogPostMeta(post, { topics, related });
  const hasToc = article.toc.length > 1;
  const { active, progress, proseRef } = useReadingPosition(hasToc ? article.toc : []);

  // Section links scroll smoothly (instantly when reduced motion is preferred) and keep the
  // address bar's #section in step, without a router navigation.
  const goToSection = (event, id) => {
    const target = document.getElementById(id);
    if (!target) return;
    event.preventDefault();
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    window.history.replaceState(window.history.state, '', `#${id}`);
  };

  const tocList = (
    <ol>
      {article.toc.map((item, i) => (
        <li key={item.id} className={active === item.id ? 'is-active' : undefined}>
          <a href={`#${item.id}`} onClick={(e) => goToSection(e, item.id)} aria-current={active === item.id ? 'location' : undefined}>
            <span className="blog-toc-num" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
            <span>{item.text}</span>
          </a>
        </li>
      ))}
    </ol>
  );

  return (
    <div className="ltf blog-page is-article">
      <PageTitle title={meta.title} />
      <Seo meta={meta} />

      <article className="blog-article" aria-labelledby="blog-article-title">
        <header className="blog-article-hero">
          <div className="blog-article-head">
            <Breadcrumbs items={[{ label: 'Blogs', to: '/blog' }, { label: post.name }]} />
            <p className="blog-eyebrow is-center blog-rise">{post.tags[0] || 'The Journal'}</p>
            <h1 id="blog-article-title" className="blog-article-title blog-rise" style={{ '--d': '80ms' }}>
              {post.name}
            </h1>
            {article.subtitle && (
              <p className="blog-article-dek blog-rise" style={{ '--d': '150ms' }}>
                {article.subtitle}
              </p>
            )}
            <div className="blog-rise" style={{ '--d': '220ms' }}>
              <PostMeta post={post} readingMinutes={article.readingMinutes} byline />
            </div>
          </div>
        </header>

        <figure className="blog-article-figure blog-fade">
          <BlogImage image={post.image} alt={post.image?.alt || post.name} sizes="(min-width: 960px) 880px, 94vw" eager className="is-hero" />
        </figure>

        <div className={`blog-article-layout${hasToc ? '' : ' is-single'}`}>
          {hasToc && (
            <aside className="blog-article-aside">
              <nav className="blog-toc" aria-labelledby="blog-toc-title">
                <p id="blog-toc-title" className="blog-toc-title">
                  In this story
                </p>
                <div className="blog-toc-progress" aria-hidden="true">
                  <span style={{ transform: `scaleX(${progress})` }} />
                </div>
                {tocList}
              </nav>
            </aside>
          )}

          <div className="blog-article-main">
            {hasToc && (
              <details className="blog-toc-mobile">
                <summary>
                  <span>In this story</span>
                  <span className="blog-toc-count">{article.toc.length} sections</span>
                  <ChevronDown size={16} aria-hidden="true" />
                </summary>
                <nav className="blog-toc is-inline" aria-label="In this story">
                  {tocList}
                </nav>
              </details>
            )}

            {/* Sanitized BigCommerce post HTML (allowlisted tags, no attributes but safe links/images). */}
            <div ref={proseRef} className="blog-prose" dangerouslySetInnerHTML={{ __html: article.html }} />

            <footer className="blog-article-foot">
              {post.tags.length > 0 && (
                <div className="blog-tags">
                  <span className="blog-tags-label">Filed under</span>
                  <ul>
                    {post.tags.map((tag) => (
                      <li key={tag}>{tag}</li>
                    ))}
                  </ul>
                </div>
              )}
              {topics.length > 0 && (
                <section className="blog-explore" aria-labelledby="blog-explore-title">
                  <h2 id="blog-explore-title" className="blog-explore-title">
                    Explore Let’s Talk Flowers
                  </h2>
                  <ul className="blog-explore-list">
                    {topics.map((link) => (
                      <li key={link.path}>
                        <Link to={link.path}>
                          <span>{link.label}</span>
                          <ArrowRight size={15} aria-hidden="true" />
                        </Link>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
              <Link to="/blog" className="blog-back">
                <ArrowLeft size={16} aria-hidden="true" />
                <span>All stories</span>
              </Link>
            </footer>
            {(siblings.newer || siblings.older) && (
              <nav className="blog-pager" aria-label="Previous and next stories">
                {siblings.newer ? <PagerCard post={siblings.newer} label="Previous story" dir="prev" /> : <span aria-hidden="true" />}
                {siblings.older && <PagerCard post={siblings.older} label="Next story" dir="next" />}
              </nav>
            )}
          </div>
        </div>
      </article>

      {related.length > 0 && (
        <section className="blog-related" aria-labelledby="blog-related-title">
          <div className="blog-wrap">
            <div className="blog-section-head is-center">
              <p className="blog-eyebrow is-center">Keep Reading</p>
              <h2 id="blog-related-title" className="blog-section-title">
                More Stories
              </h2>
            </div>
            <BlogGrid posts={related} />
            <div className="blog-more">
              <Link to="/blog" className="blog-btn is-outline">
                <span>View all stories</span>
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}

/** A previous / next story link: the story's photo, which way it goes, and its title. */
function PagerCard({ post, label, dir }) {
  const Icon = dir === 'prev' ? ArrowLeft : ArrowRight;
  return (
    <Link to={post.path} className={`blog-pager-card is-${dir}`}>
      <span className="blog-pager-thumb">
        <BlogImage image={post.image} alt="" sizes="120px" />
      </span>
      <span className="blog-pager-text">
        <span className="blog-pager-label">
          {dir === 'prev' && <Icon size={14} aria-hidden="true" />}
          {label}
          {dir === 'next' && <Icon size={14} aria-hidden="true" />}
        </span>
        <span className="blog-pager-title">{post.name}</span>
      </span>
    </Link>
  );
}

/**
 * Tracks the reader: which section heading was passed last (for the table of contents) and how far
 * through the article body they are (0–1), updated at most once per animation frame.
 */
function useReadingPosition(toc) {
  const proseRef = useRef(null);
  const [state, setState] = useState({ active: toc[0]?.id ?? null, progress: 0 });
  const ids = toc.map((t) => t.id).join('|');

  useEffect(() => {
    const prose = proseRef.current;
    if (!prose || !ids) return undefined;
    const headings = ids.split('|').map((id) => document.getElementById(id)).filter(Boolean);
    let frame = 0;
    const update = () => {
      frame = 0;
      const offset = 180;
      let active = headings[0]?.id ?? null;
      for (const h of headings) if (h.getBoundingClientRect().top - offset <= 0) active = h.id;
      const rect = prose.getBoundingClientRect();
      const span = Math.max(1, rect.height - window.innerHeight * 0.6);
      const progress = Math.min(1, Math.max(0, (offset - rect.top) / span));
      setState((s) => (s.active === active && Math.abs(s.progress - progress) < 0.005 ? s : { active, progress }));
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [ids]);

  return { ...state, proseRef };
}

function ArticleSkeleton() {
  return (
    <div className="ltf blog-page is-article" role="status" aria-label="Loading story">
      <div className="blog-article">
        <div className="blog-article-hero">
          <div className="blog-article-head">
            <SkeletonBox className="blog-sk-line is-short is-center" />
            <SkeletonBox className="blog-sk-line is-headline" />
            <SkeletonBox className="blog-sk-line is-headline is-mid is-center" />
            <SkeletonBox className="blog-sk-line is-short is-center" />
          </div>
        </div>
        <div className="blog-article-figure">
          <SkeletonBox className="blog-sk-hero" />
        </div>
        <div className="blog-article-layout is-single">
          <div className="blog-prose is-skeleton">
            {Array.from({ length: 6 }, (_, i) => (
              <SkeletonBox key={i} className={`blog-sk-line${i % 3 === 2 ? ' is-mid' : ''}`} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
