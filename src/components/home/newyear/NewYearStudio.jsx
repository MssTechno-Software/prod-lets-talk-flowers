import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, Sparkles } from 'lucide-react';
import { getCategoryProducts } from '../../../api/catalog.js';
import { ProductCard } from '../../shop/ProductCard.jsx';
import { ProductGridSkeleton } from '../../common/SkeletonLoader.jsx';
import { ErrorState } from '../../common/StateFeedback.jsx';
import { SafeImage } from '../../common/SafeImage.jsx';
import { MEDIA } from '../../../data/media.js';
import { HERO_IMAGES } from '../../../data/heroSlides.js';
import { Fireworks, celebrationYear } from './Fireworks.jsx';

// =====================================================
// THE MIDNIGHT BLOOM ATELIER — New Year concept for the homepage section that holds
// "Santa's Flower Workshop" in Christmas mode (same position, rendered instead of it).
//
//  - A midnight editorial stage: fireworks over a champagne-lit night, three arched floral
//    portraits, a gilded clock sweeping to midnight and two coupes raised in a toast.
//  - Below it, the store's live Love & Romance products (BigCommerce category "valentines",
//    the same source as the site's Love & Romance page), shown with the existing ProductCard
//    in the same four-card grid the Christmas Bouquets used.
// =====================================================

const ROMANCE_CATEGORY = 'valentines';
const STUDIO_PRODUCT_COUNT = 4;

const RITUAL = [
  { time: '11:59', label: 'Compose' },
  { time: '12:00', label: 'Toast' },
  { time: '12:01', label: 'Bloom' },
];

// champagne confetti drifting through the section (behind content)
const CONFETTI = Array.from({ length: 34 }, (_, i) => ({
  id: i,
  left: (i * 29 + 7) % 100,
  w: 3 + (i % 3) * 2,
  h: i % 4 === 0 ? 3 + (i % 3) : 7 + (i % 4) * 2,
  dur: 11 + (i % 7) * 2.2,
  delay: -((i * 2.3) % 22),
  dx: (i % 2 ? 1 : -1) * (10 + (i % 5) * 9),
  spin: (i % 2 ? 1 : -1) * (240 + (i % 4) * 120),
  color: ['#E9C877', '#F6E2B0', '#D4A548', '#FFF6DF', '#E8B4A6'][i % 5],
  o: 0.45 + (i % 4) * 0.13,
}));

// gold strands with crystal star charms across the top of the section
const STRANDS = [
  { left: '9%', len: 46, size: 13, d: '0s' },
  { left: '16%', len: 82, size: 17, d: '-1.6s' },
  { left: '23%', len: 30, size: 10, d: '-2.9s' },
  { left: '77%', len: 30, size: 10, d: '-0.8s' },
  { left: '84%', len: 82, size: 17, d: '-2.2s' },
  { left: '91%', len: 46, size: 13, d: '-3.4s' },
];

function StarCharm({ size }) {
  const s = size;
  return (
    <svg width={s * 2} height={s * 2} viewBox="-10 -10 20 20" aria-hidden="true">
      <defs>
        <linearGradient id={`nys-star-${s}`} x1="0" y1="-10" x2="0" y2="10" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#FFF4D3" />
          <stop offset="0.55" stopColor="#E2B85C" />
          <stop offset="1" stopColor="#A87B27" />
        </linearGradient>
      </defs>
      <path d="M0 -9 L2.2 -2.6 L9 -2.4 L3.5 1.6 L5.5 8.4 L0 4.4 L-5.5 8.4 L-3.5 1.6 L-9 -2.4 L-2.2 -2.6 Z" fill={`url(#nys-star-${s})`} />
      <path d="M0 -9 L2.2 -2.6 L0 4.4 Z" fill="#FFFFFF" opacity="0.35" />
    </svg>
  );
}

function GoldStrands() {
  return (
    <div className="nys-strands" aria-hidden="true">
      {STRANDS.map((s, i) => (
        <div key={i} className="nys-strand" style={{ left: s.left, animationDelay: s.d }}>
          <span className="nys-strand-line" style={{ height: s.len }} />
          <span className="nys-strand-charm">
            <StarCharm size={s.size} />
          </span>
        </div>
      ))}
    </div>
  );
}

