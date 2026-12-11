import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Flower2 } from 'lucide-react';
import { formatPostDate, sizedUrl, srcSet } from '../../blog/content.js';
import { SkeletonBox } from '../common/SkeletonLoader.jsx';
import '../../styles/blog.css';

// Building blocks shared by the blog listing (/blog) and article pages (/blog/:slug).
// Posts are the mapBlogPost() shape from src/api/bigcommerce.js (live BigCommerce data).

/**
 * A post's BigCommerce photo: responsive sizes from the store CDN (which serves WebP where
 * supported), a fixed aspect ratio so nothing shifts while it loads, and the site's flower
 * placeholder when there is no photo or it fails to load.
 */
export function BlogImage({ image, alt, sizes, eager = false, className = '' }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [image?.url]);

  if (!image?.url || failed) {
    return (
      <div className={`blog-img is-fallback ${className}`} role="img" aria-label={alt}>
        <Flower2 size={28} aria-hidden="true" />
        <span>Let’s Talk Flowers</span>
      </div>
    );
  }
  return (
    <div className={`blog-img ${className}`}>
      <img
        src={sizedUrl(image.template, 800) || image.url}
        srcSet={srcSet(image.template)}
        sizes={sizes}
        alt={alt}
        width="1024"
        height="768"
        loading={eager ? 'eager' : 'lazy'}
        fetchPriority={eager ? 'high' : 'auto'}
        decoding="async"
        onError={() => setFailed(true)}
      />
    </div>
  );
}

/** "November 29, 2026" as a <time> element (+ reading time when known). */
export function PostMeta({ post, readingMinutes, byline = false }) {
  const date = formatPostDate(post.publishedAt);
  return (
    <p className="blog-meta">
      {byline && <span>By {post.author || 'Let’s Talk Flowers'}</span>}
      {date && <time dateTime={post.publishedAt}>{date}</time>}
      {readingMinutes ? <span>{readingMinutes} min read</span> : null}
    </p>
  );
}

/** A story card. `headingLevel` keeps the page outline correct (h3 under a section's h2). */
export function BlogCard({ post, headingLevel = 3, style }) {
  const Heading = `h${headingLevel}`;
  return (
    <article className="blog-card" style={style}>
      {/* The photo repeats the title link, so it is skipped by keyboard and screen readers. */}
      <Link to={post.path} className="blog-card-media" tabIndex={-1} aria-hidden="true">
        <BlogImage image={post.image} alt="" sizes="(min-width: 1280px) 400px, (min-width: 768px) 46vw, 92vw" />
        <span className="blog-card-veil" />
      </Link>
      <div className="blog-card-body">
        {post.tags?.[0] && <p className="blog-card-tag">{post.tags[0]}</p>}
        <PostMeta post={post} />
        <Heading className="blog-card-title">
          <Link to={post.path}>{post.name}</Link>
        </Heading>
        {post.excerpt && <p className="blog-card-excerpt">{post.excerpt}</p>}
        <Link to={post.path} className="blog-link" aria-label={`Read more: ${post.name}`}>
          <span>Read More</span>
          <ArrowRight size={15} aria-hidden="true" />
        </Link>
      </div>
    </article>
  );
}

export function BlogCardSkeleton() {
  return (
    <div className="blog-card is-skeleton" aria-hidden="true">
      <SkeletonBox className="blog-sk-media" />
      <div className="blog-card-body">
        <SkeletonBox className="blog-sk-line is-short" />
        <SkeletonBox className="blog-sk-line is-title" />
        <SkeletonBox className="blog-sk-line" />
        <SkeletonBox className="blog-sk-line is-mid" />
      </div>
    </div>
  );
}

export function BlogGrid({ posts, headingLevel = 3 }) {
  return (
    <ul className="blog-grid">
      {posts.map((post, i) => (
        <li key={post.id}>
          <BlogCard post={post} headingLevel={headingLevel} style={{ '--d': `${Math.min(i, 8) * 70}ms` }} />
        </li>
      ))}
    </ul>
  );
}

export function BlogGridSkeleton({ count = 6 }) {
  return (
    <div className="blog-grid" role="status" aria-label="Loading stories">
      {Array.from({ length: count }, (_, i) => (
        <BlogCardSkeleton key={i} />
      ))}
    </div>
  );
}
