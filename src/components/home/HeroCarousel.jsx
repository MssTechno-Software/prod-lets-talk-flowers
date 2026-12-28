
import {
  Suspense,
  lazy,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';

import { Link } from 'react-router-dom';

import {
  ChevronLeft,
  ChevronRight,
  Sparkles,
} from 'lucide-react';

import { useHomeTheme } from '../../theme/HomeThemeProvider.jsx';
import { Fireworks } from './newyear/Fireworks.jsx';
import { CelebrationLayer } from './newyear/CelebrationLayer.jsx';
import { OutsideBalloons } from './newyear/OutsideBalloons.jsx';
import { getCategoryProducts } from '../../api/catalog.js';
import { shortPrice } from '../layout/useNavData.js';

import {
  DEFAULT_HERO_IMAGES,
  HERO_IMAGES,
  NEW_YEAR_HERO_SLIDES,
  ORIGINAL_HERO_SLIDES,
  SEASONAL_HERO_SLIDES,
} from '../../data/heroSlides.js';

// New Year: the live 3D slides, downloaded only when such a slide exists
const HeroScene = lazy(() => import('./newyear/HeroScene.jsx'));


// =====================================================
// CAROUSEL SETTINGS
// =====================================================

const AUTOPLAY_INTERVAL = 6000;
const TRANSITION_DURATION = 1000;

const SLIDE_EASING =
  'cubic-bezier(0.22, 0.61, 0.36, 1)';


// =====================================================
// CHRISTMAS DATA
// =====================================================

const SNOWFLAKES = Array.from({ length: 70 }, (_, i) => {
  const layer = i % 3;
  const size = [2.5, 4.5, 8][layer] + ((i * 7) % 3) * 0.6;
  const duration = [17, 12, 8.5][layer] + ((i * 5) % 4);
  const opacity = [0.6, 0.8, 0.95][layer];

  return {
    id: i,
    layer,
    left: (i * 37 + 11) % 100,
    size,
    duration,
    delay: -((i * 1.73) % duration),
    dx: (i % 2 === 0 ? 1 : -1) * (14 + ((i * 11) % 34)),
    opacity,
  };
});

const LIGHT_SWAGS = 9;
const BULB_POSITIONS = [0.2, 0.5, 0.8];
const BULB_COLORS = ['#E5303B', '#F6C445', '#2FA866', '#3E8EDE'];
const WIRE_Y = 3;
const WIRE_CTRL = 12;

const LIGHT_BULBS = [];

for (let s = 0; s < LIGHT_SWAGS; s++) {
  BULB_POSITIONS.forEach((u, k) => {
    const idx = LIGHT_BULBS.length;

    LIGHT_BULBS.push({
      id: idx,
      left: ((s + u) / LIGHT_SWAGS) * 100,
      top: WIRE_Y + 2 * WIRE_CTRL * u * (1 - u),
      color: BULB_COLORS[idx % BULB_COLORS.length],
      delay: (idx % 4) * 0.4,
      alt: k === 1,
    });
  });
}

const LIGHT_WIRE_PATH = (() => {
  const w = 1000 / LIGHT_SWAGS;
  let d = `M0 ${WIRE_Y}`;

  for (let s = 0; s < LIGHT_SWAGS; s++) {
    const x0 = s * w;
    d += ` Q ${x0 + w / 2} ${WIRE_Y + WIRE_CTRL} ${x0 + w} ${WIRE_Y}`;
  }

  return d;
})();


// =====================================================
// DECORATION COMPONENTS
// =====================================================

function Snowfall() {
  return (
    <div aria-hidden="true" className="ltf-hero-snow">
      {SNOWFLAKES.map((f) => (
        <span
          key={f.id}
          className={`hero-flake hero-flake--${f.layer}`}
          style={{
            left: `${f.left}%`,
            width: `${f.size}px`,
            height: `${f.size}px`,
            animationDuration: `${f.duration}s`,
            animationDelay: `${f.delay}s`,
            '--dx': `${f.dx}px`,
            '--o': f.opacity,
          }}
        />
      ))}
    </div>
  );
}

function ChristmasLights() {
  return (
    <div aria-hidden="true" className="ltf-hero-lights">
      <svg
        viewBox="0 0 1000 30"
        preserveAspectRatio="none"
        className="ltf-hero-lights-svg"
        fill="none"
      >
        <path
          d={LIGHT_WIRE_PATH}
          stroke="#33402D"
          strokeWidth="1.4"
          strokeLinecap="round"
          opacity="0.85"
          vectorEffect="non-scaling-stroke"
        />
      </svg>

      {LIGHT_BULBS.map((b) => (
        <span
          key={b.id}
          className={`hero-bulb ${b.alt ? 'hero-bulb--alt' : ''}`}
          style={{
            left: `${b.left}%`,
            top: `${b.top}px`,
            '--bulb': b.color,
            animationDelay: `${b.delay}s`,
          }}
        />
      ))}
    </div>
  );
}

function Reindeer({ x, y, scale = 1, phase = 0 }) {
  const legStyle = (d) => ({
    animationDelay: `${phase + d}s`,
  });

  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <g
        className="hero-deer-bob"
        style={{ animationDelay: `${phase}s` }}
      >
        <g className="hero-leg" style={legStyle(-0.25)}>
          <path
            d="M-16 8 L-12 24 L-20 36"
            stroke="#6B4528"
            strokeWidth="5"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
        </g>

        <g className="hero-leg" style={legStyle(0)}>
          <path
            d="M-8 8 L-4 24 L-12 36"
            stroke="#7A5232"
            strokeWidth="5"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
        </g>

        <ellipse cx="-27" cy="-4" rx="4" ry="3" fill="#F2E6D3" />

        <ellipse cx="0" cy="0" rx="27" ry="13" fill="#8B5A3C" />
        <ellipse cx="2" cy="6" rx="20" ry="6" fill="#E9D6BC" opacity="0.85" />

        <path d="M16 -6 L32 -28 L43 -22 L28 2 Z" fill="#8B5A3C" />
        <ellipse cx="44" cy="-26" rx="10" ry="6.5" fill="#8B5A3C" transform="rotate(18 44 -26)" />
        <ellipse cx="51" cy="-22" rx="5" ry="4" fill="#E9D6BC" transform="rotate(18 51 -22)" />

        <circle cx="55" cy="-22" r="3.2" fill="#E53935" />
        <circle cx="55" cy="-22" r="6" fill="#E53935" opacity="0.18" />
        <circle cx="45" cy="-29" r="1.5" fill="#222" />
        <ellipse cx="37" cy="-34" rx="3" ry="5" fill="#6B4528" transform="rotate(-25 37 -34)" />

        <path
          d="M41 -32 L38 -46 M38.5 -40 L31 -44 M38 -46 L43 -54 M38 -46 L33 -52"
          stroke="#5D3F26"
          strokeWidth="2.2"
          strokeLinecap="round"
          fill="none"
        />

        <path d="M18 -6 L26 6" stroke="#C62832" strokeWidth="3" strokeLinecap="round" />
        <circle cx="26" cy="7" r="2.4" fill="#E4B94C" />

        <g className="hero-leg" style={legStyle(-0.12)}>
          <path
            d="M18 8 L24 24 L34 34"
            stroke="#6B4528"
            strokeWidth="5"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
        </g>

        <g className="hero-leg" style={legStyle(-0.37)}>
          <path
            d="M10 8 L16 24 L26 36"
            stroke="#7A5232"
            strokeWidth="5"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
        </g>
      </g>
    </g>
  );
}

