import { useRef } from 'react';
import { usePausedOffscreen } from './usePausedOffscreen.js';

// =====================================================
// MEMORIAL WATER — Sympathy hero (`heroWater` in occasionConfig).
//
// Dusk over still water. Candle-lit flowers open and float along the foot of the hero, and small
// lights rise from them. Decorative: aria-hidden, never takes clicks, sits behind the copy and the
// photograph. CSS motion only (occasion-decor.css); still with reduced motion.
// =====================================================

// Petal colours from the candle-lit base to the tip.
const TONES = {
  rose: ['#fff1d6', '#f7a8bd', '#d4587f'],
  coral: ['#fff0cf', '#fbb394', '#e0694f'],
  lavender: ['#fdf0e2', '#cdb0ea', '#8d68bd'],
  marigold: ['#fff6d0', '#ffcf6b', '#ea9427'],
  ivory: ['#fff3cf', '#fffaf0', '#ecd5c8'],
};

// left %, distance from the hero's foot (px when the water is 178px deep; scales with it), width (px).
// Further back = higher and smaller.
const FLOWERS = [
  { tone: 'lavender', left: 30, bottom: 118, size: 48 },
  { tone: 'ivory', left: 12, bottom: 104, size: 58 },
  { tone: 'marigold', left: 92, bottom: 106, size: 62 },
  { tone: 'coral', left: 44, bottom: 78, size: 82 },
  { tone: 'lavender', left: 80, bottom: 14, size: 100 },
  { tone: 'marigold', left: 20, bottom: 36, size: 112 },
  { tone: 'rose', left: 3, bottom: 18, size: 128 },
  { tone: 'rose', left: 36, bottom: 12, size: 124 },
  { tone: 'coral', left: 91, bottom: 10, size: 124 },
];

// The three that rest at the foot of the arch, in front of the photograph (offsets from its corner).
const ARCH_FLOWERS = [
  { tone: 'ivory', left: 66, bottom: -34, size: 112 },
  { tone: 'lavender', left: -9, bottom: -38, size: 120 },
  { tone: 'rose', left: 24, bottom: -74, size: 176 },
];

const petal = (length, width) =>
  `M0 0C${-width} ${-length * 0.3} ${-width * 0.85} ${-length * 0.72} 0 ${-length}C${width * 0.85} ${-length * 0.72} ${width} ${-length * 0.3} 0 0Z`;
const BACK = { d: petal(47, 13), angles: [-58, 58, -35, 35, -12, 12] };
const MIDDLE = { d: petal(43, 13), angles: [-76, 76, -48, 48, -23, 23] };
const FRONT = { d: petal(29, 12), angles: [-66, 66, -34, 34, 0] };

const LIGHTS = Array.from({ length: 14 }, (_, i) => ({
  left: `${40 + ((i * 23) % 58)}%`,
  '--size': `${4 + ((i * 5) % 6)}px`,
  '--rise': `${12 + ((i * 7) % 9)}s`,
  '--delay': `${-((i * 5.3) % 20).toFixed(1)}s`,
  '--drift': `${(i % 2 ? 1 : -1) * (14 + ((i * 11) % 34))}px`,
}));

const GLINTS = Array.from({ length: 12 }, (_, i) => ({
  left: `${(i * 29 + 3) % 94}%`,
  bottom: `${12 + ((i * 37) % 118)}px`,
  width: `${50 + ((i * 31) % 90)}px`,
  '--delay': `${-((i * 1.7) % 7).toFixed(1)}s`,
}));

function Ring({ ring, tone }) {
  return ring.angles.map((a) => (
    <path key={a} d={ring.d} fill={`url(#ocx-water-${tone})`} className="ocx-water-petal" style={{ '--a': `${a}deg` }} />
  ));
}

function FloatingFlower({ flower, index }) {
  const { tone, left, bottom, size } = flower;
  // never cut off at the right edge on a narrow screen
  const style = { left: `min(${left}%, calc(100% - ${Math.round(size * 0.9)}px))`, bottom: bottom > 0 ? `calc(var(--water) * ${(bottom / 178).toFixed(2)})` : bottom, width: size, '--at': `${0.3 + index * 0.28}s`, '--bob': `${6 + (index % 4)}s` };
  return (
    <div className="ocx-water-flower" style={style}>
      <span className="ocx-water-halo" />
      <svg viewBox="-60 -56 120 88">
        <g className="ocx-water-mirror" transform="translate(0 5) scale(1 -0.55)">
          <Ring ring={MIDDLE} tone={tone} />
        </g>
        <ellipse cx="0" cy="3" rx="46" ry="7" className="ocx-water-pad" />
        <Ring ring={BACK} tone={tone} />
        <Ring ring={MIDDLE} tone={tone} />
        <g className="ocx-water-flame">
          <path d="M0-20C-7-26-5-34 0-45C5-34 7-26 0-20Z" fill="#ffc14d" />
          <path d="M0-21C-3.6-25-2.6-30 0-36C2.6-30 3.6-25 0-21Z" fill="#fffbe6" />
        </g>
        <Ring ring={FRONT} tone={tone} />
      </svg>
    </div>
  );
}

export function HeroMemorialWater() {
  const ref = useRef(null);
  const paused = usePausedOffscreen(ref);
  return (
    <div ref={ref} className={`ocx-water${paused ? ' is-paused' : ''}`} aria-hidden="true">
      <svg className="ocx-water-defs" width="0" height="0">
        <defs>
          {Object.entries(TONES).map(([tone, [base, middle, tip]]) => (
            <linearGradient key={tone} id={`ocx-water-${tone}`} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="-46">
              <stop offset="0.1" stopColor={base} />
              <stop offset="0.5" stopColor={middle} />
              <stop offset="1" stopColor={tip} />
            </linearGradient>
          ))}
        </defs>
      </svg>
      <svg className="ocx-water-hills" viewBox="0 0 1440 120" preserveAspectRatio="none">
        <path d="M0 78C180 62 320 70 500 58C680 44 780 18 940 14C1120 10 1260 44 1440 26V120H0Z" fill="#5d8573" fillOpacity="0.55" />
        <path d="M0 98C200 84 360 100 560 92C760 84 880 58 1060 62C1220 66 1330 78 1440 66V120H0Z" fill="#3c6453" fillOpacity="0.9" />
      </svg>
      <div className="ocx-water-surface">
        {GLINTS.map((style) => (
          <span key={style.left} className="ocx-water-glint" style={style} />
        ))}
      </div>
      {LIGHTS.map((style) => (
        <span key={style.left} className="ocx-water-light" style={style} />
      ))}
      {FLOWERS.map((flower, i) => (
        <FloatingFlower key={`${flower.tone}${flower.left}`} flower={flower} index={i} />
      ))}
    </div>
  );
}

export function ArchFlowers() {
  const ref = useRef(null);
  const paused = usePausedOffscreen(ref);
  return (
    <div ref={ref} className={`ocx-water-front${paused ? ' is-paused' : ''}`} aria-hidden="true">
      {ARCH_FLOWERS.map((flower, i) => (
        <FloatingFlower key={flower.tone} flower={flower} index={i + 2} />
      ))}
    </div>
  );
}

export default HeroMemorialWater;
