import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Phone } from 'lucide-react';
import { SafeImage } from '../common/SafeImage.jsx';
import { ProductGridSkeleton } from '../common/SkeletonLoader.jsx';
import { EmptyState, ErrorState } from '../common/StateFeedback.jsx';
import { ProductCard } from '../shop/ProductCard.jsx';
import { SORT_OPTIONS } from '../../api/bigcommerce.js';
import { BUSINESS_INFO } from '../../data/site.js';
import { useDecorBurst } from './OccasionDecor.jsx';

// =====================================================
// OCCASION PAGE SECTIONS — building blocks the redesigned pages compose from their config.
// Product sections always render the shared ProductCard (quick view, wishlist, add to cart).
// =====================================================

export function SectionHead({ kicker, title, text, align = 'center', children }) {
  return (
    <div className={`ocx-head is-${align}`}>
      <div>
        {kicker && (
          <p className="ocx-kicker">
            <span className="ocx-kicker-line" aria-hidden="true" />
            {kicker}
            <span className="ocx-kicker-line" aria-hidden="true" />
          </p>
        )}
        <h2 className="ocx-h2">{title}</h2>
        {text && <p className="ocx-sub">{text}</p>}
      </div>
      {children}
    </div>
  );
}

/** Loading / error / empty handling shared by every product section. */
export function ProductState({ state, count = 4, unavailableText, children }) {
  if (state.loading && !state.data) return <ProductGridSkeleton count={count} />;
  if (state.error) return <ErrorState onRetry={state.retry} />;
  if (state.data?.unavailable?.length && !state.data.products.length) {
    return (
      <EmptyState
        title="This collection is being prepared"
        description={unavailableText ?? 'These arrangements will appear here as soon as the collection is published.'}
      />
    );
  }
  if (!state.data?.products?.length) {
    return <EmptyState title="No arrangements here yet" description="New pieces are added often — browse all our fresh flowers in the meantime." />;
  }
  return children;
}

export function OccasionProductGrid({ products, eager = 0, className = '' }) {
  return (
    <div className={`ocx-grid ${className}`}>
      {products.map((product, index) => (
        <ProductCard key={product.id} product={product} loading={index < eager ? 'eager' : 'lazy'} />
      ))}
    </div>
  );
}

export function ProductRail({ products, label }) {
  const track = useRef(null);
  const scroll = (dir) => {
    const el = track.current;
    if (!el) return;
    el.scrollBy({ left: dir * Math.max(260, el.clientWidth * 0.8), behavior: 'smooth' });
  };
  return (
    <div className="ocx-rail">
      <button type="button" className="ocx-rail-btn is-prev" onClick={() => scroll(-1)} aria-label={`Previous ${label}`}>
        <ChevronLeft size={18} />
      </button>
      <div ref={track} className="ocx-rail-track no-scrollbar" role="list" aria-label={label}>
        {products.map((product) => (
          <div key={product.id} className="ocx-rail-item" role="listitem">
            <ProductCard product={product} />
          </div>
        ))}
      </div>
      <button type="button" className="ocx-rail-btn is-next" onClick={() => scroll(1)} aria-label={`Next ${label}`}>
        <ChevronRight size={18} />
      </button>
    </div>
  );
}

/** Style tiles: existing store routes, photographed with this occasion's own live products. */
export function StyleTiles({ styles, products }) {
  const photos = products.filter((p) => p.image).map((p) => p.image);
  return (
    <div className="ocx-styles">
      {styles.map((style, i) => {
        const photo = photos.length ? photos[(i * 3 + 1) % photos.length] : null;
        return (
          <Link key={style.to} to={style.to} className="ocx-style">
            <div className="ocx-style-media">
              {photo ? <SafeImage src={photo} alt="" wrapperClassName="ocx-style-img" className="ocx-style-img-el" /> : <span className="ocx-style-img is-blank" />}
            </div>
            <div className="ocx-style-body">
              <h3>{style.label}</h3>
              <p>{style.note}</p>
              <span className="ocx-style-cta">
                Browse <ChevronRight size={14} />
              </span>
            </div>
          </Link>
        );
      })}
    </div>
  );
}

export function InspirationCards({ items }) {
  return (
    <div className="ocx-inspire">
      {items.map((item) => (
        <Link key={item.title} to={item.to} className="ocx-inspire-card">
          <SafeImage src={item.image.src} webp={item.image.webp} alt="" wrapperClassName="ocx-inspire-img" className="ocx-inspire-img-el" />
          <div className="ocx-inspire-body">
            <h3>{item.title}</h3>
            <p>{item.text}</p>
            <span className="ocx-inspire-cta">
              {item.cta} <ChevronRight size={14} />
            </span>
          </div>
        </Link>
      ))}
    </div>
  );
}

// Love: rose colour meanings beside a heart-shaped floral portrait.
const LOVE_BURST = { glyph: '♥', colors: ['#E2475E', '#F08BA0', '#F7C4CF', '#C42F48', '#C99A63'], count: 12 };

