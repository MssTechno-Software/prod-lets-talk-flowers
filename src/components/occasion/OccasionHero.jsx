import { Suspense, lazy } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, Phone } from 'lucide-react';
import { SafeImage } from '../common/SafeImage.jsx';
import { BUSINESS_INFO } from '../../data/site.js';
import { ArchFlorals, HeroMemorialFlorals } from './HeroMemorialFlorals.jsx';
import { FallingPetals } from './FallingPetals.jsx';
import { OccasionAnimationLayer } from './OccasionAnimationLayer.jsx';

// =====================================================
// OCCASION HERO — three compositions chosen per occasion:
//  banner : full-bleed editorial photograph, copy on its open side (Birthday, Love, Wedding,
//           Anniversary, New Baby), or a live scene when `hero.scene` is set: a dance in a ballroom
//           (Anniversary, WaltzScene.jsx), a tower of roses (Corporate, TowerScene.jsx)
//  split  : deep-toned stage with an arched photo collage, or a full-width animated 3D garden when
//           `hero.scene` is set (Romance, LoveScene.jsx)
//  welcome: animated scene with theme choices (New Baby, NewBabyHero.jsx)
//  calm   : quiet panel beside one photograph, or beside an animated 3D tribute when `hero.scene`
//           is set (Funerals, TributeScene.jsx)
// =====================================================

function Heading({ lines, as: Tag = 'h1' }) {
  return (
    <Tag className="ocx-hero-title">
      {lines.map((line, i) => (
        <span key={line} className={`ocx-hero-line is-${i}`}>
          {line}
        </span>
      ))}
    </Tag>
  );
}

function Actions({ hero }) {
  const secondary = hero.secondary;
  return (
    <div className="ocx-hero-actions">
      <a href="#ocx-shop" className="ocx-btn is-primary">
        <span>{hero.cta}</span>
        <ChevronRight size={16} />
      </a>
      {secondary?.phone ? (
        <a href={BUSINESS_INFO.phoneHref} className="ocx-btn is-ghost">
          <Phone size={15} />
          <span>
            {secondary.label} · {BUSINESS_INFO.phone}
          </span>
        </a>
      ) : secondary ? (
        <Link to={secondary.to} className="ocx-btn is-ghost">
          <span>{secondary.label}</span>
        </Link>
      ) : null}
    </div>
  );
}

// Birthday: a gilded "Happy Birthday" seal with rotating lettering.
function BirthdayStamp({ stamp }) {
  return (
    <div className="ocx-stamp" aria-hidden="true">
      <svg viewBox="0 0 120 120">
        <defs>
          <path id="ocx-stamp-ring" d="M60,60 m-44,0 a44,44 0 1,1 88,0 a44,44 0 1,1 -88,0" />
        </defs>
        <circle cx="60" cy="60" r="56" className="ocx-stamp-disc" />
        <circle cx="60" cy="60" r="33" className="ocx-stamp-inner" />
        <g className="ocx-stamp-spin">
          <text className="ocx-stamp-ring-text">
            <textPath href="#ocx-stamp-ring">CELEBRATE · ANOTHER · BEAUTIFUL · YEAR ·</textPath>
          </text>
        </g>
        <text x="60" y="57" className="ocx-stamp-top">{stamp.top}</text>
        <text x="60" y="74" className="ocx-stamp-bottom">{stamp.bottom}</text>
      </svg>
    </div>
  );
}

// Funerals: a quiet remembrance seal — a white lily with slowly turning lettering.
function RemembranceSeal({ seal }) {
  return (
    <div className="ocx-seal" aria-hidden="true">
      <svg viewBox="0 0 140 140">
        <defs>
          <path id="ocx-seal-ring" d="M70,70 m-52,0 a52,52 0 1,1 104,0 a52,52 0 1,1 -104,0" />
        </defs>
        <circle cx="70" cy="70" r="66" className="ocx-seal-disc" />
        <circle cx="70" cy="70" r="40" className="ocx-seal-inner" />
        <g className="ocx-seal-spin">
          <text className="ocx-seal-ring-text">
            <textPath href="#ocx-seal-ring">{seal.ring}</textPath>
          </text>
        </g>
        <g className="ocx-seal-lily" transform="translate(70 72)">
          <path d="M0-4C3 8 2 18-3 29" className="ocx-seal-stem" />
          <path d="M1 20C7 12 14 10 21 12C17 19 9 23 1 20Z" className="ocx-seal-leaf" />
          <path d="M0 25C-7 17-14 15-21 18C-16 25-8 28 0 25Z" className="ocx-seal-leaf" />
          {[60, 180, 300, 0, 120, 240].map((a) => (
            <path key={a} d="M0 0C-6-5-7-14 0-23C7-14 6-5 0 0Z" transform={`translate(0 -6) rotate(${a})`} />
          ))}
          <g className="ocx-seal-stamen">
            <circle cx="-3.4" cy="-8" r="1.2" />
            <circle cx="0" cy="-2.4" r="1.2" />
            <circle cx="3.4" cy="-8" r="1.2" />
          </g>
        </g>
      </svg>
    </div>
  );
}