/** Gilded clock: the minute hand sweeps from 11:55 to midnight, then the face glows. */
function MidnightClock({ year }) {
  const ticks = Array.from({ length: 12 }, (_, i) => i);
  return (
    <div className="nys-clock" aria-hidden="true">
      <svg viewBox="0 0 120 120" className="nys-clock-svg">
        <defs>
          <linearGradient id="nys-rim" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#FFF0C2" />
            <stop offset="0.45" stopColor="#C9A04A" />
            <stop offset="1" stopColor="#8C6420" />
          </linearGradient>
          <radialGradient id="nys-face" cx="45%" cy="40%" r="70%">
            <stop offset="0" stopColor="#FFFDF6" />
            <stop offset="1" stopColor="#F1E4C6" />
          </radialGradient>
        </defs>
        <circle className="nys-clock-glow" cx="60" cy="60" r="58" fill="#FFE2A0" />
        <circle cx="60" cy="60" r="52" fill="url(#nys-rim)" />
        <circle cx="60" cy="60" r="46" fill="url(#nys-face)" />
        {ticks.map((i) => {
          const a = (i / 12) * Math.PI * 2;
          const major = i % 3 === 0;
          const r1 = major ? 36 : 39;
          return (
            <line
              key={i}
              x1={60 + Math.sin(a) * r1}
              y1={60 - Math.cos(a) * r1}
              x2={60 + Math.sin(a) * 42}
              y2={60 - Math.cos(a) * 42}
              stroke={major ? '#9C7428' : '#C7A867'}
              strokeWidth={major ? 2.4 : 1.3}
              strokeLinecap="round"
            />
          );
        })}
        <text x="60" y="34" textAnchor="middle" className="nys-clock-xii">XII</text>
        <g className="nys-clock-hour">
          <line x1="60" y1="60" x2="60" y2="36" stroke="#3A2C18" strokeWidth="3.2" strokeLinecap="round" />
        </g>
        <g className="nys-clock-minute">
          <line x1="60" y1="64" x2="60" y2="22" stroke="#7A5418" strokeWidth="2" strokeLinecap="round" />
        </g>
        <circle cx="60" cy="60" r="3.4" fill="#C9A04A" stroke="#7A5418" strokeWidth="1" />
      </svg>
      <span className="nys-clock-caption">
        Cheers to <strong>{year}</strong>
      </span>
    </div>
  );
}

/** Two champagne coupes meeting in a toast, with rising bubbles and a spark at the clink. */
function ChampagneToast() {
  const bubbles = [
    [28, 0], [34, -1.1], [31, -2.2], [92, -0.5], [86, -1.7], [90, -2.6],
  ];
  const coupe = (
    <>
      <path d="M2 4 H46 C46 18 36 26 24 26 C12 26 2 18 2 4 Z" fill="url(#nys-glass)" stroke="#F3DFAE" strokeWidth="1.2" />
      <path d="M5 9 H43 C42 18 34 23 24 23 C14 23 6 18 5 9 Z" fill="url(#nys-wine)" />
      <path d="M24 26 V54" stroke="#F3DFAE" strokeWidth="1.6" />
      <path d="M12 56 C18 52 30 52 36 56 Z" fill="#F3DFAE" />
      <path d="M9 7 C10 13 13 17 17 19" stroke="#FFFFFF" strokeOpacity="0.55" strokeWidth="1.4" fill="none" strokeLinecap="round" />
    </>
  );
  return (
    <div className="nys-toast" aria-hidden="true">
      <svg viewBox="0 0 120 80" className="nys-toast-svg">
        <defs>
          <linearGradient id="nys-glass" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#FFFFFF" stopOpacity="0.32" />
            <stop offset="1" stopColor="#FFFFFF" stopOpacity="0.08" />
          </linearGradient>
          <linearGradient id="nys-wine" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#FFE9A8" />
            <stop offset="1" stopColor="#D9A441" />
          </linearGradient>
        </defs>
        <g className="nys-coupe is-left">
          <g transform="translate(10 14)">{coupe}</g>
        </g>
        <g className="nys-coupe is-right">
          <g transform="translate(62 14)">{coupe}</g>
        </g>
        {bubbles.map(([x, d], i) => (
          <circle key={i} className="nys-bubble" cx={x} cy="32" r={1.3 + (i % 3) * 0.4} style={{ animationDelay: `${d}s` }} />
        ))}
        <g className="nys-clink">
          <path d="M60 4 L62 11 L69 12 L62 14 L60 21 L58 14 L51 12 L58 11 Z" fill="#FFF1C4" />
        </g>
      </svg>
    </div>
  );
}

const PORTRAITS = [
  {
    key: 'left',
    image: MEDIA.blushBouquet,
    alt: 'Champagne and blush rose bouquet with golden dried accents',
    label: 'Champagne Roses',
  },
  {
    key: 'center',
    image: HERO_IMAGES.heroNewYearCleanBanner,
    alt: 'New Year floral centrepiece in a Let’s Talk Flowers keepsake box with golden gifts',
    label: 'The Midnight Centrepiece',
  },
  {
    key: 'right',
    image: MEDIA.liliesRoses,
    alt: 'Hand-tied bouquet of ivory lilies, blush garden roses and plum hydrangea',
    label: 'Ivory & Blush',
  },
];

