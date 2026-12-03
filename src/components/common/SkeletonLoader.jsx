import { BrandLogo } from './BrandLogo.jsx';

// Skeleton loaders and the page loader from the original site (same sizes, radii and shimmer).

/** Floral bouquet placeholder icon used inside product and category skeletons. */
function GiftPlaceholderIcon() {
  return (
    <svg width="58" height="58" viewBox="0 0 64 64" fill="none" aria-hidden="true" className="sk-icon">
      <path d="M32 40L23 20M32 40L32 17M32 40L42 21" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <path
        d="M23 13C19 7 12 11 15 17C9 19 12 27 19 25C21 32 29 29 28 23C34 19 29 12 23 13Z"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <circle cx="22" cy="20" r="3" fill="currentColor" />
      <path
        d="M32 8C36 8 38 12 36 16C42 19 39 26 34 26C33 33 25 32 25 25C19 23 21 16 27 15C27 10 29 8 32 8Z"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <circle cx="31" cy="20" r="3" fill="currentColor" />
      <path
        d="M43 13C47 7 54 11 51 17C57 19 54 27 47 25C45 32 37 29 38 23C32 19 37 12 43 13Z"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <circle cx="44" cy="20" r="3" fill="currentColor" />
      <path d="M15 34L25 53H39L49 34L32 40L15 34Z" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M25 43C28 40 36 40 39 43L36 48L32 45L28 48L25 43Z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
      <path
        d="M28 47L25 55L32 51L32 45M36 47L39 55L32 51"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function SkeletonBox({ className = '', style }) {
  return <div className={`skeleton-shimmer sk-box ${className}`} style={style} aria-hidden="true" />;
}

// ---------------------------------------------------------------- page loader (bokeh)

/** Seeded random so the bokeh layout is the same on every render. */
function seeded(seed) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const BOKEH_COLORS = ['255,183,200', '255,205,160', '255,224,150', '255,240,200', '205,228,185', '255,255,255'];

const BOKEH = (() => {
  const rnd = seeded(2024);
  return Array.from({ length: 26 }, (_, i) => {
    const depth = rnd();
    const size = 28 + depth * 170;
    return {
      id: i,
      size,
      left: rnd() * 100,
      top: rnd() * 100,
      color: BOKEH_COLORS[Math.floor(rnd() * BOKEH_COLORS.length)],
      blur: 1 + depth * 13,
      opacity: 0.35 + rnd() * 0.45,
      dx: (rnd() - 0.5) * 70,
      dy: (rnd() - 0.5) * 70,
      drift: 9 + rnd() * 10,
      twinkle: 4 + rnd() * 5,
      delay: -rnd() * 10,
    };
  });
})();

const RING_MASK = 'radial-gradient(farthest-side, transparent calc(100% - 3px), #000 calc(100% - 2px))';

export function PageLoader({ message = "Crafting fresh blooms at Let's Talk Flowers..." }) {
  return (
    <div className="ltf pl-root" role="status" aria-live="polite">
      <div className="pl-amb pl-amb-a" />
      <div className="pl-amb pl-amb-b" />
      <div className="pl-amb pl-amb-c" />

      {BOKEH.map((b) => (
        <span
          key={b.id}
          className="ltf-anim pl-bokeh"
          style={{
            width: b.size,
            height: b.size,
            left: `${b.left}%`,
            top: `${b.top}%`,
            marginLeft: -b.size / 2,
            marginTop: -b.size / 2,
            filter: `blur(${b.blur}px)`,
            opacity: b.opacity,
            background: `radial-gradient(circle at 50% 50%,
              rgba(${b.color},0.30) 0%,
              rgba(${b.color},0.42) 62%,
              rgba(${b.color},0.75) 90%,
              rgba(${b.color},0) 100%)`,
            '--dx': `${b.dx}px`,
            '--dy': `${b.dy}px`,
            animation: `ltf-drift ${b.drift}s ease-in-out ${b.delay}s infinite alternate, ltf-twinkle ${b.twinkle}s ease-in-out ${b.delay}s infinite`,
          }}
        />
      ))}

      <div className="pl-vignette" style={{ background: 'radial-gradient(ellipse at center, transparent 55%, rgba(120,80,60,0.10) 100%)' }} />

      <div className="pl-center">
        <div className="pl-ring-box">
          <div className="ltf-anim pl-glow" style={{ animation: 'ltf-glow 3.2s ease-in-out infinite' }} />
          <div className="pl-ring" />
          <div
            className="ltf-anim pl-sweep"
            style={{
              background:
                'conic-gradient(from 0deg, transparent 0deg, rgba(232,178,110,0.0) 60deg, #E8B26E 170deg, #F3A9BC 230deg, transparent 300deg)',
              WebkitMask: RING_MASK,
              mask: RING_MASK,
              animation: 'ltf-spin 3.2s linear infinite',
            }}
          />
          <div className="ltf-anim pl-logo" style={{ animation: 'ltf-breathe 3.6s ease-in-out infinite' }}>
            <div className="pl-logo-scale">
              <BrandLogo />
            </div>
          </div>
        </div>

        <h2 className="pl-title">A Little Bloom of Magic</h2>
        <p className="pl-msg">{message}</p>

        <div className="pl-progress">
          <div
            className="ltf-anim pl-progress-bar"
            style={{
              background: 'linear-gradient(90deg,#F3A9BC,#E8B26E,#F3A9BC)',
              animation: 'ltf-loading 1.7s ease-in-out infinite',
            }}
          />
        </div>

        <p className="pl-brand">Let's Talk Flowers</p>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- skeletons

export function ProductCardSkeleton() {
  return (
    <div className="sk-card" aria-hidden="true">
      <div className="skeleton-shimmer sk-card-img">
        <GiftPlaceholderIcon />
      </div>
      <div className="sk-card-lines">
        <SkeletonBox className="sk-h3 sk-r6" style={{ width: '33.333%' }} />
        <SkeletonBox className="sk-h35 sk-r6" style={{ width: '100%' }} />
        <SkeletonBox className="sk-h35 sk-r6" style={{ width: '75%' }} />
        <SkeletonBox className="sk-h4 sk-r6" style={{ width: '25%' }} />
      </div>
    </div>
  );
}

export function ProductGridSkeleton({ count = 8 }) {
  return (
    <div className="ltf sk-grid" role="status" aria-label="Loading arrangements">
      {Array.from({ length: count }).map((_, i) => (
        <ProductCardSkeleton key={i} />
      ))}
    </div>
  );
}

export function CategorySkeleton({ count = 12 }) {
  return (
    <div className="ltf sk-cat-grid" role="status" aria-label="Loading categories">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="sk-cat">
          <div className="skeleton-shimmer sk-cat-img">
            <GiftPlaceholderIcon />
          </div>
          <SkeletonBox className="sk-h35 sk-center" style={{ width: '66.666%' }} />
        </div>
      ))}
    </div>
  );
}

export function ProductListingSkeleton() {
  return (
    <div className="ltf sk-listing" role="status" aria-label="Loading collection">
      <SkeletonBox className="sk-h4" style={{ width: 176 }} />
      <div className="sk-listing-grid">
        <div className="sk-listing-main">
          <div className="sk-listing-bar">
            <SkeletonBox className="sk-h5" style={{ width: 144 }} />
            <SkeletonBox className="sk-h10 sk-full" style={{ width: 176 }} />
          </div>
          <ProductGridSkeleton count={8} />
        </div>
      </div>
    </div>
  );
}

export function ProductDetailsSkeleton() {
  return (
    <div className="ltf sk-pdp" role="status" aria-label="Loading arrangement details">
      <SkeletonBox className="sk-h4" style={{ width: 224 }} />
      <div className="sk-pdp-grid">
        <div className="sk-pdp-media">
          <div className="sk-pdp-thumbs">
            {Array.from({ length: 4 }).map((_, i) => (
              <SkeletonBox key={i} className="sk-pdp-thumb" />
            ))}
          </div>
          <div className="skeleton-shimmer sk-pdp-main">
            <GiftPlaceholderIcon />
          </div>
        </div>
        <div className="sk-pdp-info">
          <SkeletonBox className="sk-h8" style={{ width: '80%' }} />
          <SkeletonBox className="sk-h7" style={{ width: 128 }} />
          <SkeletonBox className="sk-h12 sk-full" style={{ width: '100%' }} />
          <div className="sk-pdp-opts">
            <SkeletonBox className="sk-h16 sk-r12" />
            <SkeletonBox className="sk-h16 sk-r12" />
            <SkeletonBox className="sk-h16 sk-r12" />
          </div>
          <SkeletonBox className="sk-h24 sk-r16" style={{ width: '100%' }} />
        </div>
      </div>
    </div>
  );
}

export function CartWishlistSkeleton() {
  return (
    <div className="ltf sk-bag" role="status" aria-label="Loading bag">
      <SkeletonBox className="sk-h9" style={{ width: 224 }} />
      <div className="sk-bag-rows">
        {Array.from({ length: 3 }).map((_, i) => (
          <SkeletonBox key={i} className="sk-h28 sk-r16" style={{ width: '100%' }} />
        ))}
      </div>
    </div>
  );
}
