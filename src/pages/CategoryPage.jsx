import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { SlidersHorizontal, X, PhoneCall, HeartHandshake } from 'lucide-react';
import { SORT_OPTIONS } from '../api/bigcommerce.js';
import { listProducts } from '../api/catalog.js';
import { PageTitle } from '../components/Common.jsx';
import { Seo } from '../seo/Seo.jsx';
import { categoryMeta, categoryTitle } from '../seo/core.js';
import { SafeImage } from '../components/common/SafeImage.jsx';
import { ProductListingSkeleton } from '../components/common/SkeletonLoader.jsx';
import { Breadcrumbs, EmptyState, ErrorState } from '../components/common/StateFeedback.jsx';
import { CategoryCard } from '../components/shop/CategoryCard.jsx';
import { ProductCard } from '../components/shop/ProductCard.jsx';
import { GetWellSection } from '../components/shop/GetWellSection.jsx';
import { isWeddingEnabled } from '../config/websiteConfig.js';
import { getCategory } from '../data/navigation.js';
import { MEDIA } from '../data/media.js';
import { useAsync } from '../utils/useAsync.js';
import NotFoundPage from './NotFoundPage.jsx';

const PRICE_MIN = 60;

const PRICE_MAX = 400;
// Use only the existing project images from data/media.js.
// Sympathy, Funerals & Condolence has its own dedicated image and that image is not reused
// by any other occasion. All other occasions retain the project's existing imagery.
const OCCASION_IMAGES = {
  birthday: MEDIA.pinkBouquet,
  anniversary: MEDIA.liliesRoses,
  'christmas-holidays': MEDIA.amaryllis,
  'love-and-romance': MEDIA.blushBouquet,
  'new-baby': MEDIA.pinkBouquet,
  corporate: MEDIA.bridalBouquet,
  'sympathy-funerals': MEDIA.bannerSympathyWhite,
  thanksgiving: MEDIA.amaryllis,
  easter: MEDIA.blushBouquet,
  'eid-flowers': MEDIA.bridalBouquet,
  'diwali-flowers': MEDIA.amaryllis,
  weddings: MEDIA.weddingHinduMandap,
};

// Cards shown on the /occasions landing page. These are navigation cards;
// product data is fetched from BigCommerce only after a visitor opens an occasion.
const OCCASION_CARDS = [
  { id: 'birthday', name: 'Birthday', image: OCCASION_IMAGES.birthday.src, to: '/birthday' },
  { id: 'anniversary', name: 'Anniversary', image: OCCASION_IMAGES.anniversary.src, to: '/anniversary' },
  ...(isWeddingEnabled('homeCard')
    ? [{ id: 'weddings', name: 'Weddings', image: OCCASION_IMAGES.weddings.src, to: '/weddings' }]
    : []),
  {
    id: 'christmas-holidays',
    name: 'Christmas Holidays',
    image: OCCASION_IMAGES['christmas-holidays'].src,
    badge: 'PRE-ORDER',
    to: '/christmas-holidays',
  },
  { id: 'love-and-romance', name: 'Love & Romance', image: OCCASION_IMAGES['love-and-romance'].src, to: '/love-and-romance' },
  { id: 'new-baby', name: 'New Baby', image: OCCASION_IMAGES['new-baby'].src, to: '/new-baby' },
    { id: 'corporate', name: 'Corporate', image: OCCASION_IMAGES.corporate.src, to: '/corporate' },
  {
    id: 'sympathy-funerals',
    name: 'Sympathy, Funerals & Condolence',
    image: OCCASION_IMAGES['sympathy-funerals'].src,
    to: '/sympathy-funerals',
  },
  { id: 'thanksgiving', name: 'Thanksgiving', image: OCCASION_IMAGES.thanksgiving.src, to: '/thanksgiving' },
  { id: 'easter', name: 'Easter', image: OCCASION_IMAGES.easter.src, to: '/easter' },
  { id: 'eid-flowers', name: 'Eid Flowers', image: OCCASION_IMAGES['eid-flowers'].src, to: '/eid-flowers' },
];

