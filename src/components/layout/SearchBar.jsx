import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowUpRight, Search, X } from 'lucide-react';
import { listProducts } from '../../api/catalog.js';
import { getHomeProducts } from '../../api/bigcommerce.js';
import { SEARCH_PLACEHOLDER } from '../../data/navigation.js';
import { formatPrice } from '../../utils/format.js';

// "Quick Collections" chips (store navigation, not products).
const QUICK_COLLECTIONS = [
  { label: 'Christmas Holidays', to: '/christmas-holidays' },
  { label: 'Summer Collection', to: '/our-summer-collection' },
  { label: 'Luxury Roses', to: '/search?q=roses' },
  { label: 'Orchids', to: '/search?q=orchid' },
  { label: 'Birthday', to: '/birthday' },
  { label: 'Anniversary', to: '/anniversary' },
  { label: 'Weddings', to: '/weddings' },
];

/** Live BigCommerce product suggestions: newest products when empty, store search while typing. */
function useSuggestions(query, open) {
  const [state, setState] = useState({ status: 'idle', products: [] });
  const q = query.trim();

  useEffect(() => {
    if (!open) return undefined;
    let cancelled = false;
    setState((s) => ({ ...s, status: 'loading' }));
    const timer = setTimeout(
      () => {
        const request = q
          ? listProducts({ searchTerm: q }).then((r) => r.products.slice(0, 5))
          : getHomeProducts(4).then((r) => r.newest.slice(0, 4));
        request
          .then((products) => !cancelled && setState({ status: 'ready', products }))
          .catch(() => !cancelled && setState({ status: 'error', products: [] }));
      },
      q ? 250 : 0,
    );
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [q, open]);

  return state;
}

export function SearchBar({ className = '', onNavigate }) {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef(null);
  const suggestions = useSuggestions(query, open);

  useEffect(() => {
    function handleOutside(e) {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) setOpen(false);
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const collections = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (q ? QUICK_COLLECTIONS.filter((c) => c.label.toLowerCase().includes(q)) : QUICK_COLLECTIONS).slice(0, 7);
  }, [query]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmed = query.trim();
    setOpen(false);
    onNavigate?.();
    navigate(trimmed ? `/search?q=${encodeURIComponent(trimmed)}` : '/search');
  };

  const handleSelectLink = () => {
    setOpen(false);
    onNavigate?.();
  };

  return (
    <div ref={wrapperRef} className={`ltf-search ${className}`}>
      <form onSubmit={handleSubmit} role="search" className="ltf-search-form">
        <button type="submit" aria-label="Search flowers" className="ltf-search-submit">
          <Search size={16} strokeWidth={2} />
        </button>

        <input
          type="search"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          placeholder={SEARCH_PLACEHOLDER}
          aria-label="Search flowers"
          className="ltf-search-input"
        />

        {query && (
          <button type="button" onClick={() => setQuery('')} aria-label="Clear search" className="ltf-search-clear">
            <X size={16} />
          </button>
        )}
      </form>

      {open && (
        <div className="ltf-search-panel animate-fade-up">
          <div className="ltf-search-panel-inner">
            {collections.length > 0 && (
              <div>
                <p className="ltf-search-label">Quick Collections</p>
                <div className="ltf-search-chips">
                  {collections.map((item) => (
                    <Link key={item.to} to={item.to} onClick={handleSelectLink} className="ltf-search-chip">
                      <span>{item.label}</span>
                      <ArrowUpRight size={12} className="is-olive" />
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {suggestions.status === 'loading' && suggestions.products.length === 0 && (
              <div className="ltf-search-results" aria-hidden="true">
                {[0, 1, 2].map((i) => (
                  <div key={i} className="ltf-search-skel">
                    <span className="skeleton-shimmer ltf-search-skel-img" />
                    <span className="ltf-search-skel-lines">
                      <span className="skeleton-shimmer" />
                      <span className="skeleton-shimmer" />
                    </span>
                  </div>
                ))}
              </div>
            )}

            {suggestions.products.length > 0 && (
              <div className="ltf-search-results">
                <ul>
                  {suggestions.products.map((product) => (
                    <li key={product.id}>
                      <Link to={`/product/${product.slug}`} onClick={handleSelectLink} className="ltf-search-item">
                        {product.image ? (
                          <img src={product.image} alt={product.imageAlt} className="ltf-search-item-img" />
                        ) : (
                          <span className="ltf-search-item-img" aria-hidden="true" />
                        )}
                        <div className="ltf-search-item-text">
                          <p className="ltf-search-item-name">{product.name}</p>
                          <p className="ltf-search-item-desc">{product.description}</p>
                        </div>
                        <span className="ltf-search-item-price tabular-price">
                          {formatPrice(product.price, product.currency)}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {suggestions.status === 'ready' && suggestions.products.length === 0 && query.trim() && (
              <p className="ltf-search-empty">No arrangements match “{query.trim()}”.</p>
            )}
            {suggestions.status === 'error' && (
              <p className="ltf-search-empty">Product suggestions are unavailable right now. Press Enter to search.</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