export function NewYearStudio() {
  const rootRef = useRef(null);
  const [inView, setInView] = useState(false);
  const [state, setState] = useState({ status: 'loading', products: [], available: true });
  const year = useMemo(() => celebrationYear(), []);

  const load = useCallback(async () => {
    setState((s) => ({ ...s, status: 'loading' }));
    try {
      // Existing live category lookup (unchanged): the Love & Romance collection.
      const { products, available } = await getCategoryProducts(ROMANCE_CATEGORY);
      setState({ status: 'ready', products, available });
    } catch (error) {
      console.error('Unable to load Love & Romance products:', error);
      setState((s) => ({ ...s, status: 'error' }));
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // CSS animations run only while the section is on screen.
  useEffect(() => {
    const node = rootRef.current;
    if (!node) return undefined;
    if (typeof IntersectionObserver === 'undefined') {
      setInView(true);
      return undefined;
    }
    const io = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { threshold: 0.1 });
    io.observe(node);
    return () => io.disconnect();
  }, []);

  const products = state.products.slice(0, STUDIO_PRODUCT_COUNT);

  return (
    <section
      ref={rootRef}
      aria-labelledby="nys-title"
      className="ltf nys-section"
      style={{ '--nys-state': inView ? 'running' : 'paused' }}
    >
      <div className="nys-confetti" aria-hidden="true">
        {CONFETTI.map((c) => (
          <span
            key={c.id}
            className="nys-confetto"
            style={{
              left: `${c.left}%`,
              width: c.w,
              height: c.h,
              background: c.color,
              animationDuration: `${c.dur}s`,
              animationDelay: `${c.delay}s`,
              '--dx': `${c.dx}px`,
              '--spin': `${c.spin}deg`,
              '--o': c.o,
            }}
          />
        ))}
      </div>
      <GoldStrands />

      <div className="nys-container">
        <header className="nys-header">
          <img src={MEDIA.logo.src} alt="Let’s Talk Flowers" className="nys-logo" loading="lazy" />
          <p className="nys-kicker">
            <span className="nys-kicker-line" />
            <span>New Year at Let&rsquo;s Talk Flowers</span>
            <span className="nys-kicker-line" />
          </p>
          <h2 id="nys-title" className="nys-title">
            The Midnight <em>Bloom</em> Atelier
          </h2>
          <div className="nys-divider" aria-hidden="true">
            <span className="nys-divider-line is-left" />
            <Sparkles size={16} color="#C9A04A" />
            <span className="nys-divider-line is-right" />
          </div>
          <p className="nys-intro">
            As the clock edges toward midnight, our florists compose champagne roses, ivory lilies and luminous
            centrepieces for the first toast of {year}. Begin the year with love &mdash; choose a romantic arrangement
            from the collection below.
          </p>
        </header>

        <div className="nys-frame">
          <div className="nys-stage">
            <div className="nys-sky" aria-hidden="true" />
            <Fireworks
              className="nys-fireworks"
              palette="champagne"
              blend="lighter"
              density={0.9}
              glitter={46}
              scale={1.3}
              zone={{ x0: 0.08, x1: 0.92, y0: 0.14, y1: 0.4 }}
              mobileZone={{ x0: 0.1, x1: 0.9, y0: 0.08, y1: 0.3 }}
            />
            <div className="nys-skyglow" aria-hidden="true" />

            <div className="nys-collage">
              {PORTRAITS.map((p) => (
                <figure key={p.key} className={`nys-portrait is-${p.key}`}>
                  <div className="nys-arch">
                    <SafeImage
                      src={p.image.src}
                      webp={p.image.webp}
                      alt={p.alt}
                      wrapperClassName="nys-arch-img"
                      className="nys-arch-img-el"
                    />
                    <span className="nys-arch-sheen" aria-hidden="true" />
                  </div>
                  <figcaption className="nys-portrait-label">{p.label}</figcaption>
                </figure>
              ))}
            </div>

            <MidnightClock year={year} />
            <ChampagneToast />

            <ol className="nys-ritual" aria-label="A New Year floral ritual">
              {RITUAL.map((r, i) => (
                <li key={r.label} className={`nys-ritual-step is-${i + 1}`}>
                  <span className="nys-ritual-time">{r.time}</span>
                  <span className="nys-ritual-label">{r.label}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>

        <div className="nys-products">
          <div className="nys-products-head">
            <div>
              <p className="nys-products-kicker">Begin the year with love</p>
              <h3 className="nys-products-title">Love &amp; Romance</h3>
            </div>
            <Link to={`/${ROMANCE_CATEGORY}`} className="nys-products-link">
              <span>Shop Love &amp; Romance</span>
              <ChevronRight size={16} />
            </Link>
          </div>

          {state.status === 'loading' && <ProductGridSkeleton count={STUDIO_PRODUCT_COUNT} />}

          {state.status === 'error' && <ErrorState onRetry={load} />}

          {state.status === 'ready' && products.length > 0 && (
            <div className="nys-grid">
              {products.map((product, index) => (
                <div key={product.id} className="nys-item">
                  <ProductCard product={product} loading={index < 2 ? 'eager' : 'lazy'} />
                </div>
              ))}
            </div>
          )}

          {state.status === 'ready' && products.length === 0 && (
            <div className="nys-center">
              <p className="nys-empty-note">
                {state.available
                  ? 'Love & Romance arrangements are being refreshed online.'
                  : 'Love & Romance arrangements aren’t available online right now.'}
              </p>
              <Link to="/shop-all" className="nys-browse-btn">
                <span>Browse All Flowers</span>
                <ChevronRight size={16} />
              </Link>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

export default NewYearStudio;
