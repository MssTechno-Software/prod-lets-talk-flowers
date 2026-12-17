import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { getCategoryProducts } from '../../../api/catalog.js';
import { ProductGridSkeleton } from '../../common/SkeletonLoader.jsx';
import { EmptyState, ErrorState } from '../../common/StateFeedback.jsx';
import { ProductCard } from '../../shop/ProductCard.jsx';
import { MAIN_NAV_ITEMS } from '../../../data/navigation.js';
import { useAsync } from '../../../utils/useAsync.js';

// =====================================================
// DEFAULT (everyday) HOMEPAGE PIECES
// No seasonal decoration: soft ivory backgrounds, blush accents, clean section edges.
// =====================================================

/** Same API and content spacing as ChristmasBackdrop / NewYearBackdrop, without any seasonal trim. */
export function DefaultBackdrop({ children, className = '', as: Tag = 'section' }) {
  return (
    <Tag className={`ltf dfb-section ${className}`}>
      <div className="dfb-glow is-a" aria-hidden="true" />
      <div className="dfb-glow is-b" aria-hidden="true" />
      <div className="xbg-content dfb-content">{children}</div>
    </Tag>
  );
}

const SHOP_ALL_COUNT = 8;

// Quick links: the existing "Flowers" menu links (live collection / store-search routes), so the
// homepage never invents categories BigCommerce does not have.
const FLOWER_LINKS = (() => {
  const menu = MAIN_NAV_ITEMS.find((item) => item.id === 'flowers');
  const links = (menu?.columns ?? []).flatMap((col) => col.links ?? []);
  const seen = new Set();
  return links.filter((l) => l.to !== '/shop-all' && !seen.has(l.to) && seen.add(l.to)).slice(0, 6);
})();

/**
 * "Shop All Flowers": the first arrangements of the live Shop All collection (the same
 * BigCommerce source and cache as the /shop-all page), shown with the shared ProductCard.
 */
export function ShopAllFlowersSection() {
  const shopAll = useAsync(() => getCategoryProducts('shop-all'), []);
  const products = shopAll.data?.products ?? [];
  const shown = products.slice(0, SHOP_ALL_COUNT);

  return (
    <section className="ltf dsa-section" aria-labelledby="dsa-title">
      <div className="home-container">
        <div className="dsa-head">
          <p className="dsa-kicker">
            <span className="dsa-kicker-line" aria-hidden="true" />
            Fresh From Our Danforth Studio
            <span className="dsa-kicker-line" aria-hidden="true" />
          </p>
          <h2 id="dsa-title" className="dsa-title">
            Shop All <em>Flowers</em>
          </h2>
          <p className="dsa-sub">
            Hand-tied bouquets, vase arrangements and seasonal stems, designed fresh every morning and delivered
            across Toronto &amp; the GTA.
          </p>
        </div>

        {FLOWER_LINKS.length > 0 && (
          <nav className="dsa-chips no-scrollbar" aria-label="Browse flowers">
            <Link to="/shop-all" className="dsa-chip is-active">All Flowers</Link>
            {FLOWER_LINKS.map((l) => (
              <Link key={l.to} to={l.to} className="dsa-chip">
                {l.label}
              </Link>
            ))}
          </nav>
        )}

        {shopAll.loading && !shopAll.data ? (
          <ProductGridSkeleton count={SHOP_ALL_COUNT} />
        ) : shopAll.error ? (
          <ErrorState onRetry={shopAll.retry} />
        ) : shown.length === 0 ? (
          <EmptyState
            title="Our flowers are being refreshed"
            description="New arrangements are added daily — please check back shortly or call the studio."
            actionLabel="Contact The Studio"
            actionTo="/contact-us"
          />
        ) : (
          <div className="home-grid dsa-grid">
            {shown.map((product, index) => (
              <ProductCard key={product.id} product={product} loading={index < 4 ? 'eager' : 'lazy'} />
            ))}
          </div>
        )}

        <div className="dsa-foot">
          <Link to="/shop-all" className="dsa-cta">
            <span>{products.length > SHOP_ALL_COUNT ? `View All ${products.length} Flowers` : 'View All Flowers'}</span>
            <ChevronRight size={16} />
          </Link>
        </div>
      </div>
    </section>
  );
}