function SantaSleigh() {
  return (
    <div aria-hidden="true" className="hero-sleigh ltf-no-pointer">
      <svg viewBox="0 0 400 160" className="hero-sleigh-bob ltf-hero-sleigh-svg">
        <ellipse cx="92" cy="152" rx="96" ry="4" fill="rgba(60,50,40,0.16)" />
        <ellipse cx="290" cy="152" rx="84" ry="3.5" fill="rgba(60,50,40,0.12)" />

        <path d="M184 100 Q215 108 238 108" stroke="#6B4A2B" strokeWidth="1.6" fill="none" />
        <path d="M284 108 L318 108" stroke="#6B4A2B" strokeWidth="1.6" fill="none" />

        <Reindeer x={330} y={110} scale={0.92} phase={-0.18} />
        <Reindeer x={252} y={112} scale={1} phase={0} />

        <path
          d="M14 148 H150 C166 148 172 138 166 128"
          stroke="#B8862F"
          strokeWidth="4.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />

        <path d="M44 148 V126 M112 148 V126" stroke="#B8862F" strokeWidth="3.5" strokeLinecap="round" />

        <path d="M32 84 C24 50 50 34 68 44 C88 34 102 56 94 84 Z" fill="#8B5A2B" />
        <path d="M50 46 C58 40 70 40 78 46" stroke="#5E3B1C" strokeWidth="3" fill="none" strokeLinecap="round" />

        <rect x="42" y="32" width="14" height="14" rx="2" fill="#2F8F5B" />
        <path d="M49 32 V46 M42 39 H56" stroke="#F6C445" strokeWidth="2" />

        <rect x="62" y="26" width="13" height="15" rx="2" fill="#3E7ED9" />
        <path d="M68.5 26 V41 M62 33 H75" stroke="#FFFFFF" strokeWidth="2" />

        <path d="M108 86 C108 58 120 48 134 48 C148 48 158 58 158 86 Z" fill="#D32F3C" />
        <path d="M132 50 V86" stroke="#FFFFFF" strokeWidth="5" />

        <rect x="108" y="68" width="50" height="6" fill="#262626" />
        <rect x="127" y="66" width="12" height="10" rx="2" fill="#E4B94C" />

        <path d="M150 62 L173 70" stroke="#D32F3C" strokeWidth="9" strokeLinecap="round" />
        <circle cx="175" cy="71" r="5.5" fill="#FFFFFF" />
        <path d="M177 72 Q212 80 240 104" stroke="#6B4A2B" strokeWidth="1.6" fill="none" />

        <g className="hero-santa-wave">
          <path d="M118 62 L104 46" stroke="#D32F3C" strokeWidth="9" strokeLinecap="round" />
          <circle cx="102" cy="43" r="5.5" fill="#FFFFFF" />
        </g>

        <circle cx="134" cy="37" r="12" fill="#F3C9A5" />
        <circle cx="127" cy="42" r="3.2" fill="#F29A9A" opacity="0.55" />
        <circle cx="141" cy="42" r="3.2" fill="#F29A9A" opacity="0.55" />
        <circle cx="129.5" cy="34.5" r="1.5" fill="#2B2B2B" />
        <circle cx="138.5" cy="34.5" r="1.5" fill="#2B2B2B" />
        <circle cx="134" cy="39" r="2.4" fill="#E8A08A" />

        <path d="M122 38 C122 62 128 66 134 66 C140 66 146 62 146 38 C142 47 138 48 134 48 C130 48 126 47 122 38 Z" fill="#FFFFFF" />
        <ellipse cx="129" cy="46" rx="6" ry="3.2" fill="#FFFFFF" />
        <ellipse cx="139" cy="46" rx="6" ry="3.2" fill="#FFFFFF" />

        <path d="M121 30 C121 15 131 6 143 9 C153 12 152 22 150 30 Z" fill="#D32F3C" />
        <rect x="119" y="26" width="32" height="8" rx="4" fill="#FFFFFF" />
        <circle cx="143" cy="8" r="5" fill="#FFFFFF" />

        <path d="M24 82 H170 C168 112 150 130 120 130 H52 C36 130 24 112 24 82 Z" fill="#B71C2A" />
        <path d="M24 84 H170" stroke="#E4B94C" strokeWidth="4.5" strokeLinecap="round" />
        <path d="M38 112 C60 120 112 120 150 110" stroke="#E4B94C" strokeWidth="2.4" fill="none" strokeLinecap="round" opacity="0.9" />
        <path d="M24 82 C10 80 8 64 18 58" stroke="#E4B94C" strokeWidth="4.5" strokeLinecap="round" fill="none" />
        <path d="M170 82 C183 80 187 68 179 62" stroke="#E4B94C" strokeWidth="4.5" strokeLinecap="round" fill="none" />
      </svg>
    </div>
  );
}


