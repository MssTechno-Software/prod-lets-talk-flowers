import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { getBlogPosts } from '../api/bigcommerce.js';
import { PageTitle } from '../components/Common.jsx';
import { BlogGrid, BlogGridSkeleton, BlogImage, PostMeta } from '../components/blog/BlogParts.jsx';
import { SkeletonBox } from '../components/common/SkeletonLoader.jsx';
import { Breadcrumbs, EmptyState, ErrorState } from '../components/common/StateFeedback.jsx';
import { MEDIA } from '../data/media.js';
import { Seo } from '../seo/Seo.jsx';
import { BLOG_PAGE, blogIndexMeta } from '../seo/core.js';
import { useAsync } from '../utils/useAsync.js';

// /blog — every published BigCommerce blog post, newest first: the latest as the featured story,
// the rest as cards, and "Load more stories" while BigCommerce has more.

export default function BlogPage() {
  const first = useAsync(() => getBlogPosts({ first: BLOG_PAGE.firstPageSize }), []);
  const [more, setMore] = useState({ posts: [], hasNextPage: null, endCursor: null, loading: false, error: false });

  // A fresh first page (initial load or "Try again") starts the list over.
  useEffect(() => {
    if (first.data) setMore({ posts: [], hasNextPage: first.data.hasNextPage, endCursor: first.data.endCursor, loading: false, error: false });
  }, [first.data]);

  const posts = first.data ? [...first.data.posts, ...more.posts] : [];
  const [featured, ...rest] = posts;

  const loadMore = async () => {
    setMore((m) => ({ ...m, loading: true, error: false }));
    try {
      const page = await getBlogPosts({ first: BLOG_PAGE.pageSize, after: more.endCursor });
      setMore((m) => ({
        posts: [...m.posts, ...page.posts.filter((p) => !m.posts.some((x) => x.id === p.id))],
        hasNextPage: page.hasNextPage,
        endCursor: page.endCursor,
        loading: false,
        error: false,
      }));
    } catch {
      setMore((m) => ({ ...m, loading: false, error: true }));
    }
  };

  return (
    <div className="ltf blog-page">
      <PageTitle title={BLOG_PAGE.title} />
      <Seo meta={blogIndexMeta(posts)} />

      <BlogHero total={first.data?.total} />

      <div className="blog-wrap">
        {first.loading && !first.data ? (
          <>
            <FeaturedSkeleton />
            <BlogGridSkeleton count={3} />
          </>
        ) : first.error ? (
          <ErrorState onRetry={first.retry} message="We couldn’t load our stories right now. Please try again." />
        ) : !featured ? (
          <EmptyState
            title="New stories are on their way"
            description="Our florists are writing fresh stories about seasonal blooms, flower care and floral design. In the meantime, explore what each flower means."
            actionLabel="Explore the Flower Gallery"
            actionTo="/flower-gallery"
          />
        ) : (
          <>
            <FeaturedStory post={featured} />

            {rest.length > 0 && (
              <section className="blog-section" aria-labelledby="blog-more-title">
                <div className="blog-section-head">
                  <p className="blog-eyebrow">
                    <span className="blog-eyebrow-line" aria-hidden="true" />
                    The Journal
                  </p>
                  <h2 id="blog-more-title" className="blog-section-title">
                    More Stories
                  </h2>
                </div>
                <BlogGrid posts={rest} />
              </section>
            )}

            {more.hasNextPage && (
              <div className="blog-more">
                <button type="button" className="blog-btn is-outline" onClick={loadMore} disabled={more.loading} aria-busy={more.loading}>
                  {more.loading ? 'Loading stories…' : 'Load more stories'}
                </button>
                {more.error && (
                  <p className="blog-more-error" role="alert">
                    We couldn’t load more stories. Please try again.
                  </p>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

function BlogHero({ total }) {
  const photo = MEDIA.blushBouquet;
  return (
    <section className="blog-hero" aria-labelledby="blog-hero-title">
      <div className="blog-hero-inner">
        <div className="blog-hero-text">
          <Breadcrumbs items={[{ label: 'Blogs' }]} />
          <p className="blog-eyebrow blog-rise">
            <span className="blog-eyebrow-line" aria-hidden="true" />
            The Let’s Talk Flowers Journal
          </p>
          <h1 id="blog-hero-title" className="blog-hero-title blog-rise" style={{ '--d': '90ms' }}>
            Stories <em>That Bloom</em>
          </h1>
          <p className="blog-hero-intro blog-rise" style={{ '--d': '180ms' }}>
            {BLOG_PAGE.intro}
          </p>
          {total > 0 && (
            <p className="blog-hero-count blog-rise" style={{ '--d': '260ms' }}>
              <strong>{total}</strong> {total === 1 ? 'story' : 'stories'} from our Toronto studio
            </p>
          )}
        </div>
        <div className="blog-hero-media blog-fade">
          <picture>
            <source srcSet={photo.webp} type="image/webp" />
            <img
              src={photo.src}
              alt="A blush-pink hand-tied bouquet of roses wrapped in pink paper on a marble table"
              width="896"
              height="1200"
              fetchPriority="high"
              decoding="async"
            />
          </picture>
        </div>
      </div>
    </section>
  );
}

function FeaturedStory({ post }) {
  return (
    <section className="blog-featured" aria-labelledby="blog-featured-title">
      <Link to={post.path} className="blog-featured-media" tabIndex={-1} aria-hidden="true">
        <BlogImage image={post.image} alt="" sizes="(min-width: 1024px) 680px, 94vw" eager />
      </Link>
      <div className="blog-featured-body">
        <p className="blog-eyebrow is-rose">
          <span className="blog-eyebrow-line" aria-hidden="true" />
          Latest Story
        </p>
        <h2 id="blog-featured-title" className="blog-featured-title">
          <Link to={post.path}>{post.name}</Link>
        </h2>
        <PostMeta post={post} />
        {post.excerpt && <p className="blog-featured-excerpt">{post.excerpt}</p>}
        <Link to={post.path} className="blog-btn" aria-label={`Read story: ${post.name}`}>
          <span>Read Story</span>
          <ArrowRight size={16} aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}

function FeaturedSkeleton() {
  return (
    <div className="blog-featured is-skeleton" role="status" aria-label="Loading the latest story">
      <SkeletonBox className="blog-sk-feature" />
      <div className="blog-featured-body">
        <SkeletonBox className="blog-sk-line is-short" />
        <SkeletonBox className="blog-sk-line is-title" />
        <SkeletonBox className="blog-sk-line is-title is-mid" />
        <SkeletonBox className="blog-sk-line" />
        <SkeletonBox className="blog-sk-line is-mid" />
      </div>
    </div>
  );
}