const QUICK_PILLS = [
  { label: 'All Flowers', to: '/shop-all' },
  { label: 'Christmas Holidays', to: '/christmas-holidays' },
  { label: 'Our Summer Collection', to: '/our-summer-collection' },
  { label: 'Luxury Roses', to: '/search?q=roses' },
  { label: 'Orchids', to: '/search?q=orchid' },
  { label: 'Pink & Blush', to: '/search?q=pink' },
];

/** Sort + max price, kept in the URL (?sort=…&max=…) so links can be shared. Both go to BigCommerce. */
export function useListingParams() {
  const [params, setParams] = useSearchParams();
  const sort = SORT_OPTIONS[params.get('sort')] ? params.get('sort') : 'featured';
  const maxParam = Number(params.get('max'));
  const maxPrice = maxParam >= PRICE_MIN && maxParam < PRICE_MAX ? maxParam : PRICE_MAX;

  const set = (key, value, fallback) => {
    const next = new URLSearchParams(params);
    if (value === fallback) next.delete(key);
    else next.set(key, String(value));
    setParams(next, { replace: true });
  };

  return {
    sort,
    maxPrice,
    /** undefined = no price limit */
    maxFilter: maxPrice < PRICE_MAX ? maxPrice : undefined,
    setSort: (v) => set('sort', v, 'featured'),
    setMaxPrice: (v) => set('max', v, PRICE_MAX),
    reset: () => setParams(new URLSearchParams(), { replace: true }),
  };
}

export function SortSelect({ sort, setSort }) {
  return (
    <div className="cat-sort">
      <label htmlFor="catalog-sort">Sort by:</label>
      <select id="catalog-sort" value={sort} onChange={(e) => setSort(e.target.value)} className="cat-select">
        {Object.entries(SORT_OPTIONS).map(([key, s]) => (
          <option key={key} value={key}>
            {s.label}
          </option>
        ))}
      </select>
    </div>
  );
}

function PriceFilter({ maxPrice, setMaxPrice }) {
  const [value, setValue] = useState(maxPrice);
  useEffect(() => setValue(maxPrice), [maxPrice]);
  return (
    <div>
      <div className="cat-price-head">
        <span>Max Price</span>
        <span className="is-olive tabular-price">{value >= PRICE_MAX ? 'Any' : `$${value} CAD`}</span>
      </div>
      <input
        type="range"
        min={PRICE_MIN}
        max={PRICE_MAX}
        step={10}
        value={value}
        aria-label="Maximum price"
        onChange={(e) => setValue(Number(e.target.value))}
        onPointerUp={() => setMaxPrice(value)}
        onKeyUp={() => setMaxPrice(value)}
        className="cat-range"
      />
    </div>
  );
}

function OccasionsLandingPage() {
  return (
    <div className="ltf pg-white animate-fade-up">
      <PageTitle title={categoryTitle('occasions')} />
      <Seo meta={categoryMeta('occasions')} />

      <main className="pg-wrap occasions-landing">
        <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Occasions' }]} />

        <header className="occasions-landing-head">
          <p className="occasions-landing-kicker">LET&rsquo;S TALK FLOWERS · TORONTO</p>
          <h1 className="occasions-landing-title">Flowers for Every Occasion</h1>
          <p className="occasions-landing-description">
            Find the perfect flowers for life&rsquo;s meaningful moments, celebrations and thoughtful gestures.
          </p>
        </header>

        <section className="occasions-card-grid" aria-label="Shop flowers by occasion">
          {OCCASION_CARDS.map((occasion) => (
            <CategoryCard
              key={occasion.id}
              item={occasion}
              to={occasion.to}
            />
          ))}
        </section>
      </main>

      <style>{`
        .occasions-landing {
          width: min(100% - 40px, 1500px);
          padding-top: 22px;
          padding-bottom: 76px;
        }

        .occasions-landing-head {
          max-width: 760px;
          margin: 24px auto 42px;
          text-align: center;
        }

        .occasions-landing-kicker {
          margin: 0 0 10px;
          color: #6B681B;
          font-size: 11px;
          font-weight: 700;
          letter-spacing: .18em;
          text-transform: uppercase;
        }

        .occasions-landing-title {
          margin: 0;
          color: #292B25;
          font-size: clamp(30px, 4vw, 46px);
          font-weight: 650;
          line-height: 1.12;
          letter-spacing: -.045em;
        }

        .occasions-landing-description {
          max-width: 620px;
          margin: 14px auto 0;
          color: #77766F;
          font-size: 15px;
          line-height: 1.75;
        }

        .occasions-card-grid {
          display: grid;
          grid-template-columns: repeat(6, minmax(0, 1fr));
          gap: 34px 24px;
          align-items: start;
        }

        .occasions-card-grid > * {
          min-width: 0;
        }

        @media (max-width: 1200px) {
          .occasions-card-grid {
            grid-template-columns: repeat(4, minmax(0, 1fr));
            gap: 30px 20px;
          }
        }

        @media (max-width: 760px) {
          .occasions-landing {
            width: min(100% - 28px, 620px);
            padding-top: 16px;
            padding-bottom: 52px;
          }

          .occasions-landing-head {
            margin: 22px auto 30px;
          }

          .occasions-landing-description {
            font-size: 14px;
          }

          .occasions-card-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 26px 14px;
          }
        }
      `}</style>
    </div>
  );
}