// =====================================================
// LIVE BIGCOMMERCE FOOTERS
// =====================================================

function useLiveFooters(slides) {
  const [footers, setFooters] = useState({});

  const paths = [
    ...new Set(slides.map((s) => s.liveFooter).filter(Boolean)),
  ].join('|');

  useEffect(() => {
    if (!paths) return undefined;

    let cancelled = false;

    paths.split('|').forEach((path) => {
      getCategoryProducts(path)
        .then((r) => {
          if (cancelled || !r.available || !r.products.length) return;

          const line = r.products
            .slice(0, 4)
            .map((p) => `${p.name} (${shortPrice(p.price)})`)
            .join(' · ');

          setFooters((f) => ({
            ...f,
            [path]: line,
          }));
        })
        .catch(() => {});
    });

    return () => {
      cancelled = true;
    };
  }, [paths]);

  return footers;
}


// New Year fireworks areas (fractions of the slide). Bursts near the heading are smaller and
// softer so the copy stays readable; the floral composition (centre-right) is left clear.
const NEW_YEAR_HERO_ZONES = [
  { x0: 0.26, x1: 0.4, y0: 0.04, y1: 0.1, alpha: 0.6, scale: 0.72 }, // upper-left (right of the eyebrow, above the heading)
  { x0: 0.4, x1: 0.55, y0: 0.08, y1: 0.22, alpha: 0.9, scale: 0.95 }, // upper-middle
  { x0: 0.6, x1: 0.8, y0: 0.05, y1: 0.15, scale: 1.2 }, // upper-right
  { x0: 0.84, x1: 0.96, y0: 0.1, y1: 0.32, scale: 1.25 }, // right background
];
// Mobile: the copy spans the whole slide, so bursts stay small and soft in the corners / right edge.
const NEW_YEAR_HERO_MOBILE_ZONES = [
  { x0: 0.05, x1: 0.16, y0: 0.03, y1: 0.07, alpha: 0.45, scale: 0.5 },
  { x0: 0.74, x1: 0.94, y0: 0.03, y1: 0.09, alpha: 0.6, scale: 0.6 },
  { x0: 0.88, x1: 0.96, y0: 0.55, y1: 0.72, alpha: 0.45, scale: 0.5 },
]

