import { ArrowDown } from 'lucide-react';
import { FLOWERS, HERO } from '../../data/flower-gallery/flowers.js';
import { GalleryImage } from './GalleryImage.jsx';

/** Soft drifting petals (decorative). Positions/timings are fixed so the layout never shifts. */
const PETALS = [
  { left: '6%', top: '18%', size: 18, delay: '0s', duration: '14s', tone: 'blush' },
  { left: '18%', top: '72%', size: 12, delay: '-4s', duration: '17s', tone: 'leaf' },
  { left: '44%', top: '10%', size: 14, delay: '-8s', duration: '16s', tone: 'rose' },
  { left: '58%', top: '82%', size: 16, delay: '-2s', duration: '19s', tone: 'blush' },
  { left: '88%', top: '26%', size: 13, delay: '-6s', duration: '15s', tone: 'leaf' },
  { left: '94%', top: '64%', size: 17, delay: '-10s', duration: '18s', tone: 'rose' },
];

export function FloatingPetals() {
  return (
    <div className="fg-petals" aria-hidden="true">
      {PETALS.map((p, i) => (
        <svg
          key={i}
          viewBox="0 0 20 20"
          className={`fg-petal is-${p.tone}`}
          style={{ left: p.left, top: p.top, width: p.size, height: p.size, animationDelay: p.delay, animationDuration: p.duration }}
        >
          {p.tone === 'leaf' ? (
            <path d="M2 18C2 8 8 2 18 2 18 12 12 18 2 18Z" fill="currentColor" />
          ) : (
            <path d="M10 1c5 4 8 8 8 11a8 8 0 0 1-16 0c0-3 3-7 8-11Z" fill="currentColor" />
          )}
        </svg>
      ))}
    </div>
  );
}

export function GalleryHero({ onExplore }) {
  return (
    <section className="fg-hero" aria-labelledby="fg-hero-title">
      <FloatingPetals />
      <div className="fg-hero-inner">
        <div className="fg-hero-text">
          <p className="fg-eyebrow fg-rise" style={{ '--d': '80ms' }}>
            <span className="fg-eyebrow-line" aria-hidden="true" />
            {HERO.eyebrow}
          </p>
          <h1 id="fg-hero-title" className="fg-hero-title fg-rise" style={{ '--d': '180ms' }}>
            Every flower <em>has a story</em>
          </h1>
          <p className="fg-hero-intro fg-rise" style={{ '--d': '300ms' }}>
            {HERO.intro}
          </p>
          <div className="fg-hero-actions fg-rise" style={{ '--d': '420ms' }}>
            <button type="button" className="fg-btn" onClick={onExplore}>
              <span>Explore the Collection</span>
              <ArrowDown size={16} />
            </button>
            <p className="fg-hero-stat">
              <strong>{FLOWERS.length}</strong> flowers &amp; their meanings
            </p>
          </div>
        </div>

        <div className="fg-hero-media fg-reveal-img">
          <GalleryImage imageKey={HERO.image} alt={HERO.imageAlt} loading="eager" className="fg-hero-photo" />
          <div className="fg-hero-badge">
            <span className="fg-hero-badge-script">Let’s Talk Flowers</span>
            <span className="fg-hero-badge-sub">Floral Atelier · Toronto</span>
          </div>
        </div>
      </div>
    </section>
  );
}