// Anniversary: an arched champagne keepsake with two linked rings and a slow light passing over it.
function AnniversaryKeepsake({ keepsake }) {
  return (
    <div className="ocx-keepsake" aria-hidden="true">
      <svg viewBox="0 0 140 172">
        <defs>
          <clipPath id="ocx-keepsake-clip">
            <path d="M14 160V70a56 56 0 0 1 112 0v90z" />
          </clipPath>
          <linearGradient id="ocx-keepsake-gold" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#f3dcaa" />
            <stop offset="0.5" stopColor="#c8a165" />
            <stop offset="1" stopColor="#e9cf98" />
          </linearGradient>
          <linearGradient id="ocx-keepsake-light" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#fff" stopOpacity="0" />
            <stop offset="0.5" stopColor="#fff" stopOpacity="0.75" />
            <stop offset="1" stopColor="#fff" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d="M14 160V70a56 56 0 0 1 112 0v90z" className="ocx-keepsake-arch" />
        <path d="M22 152V71a48 48 0 0 1 96 0v81z" className="ocx-keepsake-inner" />
        <g clipPath="url(#ocx-keepsake-clip)">
          <rect x="-60" y="0" width="46" height="172" fill="url(#ocx-keepsake-light)" className="ocx-keepsake-sheen" transform="skewX(-18)" />
        </g>
        <g className="ocx-keepsake-rings" fill="none" stroke="url(#ocx-keepsake-gold)" strokeWidth="3">
          <circle cx="62" cy="62" r="12" />
          <circle cx="78" cy="62" r="12" />
        </g>
        <path className="ocx-keepsake-heart" d="M70 31c-3-4-9-3-9 2 0 4 5 7 9 10 4-3 9-6 9-10 0-5-6-6-9-2z" />
        <text x="70" y="104" className="ocx-keepsake-top">{keepsake.top}</text>
        <text x="70" y="124" className="ocx-keepsake-bottom">{keepsake.bottom}</text>
        <path d="M50 138h14M76 138h14" className="ocx-keepsake-rule" />
        <path d="M70 133l3 5-3 5-3-5z" className="ocx-keepsake-gem" />
      </svg>
    </div>
  );
}

// New Baby: a softly rocking crescent moon over a little cloud, with twinkling pastel stars.
const starPoints = (cx, cy, r) =>
  Array.from({ length: 10 }, (_, i) => {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 ? r * 0.48 : r;
    return `${(cx + Math.cos(a) * rr).toFixed(1)},${(cy + Math.sin(a) * rr).toFixed(1)}`;
  }).join(' ');

function WelcomeMoon({ moon }) {
  return (
    <div className="ocx-moon" aria-hidden="true">
      <svg viewBox="0 0 170 160">
        <defs>
          <mask id="ocx-moon-cut">
            <rect width="170" height="160" fill="#fff" />
            <circle cx="74" cy="40" r="23" fill="#000" />
          </mask>
          <radialGradient id="ocx-moon-fill" cx="0.35" cy="0.35" r="0.8">
            <stop offset="0" stopColor="#fffaf0" />
            <stop offset="1" stopColor="#f5dc9f" />
          </radialGradient>
        </defs>
        <g className="ocx-moon-crescent">
          <line x1="60" y1="0" x2="60" y2="22" className="ocx-moon-thread" />
          <circle cx="62" cy="50" r="27" fill="url(#ocx-moon-fill)" mask="url(#ocx-moon-cut)" />
        </g>
        <polygon points={starPoints(122, 34, 9)} className="ocx-moon-star is-pink" />
        <polygon points={starPoints(146, 66, 6)} className="ocx-moon-star is-blue" />
        <polygon points={starPoints(100, 14, 5)} className="ocx-moon-star is-gold" />
        <polygon points={starPoints(24, 82, 5)} className="ocx-moon-star is-blue is-late" />
        <g className="ocx-moon-cloud">
          <circle cx="52" cy="112" r="22" />
          <circle cx="86" cy="98" r="30" />
          <circle cx="120" cy="112" r="22" />
          <rect x="30" y="108" width="112" height="32" rx="16" />
        </g>
        <text x="86" y="120" className="ocx-moon-top">{moon.top}</text>
        <text x="86" y="134" className="ocx-moon-bottom">{moon.bottom}</text>
      </svg>
    </div>
  );
}

function Badges({ badges }) {
  if (!badges?.length) return null;
  return (
    <ul className="ocx-hero-badges">
      {badges.map((b) => (
        <li key={b}>
          <span aria-hidden="true">✦</span>
          {b}
        </li>
      ))}
    </ul>
  );
}

// Loaded on demand, with its own styles.
const WaltzScene = lazy(() => import('./WaltzScene.jsx'));
const TowerScene = lazy(() => import('./TowerScene.jsx'));

