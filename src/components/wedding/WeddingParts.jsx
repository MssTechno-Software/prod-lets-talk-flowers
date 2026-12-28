import { Link } from 'react-router-dom';
import { ArrowRight, Phone } from 'lucide-react';
import { listProducts } from '../../api/catalog.js';
import { getCategory } from '../../data/navigation.js';
import { BUSINESS_INFO } from '../../data/site.js';
import { SortSelect, useListingParams } from '../../pages/CategoryPage.jsx';
import { useAsync } from '../../utils/useAsync.js';
import { SafeImage } from '../common/SafeImage.jsx';
import { ProductGridSkeleton } from '../common/SkeletonLoader.jsx';
import { ErrorState } from '../common/StateFeedback.jsx';
import { useReveal } from '../flower-gallery/useReveal.js';
import { ProductCard } from '../shop/ProductCard.jsx';

/** Fades its content up the first time it is reached (instant with reduced motion). */
export function Reveal({ as: Tag = 'div', className = '', delay = 0, children, ...rest }) {
  const [ref, visible] = useReveal({ threshold: 0.12 });
  return (
    <Tag ref={ref} className={`wed-reveal ${className}${visible ? ' is-visible' : ''}`} style={{ '--delay': `${delay}ms` }} {...rest}>
      {children}
    </Tag>
  );
}

/** A cropped photograph. */
export function WeddingVisual({ item, loading = 'lazy', className = '' }) {
  return (
    <div className={`wed-visual ${className}`} style={{ '--pos': item.position ?? '50% 50%', '--zoom': item.zoom ?? 1 }}>
      <SafeImage src={item.image.src} webp={item.image.webp} alt={item.alt ?? ''} loading={loading} wrapperClassName="wed-img" className="wed-img-el" />
    </div>
  );
}

/** Large link cards to the wedding experiences (landing page, and the foot of each page). */
export function ExperienceCards({ experiences, compact = false }) {
  // As many columns as there are cards: pages can be switched off one by one.
  const columns = { '--cards': Math.min(experiences.length, compact ? 3 : 4), '--pair': Math.min(experiences.length, 2) };
  return (
    <div className={`wed-cards${compact ? ' is-compact' : ''}${experiences.length === 2 ? ' is-pair' : ''}`} style={columns}>
      {experiences.map((x, i) => (
        <Reveal key={x.key} delay={i * 140}>
          <Link to={`/weddings/${x.key}`} className={`wed-card wed--${x.key}`}>
            <WeddingVisual item={x.card} loading={compact ? 'lazy' : 'eager'} />
            <div className="wed-card-body">
              <p className="wed-card-kicker">{x.tradition}</p>
              <h2 className="wed-card-title">{x.name}</h2>
              <p className="wed-card-text">{x.card.text}</p>
              <span className="wed-card-cta">
                Explore Collection <ArrowRight size={15} />
              </span>
            </div>
          </Link>
        </Reveal>
      ))}
    </div>
  );
}

/** Preview cards for collections that are not on sale yet: deliberately no price, stock or cart. */
export function ComingSoonCollection({ items }) {
  return (
    <section id="collection" className="wed-section is-collection" aria-labelledby="wed-collection-title">
      <div className="wed-wrap">
        <Reveal className="wed-head">
          <p className="wed-kicker">Coming Soon</p>
          <h2 id="wed-collection-title" className="wed-h2">The Collection, in the Making</h2>
          <p className="wed-sub">Our florists are still composing these pieces, so they cannot be ordered online yet. For a wedding already on the calendar, we would love to design something for you directly. Photographs are shown for inspiration.</p>
        </Reveal>
        <div className="wed-soon-grid">
          {items.map((item, i) => (
            <Reveal key={item.title} as="article" className="wed-soon" delay={i * 110}>
              <div className="wed-soon-media">
                <WeddingVisual item={item} />
                <span className="wed-soon-badge">Coming Soon</span>
              </div>
              <h3>{item.title}</h3>
              <p>{item.text}</p>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/**
 * Live wedding products (BigCommerce). A service page lists its own category first, then the rest of
 * the wedding collection, so a category with few or no products never leaves the page empty. `links` = chips to the service pages. Renders nothing when there are no products.
 */
export function WeddingProducts({ path, links = [] }) {
  const { sort, setSort } = useListingParams();
  const state = useAsync(() => listProducts({ sources: [path, 'weddings'].filter(Boolean).flatMap((p) => getCategory(p).sources), sort }), [path, sort]);
  const products = state.data?.products ?? [];
  if (state.data && !products.length) return null;

  return (
    <section id="products" className="wed-section is-products" aria-labelledby="wed-products-title">
      <div className="wed-wrap">
        <div className="wed-products-bar">
          <div>
            <p className="wed-kicker">Available to Order</p>
            <h2 id="wed-products-title" className="wed-h2">The Wedding Collection</h2>
          </div>
          <SortSelect sort={sort} setSort={setSort} />
        </div>
        {links.length > 0 && (
          <div className="cat-chips wed-products-chips">
            {links.map((s) => (
              <Link key={s.key} to={`/weddings/${s.key}`} className="cat-chip">
                {s.name}
              </Link>
            ))}
          </div>
        )}
        {state.error ? (
          <ErrorState onRetry={state.retry} />
        ) : state.loading && !state.data ? (
          <ProductGridSkeleton count={8} />
        ) : (
          <div className="wed-products-grid">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

export function PlanBand() {
  return (
    <section className="wed-section is-plan">
      <Reveal className="wed-wrap wed-plan">
        <h2 className="wed-h2">Let’s plan your flowers together</h2>
        <p className="wed-sub">Share your date, venue and traditions. Our florists will shape a proposal around them.</p>
        <div className="wed-actions">
          <Link to="/events" className="wed-btn is-solid">Request a Quote</Link>
          <a href={BUSINESS_INFO.phoneHref} className="wed-btn">
            <Phone size={15} /> {BUSINESS_INFO.phone}
          </a>
        </div>
      </Reveal>
    </section>
  );
}
