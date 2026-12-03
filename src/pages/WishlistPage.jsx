import { Link } from 'react-router-dom';
import { Heart, Info } from 'lucide-react';
import { getProductsByIds } from '../api/bigcommerce.js';
import { PageTitle } from '../components/Common.jsx';
import { ProductGridSkeleton } from '../components/common/SkeletonLoader.jsx';
import { Breadcrumbs, EmptyState, ErrorState } from '../components/common/StateFeedback.jsx';
import { ProductCard } from '../components/shop/ProductCard.jsx';
import { useStore } from '../store/StoreContext.jsx';
import { useAsync } from '../utils/useAsync.js';

export default function WishlistPage() {
  const { wishlist, wishlistSource, wishlistLoading, customer } = useStore();
  // Live product data for the saved ids (removed products simply drop out).
  const state = useAsync(() => getProductsByIds(wishlist), [wishlist.join(',')]);
  const products = (state.data ?? []).filter((p) => wishlist.includes(p.id));
  const loading = wishlistLoading || (state.loading && !state.data && wishlist.length > 0);

  return (
    <div className="ltf pg-wrap is-wishlist animate-fade-up">
      <PageTitle title="Your Saved Wishlist" />
      <Breadcrumbs items={[{ label: 'Wishlist' }]} />

      <div className="wl-head">
        <div className="wl-icon">
          <Heart size={20} fill="currentColor" />
        </div>
        <div>
          <h1 className="wl-h1">Your Floral Wishlist ({wishlist.length})</h1>
          <p className="wl-sub">Your favourite bouquets saved in one place.</p>
        </div>
      </div>

      <p className="wl-source" role="note">
        <Info size={14} className="is-olive" />
        {wishlistSource === 'account' ? (
          <span>Saved to your Let&rsquo;s Talk Flowers account{customer ? ` (${customer.email})` : ''} — available on any device you sign in on.</span>
        ) : (
          <span>
            Saved in this browser only. <Link to="/account">Sign in</Link> to keep your wishlist on your account.
          </span>
        )}
      </p>

      {loading ? (
        <ProductGridSkeleton count={Math.min(Math.max(wishlist.length, 4), 8)} />
      ) : state.error ? (
        <ErrorState onRetry={state.retry} />
      ) : wishlist.length === 0 ? (
        <EmptyState
          title="Your Wishlist Is Empty"
          description="Tap the heart icon on any bouquet to watch it fly straight into your saved Wishlist!"
          actionLabel="Explore Fresh Flowers"
          actionTo="/shop-all"
        />
      ) : (
        <div className="home-grid">
          {products.map((product) => (
            <div key={product.id} className="wl-item animate-fade-up">
              <ProductCard product={product} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