function BannerHero({ config }) {
  const { hero, animation, key } = config;
  const { scene } = hero;
  return (
    <section className={`ocx-hero is-banner${scene ? ' has-scene' : ''}`}>
      {scene ? (
        <Suspense fallback={<div className="ocx-waltz-space" />}>
          {key === 'corporate' ? <TowerScene label={hero.scene} image={hero.image} imageAlt={hero.imageAlt} /> : <WaltzScene label={hero.scene} />}
        </Suspense>
      ) : (
        <>
          <div className="ocx-hero-media">
            <SafeImage src={hero.image.src} webp={hero.image.webp} alt={hero.imageAlt} wrapperClassName="ocx-hero-img" className="ocx-hero-img-el" loading="eager" fetchPriority="high" />
            <div className="ocx-hero-wash" />
          </div>
          <OccasionAnimationLayer recipe={animation} />
        </>
      )}
      {key === 'wedding' && <div className="ocx-hero-frame" aria-hidden="true" />}
      <div className="ocx-hero-inner">
        <div className="ocx-hero-copy">
          <p className="ocx-eyebrow">{hero.eyebrow}</p>
          <Heading lines={hero.heading} />
          <span className="ocx-hero-rule" aria-hidden="true" />
          <p className="ocx-hero-text">{hero.text}</p>
          <Actions hero={hero} />
          <Badges badges={hero.badges} />
          {scene && hero.note && <p className="ocx-hero-note">{hero.note}</p>}
        </div>
        {hero.stamp && <BirthdayStamp stamp={hero.stamp} />}
        {hero.keepsake && !scene && <AnniversaryKeepsake keepsake={hero.keepsake} />}
        {hero.moon && <WelcomeMoon moon={hero.moon} />}
      </div>
    </section>
  );
}

// Loaded on demand: needs framer-motion.
const LoveScene = lazy(() => import('./LoveScene.jsx'));

function SplitHero({ config }) {
  const { hero, animation } = config;
  const [main, second] = hero.images;
  return (
    <section className={`ocx-hero is-split${hero.scene ? ' has-scene' : ''}`}>
      {hero.scene ? (
        <Suspense fallback={<div className="ocx-scene-space" />}>
          <LoveScene label={hero.scene} />
        </Suspense>
      ) : (
        <OccasionAnimationLayer recipe={animation} />
      )}
      <div className="ocx-hero-inner">
        <div className="ocx-hero-copy">
          <p className="ocx-eyebrow">{hero.eyebrow}</p>
          <Heading lines={hero.heading} />
          <span className="ocx-hero-rule" aria-hidden="true" />
          <p className="ocx-hero-text">{hero.text}</p>
          <Actions hero={hero} />
          {hero.quote && <p className="ocx-hero-quote">{hero.quote}</p>}
        </div>
        {!hero.scene && (
          <div className="ocx-collage" aria-hidden="false">
            <div className="ocx-arch is-main">
              <SafeImage src={main.src} webp={main.webp} alt={hero.imageAlt} wrapperClassName="ocx-arch-img" className="ocx-arch-img-el" loading="eager" fetchPriority="high" />
            </div>
            <div className="ocx-arch is-second">
              <SafeImage src={second.src} webp={second.webp} alt="" wrapperClassName="ocx-arch-img" className="ocx-arch-img-el" />
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

// Loaded on demand: needs framer-motion.
const TributeScene = lazy(() => import('./TributeScene.jsx'));

function CalmHero({ config }) {
  const { hero } = config;
  return (
    <section className={`ocx-hero is-calm${hero.scene ? ' has-scene' : ''}`}>
      {config.heroFlorals && <HeroMemorialFlorals sprays={!hero.scene} />}
      {config.fallingPetals && !hero.scene && <FallingPetals />}
      <div className="ocx-hero-inner">
        <div className="ocx-hero-copy">
          <p className="ocx-eyebrow">{hero.eyebrow}</p>
          <Heading lines={hero.heading} />
          <span className="ocx-hero-rule" aria-hidden="true" />
          <p className="ocx-hero-text">{hero.text}</p>
          <Actions hero={hero} />
        </div>
        {hero.scene ? (
          <div className="ocx-calm-scene">
            <Suspense fallback={null}>
              <TributeScene label={hero.scene} />
            </Suspense>
          </div>
        ) : (
          <div className="ocx-calm-photo">
            <SafeImage src={hero.image.src} webp={hero.image.webp} alt={hero.imageAlt} wrapperClassName="ocx-calm-img" className="ocx-calm-img-el" loading="eager" fetchPriority="high" />
            <span className="ocx-calm-light" aria-hidden="true" />
            {hero.seal && <RemembranceSeal seal={hero.seal} />}
            {config.heroFlorals && <ArchFlorals />}
          </div>
        )}
      </div>
    </section>
  );
}

// Loaded on demand: the only hero that needs framer-motion.
const NewBabyHero = lazy(() => import('./NewBabyHero.jsx'));

export function OccasionHero({ config }) {
  if (config.hero.layout === 'welcome') {
    return (
      <Suspense fallback={<section className="ocx-hero is-banner" />}>
        <NewBabyHero config={config} />
      </Suspense>
    );
  }
  if (config.hero.layout === 'split') return <SplitHero config={config} />;
  if (config.hero.layout === 'calm') return <CalmHero config={config} />;
  return <BannerHero config={config} />;
}

export default OccasionHero;