// `path` lets a fixed route (e.g. /birthday, rendered through OccasionLandingPage) show the
// same listing the `/:category` route renders for it; otherwise the path comes from the URL.
export default function CategoryPage({ path: fixedPath } = {}) {
  const { category: top, sub } = useParams();
  const path = fixedPath ?? (sub ? `${top}/${sub}` : top);
  const isSympathyPage = path === 'sympathy-funerals';
  // Love & Romance (/love-and-romance) also shows a separate Get Well section below its listing.
  const isRomancePage = path === 'love-and-romance';
  // Paths not described in navigation.js may still be BigCommerce categories (e.g. subcategories).
  const category = getCategory(path) ?? {
    label: '',
    path,
    parent: null,
    children: [],
    sources: [{ path }],
    unlisted: true,
  };
  const { sort, maxPrice, maxFilter, setSort, setMaxPrice, reset } = useListingParams();
  const [filtersOpen, setFiltersOpen] = useState(false);

  const state = useAsync(
    async () => {
      // /occasions is a card-only landing page; products load after a visitor selects a card.
      if (path === 'occasions') {
        return { category: null, products: [], unavailable: [], source: 'occasion-cards' };
      }

      // Every occasion shows the products BigCommerce assigns to its category (subcategories included),
      // all pages. If BigCommerce does not return the category, the page reports it as unavailable —
      // it never substitutes other products.
      return listProducts({ sources: category.sources, sort, maxPrice: maxFilter });
    },
    [path, sort, maxFilter],
  );

  // The All Occasions route displays occasion cards only, not a combined product grid.
  if (path === 'occasions') return <OccasionsLandingPage />;

  if (category.unlisted && state.data && !state.data.category) return <NotFoundPage />;
  if (state.loading && !state.data) return <ProductListingSkeleton />;
  if (state.error) {
    return (
      <div className="pg-wrap">
        <ErrorState onRetry={state.retry} />
      </div>
    );
  }

  const live = state.data?.category;
  const trim = (s) => s.replace(/^\/+|\/+$/g, '');
  const liveChildren = (live?.children ?? []).map((c) => ({ label: c.name, path: trim(c.path) }));
  const children = category.children.length ? category.children : liveChildren;
  const parentPath = category.parent?.path ?? category.path;
  const products = state.data?.products ?? [];
  const title = live?.name ?? category.label;
  const description = isSympathyPage
    ? 'Thoughtful floral tributes to honour memories and express heartfelt condolences.'
    : category.description || 'Handcrafted fresh at 803 Danforth Ave and delivered across Toronto & the GTA.';
  // Sympathy always uses its dedicated project asset. Other occasions use their
  // existing project media; do not reuse the Sympathy image for another occasion.
  const banner = OCCASION_IMAGES[path] ?? (live?.image?.url ? { src: live.image.url } : MEDIA.pinkBouquet);
  const unavailable = state.data?.unavailable ?? [];
  const allUnavailable = unavailable.length > 0 && unavailable.length === category.sources.length;

  const filters = (
    <>
      {children.length > 0 && (
        <div>
          <p className="cat-filter-label">Collections</p>
          <div className="cat-chips">
            <Link to={`/${parentPath}`} className={`cat-chip${parentPath === path ? ' is-active' : ''}`}>
              All
            </Link>
            {children.map((c) => (
              <Link key={c.path} to={`/${c.path}`} className={`cat-chip${c.path === path ? ' is-active' : ''}`}>
                {c.label}
              </Link>
            ))}
          </div>
        </div>
      )}
      <PriceFilter maxPrice={maxPrice} setMaxPrice={setMaxPrice} />
    </>
  );

  return (
    <div className={`ltf pg-white animate-fade-up${isSympathyPage ? ' sympathy-category-page' : ''}`}>
      <PageTitle title={categoryTitle(path, title)} />
      <Seo meta={categoryMeta(path, live, products)} />
      <div className="pg-wrap is-catalog">
        <Breadcrumbs
          items={
            category.parent
              ? [{ label: category.parent.label, to: `/${category.parent.path}` }, { label: title }]
              : [{ label: title }]
          }
        />

        <div className="cat-hero">
          <SafeImage src={banner.src} webp={banner.webp} alt={title} loading="eager" wrapperClassName="cat-hero-img" />
          <div className="cat-hero-shade" />
          <div className="cat-hero-text">
            <p className="cat-hero-kicker">Let&rsquo;s Talk Flowers · Toronto</p>
            <h1 className="cat-hero-h1">{title}</h1>
            <p className="cat-hero-sub">{description}</p>
          </div>
        </div>

        {!isSympathyPage && (
          <div className="cat-pills no-scrollbar">
            {QUICK_PILLS.map((pill) => (
              <Link key={pill.to} to={pill.to} className="cat-pill">
                {pill.label}
              </Link>
            ))}
          </div>
        )}

        {isSympathyPage && (
          <section className="sympathy-support" aria-labelledby="sympathy-support-title">
            <div className="sympathy-support-icon" aria-hidden="true">
              <HeartHandshake size={23} strokeWidth={1.6} />
            </div>
            <div className="sympathy-support-copy">
              <p className="sympathy-eyebrow">WE ARE HERE TO HELP</p>
              <h2 id="sympathy-support-title">Need a thoughtful tribute at short notice?</h2>
              <p>Our floral experts can help you choose a meaningful arrangement for a funeral, memorial service or moment of remembrance.</p>
            </div>
            <a className="sympathy-call-button" href="tel:+14372472958">
              <PhoneCall size={16} aria-hidden="true" />
              <span><small>Speak with our florists</small><strong>(437) 247-2958</strong></span>
            </a>
          </section>
        )}

        {isSympathyPage && (
          <div className="sympathy-products-heading">
            <div>
              <p className="sympathy-eyebrow">A THOUGHTFUL WAY TO REMEMBER</p>
              <h2>Sympathy, Funeral &amp; Condolence Tributes</h2>
              <p>Gentle arrangements created to express care, comfort and remembrance.</p>
            </div>
          </div>
        )}

        <div className="cat-layout">
          <aside className="cat-aside">
            <div className="cat-aside-head">
              <h2>Filter Flowers</h2>
              <button type="button" onClick={reset} className="cat-reset">
                Reset
              </button>
            </div>
            {filters}
          </aside>

          <div className="cat-main">
            <div className="cat-toolbar">
              <div className="cat-toolbar-left">
                <button type="button" onClick={() => setFiltersOpen(true)} className="cat-filter-btn">
                  <SlidersHorizontal size={14} />
                  <span>Filters</span>
                </button>
                <p className="cat-count">
                  Showing <strong>{products.length}</strong> arrangements
                </p>
              </div>
              <SortSelect sort={sort} setSort={setSort} />
            </div>

            {allUnavailable ? (
              <EmptyState
                title="This collection isn’t available online right now"
                description="Please browse all of our fresh arrangements, or call us and our florists will help you choose."
                actionLabel="Shop All Flowers"
                actionTo="/shop-all"
              />
            ) : products.length === 0 ? (
              <EmptyState
                title="No Matching Bouquets"
                description="Try increasing your price range or resetting the filters."
                actionLabel="View All Flowers"
                actionTo="/shop-all"
              />
            ) : (
              <>
                {unavailable.length > 0 && (
                  <p className="cat-partial" role="status">
                    Some collections in this group aren’t available online right now.
                  </p>
                )}
                <div className="cat-grid">
                  {products.map((product, i) => (
                    <ProductCard key={product.id} product={product} loading={i < 6 ? 'eager' : 'lazy'} />
                  ))}
                </div>
              </>
            )}
            {isRomancePage && <GetWellSection />}
            {import.meta.env.DEV && unavailable.length > 0 && (
              <p className="dev-note">
                Dev: BigCommerce returned no category for {unavailable.join(', ')} — the category tree is
                not assigned to this storefront&rsquo;s channel.
              </p>
            )}
          </div>
        </div>
      </div>

      {isSympathyPage && (
        <style>{`
          .sympathy-category-page {
            --sym-charcoal: #242124;
            --sym-burgundy: #702D35;
            --sym-rose: #A66B70;
            --sym-ivory: #F5F0EB;
            --sym-grey: #E7E3E0;
            --sym-muted: #746B69;
            background: #fff;
            color: var(--sym-charcoal);
          }
          .sympathy-category-page .pg-wrap.is-catalog {
            width: min(100% - 48px, 1480px);
            max-width: 1480px;
            padding-bottom: 0;
          }
          .sympathy-category-page .cat-hero {
            position: relative;
            min-height: clamp(230px, 24vw, 330px);
            overflow: hidden;
            border-radius: 24px;
            background: #292326;
            isolation: isolate;
          }
          .sympathy-category-page .cat-hero-img,
          .sympathy-category-page .cat-hero-img img {
            width: 100%; height: 100%; min-height: inherit;
            object-fit: cover;
          }
          .sympathy-category-page .cat-hero-shade {
            position: absolute; inset: 0;
            background: linear-gradient(90deg, rgba(25, 21, 23, .88) 0%, rgba(62, 31, 37, .72) 44%, rgba(40, 28, 31, .16) 100%);
          }
          .sympathy-category-page .cat-hero-text {
            position: absolute; inset: 0; display: flex; flex-direction: column;
            align-items: flex-start; justify-content: center;
            max-width: 760px; padding: clamp(24px, 4vw, 58px);
          }
          .sympathy-category-page .cat-hero-kicker {
            color: #E9D8D5; font-size: 11px; font-weight: 700;
            letter-spacing: .17em; text-transform: uppercase; margin: 0 0 12px;
          }
          .sympathy-category-page .cat-hero-h1 {
            color: #fff; font-family: Georgia, 'Times New Roman', serif;
            font-size: clamp(38px, 5vw, 66px); font-weight: 400;
            line-height: 1.04; letter-spacing: -.035em; margin: 0;
          }
          .sympathy-category-page .cat-hero-sub {
            color: rgba(255,255,255,.88); font-size: clamp(14px, 1.35vw, 17px);
            line-height: 1.7; max-width: 560px; margin: 16px 0 0;
          }
          .sympathy-category-page .sympathy-eyebrow {
            color: var(--sym-burgundy); font-size: 10px; font-weight: 800;
            letter-spacing: .16em; line-height: 1.5; margin: 0 0 8px;
          }
          .sympathy-support {
            display: grid; grid-template-columns: auto minmax(0, 1fr) auto;
            align-items: center; gap: 20px; margin: 30px 0 42px;
            padding: 23px 26px; border: 1px solid #E9DFDA;
            border-radius: 18px; background: linear-gradient(110deg, #FAF7F4, #F5F0EB);
          }
          .sympathy-support-icon {
            display: grid; place-items: center; flex: 0 0 auto;
            width: 52px; height: 52px; border-radius: 50%;
            color: var(--sym-burgundy); background: #EDE0DD;
          }
          .sympathy-support-copy h2 {
            margin: 0; color: var(--sym-charcoal); font-family: Georgia, 'Times New Roman', serif;
            font-size: clamp(20px, 2.1vw, 27px); font-weight: 400; line-height: 1.25;
          }
          .sympathy-support-copy > p:last-child {
            margin: 7px 0 0; color: var(--sym-muted); font-size: 13px; line-height: 1.65; max-width: 700px;
          }
          .sympathy-call-button {
            display: inline-flex; align-items: center; justify-content: center; gap: 11px;
            padding: 12px 17px; border-radius: 12px; background: var(--sym-burgundy);
            color: #fff; text-decoration: none; transition: background .2s ease, transform .2s ease;
            white-space: nowrap;
          }
          .sympathy-call-button:hover { background: #542129; transform: translateY(-1px); }
          .sympathy-call-button span { display: grid; gap: 2px; }
          .sympathy-call-button small { color: #EAD9D9; font-size: 10px; }
          .sympathy-call-button strong { color: #fff; font-size: 14px; letter-spacing: .02em; }
          .sympathy-products-heading {
            display: flex; align-items: end; justify-content: space-between;
            margin: 0 0 20px; padding-bottom: 18px; border-bottom: 1px solid #EEE9E6;
          }
          .sympathy-products-heading h2 {
            margin: 0; color: var(--sym-charcoal); font-family: Georgia, 'Times New Roman', serif;
            font-size: clamp(25px, 3vw, 35px); font-weight: 400; line-height: 1.2;
          }
          .sympathy-products-heading > div > p:last-child {
            margin: 8px 0 0; color: var(--sym-muted); font-size: 13px; line-height: 1.6;
          }
          .sympathy-category-page .cat-layout { gap: 30px; }
          .sympathy-category-page .cat-aside {
            border: 1px solid #EAE4E1; border-radius: 16px; padding: 20px;
            background: #FCFAF8; align-self: start;
          }
          .sympathy-category-page .cat-aside-head h2 { color: var(--sym-charcoal); }
          .sympathy-category-page .cat-reset { color: var(--sym-burgundy); }
          .sympathy-category-page .cat-filter-label { color: var(--sym-charcoal); }
          .sympathy-category-page .cat-chip {
            border-color: #E5DAD7; color: var(--sym-burgundy); background: #fff;
          }
          .sympathy-category-page .cat-chip.is-active,
          .sympathy-category-page .cat-chip:hover {
            border-color: var(--sym-burgundy); color: #fff; background: var(--sym-burgundy);
          }
          .sympathy-category-page .cat-toolbar {
            padding: 0 0 16px; border-bottom: 1px solid #EEE9E6; margin-bottom: 20px;
          }
          .sympathy-category-page .cat-filter-btn {
            border-color: #DCCBC8; color: var(--sym-burgundy); border-radius: 999px;
          }
          .sympathy-category-page .cat-select { border-color: #E3D9D6; border-radius: 9px; }
          .sympathy-category-page .cat-range { accent-color: var(--sym-burgundy); }
          .sympathy-category-page .cat-drawer-panel { background: #FCFAF8; }
          .sympathy-category-page .cat-drawer-apply { background: var(--sym-burgundy); }
          @media (max-width: 760px) {
            .sympathy-category-page .pg-wrap.is-catalog { width: min(100% - 28px, 620px); }
            .sympathy-category-page .cat-hero { min-height: 250px; border-radius: 17px; }
            .sympathy-category-page .cat-hero-shade { background: linear-gradient(90deg, rgba(25,21,23,.84), rgba(62,31,37,.55)); }
            .sympathy-category-page .cat-hero-text { padding: 23px; }
            .sympathy-category-page .cat-hero-h1 { font-size: clamp(36px, 10vw, 48px); }
            .sympathy-support { grid-template-columns: auto minmax(0,1fr); gap: 13px; margin: 20px 0 34px; padding: 18px; }
            .sympathy-support-icon { width: 43px; height: 43px; }
            .sympathy-support-copy h2 { font-size: 21px; }
            .sympathy-support-copy > p:last-child { font-size: 12px; }
            .sympathy-call-button { grid-column: 1 / -1; justify-self: stretch; }
            .sympathy-products-heading { margin-bottom: 16px; }
          }
          @media (prefers-reduced-motion: reduce) {
            .sympathy-category-page *, .sympathy-category-page *::before, .sympathy-category-page *::after { transition-duration: .01ms !important; animation-duration: .01ms !important; }
          }
        `}</style>
      )}

      {filtersOpen && (
        <div className="cat-drawer" role="dialog" aria-modal="true" aria-label="Filters">
          <div className="cat-drawer-overlay" onClick={() => setFiltersOpen(false)} />
          <div className="cat-drawer-panel">
            <div className="cat-drawer-head">
              <h2>Filters</h2>
              <button type="button" onClick={() => setFiltersOpen(false)} aria-label="Close filters" className="cat-drawer-close">
                <X size={20} />
              </button>
            </div>
            {filters}
            <button type="button" onClick={() => setFiltersOpen(false)} className="cat-drawer-apply">
              Show {products.length} Arrangements
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
