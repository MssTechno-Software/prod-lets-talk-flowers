import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowUpRight, Search } from 'lucide-react';
import { listProducts } from '../api/catalog.js';
import { PageTitle } from '../components/Common.jsx';
import { ProductGridSkeleton } from '../components/common/SkeletonLoader.jsx';
import { Breadcrumbs, EmptyState, ErrorState } from '../components/common/StateFeedback.jsx';
import { ProductCard } from '../components/shop/ProductCard.jsx';
import { CATEGORIES } from '../data/navigation.js';
import { useAsync } from '../utils/useAsync.js';
import { SortSelect, useListingParams } from './CategoryPage.jsx';

// Category shortcuts that match the search words (store navigation, not products).
const matchCategories = (q) => {
  const needle = q.toLowerCase();
  return Object.entries(CATEGORIES)
    .filter(([path, c]) => c.name.toLowerCase().includes(needle) || path.includes(needle))
    .slice(0, 6)
    .map(([path, c]) => ({ label: c.name, to: `/${path}` }));
};

export default function SearchPage() {
  const [params, setParams] = useSearchParams();
  const q = (params.get('q') ?? '').trim();
  const [input, setInput] = useState(q);
  const { sort, maxFilter, setSort } = useListingParams();

  useEffect(() => setInput(q), [q]);

  // Live BigCommerce search; with no words, all products on the channel.
  const state = useAsync(() => listProducts({ searchTerm: q, sort, maxPrice: maxFilter }), [q, sort, maxFilter]);
  const products = state.data?.products ?? [];
  const categories = q ? matchCategories(q) : [];

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmed = input.trim();
    setParams(trimmed ? { q: trimmed } : {});
  };

  return (
    <div className="ltf pg-wrap is-search animate-fade-up">
      <PageTitle title={q ? `Search: ${q}` : 'Search Flowers'} />
      <Breadcrumbs items={[{ label: 'Search' }]} />

      <div className="srch-head">
        <h1 className="srch-h1">{q ? `Results for "${q}"` : 'Search Fresh Flowers'}</h1>
        <form onSubmit={handleSubmit} className="srch-form" role="search">
          <div className="srch-field">
            <Search size={16} className="srch-icon" />
            <input
              type="search"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Search Holly, Girl Pinks, Blossom, Roses, Christmas..."
              aria-label="Search flowers"
              className="srch-input"
            />
          </div>
          <button type="submit" className="srch-btn">
            Search
          </button>
        </form>
      </div>

      {state.loading && !state.data ? (
        <ProductGridSkeleton count={8} />
      ) : state.error ? (
        <ErrorState onRetry={state.retry} />
      ) : (
        <div className="srch-body">
          {categories.length > 0 && (
            <div className="srch-cats">
              {categories.map((cat) => (
                <Link key={cat.to} to={cat.to} className="srch-cat">
                  <span>{cat.label}</span>
                  <ArrowUpRight size={14} className="is-olive" />
                </Link>
              ))}
            </div>
          )}

          {products.length === 0 ? (
            <EmptyState
              title="No matching arrangements found"
              description="Try searching for 'Holly', 'Girl Pinks', 'Blossom', 'Orchid' or 'Roses'."
              actionLabel="Browse All Flowers"
              actionTo="/shop-all"
            />
          ) : (
            <>
              <div className="cat-toolbar">
                <p className="cat-count">
                  Showing <strong>{products.length}</strong> arrangements
                </p>
                <SortSelect sort={sort} setSort={setSort} />
              </div>
              <div className="home-grid">
                {products.map((product, i) => (
                  <ProductCard key={product.id} product={product} loading={i < 4 ? 'eager' : 'lazy'} />
                ))}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
