import { useMemo } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight } from 'lucide-react';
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
  // Newest posts, for "More Stories" (one extra in case the current post is among them).
  const latest = useAsync(() => getBlogPosts({ first: BLOG_PAGE.relatedCount + 1 }), []);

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
  const related = (latest.data?.posts ?? []).filter((p) => p.id !== state.data.id).slice(0, BLOG_PAGE.relatedCount);
  return <BlogArticle key={state.data.id} post={state.data} related={related} />;
}

function BlogArticle({ post, related }) {
  const { article } = post;
  const topics = useMemo(() => topicLinks(post.name, article.text), [post.name, article.text]);
  const meta = blogPostMeta(post, { topics, related });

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

  return (
    <div className="ltf blog-page is-article">
      <PageTitle title={meta.title} />
      <Seo meta={meta} />

      <article className="blog-article" aria-labelledby="blog-article-title">
        <header className="blog-article-head">
          <Breadcrumbs items={[{ label: 'Blogs', to: '/blog' }, { label: post.name }]} />
          <p className="blog-eyebrow is-center blog-rise">
            <span className="blog-eyebrow-line" aria-hidden="true" />
            {post.tags[0] || 'The Journal'}
            <span className="blog-eyebrow-line" aria-hidden="true" />
          </p>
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
        </header>

        <figure className="blog-article-figure blog-fade">
          <BlogImage image={post.image} alt={post.image?.alt || post.name} sizes="(min-width: 1180px) 1100px, 94vw" eager className="is-hero" />
        </figure>

        <div className={`blog-article-layout${article.toc.length > 1 ? '' : ' is-single'}`}>
          {article.toc.length > 1 && (
            <nav className="blog-toc" aria-labelledby="blog-toc-title">
              <p id="blog-toc-title" className="blog-toc-title">
                In this story
              </p>
              <ol>
                {article.toc.map((item) => (
                  <li key={item.id}>
                    <a href={`#${item.id}`} onClick={(e) => goToSection(e, item.id)}>
                      {item.text}
                    </a>
                  </li>
                ))}
              </ol>
            </nav>
          )}

          {/* Sanitized BigCommerce post HTML (allowlisted tags, no attributes but safe links/images). */}
          <div className="blog-prose" dangerouslySetInnerHTML={{ __html: article.html }} />
        </div>

        <footer className="blog-article-foot">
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
      </article>

      {related.length > 0 && (
        <section className="blog-related" aria-labelledby="blog-related-title">
          <div className="blog-wrap">
            <div className="blog-section-head is-center">
              <p className="blog-eyebrow is-center">
                <span className="blog-eyebrow-line" aria-hidden="true" />
                Keep Reading
                <span className="blog-eyebrow-line" aria-hidden="true" />
              </p>
              <h2 id="blog-related-title" className="blog-section-title">
                More Stories
              </h2>
            </div>
            <BlogGrid posts={related} />
          </div>
        </section>
      )}
    </div>
  );
}

function ArticleSkeleton() {
  return (
    <div className="ltf blog-page is-article" role="status" aria-label="Loading story">
      <div className="blog-article">
        <div className="blog-article-head">
          <SkeletonBox className="blog-sk-line is-short is-center" />
          <SkeletonBox className="blog-sk-line is-headline" />
          <SkeletonBox className="blog-sk-line is-headline is-mid is-center" />
          <SkeletonBox className="blog-sk-line is-short is-center" />
        </div>
        <SkeletonBox className="blog-sk-hero" />
        <div className="blog-article-layout is-single">
          <div className="blog-prose">
            {Array.from({ length: 6 }, (_, i) => (
              <SkeletonBox key={i} className={`blog-sk-line${i % 3 === 2 ? ' is-mid' : ''}`} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