export function RoseLanguage({ roses, image }) {
  // Tap the heart for a small burst of hearts (decorative; the heart stays aria-hidden).
  const burst = useDecorBurst(LOVE_BURST);
  return (
    <div className="ocx-roses">
      <div className="ocx-heart is-interactive" aria-hidden="true" onClick={burst.trigger}>
        {burst.particles}
        <svg viewBox="0 0 200 184" className="ocx-heart-svg">
          <defs>
            <clipPath id="ocx-heart-clip">
              <path d="M100 178 C40 136 0 100 0 56 C0 22 26 0 56 0 C76 0 92 10 100 26 C108 10 124 0 144 0 C174 0 200 22 200 56 C200 100 160 136 100 178 Z" />
            </clipPath>
          </defs>
          {image ? (
            <image href={image} x="-10" y="-10" width="220" height="204" preserveAspectRatio="xMidYMid slice" clipPath="url(#ocx-heart-clip)" />
          ) : (
            <rect width="200" height="184" fill="#F7D3DB" clipPath="url(#ocx-heart-clip)" />
          )}
          <path d="M100 178 C40 136 0 100 0 56 C0 22 26 0 56 0 C76 0 92 10 100 26 C108 10 124 0 144 0 C174 0 200 22 200 56 C200 100 160 136 100 178 Z" fill="none" stroke="rgba(255,255,255,0.75)" strokeWidth="2" />
        </svg>
      </div>
      <div className="ocx-rose-list">
        {roses.map((rose) => (
          <Link key={rose.to} to={rose.to} className="ocx-rose">
            <span className="ocx-rose-dot" style={{ background: rose.tone }} aria-hidden="true" />
            <div>
              <h3>{rose.label}</h3>
              <p>{rose.meaning}</p>
            </div>
            <ChevronRight size={16} className="ocx-rose-arrow" />
          </Link>
        ))}
      </div>
    </div>
  );
}

// Romance: a three-act story.
export function Moments({ moments }) {
  return (
    <ol className="ocx-moments">
      {moments.map((m) => (
        <li key={m.title} className="ocx-moment">
          <span className="ocx-moment-step">{m.step}</span>
          <h3>{m.title}</h3>
          <p>{m.text}</p>
          <Link to={m.to} className="ocx-moment-link">
            {m.cta} <ChevronRight size={14} />
          </Link>
        </li>
      ))}
    </ol>
  );
}

// Wedding: services with editorial photography.
export function WeddingServices({ services }) {
  return (
    <div className="ocx-services">
      {services.map((s) => (
        <Link key={s.title} to={s.to} className="ocx-service">
          <div className="ocx-service-arch">
            <SafeImage src={s.image.src} webp={s.image.webp} alt="" wrapperClassName="ocx-service-img" className="ocx-service-img-el" />
          </div>
          <h3>{s.title}</h3>
          <p>{s.text}</p>
        </Link>
      ))}
    </div>
  );
}

export function ConsultBand({ copy }) {
  return (
    <div className="ocx-consult">
      <p className="ocx-kicker">{copy.kicker}</p>
      <h2 className="ocx-h2">{copy.title}</h2>
      <p className="ocx-sub">{copy.text}</p>
      <div className="ocx-consult-actions">
        <Link to="/contact-us" className="ocx-btn is-primary">
          <span>Request A Consultation</span>
          <ChevronRight size={16} />
        </Link>
        <Link to="/events" className="ocx-btn is-ghost">
          <span>Wedding &amp; Event Florals</span>
        </Link>
      </div>
    </div>
  );
}

// Funerals: a compassionate opening note.
export function IntroMessage({ copy }) {
  return (
    <div className="ocx-intro">
      <SectionHead kicker={copy.kicker} title={copy.title} />
      {copy.text.map((paragraph) => (
        <p key={paragraph} className="ocx-intro-text">
          {paragraph}
        </p>
      ))}
    </div>
  );
}

// Funerals: the live collection in named groups, each beside a short note.
export function ProductGroups({ groups }) {
  return (
    <div className="ocx-groups">
      {groups.map((group) => (
        <div key={group.id} className="ocx-group">
          <div className="ocx-group-copy">
            <h3>{group.title}</h3>
            <p>{group.text}</p>
          </div>
          <OccasionProductGrid products={group.products} />
        </div>
      ))}
    </div>
  );
}

// Funerals: closing words.
export function ClosingMessage({ copy }) {
  return (
    <div className="ocx-closing">
      <h2 className="ocx-h2">{copy.title}</h2>
      <span className="ocx-hero-rule" aria-hidden="true" />
      <p className="ocx-sub">{copy.text}</p>
      <Link to="/contact-us" className="ocx-btn is-ghost">
        <span>Contact Our Florists</span>
      </Link>
    </div>
  );
}

// Quiet information cards (no imagery, no motion).
export function CareCards({ items, numbered = false }) {
  return (
    <div className={`ocx-care${numbered ? ' is-numbered' : ''}`}>
      {items.map((item, i) => (
        <div key={item.title} className="ocx-care-card">
          <span className="ocx-care-mark" aria-hidden="true">
            {numbered ? String(i + 1).padStart(2, '0') : '✦'}
          </span>
          <h3>{item.title}</h3>
          <p>{item.text}</p>
        </div>
      ))}
    </div>
  );
}

export function SympathyHelpLine() {
  return (
    <div className="ocx-helpline">
      <p>Not sure what to send? Our florists can guide you gently through it.</p>
      <a href={BUSINESS_INFO.phoneHref} className="ocx-btn is-ghost">
        <Phone size={15} />
        <span>{BUSINESS_INFO.phone}</span>
      </a>
    </div>
  );
}

export const COLLECTION_SORTS = ['featured', 'best-selling', 'newest', 'price-asc', 'price-desc'].map((id) => ({
  id,
  label: SORT_OPTIONS[id].label,
}));