// =====================================================
// HERO CAROUSEL
// =====================================================

export function HeroCarousel() {
  const { effects, isChristmasTheme, isNewYearTheme } = useHomeTheme();

  const slides = isChristmasTheme
    ? (SEASONAL_HERO_SLIDES || [])
    : isNewYearTheme
      ? (NEW_YEAR_HERO_SLIDES || [])
    : (ORIGINAL_HERO_SLIDES || []).filter(
        (slide) => slide.id !== 'christmas'
      );

  const liveFooters = useLiveFooters(slides);
  const count = slides.length;

  const [activeIndex, setActiveIndex] = useState(1);
  const [paused, setPaused] = useState(false);
  const [transitionEnabled, setTransitionEnabled] = useState(true);
  const [stageWidth, setStageWidth] = useState(1440);

  const stageRef = useRef(null);
  // New Year: the active slide's fireworks canvas exposes burstAt() for balloon / 2027 "pops"
  const fireworksApi = useRef(null);
  const touchStartX = useRef(null);
  const animatingRef = useRef(false);
  const pendingMoves = useRef([]);
  const processQueueRef = useRef(null);

  // RESPONSIVE WIDTH

  useEffect(() => {
    const updateWidth = () => {
      if (stageRef.current) {
        setStageWidth(stageRef.current.clientWidth);
      }
    };

    updateWidth();

    window.addEventListener('resize', updateWidth);

    return () => {
      window.removeEventListener('resize', updateWidth);
    };
  }, []);

  const sideInset = stageWidth < 640 ? 18 : 45;
  const slideGap = stageWidth < 640 ? 10 : 18;

  const slideWidth = Math.max(
    260,
    stageWidth - sideInset * 2
  );

  const slideStep = slideWidth + slideGap;

  // EXTENDED SLIDES

  const extendedSlides =
    count > 1
      ? [
          count - 1,
          ...Array.from({ length: count }, (_, i) => i),
          0,
        ]
      : Array.from({ length: count }, (_, i) => i);

  const trackIndex = count > 1 ? activeIndex : 0;

  const activeRealIndex =
    count > 1
      ? (activeIndex - 1 + count) % count
      : 0;

  // QUEUE PROCESSOR

  const processNextMove = useCallback(() => {
    if (count <= 1) return;
    if (animatingRef.current) return;
    if (pendingMoves.current.length === 0) return;

    const direction = pendingMoves.current.shift();

    animatingRef.current = true;
    setTransitionEnabled(true);
    setActiveIndex((prev) => prev + direction);
  }, [count]);

  processQueueRef.current = processNextMove;

  const enqueueMove = useCallback(
    (direction) => {
      if (count <= 1) return;

      pendingMoves.current.push(direction);
      processQueueRef.current?.();
    },
    [count]
  );

  const goNext = useCallback(() => {
    enqueueMove(1);
  }, [enqueueMove]);

  const goPrev = useCallback(() => {
    enqueueMove(-1);
  }, [enqueueMove]);

  // DOT NAVIGATION

  const goToSlide = useCallback(
    (targetIndex) => {
      if (count <= 1) return;

      pendingMoves.current = [];

      const currentIndex =
        (activeIndex - 1 + count) % count;

      const forward =
        (targetIndex - currentIndex + count) % count;

      const backward = forward - count;

      const distance =
        Math.abs(forward) <= Math.abs(backward)
          ? forward
          : backward;

      if (distance === 0) return;

      const direction = distance > 0 ? 1 : -1;

      for (let i = 0; i < Math.abs(distance); i++) {
        pendingMoves.current.push(direction);
      }

      processQueueRef.current?.();
    },
    [count, activeIndex]
  );

  // TRANSITION COMPLETE

  const handleTransitionEnd = (event) => {
    if (event.target !== event.currentTarget) return;
    if (event.propertyName !== 'transform') return;
    if (count <= 1) return;

    if (activeIndex === 0 || activeIndex === count + 1) {
      const resetIndex = activeIndex === 0 ? count : 1;

      setTransitionEnabled(false);
      setActiveIndex(resetIndex);

      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setTransitionEnabled(true);
          animatingRef.current = false;
          processQueueRef.current?.();
        });
      });

      return;
    }

    animatingRef.current = false;
    processQueueRef.current?.();
  };

  // AUTOPLAY

  useEffect(() => {
    if (paused || count <= 1) return undefined;

    const timer = window.setTimeout(() => {
      goNext();
    }, AUTOPLAY_INTERVAL);

    return () => {
      window.clearTimeout(timer);
    };
  }, [paused, count, goNext, activeIndex]);

  // TOUCH SWIPE

  const handleTouchStart = (event) => {
    touchStartX.current = event.touches[0].clientX;
  };

  const handleTouchEnd = (event) => {
    if (touchStartX.current === null) return;

    const delta =
      touchStartX.current - event.changedTouches[0].clientX;

    if (Math.abs(delta) > 45) {
      if (delta > 0) {
        goNext();
      } else {
        goPrev();
      }
    }

    touchStartX.current = null;
  };

  if (!count) return null;

  // RENDER

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Featured floral collections"
      className="ltf ltf-hero"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      <style>{`
        /* ================= SNOW ================= */

        @keyframes heroSnowFall {
          0% {
            transform: translate3d(0, 0, 0);
            opacity: 0;
          }

          8% {
            opacity: var(--o);
          }

          50% {
            transform: translate3d(calc(var(--dx) * -0.5), 215px, 0);
          }

          92% {
            opacity: var(--o);
          }

          100% {
            transform: translate3d(var(--dx), 440px, 0);
            opacity: 0;
          }
        }

        .hero-flake {
          position: absolute;
          top: -14px;
          border-radius: 9999px;
          background: radial-gradient(
            circle at 50% 50%,
            #ffffff 0%,
            rgba(255,255,255,0.96) 42%,
            rgba(255,255,255,0) 100%
          );
          filter: drop-shadow(0 0 1.5px rgba(90, 115, 145, 0.6));
          animation-name: heroSnowFall;
          animation-timing-function: linear;
          animation-iteration-count: infinite;
          will-change: transform, opacity;
          pointer-events: none;
        }

        .hero-flake--2 {
          filter: blur(0.7px) drop-shadow(0 0 2px rgba(90, 115, 145, 0.55));
        }

        /* ================= LIGHTS ================= */

        @keyframes heroBulbTwinkle {
          0%, 100% {
            opacity: 0.72;
            filter: brightness(0.95);
          }

          50% {
            opacity: 1;
            filter: brightness(1.2);
          }
        }

        .hero-bulb {
          position: absolute;
          width: 7px;
          height: 11px;
          margin-left: -3.5px;
          border-radius: 50% 50% 55% 55% / 35% 35% 65% 65%;
          background: var(--bulb);
          box-shadow: 0 0 5px 1px var(--bulb);
          animation: heroBulbTwinkle 2.2s ease-in-out infinite;
        }

        .hero-bulb::before {
          content: '';
          position: absolute;
          top: -3px;
          left: 50%;
          width: 4px;
          height: 4px;
          transform: translateX(-50%);
          background: #33402D;
          border-radius: 1px;
        }

        .hero-bulb::after {
          content: '';
          position: absolute;
          top: 3px;
          left: 1.5px;
          width: 1.6px;
          height: 3.5px;
          border-radius: 9999px;
          background: rgba(255,255,255,0.8);
        }

        @media (max-width: 639px) {
          .hero-bulb--alt {
            display: none;
          }
        }

        /* ================= SANTA SLEIGH ================= */

        .hero-sleigh {
          --sw: 230px;
          position: absolute;
          bottom: 5px;
          left: calc(var(--sw) * -1);
          width: var(--sw);
          z-index: 20;
          will-change: left;
          animation: heroSleighRide 22s linear infinite;
        }

        @media (min-width: 640px) {
          .hero-sleigh {
            --sw: 310px;
            bottom: 6px;
          }
        }

        @media (min-width: 1024px) {
          .hero-sleigh {
            --sw: 380px;
            bottom: 8px;
          }
        }

        @keyframes heroSleighRide {
          0% {
            left: calc(var(--sw) * -1);
          }

          88% {
            left: 100%;
          }

          100% {
            left: 100%;
          }
        }

        @keyframes heroSleighBob {
          0%, 100% {
            transform: translateY(0);
          }

          50% {
            transform: translateY(-2.5px);
          }
        }

        .hero-sleigh-bob {
          animation: heroSleighBob 0.5s ease-in-out infinite;
        }

        @keyframes heroDeerBob {
          0%, 100% {
            transform: translateY(0);
          }

          50% {
            transform: translateY(-4px);
          }
        }

        .hero-deer-bob {
          animation: heroDeerBob 0.5s ease-in-out infinite;
        }

        @keyframes heroLegSwing {
          0%, 100% {
            transform: rotate(-20deg);
          }

          50% {
            transform: rotate(20deg);
          }
        }

        .hero-leg {
          transform-box: fill-box;
          transform-origin: 50% 0%;
          animation: heroLegSwing 0.5s ease-in-out infinite;
        }

        @keyframes heroSantaWave {
          0%, 100% {
            transform: rotate(0deg);
          }

          50% {
            transform: rotate(-18deg);
          }
        }

        .hero-santa-wave {
          transform-box: fill-box;
          transform-origin: 80% 90%;
          animation: heroSantaWave 0.9s ease-in-out infinite;
        }

        /* =========================================
           NEW YEAR — CHAMPAGNE GOLD & OLIVE
        ========================================= */

        .ltf-hero-slide--new-year .ltf-hero-eyebrow {
          color: #9a762c;
          letter-spacing: 0.16em;
        }

        .ltf-hero-slide--new-year .ltf-hero-h1 {
          color: #55551f;
        }

        .ltf-hero-slide--new-year .ltf-hero-desc {
          color: #565044;
        }

        .ltf-hero-slide--new-year .ltf-hero-cta {
          background: linear-gradient(135deg, #b58a35, #80601e);
          color: #fffdf5;
          box-shadow: 0 10px 28px rgba(151, 111, 37, 0.23);
        }

        .ltf-hero-slide--new-year .ltf-hero-note {
          color: #8a6c2d;
        }

        /* =========================================
           VALENTINE'S — BLUSH & BURGUNDY
        ========================================= */

        .ltf-hero-slide--valentines .ltf-hero-eyebrow {
          color: #ad435e;
          letter-spacing: 0.15em;
        }

        .ltf-hero-slide--valentines .ltf-hero-h1 {
          color: #76243e;
        }

        .ltf-hero-slide--valentines .ltf-hero-desc {
          color: #674c50;
        }

        .ltf-hero-slide--valentines .ltf-hero-cta {
          background: linear-gradient(135deg, #a83250, #76243e);
          color: #fff;
          box-shadow: 0 10px 28px rgba(150, 44, 76, 0.22);
        }

        .ltf-hero-slide--valentines .ltf-hero-note {
          color: #a34c64;
        }

        /* =========================================
           JUST BECAUSE — WARM CREAM & DUSTY ROSE
        ========================================= */

        .ltf-hero-slide--just-because .ltf-hero-eyebrow {
          color: #a66c58;
          letter-spacing: 0.15em;
        }

        .ltf-hero-slide--just-because .ltf-hero-h1 {
          color: #703c35;
        }

        .ltf-hero-slide--just-because .ltf-hero-desc {
          color: #66504a;
        }

        .ltf-hero-slide--just-because .ltf-hero-cta {
          background: linear-gradient(135deg, #b87968, #86483f);
          color: #fffaf5;
          box-shadow: 0 10px 28px rgba(139, 76, 62, 0.2);
        }

        .ltf-hero-slide--just-because .ltf-hero-note {
          color: #a16a58;
        }

        .ltf-hero-slide--new-year .ltf-hero-cta,
        .ltf-hero-slide--valentines .ltf-hero-cta,
        .ltf-hero-slide--just-because .ltf-hero-cta {
          transition: transform 250ms ease, box-shadow 250ms ease;
        }

        .ltf-hero-slide--new-year .ltf-hero-cta:hover,
        .ltf-hero-slide--valentines .ltf-hero-cta:hover,
        .ltf-hero-slide--just-because .ltf-hero-cta:hover {
          transform: translateY(-3px);
        }

        @media (prefers-reduced-motion: reduce) {
          .hero-flake,
          .hero-bulb,
          .hero-sleigh,
          .hero-sleigh-bob,
          .hero-deer-bob,
          .hero-leg,
          .hero-santa-wave {
            animation: none !important;
          }

          .hero-flake,
          .hero-sleigh {
            display: none;
          }

          .ltf-hero-slide--new-year .ltf-hero-cta,
          .ltf-hero-slide--valentines .ltf-hero-cta,
          .ltf-hero-slide--just-because .ltf-hero-cta {
            transition: none;
          }
        }
      `}</style>

      {/* CAROUSEL STAGE */}

      <div ref={stageRef} className="ltf-hero-stage">
        <div
          className="ltf-hero-track"
          onTransitionEnd={handleTransitionEnd}
          style={{
            gap: `${slideGap}px`,
            transform: `translate3d(${
              sideInset - trackIndex * slideStep
            }px, 0, 0)`,
            transition: transitionEnabled
              ? `transform ${TRANSITION_DURATION}ms ${SLIDE_EASING}`
              : 'none',
            willChange: 'transform',
          }}
        >
          {extendedSlides.map((originalIndex, position) => {
            const slide = slides[originalIndex];

            const isActive =
              count > 1
                ? position === activeIndex
                : position === 0;

            const isClone =
              count > 1 &&
              (position === 0 || position === count + 1);

            // IMAGE SELECTION

            const slideImage = isChristmasTheme
              ? (HERO_IMAGES[slide.image] || HERO_IMAGES.heroChristmasFlorals)
              : (
                  HERO_IMAGES[slide.image] ||
                  HERO_IMAGES[DEFAULT_HERO_IMAGES[slide.id]] ||
                  HERO_IMAGES.heroAtelierEditorial
                );

            const isNewYearSlide = slide.id.startsWith('new-year');
            const isValentinesSlide = slide.id === 'valentines';
            const isJustBecauseSlide = slide.id === 'just-because';
            // New Year: every slide celebrates, the love slides included
            const isCelebrating = effects.fireworks && (isNewYearSlide || slide.fireworks);

            const slideThemeClass = isNewYearSlide
              ? `ltf-hero-slide--new-year${slide.scene ? ' is-live' : ''}`
              : isValentinesSlide
                ? 'ltf-hero-slide--valentines'
                : isJustBecauseSlide
                  ? 'ltf-hero-slide--just-because'
                  : '';

            const footerNote =
              (slide.liveFooter && liveFooters[slide.liveFooter]) ||
              slide.footerNote;

            const fadeBackground = isNewYearSlide
              ? 'linear-gradient(90deg, rgba(250,246,232,0.98) 0%, rgba(250,246,232,0.94) 28%, rgba(250,246,232,0.72) 43%, rgba(250,246,232,0.18) 59%, transparent 68%)'
              : isValentinesSlide
                ? 'linear-gradient(90deg, rgba(255,239,242,0.98) 0%, rgba(255,239,242,0.94) 28%, rgba(255,239,242,0.72) 43%, rgba(255,239,242,0.18) 59%, transparent 68%)'
                : isJustBecauseSlide
                  ? 'linear-gradient(90deg, rgba(250,238,232,0.98) 0%, rgba(250,238,232,0.94) 28%, rgba(250,238,232,0.72) 43%, rgba(250,238,232,0.18) 59%, transparent 68%)'
                  : 'linear-gradient(90deg, rgba(248,245,237,0.97) 0%, rgba(248,245,237,0.93) 22%, rgba(248,245,237,0.74) 33%, rgba(248,245,237,0.36) 43%, rgba(248,245,237,0.08) 53%, transparent 61%)';

            return (
              <article
                key={`${originalIndex}-${position}`}
                aria-hidden={!isActive}
                className={`ltf-hero-slide ${slideThemeClass}${isCelebrating ? ' is-celebrating' : ''}`}
                style={{
                  flex: `0 0 ${slideWidth}px`,
                }}
              >
                <picture>
                  {slideImage.webp && (
                    <source
                      srcSet={slideImage.webp}
                      type="image/webp"
                    />
                  )}

                  <img
                    src={slideImage.src}
                    alt={slide.heading || 'Featured flowers'}
                    loading={isActive ? 'eager' : 'lazy'}
                    fetchPriority={isActive ? 'high' : 'auto'}
                    decoding="async"
                    draggable="false"
                    className="ltf-hero-img"
                  />
                </picture>

                {/* SLIDE-SPECIFIC BACKGROUND FADE */}

                <div
                  className="ltf-hero-fade"
                  style={{
                    background: fadeBackground,
                  }}
                />

                {/* MOBILE TEXT CONTRAST */}

                <div
                  className="ltf-hero-fade ltf-hero-fade--mobile"
                  style={{
                    background: isNewYearSlide
                      ? 'linear-gradient(90deg, rgba(250,246,232,0.98), rgba(250,246,232,0.82))'
                      : isValentinesSlide
                        ? 'linear-gradient(90deg, rgba(255,239,242,0.98), rgba(255,239,242,0.82))'
                        : isJustBecauseSlide
                          ? 'linear-gradient(90deg, rgba(250,238,232,0.98), rgba(250,238,232,0.82))'
                          : 'linear-gradient(90deg, rgba(248,245,237,0.97), rgba(248,245,237,0.58))',
                  }}
                />

                {/* ALL SLIDES KEEP SNOW AND LIGHTS */}

                {effects.snowfall && <Snowfall />}

                {effects.christmasLights && <ChristmasLights />}

                {/* NEW YEAR: a live 3D scene, on the slides that have one */}

                {slide.scene && !isClone && (
                  <Suspense fallback={null}>
                    <HeroScene name={slide.scene} active={isActive} />
                  </Suspense>
                )}

                {/* NEW YEAR: live fireworks behind the slide content (canvas z 3 < content z 5),
                    spread across upper-left, upper-middle, upper-right and the right background.
                    Only the visible slide runs a canvas. */}

                {isCelebrating && isActive && !isClone && (
                  <Fireworks
                    className="nyh-fireworks"
                    palette={slide.fireworks ? 'romance' : 'celebration'}
                    blend="dual"
                    density={slide.fireworks ? 1.35 : 1.15}
                    glitter={40}
                    startDelay={150}
                    scale={slide.fireworks ? 2 : 1.7}
                    rise={0.28}
                    zones={NEW_YEAR_HERO_ZONES}
                    mobileZones={NEW_YEAR_HERO_MOBILE_ZONES}
                    api={fireworksApi}
                  />
                )}

                {/* NEW YEAR: interactive balloons + flying year numerals (active New Year slide only) */}

                {isCelebrating && isActive && !isClone && (
                  <CelebrationLayer fireworksApi={fireworksApi} />
                )}

                {/* SLIDE CONTENT */}

                <div className="ltf-hero-content">
                  <div className="ltf-hero-content-inner">
                    <div className="ltf-hero-copy">
                      {slide.eyebrow && (
                        <span className="ltf-hero-eyebrow">
                          <Sparkles size={14} />
                          {slide.eyebrow}
                        </span>
                      )}

                      {/* h2: the home page has one h1 (HomePage.jsx); this renders identically (.ltf resets h1/h2 alike). */}
                      <h2 className="ltf-hero-h1">
                        {slide.heading}
                      </h2>

                      <p className="ltf-hero-desc">
                        {slide.description}
                      </p>

                      {slide.cta && slide.to && (
                        <div className="ltf-hero-cta-wrap">
                          <Link
                            to={slide.to}
                            tabIndex={isActive && !isClone ? 0 : -1}
                            className="ltf-hero-cta"
                          >
                            <span>{slide.cta}</span>
                            <ChevronRight size={16} />
                          </Link>
                        </div>
                      )}

                      {footerNote && (
                        <p className="ltf-hero-note">
                          {footerNote}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        {/* SANTA SLEIGH — ALL SLIDES */}

        {effects.santaSleigh && count > 0 && <SantaSleigh />}

        {count > 1 && (
          <button
            type="button"
            onClick={goPrev}
            aria-label="Previous slide"
            className="ltf-hero-arrow is-prev"
          >
            <ChevronLeft className="ltf-hero-arrow-icon" />
          </button>
        )}

        {count > 1 && (
          <button
            type="button"
            onClick={goNext}
            aria-label="Next slide"
            className="ltf-hero-arrow is-next"
          >
            <ChevronRight className="ltf-hero-arrow-icon" />
          </button>
        )}
      </div>

      {/* NEW YEAR: a few balloons joining from outside the slide (hero-clipped; New Year slides only) */}

      {effects.fireworks && (
        <OutsideBalloons active={Boolean(slides[activeRealIndex]?.id.startsWith('new-year') || slides[activeRealIndex]?.fireworks)} />
      )}

      {/* SLIDE INDICATORS */}

      <div
        className="ltf-hero-dots"
        role="tablist"
        aria-label="Hero slides"
      >
        {slides.map((slide, index) => {
          const isActive = activeRealIndex === index;

          return (
            <button
              key={slide.id ?? index}
              type="button"
              role="tab"
              aria-selected={isActive}
              aria-label={`Go to slide ${index + 1}: ${slide.heading}`}
              onClick={() => goToSlide(index)}
              className={`ltf-hero-dot${isActive ? ' is-active' : ''}`}
            />
          );
        })}
      </div>
    </section>
  );
}
