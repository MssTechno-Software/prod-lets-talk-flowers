import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, Snowflake } from 'lucide-react';
import { getChristmasCollection } from '../../api/catalog.js';
import { ProductCard } from '../shop/ProductCard.jsx';
import { ProductGridSkeleton } from '../common/SkeletonLoader.jsx';
import { ErrorState } from '../common/StateFeedback.jsx';
import { MEDIA } from '../../data/media.js';

const logo = MEDIA.logo.src;

// =====================================================
// SANTA'S FLOWER WORKSHOP  (v3 - branded + more realistic)
//
//  - BRANDING: your logo is shown (1) above the heading, (2) on a wooden
//    shop sign hanging in the workshop scene, (3) on the gift tag text "LTF".
//    Pass it as a prop or change DEFAULT_LOGO below:
//        <ChristmasWorkshop logoSrc="/images/logo.png" brandName="Let's Talk Flowers" />
//    If the image fails to load, a text fallback is shown (nothing breaks).
//  - REALISM: shaded Santa (spectacles, brows, fur texture, glove fingers,
//    coat trim), layered roses, leaves, kraft + tissue wrapping, bokeh
//    lights, rug, warm light overlay.
//  - Story (22s loop): Santa walks in -> reaches for the bouquet -> lifts it ->
//    florist paper + ribbon wrap -> bow + gift tag -> sparkles.
//  - Products below use the existing ProductCard (navigation / Add to Cart untouched).
//  - Reduced-motion shows the finished frame.
//
// Rendered as:  {isChristmasTheme && <ChristmasWorkshop />}
// Optional:     <ChristmasWorkshop products={data.christmasProducts} logoSrc="/logo.png" />
// =====================================================

const DEFAULT_LOGO = logo;
const DEFAULT_BRAND = "Let's Talk Flowers";

// The workshop displays only the first 4 products from the live BigCommerce product feed.
// The full Christmas collection is available from the Shop All Christmas link below.
const WORKSHOP_PRODUCT_COUNT = 4;

const STEPS = ['Pick', 'Wrap', 'Gift'];

const rnd = (n) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
const r1 = (n) => Math.round(n * 10) / 10;

// =====================================================
// GENERATED GEOMETRY (computed once)
// =====================================================

// ---- garland swags across the top of the scene ----
function makeSwag(x0, x1, sag, seed) {
  const y0 = 4;
  const cx = (x0 + x1) / 2;
  const cy = y0 + sag * 2;
  const pt = (t) => {
    const u = 1 - t;
    return [u * u * x0 + 2 * u * t * cx + t * t * x1, u * u * y0 + 2 * u * t * cy + t * t * y0];
  };
  const tg = (t) => {
    const u = 1 - t;
    return [2 * u * (cx - x0) + 2 * t * (x1 - cx), 2 * u * (cy - y0) + 2 * t * (y0 - cy)];
  };
  const back = [];
  const front = [];
  const steps = 36;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const [x, y] = pt(t);
    const [tx, ty] = tg(t);
    const a = Math.atan2(ty, tx);
    for (let k = 0; k < 5; k++) {
      const side = k % 2 ? 1 : -1;
      const ang = a + side * (0.3 + rnd(seed + i * 13 + k) * 1.3);
      const len = 12 + rnd(seed + i * 7 + k * 3) * 13;
      const l = { x1: x, y1: y, x2: x + Math.cos(ang) * len, y2: y + Math.sin(ang) * len, c: (i + k) % 4 };
      (k < 3 ? back : front).push(l);
    }
  }
  return { back, front, pt, path: `M${x0} ${y0} Q${cx} ${cy} ${x1} ${y0}` };
}

const SWAGS = [makeSwag(-20, 333, 30, 1), makeSwag(333, 667, 30, 40), makeSwag(667, 1020, 30, 90)];
const GARLAND_BACK = ['#1E3217', '#26401D'];
const GARLAND_FRONT = ['#3D5E2B', '#4C7036', '#5A8040', '#446634'];

// ---- christmas tree ----
const TREE_CX = 860;
const TIERS = [
  { top: 62, bottom: 172, hw: 46 },
  { top: 128, bottom: 246, hw: 66 },
  { top: 200, bottom: 318, hw: 86 },
  { top: 268, bottom: 384, hw: 106 },
];

function tierPath(t, seed) {
  const L = TREE_CX - t.hw;
  const R = TREE_CX + t.hw;
  const n = 8;
  let d = `M${TREE_CX} ${t.top} L${L + 4} ${t.bottom - 6}`;
  for (let j = 0; j < n; j++) {
    const x1 = L + (j + 0.5) * ((2 * t.hw) / n);
    const x2 = L + (j + 1) * ((2 * t.hw) / n);
    d += ` L${r1(x1)} ${r1(t.bottom + 6 + rnd(seed + j) * 4)} L${r1(x2)} ${t.bottom - 8}`;
  }
  return `${d} L${R - 4} ${t.bottom - 6} Z`;
}

const TREE_PATHS = TIERS.map((t, i) => tierPath(t, i * 31));

const TREE_NEEDLES = TIERS.map((t, ti) => {
  const out = [];
  for (let i = 0; i < 90; i++) {
    const y = t.top + 12 + rnd(ti * 100 + i) * (t.bottom - t.top - 16);
    const hw = (t.hw * (y - t.top)) / (t.bottom - t.top);
    const x = TREE_CX + (rnd(ti * 100 + i + 50) * 2 - 1) * hw * 0.92;
    const dir = x < TREE_CX ? -1 : 1;
    const ang = Math.atan2(0.9, dir * 0.8 + ((x - TREE_CX) / (hw + 1)) * 0.6);
    const len = 8 + rnd(ti * 100 + i + 9) * 7;
    out.push({ x1: x, y1: y, x2: x + Math.cos(ang) * len, y2: y + Math.sin(ang) * len, c: i % 3 });
  }
  return out;
});

const treeX = (i, y, f) => {
  const t = TIERS[i];
  return TREE_CX + f * t.hw * ((y - t.top) / (t.bottom - t.top)) * 0.85;
};

const TREE_BAUBLES = [
  { i: 0, y: 120, f: -0.3, c: 'r' }, { i: 0, y: 150, f: 0.4, c: 'g' },
  { i: 1, y: 170, f: -0.5, c: 'g' }, { i: 1, y: 200, f: 0.2, c: 'r' }, { i: 1, y: 228, f: 0.6, c: 'r' },
  { i: 2, y: 240, f: -0.6, c: 'r' }, { i: 2, y: 268, f: 0.1, c: 'g' }, { i: 2, y: 296, f: 0.65, c: 'g' },
  { i: 2, y: 300, f: -0.2, c: 'r' },
  { i: 3, y: 318, f: -0.7, c: 'g' }, { i: 3, y: 340, f: 0.4, c: 'r' }, { i: 3, y: 356, f: -0.25, c: 'g' },
  { i: 3, y: 362, f: 0.75, c: 'r' },
].map((b) => ({ ...b, x: treeX(b.i, b.y, b.f) }));

const TREE_LIGHTS = [];
TIERS.forEach((t, i) => {
  for (let j = 0; j < 6; j++) {
    const y = t.top + (0.25 + j * 0.13) * (t.bottom - t.top);
    const f = (rnd(i * 17 + j * 5) * 2 - 1) * 0.9;
    TREE_LIGHTS.push({ x: treeX(i, y, f / 0.85), y, g: (i + j) % 3 });
  }
});

// ---- window pine silhouettes + snow ----
const WIN_SNOW = Array.from({ length: 26 }, (_, i) => ({
  x: 64 + ((i * 37) % 184),
  r: 1 + ((i * 7) % 4) * 0.6,
  d: -((i * 1.9) % 18),
  dur: 13 + (i % 5) * 2.5,
  dx: (i % 2 ? 1 : -1) * (6 + (i % 4) * 4),
}));

const FG_SNOW = Array.from({ length: 16 }, (_, i) => ({
  x: 20 + ((i * 61) % 960),
  r: 1.6 + ((i * 5) % 4) * 0.6,
  d: -((i * 2.3) % 14),
  dur: 9 + (i % 5) * 1.8,
  dx: (i % 2 ? 1 : -1) * (14 + (i % 4) * 8),
  blur: i % 3 === 0,
}));

// ---- bokeh lights (soft out-of-focus warm lights, adds depth) ----
const BOKEH = [
  [738, 142, 22], [968, 118, 16], [300, 128, 18], [985, 300, 20], [520, 250, 12], [330, 340, 14], [770, 330, 12],
];

// ---- section snowfall ----
const FLAKES = Array.from({ length: 40 }, (_, i) => ({
  id: i,
  left: (i * 37 + 11) % 100,
  size: 2 + ((i * 7) % 5),
  dur: 12 + (i % 6) * 3,
  delay: -((i * 2.7) % 20),
  dx: (i % 2 ? 1 : -1) * (8 + (i % 5) * 8),
  o: 0.5 + (i % 4) * 0.15,
}));

// ---- hanging baubles (top of section) ----
const HANGERS = [
  { left: '17%', len: 34, r: 11, c: 'red', d: '0s' },
  { left: '24%', len: 62, r: 14, c: 'gold', d: '-1.4s' },
  { left: '31%', len: 40, r: 10, c: 'green', d: '-2.8s' },
  { left: '39%', len: 70, r: 13, c: 'red', d: '-0.7s' },
  { left: '61%', len: 70, r: 13, c: 'gold', d: '-2.1s' },
  { left: '69%', len: 40, r: 10, c: 'red', d: '-3.5s' },
  { left: '76%', len: 62, r: 14, c: 'green', d: '-1s' },
  { left: '83%', len: 34, r: 11, c: 'gold', d: '-2.4s' },
];
const HANGER_COLORS = {
  red: ['#F07A84', '#B3202A', '#6E0F16'],
  gold: ['#FFF0B8', '#D9AE4B', '#8F6A1C'],
  green: ['#9CC58A', '#3F6B33', '#1E3A19'],
};

// ---- frosted pine branch (section corners) ----
const B0 = [0, 8];
const B1 = [80, 0];
const B2 = [170, 26];
const B3 = [290, 76];
const bz = (t) => {
  const u = 1 - t;
  return [
    u * u * u * B0[0] + 3 * u * u * t * B1[0] + 3 * u * t * t * B2[0] + t * t * t * B3[0],
    u * u * u * B0[1] + 3 * u * u * t * B1[1] + 3 * u * t * t * B2[1] + t * t * t * B3[1],
  ];
};
const bt = (t) => {
  const u = 1 - t;
  return [
    3 * u * u * (B1[0] - B0[0]) + 6 * u * t * (B2[0] - B1[0]) + 3 * t * t * (B3[0] - B2[0]),
    3 * u * u * (B1[1] - B0[1]) + 6 * u * t * (B2[1] - B1[1]) + 3 * t * t * (B3[1] - B2[1]),
  ];
};
const BRANCH = (() => {
  const back = [];
  const front = [];
  const snow = [];
  let i = 0;
  for (let t = 0.04; t <= 0.99; t += 0.043, i++) {
    const [x, y] = bz(t);
    const [tx, ty] = bt(t);
    const base = Math.atan2(ty, tx);
    [-1, 1].forEach((side, s) => {
      for (let k = 0; k < 2; k++) {
        const ang = base + side * (0.75 + k * 0.3 + rnd(i * 7 + s * 3 + k) * 0.25);
        const len = 40 - t * 20 + rnd(i * 5 + s + k * 9) * 7;
        const cx = Math.cos(ang);
        const sy = Math.sin(ang);
        back.push({ x1: x, y1: y, x2: x + cx * (len + 3), y2: y + sy * (len + 3) });
        front.push({ x1: x, y1: y, x2: x + cx * len, y2: y + sy * len, c: (i + k + s) % 2 ? '#47683A' : '#3A5A2D' });
        if (sy < -0.15) {
          snow.push({ x1: x + cx * len * 0.3, y1: y + sy * len * 0.3, x2: x + cx * len * 0.92, y2: y + sy * len * 0.92 });
        }
      }
    });
  }
  return { back, front, snow };
})();

// =====================================================
// CSS
// Timeline (22s):  0-3 fade in | 3-30 Santa walks | 32-40 reaches |
// 40-47 lifts bouquet | 46-50 paper | 50-60 ribbon | 60-66 bow |
// 66-76 tag + sparkles | 76-92 hold | 92-98 fade out
// =====================================================

const WALK = [3, 6, 9, 12, 15, 18, 21, 24, 27, 30];
const swing = (amp, sign) =>
  WALK.slice(1, -1)
    .map((p, i) => `${p}%{transform:rotate(${(i % 2 === 0 ? -1 : 1) * sign * amp}deg)}`)
    .join('');
const bobKF = WALK.slice(0, -1)
  .map((p, i) => `${p + 1.5}%{transform:translateY(-2.6px)}${WALK[i + 1]}%{transform:translateY(0)}`)
  .join('');
const upperKF = `0%,3%{transform:rotate(0deg)}${WALK.slice(1, -1)
  .map((p, i) => `${p}%{transform:rotate(${(i % 2 === 0 ? 1 : -1) * 14}deg)}`)
  .join('')}30%,32%{transform:rotate(0deg)}38%,40%{transform:rotate(-104deg)}47%,70%{transform:rotate(-25deg)}73%{transform:rotate(-45deg)}76%,100%{transform:rotate(-25deg)}`;

const CSS = `
  .xw-a {
    animation-duration: 22s;
    animation-iteration-count: infinite;
    animation-fill-mode: both;
    animation-timing-function: ease-in-out;
    animation-play-state: var(--xw-state, paused);
  }
  .xw-stage { animation-name: xwScene; }
  .xw-walk  { animation-name: xwWalk; animation-timing-function: linear; }
  .xw-bob   { animation-name: xwBob; }
  .xw-legA  { animation-name: xwLegA; }
  .xw-legB  { animation-name: xwLegB; }
  .xw-armL  { animation-name: xwArmL; }
  .xw-upper { animation-name: xwUpper; }
  .xw-fore  { animation-name: xwFore; }
  .xw-bouq  { animation-name: xwBouq; }
  .xw-paper { animation-name: xwPaper; opacity: 0; }
  .xw-rib1  { animation-name: xwRib1; stroke-dasharray: 40; stroke-dashoffset: 40; }
  .xw-rib2  { animation-name: xwRib2; stroke-dasharray: 40; stroke-dashoffset: 40; }
  .xw-bow   { animation-name: xwBow; opacity: 0; }
  .xw-tag   { animation-name: xwTag; opacity: 0; }
  .xw-sparkwin { animation-name: xwSparkWin; opacity: 0; }
  .xw-prog  { animation-name: xwProg; animation-timing-function: linear; }

  .xw-tw    { animation: xwTwinkle 1.8s ease-in-out infinite; animation-play-state: var(--xw-state, paused); }
  .xw-bulb  { animation: xwBulb 3s ease-in-out infinite; animation-play-state: var(--xw-state, paused); }
  .xw-flame { animation: xwFlame 1.4s ease-in-out infinite; animation-play-state: var(--xw-state, paused); }
  .xw-glow  { animation: xwGlow 2.6s ease-in-out infinite; animation-play-state: var(--xw-state, paused); }
  .xw-wsnow { animation: xwWFall 16s linear infinite; animation-play-state: var(--xw-state, paused); }
  .xw-fsnow { animation: xwFFall 12s linear infinite; animation-play-state: var(--xw-state, paused); }
  .xw-hang  { transform-origin: 50% 0; animation: xwHang 5.5s ease-in-out infinite alternate; animation-play-state: var(--xw-state, paused); }
  .xw-sign  { transform-box: fill-box; transform-origin: 50% 0; animation: xwSign 6s ease-in-out infinite alternate; animation-play-state: var(--xw-state, paused); }
  .xw-bgflake {
    position: absolute; top: -3%; border-radius: 9999px; background: #fff;
    box-shadow: 0 0 3px rgba(110,135,165,0.6);
    animation: xwBgFall linear infinite, xwBgSway ease-in-out infinite alternate;
    animation-play-state: var(--xw-state, paused);
    pointer-events: none;
  }

  .xw-chip {
    background-color: rgba(255,255,255,0.6); color: #6B6F66; border: 1px solid #E5DCC8;
    animation-timing-function: linear;
  }
  .xw-chip1 { animation-name: xwChip1; }
  .xw-chip2 { animation-name: xwChip2; }
  .xw-chip3 { animation-name: xwChip3; }

  .xw-grid { display: flex; flex-wrap: wrap; justify-content: center; gap: 1rem; }
  .xw-item { width: calc(50% - 0.5rem); min-width: 0; }
  @media (min-width: 768px) {
    .xw-grid { gap: 1.25rem; }
    .xw-item { width: calc(33.333% - 0.84rem); }
  }
  @media (min-width: 1024px) {
    .xw-item { width: calc(25% - 0.95rem); }
  }

  @keyframes xwScene { 0%{opacity:0} 3%{opacity:1} 92%{opacity:1} 98%,100%{opacity:0} }
  @keyframes xwWalk  { 0%,3%{transform:translateX(-420px)} 30%,100%{transform:translateX(0)} }
  @keyframes xwBob   { 0%,3%{transform:translateY(0)}${bobKF} 30%,100%{transform:translateY(0)} }
  @keyframes xwLegA  { 0%,3%{transform:rotate(0deg)}${swing(18, 1)} 30%,100%{transform:rotate(0deg)} }
  @keyframes xwLegB  { 0%,3%{transform:rotate(0deg)}${swing(18, -1)} 30%,100%{transform:rotate(0deg)} }
  @keyframes xwArmL  { 0%,3%{transform:rotate(0deg)}${swing(14, 1)} 30%,100%{transform:rotate(0deg)} }
  @keyframes xwUpper { ${upperKF} }
  @keyframes xwFore  { 0%,32%{transform:rotate(0deg)} 38%,40%{transform:rotate(-6deg)} 47%,100%{transform:rotate(-80deg)} }
  @keyframes xwBouq  {
    0%,40%{transform:translate(0,0)} 43.5%{transform:translate(-8px,-9px)}
    47%,70%{transform:translate(-21px,37px)} 73%{transform:translate(-16px,18px)}
    76%,100%{transform:translate(-21px,37px)}
  }
  @keyframes xwPaper { 0%,46%{opacity:0;transform:translateY(6px)} 50%,100%{opacity:1;transform:translateY(0)} }
  @keyframes xwRib1  { 0%,50%{stroke-dashoffset:40} 56%,100%{stroke-dashoffset:0} }
  @keyframes xwRib2  { 0%,54%{stroke-dashoffset:40} 60%,100%{stroke-dashoffset:0} }
  @keyframes xwBow   {
    0%,60%{opacity:0;transform:scale(0.2)} 63%{opacity:1;transform:scale(1.25)} 66%,100%{opacity:1;transform:scale(1)}
  }
  @keyframes xwTag   {
    0%,66%{opacity:0;transform:rotate(0deg)} 70%{opacity:1;transform:rotate(-8deg)}
    76%{transform:rotate(6deg)} 82%{transform:rotate(-3deg)} 88%,100%{opacity:1;transform:rotate(0deg)}
  }
  @keyframes xwSparkWin { 0%,66%{opacity:0} 70%,90%{opacity:1} 94%,100%{opacity:0} }
  @keyframes xwProg  { 0%,3%{transform:scaleX(0)} 92%,100%{transform:scaleX(1)} }
  @keyframes xwTwinkle { 0%,100%{opacity:0.45;transform:scale(0.6)} 50%{opacity:1;transform:scale(1.1)} }
  @keyframes xwBulb  { 0%,100%{opacity:0.4} 50%{opacity:1} }
  @keyframes xwFlame { 0%,100%{transform:scale(1,1)} 25%{transform:scale(0.92,1.1)} 50%{transform:scale(1.06,0.94)} 75%{transform:scale(0.95,1.07)} }
  @keyframes xwGlow  { 0%,100%{opacity:0.75} 50%{opacity:1} }
  @keyframes xwWFall {
    0%{transform:translate(0,50px);opacity:0} 8%{opacity:0.95} 92%{opacity:0.95}
    100%{transform:translate(var(--dx),310px);opacity:0}
  }
  @keyframes xwFFall {
    0%{transform:translate(0,-20px);opacity:0} 10%{opacity:0.8} 90%{opacity:0.8}
    100%{transform:translate(var(--dx),480px);opacity:0}
  }
  @keyframes xwHang  { from{transform:rotate(-4deg)} to{transform:rotate(4deg)} }
  @keyframes xwSign  { from{transform:rotate(-0.8deg)} to{transform:rotate(0.8deg)} }
  @keyframes xwBgFall {
    0%{top:-3%;opacity:0} 8%{opacity:var(--o)} 92%{opacity:var(--o)} 100%{top:103%;opacity:0}
  }
  @keyframes xwBgSway { from{transform:translateX(0)} to{transform:translateX(var(--dx))} }
  @keyframes xwChip1 {
    0%,33.9%{background-color:rgba(255,255,255,0.6);color:#6B6F66;border-color:#E5DCC8}
    34%,45.9%{background-color:#5A6216;color:#fff;border-color:#5A6216}
    46%,100%{background-color:rgba(255,255,255,0.6);color:#6B6F66;border-color:#E5DCC8}
  }
  @keyframes xwChip2 {
    0%,45.9%{background-color:rgba(255,255,255,0.6);color:#6B6F66;border-color:#E5DCC8}
    46%,65.9%{background-color:#5A6216;color:#fff;border-color:#5A6216}
    66%,100%{background-color:rgba(255,255,255,0.6);color:#6B6F66;border-color:#E5DCC8}
  }
  @keyframes xwChip3 {
    0%,65.9%{background-color:rgba(255,255,255,0.6);color:#6B6F66;border-color:#E5DCC8}
    66%,91.9%{background-color:#B3202A;color:#fff;border-color:#B3202A}
    92%,100%{background-color:rgba(255,255,255,0.6);color:#6B6F66;border-color:#E5DCC8}
  }

  @media (prefers-reduced-motion: reduce) {
    .xw-a, .xw-tw, .xw-bulb, .xw-flame, .xw-glow, .xw-wsnow, .xw-fsnow, .xw-hang, .xw-sign, .xw-bgflake { animation: none !important; }
    .xw-wsnow, .xw-fsnow, .xw-bgflake { display: none; }
    .xw-stage { opacity: 1 !important; }
    .xw-upper { transform: rotate(-25deg) !important; }
    .xw-fore  { transform: rotate(-80deg) !important; }
    .xw-bouq  { transform: translate(-21px, 37px) !important; }
    .xw-paper { opacity: 1 !important; }
    .xw-rib1, .xw-rib2 { stroke-dashoffset: 0 !important; }
    .xw-bow   { opacity: 1 !important; transform: scale(1) !important; }
    .xw-tag   { opacity: 1 !important; }
    .xw-sparkwin { opacity: 1 !important; }
    .xw-prog  { transform: scaleX(1) !important; }
  }
`;

// =====================================================
// SMALL SVG PIECES
// =====================================================

const STAR = 'M0 -6 L1.5 -1.5 L6 0 L1.5 1.5 L0 6 L-1.5 1.5 L-6 0 L-1.5 -1.5Z';

// Layered rose: outer petals -> middle petals -> tight spiral centre, with shading.
function Rose({ x, y, r, base, mid, hi }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle r={r * 1.04} cy={r * 0.12} fill="rgba(40,10,15,0.25)" />
      <circle r={r} fill={base} />
      {[0, 72, 144, 216, 288].map((a) => (
        <ellipse
          key={`o${a}`} cx="0" cy={-r * 0.52} rx={r * 0.52} ry={r * 0.5}
          transform={`rotate(${a})`} fill={mid} stroke="rgba(0,0,0,0.16)" strokeWidth="0.7"
        />
      ))}
      {[36, 108, 180, 252, 324].map((a) => (
        <ellipse
          key={`m${a}`} cx="0" cy={-r * 0.36} rx={r * 0.38} ry={r * 0.36}
          transform={`rotate(${a})`} fill={mid} stroke="rgba(0,0,0,0.14)" strokeWidth="0.6"
        />
      ))}
      {[0, 120, 240].map((a) => (
        <ellipse
          key={`i${a}`} cx="0" cy={-r * 0.2} rx={r * 0.24} ry={r * 0.24}
          transform={`rotate(${a})`} fill={hi} opacity="0.85" stroke="rgba(0,0,0,0.12)" strokeWidth="0.5"
        />
      ))}
      <path
        d={`M${-r * 0.16} ${r * 0.02} Q${-r * 0.14} ${-r * 0.2} 0 ${-r * 0.18} Q${r * 0.2} ${-r * 0.14} ${r * 0.1} ${r * 0.06}`}
        stroke={base} strokeWidth="0.9" fill="none" strokeLinecap="round"
      />
      <path d={`M${-r * 0.7} ${-r * 0.35} Q${-r * 0.4} ${-r * 0.8} ${r * 0.1} ${-r * 0.8}`} stroke="rgba(255,255,255,0.4)" strokeWidth="1.2" fill="none" strokeLinecap="round" />
      <circle r={r} fill="none" stroke="rgba(0,0,0,0.18)" strokeWidth="0.8" />
    </g>
  );
}

function Leaf({ x, y, a, l = 18, w = 6, c1 = '#46703A', c2 = '#2F5026' }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${a})`}>
      <path d={`M0 0 C${w} ${-l * 0.3} ${w} ${-l * 0.8} 0 ${-l} C${-w} ${-l * 0.8} ${-w} ${-l * 0.3} 0 0Z`} fill={c1} stroke={c2} strokeWidth="0.6" />
      <path d={`M0 -1 L0 ${-l * 0.92}`} stroke={c2} strokeWidth="0.7" opacity="0.7" />
      <path d={`M0 ${-l * 0.35} L${w * 0.7} ${-l * 0.55} M0 ${-l * 0.35} L${-w * 0.7} ${-l * 0.55} M0 ${-l * 0.6} L${w * 0.55} ${-l * 0.76} M0 ${-l * 0.6} L${-w * 0.55} ${-l * 0.76}`} stroke={c2} strokeWidth="0.5" opacity="0.5" fill="none" />
    </g>
  );
}

function Gift({ x, y, w, h, box, rib, bow }) {
  return (
    <g>
      <ellipse cx={x + w / 2} cy={y + h + 2} rx={w * 0.62} ry="4" fill="rgba(50,30,10,0.25)" filter="url(#xwB3)" />
      <rect x={x} y={y} width={w} height={h} rx="2" fill={box} />
      <rect x={x} y={y} width={w * 0.28} height={h} rx="2" fill="rgba(255,255,255,0.16)" />
      <rect x={x} y={y + h * 0.78} width={w} height={h * 0.22} rx="2" fill="rgba(0,0,0,0.10)" />
      <rect x={x + w / 2 - 3.5} y={y} width="7" height={h} fill={rib} />
      <rect x={x} y={y + h * 0.35} width={w} height="6" fill={rib} />
      <path d={`M${x + w / 2} ${y} C${x + w / 2 - 12} ${y - 14} ${x + w / 2 - 20} ${y - 4} ${x + w / 2 - 4} ${y}Z`} fill={bow} />
      <path d={`M${x + w / 2} ${y} C${x + w / 2 + 12} ${y - 14} ${x + w / 2 + 20} ${y - 4} ${x + w / 2 + 4} ${y}Z`} fill={bow} />
      <circle cx={x + w / 2} cy={y - 1} r="3" fill={bow} stroke="rgba(0,0,0,0.15)" strokeWidth="0.6" />
    </g>
  );
}

function Candle({ x, y, h, glow = true, delay = 0 }) {
  return (
    <g>
      {glow && (
        <circle className="xw-glow" style={{ animationDelay: `${delay}s` }} cx={x} cy={y - h - 8} r="26" fill="url(#xwGlow)" />
      )}
      <rect x={x - 5} y={y - h} width="10" height={h} rx="2" fill="url(#xwCandle)" />
      <ellipse cx={x} cy={y - h} rx="5" ry="1.6" fill="#FFF8E6" />
      <g transform={`translate(${x} ${y - h - 1})`}>
        <g className="xw-flame" style={{ animationDelay: `${delay}s` }}>
          <path d="M0 0 C-4.5 -4 -3.5 -10 0 -16 C3.5 -10 4.5 -4 0 0Z" fill="url(#xwFlame)" />
          <ellipse cx="0" cy="-4" rx="1.3" ry="2.6" fill="#FFF7D0" />
        </g>
      </g>
    </g>
  );
}

function Lantern({ x, y, delay = 0 }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle className="xw-glow" style={{ animationDelay: `${delay}s` }} cx="0" cy="-26" r="34" fill="url(#xwGlow)" />
      <path d="M-13 0 V-44 H13 V0Z" fill="rgba(255,236,190,0.55)" stroke="#5E4B30" strokeWidth="2" />
      <path d="M-13 -44 L0 -54 L13 -44" fill="none" stroke="#5E4B30" strokeWidth="2" />
      <circle cx="0" cy="-58" r="4" fill="none" stroke="#5E4B30" strokeWidth="1.6" />
      <path d="M0 -44 V0 M-13 -22 H13" stroke="#5E4B30" strokeWidth="1" opacity="0.6" />
      <rect x="-13" y="-4" width="26" height="4" fill="#5E4B30" />
      <rect x="-4" y="-22" width="8" height="18" rx="1.5" fill="url(#xwCandle)" />
      <g transform="translate(0 -23)">
        <g className="xw-flame" style={{ animationDelay: `${delay}s` }}>
          <path d="M0 0 C-4 -3.5 -3 -9 0 -14 C3 -9 4 -3.5 0 0Z" fill="url(#xwFlame)" />
        </g>
      </g>
    </g>
  );
}

function Bouquet() {
  return (
    <>
      {/* stems */}
      <g stroke="#3F5E2C" strokeWidth="2.4" strokeLinecap="round" fill="none">
        <path d="M0 23 L-30 -16" /><path d="M0 23 L30 -16" /><path d="M0 23 L-12 -48" />
        <path d="M0 23 L14 -44" /><path d="M0 23 L0 -30" stroke="#4F7236" />
        <path d="M0 23 L-20 -4" stroke="#46683A" /><path d="M0 23 L20 -4" stroke="#46683A" />
      </g>

      {/* big leaf collar behind blooms */}
      <Leaf x={-4} y={-6} a={-62} l={34} w={9} />
      <Leaf x={4} y={-6} a={62} l={34} w={9} />
      <Leaf x={-8} y={-10} a={-38} l={36} w={9} c1="#3C6330" />
      <Leaf x={8} y={-10} a={38} l={36} w={9} c1="#3C6330" />
      <Leaf x={0} y={-14} a={-14} l={40} w={8} c1="#527A42" />

      {/* pine sprigs */}
      <g stroke="#2F4A24" strokeWidth="2.2" strokeLinecap="round">
        <path d="M-6 -12 L-44 -34" /><path d="M-18 -22 L-40 -20" /><path d="M-28 -28 L-48 -44" />
        <path d="M6 -12 L44 -34" /><path d="M18 -22 L40 -20" /><path d="M28 -28 L48 -44" />
        <path d="M-2 -40 L-18 -78" /><path d="M2 -40 L20 -76" />
      </g>
      <g stroke="#4C7036" strokeWidth="1.6" strokeLinecap="round">
        <path d="M-44 -34 L-50 -28 M-44 -34 L-52 -36 M-44 -34 L-48 -42" />
        <path d="M44 -34 L50 -28 M44 -34 L52 -36 M44 -34 L48 -42" />
        <path d="M-18 -78 L-24 -74 M-18 -78 L-14 -84" />
        <path d="M20 -76 L26 -72 M20 -76 L16 -82" />
        <path d="M-40 -20 L-46 -16 M-40 -20 L-47 -24 M40 -20 L46 -16 M40 -20 L47 -24" />
      </g>
      {/* frosted tips */}
      <g stroke="#FFFFFF" strokeWidth="1.1" strokeLinecap="round" opacity="0.85">
        <path d="M-50 -28 L-48 -30 M-52 -36 L-50 -37 M50 -28 L48 -30 M52 -36 L50 -37 M-24 -74 L-22 -75 M26 -72 L24 -74" />
      </g>

      {/* eucalyptus */}
      <ellipse cx="-36" cy="-8" rx="9" ry="4.5" transform="rotate(-35 -36 -8)" fill="#8FAE8A" />
      <ellipse cx="36" cy="-6" rx="9" ry="4.5" transform="rotate(35 36 -6)" fill="#9DB898" />
      <ellipse cx="-8" cy="-70" rx="8" ry="3.8" transform="rotate(-75 -8 -70)" fill="#7C9C78" />
      <ellipse cx="-44" cy="-14" rx="6" ry="3" transform="rotate(-20 -44 -14)" fill="#A7C0A2" />
      <ellipse cx="44" cy="-12" rx="6" ry="3" transform="rotate(20 44 -12)" fill="#8FAE8A" />
      {/* baby's breath */}
      {[[-22, -52], [-30, -40], [24, -54], [32, -42], [-14, -64], [16, -64], [-38, -26], [38, -24], [-46, -48], [48, -46]].map(([bx, by], i) => (
        <g key={i} fill="#FFFFFF">
          <circle cx={bx} cy={by} r="2.2" /><circle cx={bx + 3} cy={by - 2} r="1.8" /><circle cx={bx - 2.5} cy={by - 2.5} r="1.6" />
        </g>
      ))}
      {/* blooms */}
      <Rose x={-26} y={-26} r={13} base="#E3D2B6" mid="#F6EAD6" hi="#FFFFFF" />
      <Rose x={26} y={-26} r={13} base="#DC7F90" mid="#F2AEBA" hi="#FAD2D8" />
      <Rose x={-8} y={-14} r={10.5} base="#6C0F1C" mid="#9B1A2B" hi="#C23245" />
      <Rose x={12} y={-12} r={9} base="#6C0F1C" mid="#A21B2C" hi="#D04558" />
      <Rose x={0} y={-44} r={17} base="#92142A" mid="#C42336" hi="#E0485A" />
      <g transform="translate(8 -70)">
        {[0, 60, 120, 180, 240, 300].map((a) => (
          <path key={a} d="M0 0 C-7 -6 -6 -17 0 -21 C6 -17 7 -6 0 0Z" transform={`rotate(${a})`} fill="url(#xwAmar)" stroke="rgba(120,10,25,0.35)" strokeWidth="0.5" />
        ))}
        <circle r="3" fill="#E9C766" />
        {[0, 72, 144, 216, 288].map((a) => (
          <path key={a} d="M0 0 L0 -9" stroke="#F2E2B0" strokeWidth="1" transform={`rotate(${a})`} />
        ))}
        {[0, 72, 144, 216, 288].map((a) => (
          <circle key={`s${a}`} cx="0" cy="-10" r="1.2" fill="#C98E24" transform={`rotate(${a})`} />
        ))}
      </g>
      <circle cx="-44" cy="-54" r="3" fill="#B3202A" /><circle cx="-45" cy="-55" r="0.9" fill="#F3A0A8" />
      <circle cx="46" cy="-52" r="3" fill="#B3202A" /><circle cx="45" cy="-53" r="0.9" fill="#F3A0A8" />
      <circle cx="-38" cy="-60" r="2.4" fill="#C62832" />

      {/* florist paper: tissue layer + kraft cone with fold shading */}
      <g className="xw-a xw-paper">
        <path d="M-40 -8 Q0 8 40 -8 L12 26 Q0 30 -12 26Z" fill="url(#xwTissue)" stroke="#E7C9CC" strokeWidth="0.8" />
        <path d="M-34 -4 Q0 8 34 -4 L9 24 Q0 28 -9 24Z" fill="url(#xwKraft)" stroke="#BFA070" strokeWidth="1" />
        <path d="M-34 -4 L-10 22 M34 -4 L10 22 M0 6 L0 26 M-20 0 L-6 24 M20 0 L6 24" stroke="#B89A68" strokeWidth="0.8" opacity="0.75" />
        <path d="M-34 -4 L-18 6 L-10 22 Z" fill="rgba(255,255,255,0.14)" />
        <path d="M34 -4 L18 6 L10 22 Z" fill="rgba(60,30,0,0.12)" />
        <path d="M-34 -4 Q0 8 34 -4" fill="none" stroke="#FFFFFF" strokeWidth="1.4" opacity="0.65" />
      </g>

      {/* ribbon wraps */}
      <path className="xw-a xw-rib1" d="M-17 7 Q0 15 17 7" stroke="#B3202A" strokeWidth="4" strokeLinecap="round" fill="none" />
      <path className="xw-a xw-rib2" d="M-14 13 Q0 21 14 13" stroke="#8F1822" strokeWidth="4" strokeLinecap="round" fill="none" />

      {/* bow */}
      <g transform="translate(0 12)">
        <g className="xw-a xw-bow">
          <path d="M-2 3 L-11 20 L-4.5 17 L-2 23Z" fill="#8F1822" />
          <path d="M2 3 L11 20 L4.5 17 L2 23Z" fill="#8F1822" />
          <path d="M0 0 C-8 -13 -20 -8 -15 0 C-12 6 -5 5 0 0Z" fill="#C62832" />
          <path d="M0 0 C8 -13 20 -8 15 0 C12 6 5 5 0 0Z" fill="#C62832" />
          <path d="M-3 -2 C-9 -8 -14 -6 -12 -1" stroke="#E4606A" strokeWidth="1.2" fill="none" />
          <path d="M3 -2 C9 -8 14 -6 12 -1" stroke="#E4606A" strokeWidth="1.2" fill="none" />
          <path d="M0 0 C-8 -4 -13 -1 -13 1 M0 0 C8 -4 13 -1 13 1" stroke="#8F1822" strokeWidth="0.7" fill="none" opacity="0.6" />
          <circle r="3.4" fill="#8F1822" />
          <circle cx="-1" cy="-1" r="1.1" fill="#E4606A" opacity="0.7" />
        </g>
      </g>

      {/* gold brand tag */}
      <g transform="translate(11 16)">
        <g className="xw-a xw-tag">
          <path d="M0 0 L2 9" stroke="#B8964E" strokeWidth="1" />
          <rect x="-4" y="9" width="11" height="14" rx="2" fill="#F5E6B8" stroke="#D9AE4B" strokeWidth="1" />
          <circle cx="1.5" cy="12.5" r="1.1" fill="#B3202A" />
          <text x="1.5" y="19" textAnchor="middle" fontSize="4.2" fontWeight="700" fill="#8F1822" fontFamily="Georgia, serif">LTF</text>
          <path d="M-1 21 H4" stroke="#C9A24D" strokeWidth="0.7" />
        </g>
      </g>
    </>
  );
}

// ---- Santa: legs (outside the bob group so the feet stay planted) ----
function SantaLegs() {
  const leg = (cls, cuffShade) => (
    <g transform="translate(0 -72)">
      <g className={`xw-a ${cls}`}>
        <rect x="-10" y="0" width="20" height="42" rx="8" fill="url(#xwTrouser)" />
        <path d="M-6 6 Q-4 22 -7 36" stroke="rgba(0,0,0,0.18)" strokeWidth="1.4" fill="none" />
        <path d="M-11 36 H11 V56 Q24 57 28 67 Q29 72 24 72 H-11 Z" fill="url(#xwBoot)" />
        <path d="M-10 62 Q5 58 22 64" stroke="rgba(255,255,255,0.28)" strokeWidth="1.2" fill="none" />
        <path d="M-11 70 H25" stroke="#0B0605" strokeWidth="2.4" />
        <path d="M-3 42 Q4 44 10 42" stroke="rgba(255,255,255,0.18)" strokeWidth="1" fill="none" />
        <rect x="-12" y="32" width="24" height="9" rx="4.5" fill={cuffShade} />
      </g>
    </g>
  );
  return (
    <>
      {leg('xw-legB', '#D9D0BF')}
      {leg('xw-legA', '#FFFFFF')}
    </>
  );
}

// ---- Santa: torso + head (profile, facing right) ----
function SantaTorso() {
  const hemFur = Array.from({ length: 15 }, (_, i) => ({ x: -38 + i * 5.8, r: 4 + (i % 3) }));
  const beardFur = [
    'M2 -150 C0 -160 4 -168 8 -172', 'M12 -146 C12 -156 16 -164 20 -170',
    'M20 -144 C22 -152 26 -160 30 -166', 'M-2 -156 C-4 -164 -2 -172 2 -178',
    'M8 -142 C6 -150 8 -158 12 -164', 'M26 -150 C28 -156 30 -160 33 -164',
  ];
  return (
    <>
      {/* far arm (mostly hidden) */}
      <g transform="translate(-8 -142)">
        <g className="xw-a xw-armL">
          <rect x="-8" y="-4" width="16" height="44" rx="8" fill="#7C1119" />
          <rect x="-9" y="30" width="18" height="9" rx="4.5" fill="#E2D9C8" />
          <ellipse cx="0" cy="44" rx="7" ry="8.5" fill="#1A1210" />
        </g>
      </g>

      {/* hat tail (behind head) */}
      <path d="M-6 -226 C-30 -232 -50 -214 -52 -190 C-52 -182 -46 -178 -41 -183 C-40 -200 -28 -212 -4 -214Z" fill="url(#xwHat)" />
      <path d="M-30 -222 C-42 -212 -46 -200 -46 -190" stroke="rgba(0,0,0,0.18)" strokeWidth="1.6" fill="none" />
      <path d="M-20 -224 C-34 -216 -40 -204 -41 -192" stroke="rgba(255,255,255,0.14)" strokeWidth="1.4" fill="none" />
      <circle cx="-46" cy="-180" r="8.5" fill="url(#xwFur)" />
      {[[-50, -183], [-42, -184], [-46, -175], [-51, -177], [-41, -177], [-46, -186], [-53, -180]].map(([fx, fy], i) => (
        <circle key={i} cx={fx} cy={fy} r="3.4" fill="#FFFFFF" stroke="#E8E0D0" strokeWidth="0.5" />
      ))}

      {/* coat */}
      <path
        d="M-22 -153 C-34 -146 -36 -120 -36 -96 L-39 -70 L41 -70 C46 -84 50 -100 47 -118 C45 -134 36 -148 18 -154 C8 -157 -12 -158 -22 -153Z"
        fill="url(#xwCoat)"
      />
      <path d="M-22 -153 C-34 -146 -36 -120 -36 -96 L-39 -70" fill="none" stroke="rgba(255,225,190,0.55)" strokeWidth="1.6" />
      <path d="M-20 -128 Q-18 -100 -24 -78 M-6 -132 Q-4 -104 -8 -80 M22 -130 Q26 -104 20 -80 M8 -136 Q12 -108 6 -82" stroke="rgba(0,0,0,0.16)" strokeWidth="2" fill="none" strokeLinecap="round" />
      <path d="M36 -140 Q48 -118 42 -80" stroke="rgba(0,0,0,0.12)" strokeWidth="5" fill="none" strokeLinecap="round" />
      {/* soft chest highlight for volume */}
      <ellipse cx="14" cy="-130" rx="16" ry="22" fill="rgba(255,150,150,0.14)" />
      {/* front fur trim */}
      <path d="M20 -153 Q44 -142 47 -118 Q50 -98 42 -72" stroke="url(#xwFur)" strokeWidth="6" fill="none" strokeLinecap="round" />
      <path d="M20 -153 Q44 -142 47 -118 Q50 -98 42 -72" stroke="#E6DDCC" strokeWidth="0.7" fill="none" strokeDasharray="2 3" />

      {/* hem fur */}
      <rect x="-42" y="-77" width="86" height="12" rx="6" fill="url(#xwFur)" />
      {hemFur.map((f, i) => (
        <circle key={i} cx={f.x + 3} cy={-71 + (i % 2 ? 2 : -1)} r={f.r} fill="#FFFFFF" stroke="#E9E1D2" strokeWidth="0.5" />
      ))}

      {/* belt + buckle */}
      <path d="M-36 -108 L46 -113 L47 -102 L-36 -98Z" fill="#1F1613" />
      <path d="M-36 -107 L46 -112" stroke="rgba(255,255,255,0.18)" strokeWidth="1" />
      <rect x="29" y="-115" width="15" height="17" rx="2.5" fill="none" stroke="#D9AE4B" strokeWidth="3" />
      <rect x="33" y="-110" width="7" height="8" fill="#B8862F" opacity="0.7" />
      <path d="M31 -113 L35 -113" stroke="#FFF0B8" strokeWidth="1" />

      {/* collar */}
      <ellipse cx="4" cy="-153" rx="21" ry="7.5" fill="url(#xwFur)" />

      {/* head */}
      <circle cx="8" cy="-180" r="19" fill="url(#xwSkin)" />
      <path d="M-8 -172 Q-2 -162 12 -164" stroke="rgba(150,80,60,0.18)" strokeWidth="3" fill="none" strokeLinecap="round" />
      <ellipse cx="-6" cy="-180" rx="3.5" ry="5.5" fill="#DDA283" />
      <ellipse cx="-6.5" cy="-180" rx="1.6" ry="3" fill="#C98568" />
      <path d="M-10 -192 C-16 -184 -14 -176 -8 -170 C-4 -178 -4 -186 -6 -192Z" fill="#FFFFFF" stroke="#EDE4D4" strokeWidth="0.6" />

      {/* beard */}
      <path
        d="M-6 -186 C-12 -170 -10 -148 10 -138 C28 -132 40 -148 34 -168 C30 -163 24 -166 22 -172 C16 -166 6 -167 0 -174 Z"
        fill="url(#xwFur)" stroke="#E6DDCC" strokeWidth="0.8"
      />
      {beardFur.map((d, i) => (
        <path key={i} d={d} stroke="#E3DACA" strokeWidth="1.1" fill="none" strokeLinecap="round" />
      ))}
      {/* moustache, nose, cheek, eye, brow */}
      <path d="M27 -173 C20 -166 8 -167 2 -172 C10 -178 22 -178 27 -173Z" fill="#FFFFFF" stroke="#E6DDCC" strokeWidth="0.7" />
      <path d="M26 -172 C30 -170 31 -166 29 -164" stroke="#E3DACA" strokeWidth="1.2" fill="none" strokeLinecap="round" />
      <ellipse cx="28" cy="-179" rx="5.5" ry="4.5" fill="#E8A085" />
      <ellipse cx="29.4" cy="-180.4" rx="1.6" ry="1.2" fill="rgba(255,255,255,0.45)" />
      <ellipse cx="19" cy="-176" rx="7" ry="5" fill="rgba(224,110,100,0.32)" />
      {/* eye with lid + highlight */}
      <path d="M13.5 -186.5 Q18 -190 22.5 -186.5" stroke="#B57F67" strokeWidth="1" fill="none" strokeLinecap="round" />
      <ellipse cx="18" cy="-186" rx="1.9" ry="2.3" fill="#2E211B" />
      <circle cx="18.6" cy="-186.8" r="0.6" fill="#FFFFFF" />
      <path d="M12 -192 Q18 -195 24 -191" stroke="#FFFFFF" strokeWidth="2.6" strokeLinecap="round" fill="none" />
      {/* round gold spectacles */}
      <circle cx="19" cy="-186" r="6.6" fill="rgba(255,255,255,0.14)" stroke="#D9AE4B" strokeWidth="1.1" />
      <path d="M12.5 -186 L-4 -184" stroke="#D9AE4B" strokeWidth="1" strokeLinecap="round" />
      <path d="M15 -189 Q17 -191 20 -190" stroke="rgba(255,255,255,0.8)" strokeWidth="0.9" fill="none" strokeLinecap="round" />

      {/* hat dome + fur band */}
      <path d="M-12 -203 C-12 -228 14 -242 34 -230 C42 -225 40 -210 30 -203Z" fill="url(#xwHat)" />
      <path d="M2 -236 C10 -228 16 -216 18 -204" stroke="rgba(255,255,255,0.18)" strokeWidth="2" fill="none" />
      <path d="M-6 -214 Q10 -224 28 -218" stroke="rgba(0,0,0,0.14)" strokeWidth="1.4" fill="none" />
      <rect x="-14" y="-206" width="46" height="14" rx="7" fill="url(#xwFur)" />
      {[-9, -2, 5, 12, 19, 26].map((fx, i) => (
        <circle key={i} cx={fx} cy={-199 + (i % 2 ? 2 : -1)} r="4.4" fill="#FFFFFF" stroke="#E9E1D2" strokeWidth="0.5" />
      ))}
    </>
  );
}

// ---- Santa: working arm (drawn in front of the bouquet) ----
function SantaArm() {
  return (
    <g transform="translate(4 -142)">
      <g className="xw-a xw-upper">
        <rect x="-9.5" y="-5" width="19" height="48" rx="9.5" fill="url(#xwCoat)" />
        <path d="M-5 4 Q-3 22 -6 38" stroke="rgba(0,0,0,0.15)" strokeWidth="1.6" fill="none" />
        <path d="M5 6 Q7 20 4 36" stroke="rgba(255,200,200,0.16)" strokeWidth="1.6" fill="none" />
        <g transform="translate(0 42)">
          <g className="xw-a xw-fore">
            <rect x="-8.5" y="-5" width="17" height="38" rx="8.5" fill="url(#xwCoat)" />
            <rect x="-10.5" y="24" width="21" height="11" rx="5.5" fill="url(#xwFur)" />
            {[-6, 0, 6].map((fx) => (
              <circle key={fx} cx={fx} cy="29.5" r="3.6" fill="#FFFFFF" stroke="#E9E1D2" strokeWidth="0.5" />
            ))}
            {/* leather glove with thumb + fingers */}
            <ellipse cx="0" cy="42" rx="8" ry="9.5" fill="#241A17" />
            <ellipse cx="7.5" cy="39" rx="3.2" ry="5.2" transform="rotate(-24 7.5 39)" fill="#241A17" />
            <path d="M-4 46 L-4 51 M0 47 L0 52 M4 46 L4 51" stroke="rgba(255,255,255,0.12)" strokeWidth="0.9" strokeLinecap="round" />
            <ellipse cx="-2.4" cy="38.5" rx="2.4" ry="4" fill="rgba(255,255,255,0.2)" />
          </g>
        </g>
      </g>
    </g>
  );
}

// =====================================================
// SCENE
// =====================================================

const ARCH = 'M62 302 V152 A93 93 0 0 1 248 152 V302 Z';

function WorkshopScene({ logoSrc, brandName, logoOk, onLogoError }) {
  return (
    <svg
      viewBox="0 0 1000 460"
      preserveAspectRatio="xMidYMid slice"
      role="img"
      aria-label={`Santa walks into the ${brandName} flower workshop, lifts a bouquet from the table and ties it with a Christmas ribbon`}
      className="xw-scene-svg"
    >
      <defs>
        <linearGradient id="xwWall" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FBF6EC" /><stop offset="1" stopColor="#EFE2CB" />
        </linearGradient>
        <linearGradient id="xwFloor" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#DDC399" /><stop offset="1" stopColor="#BC9968" />
        </linearGradient>
        <linearGradient id="xwWood" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#CFA777" /><stop offset="1" stopColor="#A87E4E" />
        </linearGradient>
        <linearGradient id="xwWoodD" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#B38A5A" /><stop offset="1" stopColor="#8F6A3F" />
        </linearGradient>
        <linearGradient id="xwGlass" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#D9E8F2" /><stop offset="1" stopColor="#F6F9F8" />
        </linearGradient>
        <linearGradient id="xwCoat" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#CC333D" /><stop offset="0.55" stopColor="#AE212B" /><stop offset="1" stopColor="#861319" />
        </linearGradient>
        <linearGradient id="xwHat" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#D43A44" /><stop offset="1" stopColor="#8F1A22" />
        </linearGradient>
        <linearGradient id="xwFur" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFFFFF" /><stop offset="1" stopColor="#ECE4D5" />
        </linearGradient>
        <linearGradient id="xwTrouser" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#8E1822" /><stop offset="1" stopColor="#650E15" />
        </linearGradient>
        <linearGradient id="xwBoot" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3B2B26" /><stop offset="1" stopColor="#140D0B" />
        </linearGradient>
        <radialGradient id="xwSkin" cx="40%" cy="35%" r="75%">
          <stop offset="0" stopColor="#F7D6B8" /><stop offset="1" stopColor="#E3A98A" />
        </radialGradient>
        <linearGradient id="xwVase" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#F9F1E2" /><stop offset="0.6" stopColor="#EADBBF" /><stop offset="1" stopColor="#D2BE98" />
        </linearGradient>
        <linearGradient id="xwPaper" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#F3E7CD" /><stop offset="1" stopColor="#DEC9A0" />
        </linearGradient>
        <linearGradient id="xwKraft" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#E2C79A" /><stop offset="0.5" stopColor="#CFAE7A" /><stop offset="1" stopColor="#B8935D" />
        </linearGradient>
        <linearGradient id="xwTissue" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FBE9EA" /><stop offset="1" stopColor="#F0CDD1" />
        </linearGradient>
        <linearGradient id="xwPlaque" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFFBF1" /><stop offset="1" stopColor="#F2E5C8" />
        </linearGradient>
        <linearGradient id="xwWarm" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FFE9B8" stopOpacity="0.22" /><stop offset="0.5" stopColor="#FFE9B8" stopOpacity="0" /><stop offset="1" stopColor="#FFB070" stopOpacity="0.12" />
        </linearGradient>
        <linearGradient id="xwCandle" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#FFF9EA" /><stop offset="1" stopColor="#EBDCC0" />
        </linearGradient>
        <radialGradient id="xwAmar" cx="50%" cy="100%" r="100%">
          <stop offset="0" stopColor="#FFFFFF" /><stop offset="0.35" stopColor="#E85C68" /><stop offset="1" stopColor="#B0182A" />
        </radialGradient>
        <radialGradient id="xwFlame" cx="50%" cy="80%" r="70%">
          <stop offset="0" stopColor="#FFF6C8" /><stop offset="0.5" stopColor="#FFC85A" /><stop offset="1" stopColor="#F0862A" />
        </radialGradient>
        <radialGradient id="xwGlow">
          <stop offset="0" stopColor="#FFDF9A" stopOpacity="0.85" />
          <stop offset="0.45" stopColor="#FFCF7A" stopOpacity="0.28" />
          <stop offset="1" stopColor="#FFCF7A" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="xwRedB" cx="35%" cy="30%" r="75%">
          <stop offset="0" stopColor="#F07A84" /><stop offset="0.55" stopColor="#B3202A" /><stop offset="1" stopColor="#6E0F16" />
        </radialGradient>
        <radialGradient id="xwGoldB" cx="35%" cy="30%" r="75%">
          <stop offset="0" stopColor="#FFF0B8" /><stop offset="0.55" stopColor="#D9AE4B" /><stop offset="1" stopColor="#8F6A1C" />
        </radialGradient>
        <radialGradient id="xwTreeGlow">
          <stop offset="0" stopColor="#FFE2A0" stopOpacity="0.45" /><stop offset="1" stopColor="#FFE2A0" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="xwRay" x1="0" y1="0" x2="0.7" y2="1">
          <stop offset="0" stopColor="#FFFBEA" stopOpacity="0.6" /><stop offset="1" stopColor="#FFFBEA" stopOpacity="0" />
        </linearGradient>
        <radialGradient id="xwVig" cx="50%" cy="50%" r="75%">
          <stop offset="0.6" stopColor="#5A3C1A" stopOpacity="0" /><stop offset="1" stopColor="#5A3C1A" stopOpacity="0.26" />
        </radialGradient>
        <filter id="xwB1" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="1" /></filter>
        <filter id="xwB3" x="-30%" y="-60%" width="160%" height="220%"><feGaussianBlur stdDeviation="3" /></filter>
        <filter id="xwB6" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="6" /></filter>
        <clipPath id="xwWin"><path d={ARCH} /></clipPath>
      </defs>

      <g className="xw-a xw-stage">
        {/* ---------- room ---------- */}
        <rect width="1000" height="362" fill="url(#xwWall)" />
        <circle cx="155" cy="190" r="230" fill="url(#xwGlow)" opacity="0.5" />
        {/* soft bokeh lights for depth */}
        {BOKEH.map(([bx, by, br], i) => (
          <circle key={i} cx={bx} cy={by} r={br} fill="#FFE2A0" opacity="0.28" filter="url(#xwB6)" />
        ))}
        {/* wainscot */}
        <rect y="268" width="1000" height="94" fill="rgba(255,255,255,0.35)" />
        <rect y="266" width="1000" height="5" fill="#EBDDC2" />
        {Array.from({ length: 13 }, (_, i) => (
          <rect key={i} x={20 + i * 78} y="280" width="62" height="70" rx="2" fill="none" stroke="rgba(190,165,120,0.4)" strokeWidth="1.2" />
        ))}
        <rect y="358" width="1000" height="6" fill="#E3D2B0" />
        {/* floor */}
        <rect y="362" width="1000" height="98" fill="url(#xwFloor)" />
        {[372, 388, 408, 434].map((y, i) => (
          <line key={y} x1="0" y1={y} x2="1000" y2={y + (i % 2 ? 1 : 0)} stroke="rgba(90,60,30,0.16)" strokeWidth="1" />
        ))}
        {Array.from({ length: 22 }, (_, i) => {
          const row = i % 4;
          const ys = [362, 372, 388, 408];
          const hs = [10, 16, 20, 26];
          const x = (i * 97 + row * 41) % 1000;
          return <line key={i} x1={x} y1={ys[row]} x2={x + (row - 1.5) * 2} y2={ys[row] + hs[row]} stroke="rgba(90,60,30,0.14)" strokeWidth="1" />;
        })}
        {/* window light on floor */}
        <path d="M70 312 L240 312 L400 460 L130 460Z" fill="url(#xwRay)" opacity="0.75" />
        {/* rug under the worktable */}
        <ellipse cx="560" cy="425" rx="252" ry="24" fill="#8E2A2A" opacity="0.5" />
        <ellipse cx="560" cy="425" rx="240" ry="20" fill="none" stroke="#E8C766" strokeWidth="1.2" strokeDasharray="5 4" opacity="0.7" />

        {/* ---------- window ---------- */}
        <path d={ARCH} fill="url(#xwGlass)" />
        <g clipPath="url(#xwWin)">
          <path d="M62 262 Q120 226 170 248 T248 236 V302 H62Z" fill="#E7EFF4" />
          {[[90, 40], [116, 54], [204, 46], [228, 38]].map(([px, h], i) => (
            <path key={i} d={`M${px} 262 L${px - 9} ${262 - h * 0.45} L${px - 5} ${262 - h * 0.45} L${px - 12} ${262 - h * 0.8} L${px} ${262 - h} L${px + 12} ${262 - h * 0.8} L${px + 5} ${262 - h * 0.45} L${px + 9} ${262 - h * 0.45}Z`} fill="#BFD0DA" opacity="0.85" />
          ))}
          <path d="M62 282 Q150 262 248 280 V302 H62Z" fill="#FFFFFF" />
          {[[100, 78], [152, 92], [214, 70]].map(([px, h], i) => (
            <g key={i}>
              <path d={`M${px} 284 L${px - 14} ${284 - h * 0.4} L${px - 8} ${284 - h * 0.4} L${px - 18} ${284 - h * 0.72} L${px - 9} ${284 - h * 0.72} L${px} ${284 - h} L${px + 9} ${284 - h * 0.72} L${px + 18} ${284 - h * 0.72} L${px + 8} ${284 - h * 0.4} L${px + 14} ${284 - h * 0.4}Z`} fill="#8FA6B3" />
              <path d={`M${px} ${284 - h} L${px - 9} ${284 - h * 0.72} L${px + 9} ${284 - h * 0.72}Z`} fill="#F4F8FA" opacity="0.8" />
            </g>
          ))}
          {WIN_SNOW.map((s, i) => (
            <g key={i} transform={`translate(${s.x} 0)`}>
              <circle className="xw-wsnow" cx="0" cy="0" r={s.r} fill="#fff" style={{ animationDelay: `${s.d}s`, animationDuration: `${s.dur}s`, '--dx': `${s.dx}px` }} />
            </g>
          ))}
          <path d={ARCH} fill="none" stroke="#FFFFFF" strokeWidth="16" opacity="0.4" filter="url(#xwB6)" />
        </g>
        <path d={ARCH} fill="none" stroke="#F7F0E2" strokeWidth="14" />
        <path d={ARCH} fill="none" stroke="#D8C6A2" strokeWidth="1.4" transform="translate(0 0)" />
        <path d="M155 59 V302 M62 152 H248 M62 227 H248" stroke="#F7F0E2" strokeWidth="5" />
        <rect x="48" y="302" width="214" height="13" rx="3" fill="#EFE3CA" />
        <rect x="48" y="315" width="214" height="4" fill="rgba(90,60,30,0.14)" />
        {/* sill: candles + sprig */}
        <Candle x={90} y={302} h={30} delay={0} />
        <Candle x={108} y={302} h={20} delay={0.5} />
        <Candle x={210} y={302} h={26} delay={0.9} />
        <Candle x={228} y={302} h={18} delay={0.3} />
        <g stroke="#2F4A24" strokeWidth="2.2" strokeLinecap="round">
          <path d="M130 302 L152 290 M140 302 L170 292 M150 302 L186 300" />
        </g>
        <circle cx="168" cy="297" r="4.5" fill="#8A5A36" /><circle cx="180" cy="299" r="3.8" fill="#7A4C2C" />

        {/* ---------- christmas tree ---------- */}
        <circle cx={TREE_CX} cy="220" r="170" fill="url(#xwTreeGlow)" />
        <g filter="url(#xwB1)">
          <rect x={TREE_CX - 6} y="370" width="12" height="20" fill="#5A3B1E" />
          {[3, 2, 1, 0].map((ti) => (
            <g key={ti}>
              <path d={TREE_PATHS[ti]} fill="#2D4E24" />
              <path d={TREE_PATHS[ti]} fill="rgba(0,0,0,0.12)" transform="translate(5 3)" />
              <path d={TREE_PATHS[ti]} fill="#3C6430" opacity="0.85" transform="translate(-2 -1)" />
              {TREE_NEEDLES[ti].map((n, k) => (
                <line key={k} x1={r1(n.x1)} y1={r1(n.y1)} x2={r1(n.x2)} y2={r1(n.y2)} stroke={['#5F8A47', '#2A4A21', '#6F9A55'][n.c]} strokeWidth="1.6" strokeLinecap="round" />
              ))}
            </g>
          ))}
        </g>
        {TREE_BAUBLES.map((b, i) => (
          <g key={i}>
            <line x1={r1(b.x)} y1={b.y - 9} x2={r1(b.x)} y2={b.y - 5} stroke="#B8964E" strokeWidth="1" />
            <circle cx={r1(b.x)} cy={b.y} r="5.5" fill={b.c === 'r' ? 'url(#xwRedB)' : 'url(#xwGoldB)'} />
            <ellipse cx={r1(b.x - 1.8)} cy={b.y - 2} rx="1.4" ry="2" fill="#fff" opacity="0.6" />
          </g>
        ))}
        {TREE_LIGHTS.map((l, i) => (
          <g key={i}>
            <circle cx={r1(l.x)} cy={r1(l.y)} r="6" fill="url(#xwGlow)" />
            <circle className="xw-bulb" style={{ animationDelay: `${-l.g * 1}s` }} cx={r1(l.x)} cy={r1(l.y)} r="1.8" fill="#FFF3CF" />
          </g>
        ))}
        <g transform={`translate(${TREE_CX} 56)`}>
          <circle r="16" fill="url(#xwGlow)" />
          <path d="M0 -12 L3.4 -3.6 L12 -3.6 L5 2 L7.6 11 L0 5.6 L-7.6 11 L-5 2 L-12 -3.6 L-3.4 -3.6Z" fill="url(#xwGoldB)" stroke="#B8862F" strokeWidth="0.6" />
        </g>
        <ellipse cx={TREE_CX} cy="386" rx="124" ry="13" fill="#F6EFE2" />
        <ellipse cx={TREE_CX} cy="386" rx="124" ry="13" fill="none" stroke="#D9C9A8" strokeWidth="1" />
        <Gift x={786} y={356} w={46} h={36} box="#B3202A" rib="#E8C766" bow="#E8C766" />
        <Gift x={842} y={366} w={38} h={26} box="#F4EDDD" rib="#2F4A24" bow="#3F6B33" />
        <Gift x={888} y={350} w={40} h={42} box="#2F5A2C" rib="#B3202A" bow="#C62832" />

        {/* ---------- wall decor: wreath + shelf ---------- */}
        <g transform="translate(560 112)">
          <circle r="42" fill="url(#xwGlow)" opacity="0.5" />
          <circle r="28" fill="none" stroke="#2A4521" strokeWidth="15" />
          <circle r="28" fill="none" stroke="#4C7036" strokeWidth="8" strokeDasharray="3 4" />
          <circle r="28" fill="none" stroke="#6C9552" strokeWidth="3" strokeDasharray="2 6" />
          {Array.from({ length: 9 }, (_, i) => {
            const a = (i / 9) * Math.PI * 2;
            return <circle key={i} cx={r1(Math.cos(a) * 28)} cy={r1(Math.sin(a) * 28)} r="2.6" fill="#B3202A" />;
          })}
          <path d="M0 26 C-12 14 -22 24 -15 32 C-9 38 -2 33 0 26Z M0 26 C12 14 22 24 15 32 C9 38 2 33 0 26Z" fill="#C62832" />
          <path d="M-2 30 L-9 46 L-3 42 L-1 49Z M2 30 L9 46 L3 42 L1 49Z" fill="#8F1822" />
          <circle cy="28" r="3.6" fill="#8F1822" />
        </g>
        <rect x="440" y="176" width="256" height="9" rx="2" fill="url(#xwWood)" />
        <rect x="440" y="185" width="256" height="3" fill="rgba(90,60,30,0.2)" />
        <path d="M462 185 H474 V204 Z M662 185 H674 V204 Z" fill="#A87E4E" />
        <Lantern x={482} y={176} delay={0.2} />
        <Lantern x={656} y={176} delay={0.8} />
        <Candle x={548} y={176} h={26} glow={false} delay={0.1} />
        <Candle x={566} y={176} h={36} glow={false} delay={0.6} />
        <Candle x={584} y={176} h={20} glow={false} delay={1.1} />
        <path d="M610 176 Q612 163 625 163 Q638 163 640 176Z" fill="rgba(235,245,250,0.7)" stroke="#CFDCE3" strokeWidth="1" />
        <circle cx="618" cy="168" r="5.5" fill="url(#xwRedB)" /><circle cx="630" cy="168" r="5.5" fill="url(#xwGoldB)" />
        <circle cx="624" cy="162" r="5.5" fill="url(#xwRedB)" />

        {/* ---------- BRAND SIGN (your logo) hanging below the shelf ---------- */}
        <g className="xw-sign">
          {/* hung on the wall beside the window, from a gold nail */}
          <path d="M352 98 L298 134 M352 98 L406 134" stroke="#B8964E" strokeWidth="1.6" fill="none" />
          <circle cx="352" cy="98" r="3" fill="#D9AE4B" stroke="#8F6A1C" strokeWidth="0.8" />
          <circle cx="298" cy="134" r="2" fill="#D9AE4B" /><circle cx="406" cy="134" r="2" fill="#D9AE4B" />
          {logoOk ? (
            <>
              {/* your imported Let's Talk Flowers board, hung directly on the wall */}
              <ellipse cx="352" cy="196" rx="74" ry="4" fill="rgba(60,40,20,0.2)" filter="url(#xwB3)" />
              <image
                href={logoSrc}
                x="270" y="130" width="164" height="62"
                preserveAspectRatio="xMidYMid meet"
                onError={onLogoError}
                style={{ filter: 'drop-shadow(0 3px 4px rgba(60,40,20,0.35))' }}
              />
            </>
          ) : (
            <g transform="translate(272 128) scale(0.74) translate(-452 -214)">
              <rect x="452" y="214" width="216" height="78" rx="10" fill="url(#xwPlaque)" stroke="#C9A24D" strokeWidth="3" />
              <rect x="459" y="221" width="202" height="64" rx="6" fill="none" stroke="#E8D6A6" strokeWidth="1.2" />
              <text x="560" y="262" textAnchor="middle" fontSize="22" fontStyle="italic" fill="#2F4A24" fontFamily="Georgia, 'Times New Roman', serif">
                {brandName}
              </text>
            </g>
          )}
          {/* little holly on the corner of the sign */}
          <g transform="translate(434 138)">
            <path d="M0 0 C-8 -4 -14 2 -10 8 C-6 8 -2 6 0 0Z" fill="#3F6B33" />
            <path d="M0 0 C8 -4 14 2 10 8 C6 8 2 6 0 0Z" fill="#4C7036" />
            <circle cx="-1.5" cy="3" r="2.8" fill="#B3202A" /><circle cx="2" cy="4" r="2.4" fill="#C62832" />
          </g>
        </g>

        {/* ---------- garland across the top ---------- */}
        {SWAGS.map((sw, si) => (
          <g key={si}>
            <g filter="url(#xwB1)">
              {sw.back.map((n, k) => (
                <line key={k} x1={r1(n.x1)} y1={r1(n.y1)} x2={r1(n.x2)} y2={r1(n.y2)} stroke={GARLAND_BACK[n.c % 2]} strokeWidth="3.2" strokeLinecap="round" />
              ))}
            </g>
            <path d={sw.path} stroke="#4A3820" strokeWidth="3" fill="none" />
            {sw.front.map((n, k) => (
              <line key={k} x1={r1(n.x1)} y1={r1(n.y1)} x2={r1(n.x2)} y2={r1(n.y2)} stroke={GARLAND_FRONT[n.c]} strokeWidth="2.1" strokeLinecap="round" />
            ))}
            {[0.15, 0.3, 0.7, 0.85].map((t, k) => {
              const [x, y] = sw.pt(t);
              return (
                <g key={k}>
                  <circle cx={r1(x)} cy={r1(y + 7)} r="8" fill="url(#xwGlow)" />
                  <circle className="xw-bulb" style={{ animationDelay: `${-(k + si) * 0.8}s` }} cx={r1(x)} cy={r1(y + 7)} r="2" fill="#FFF3CF" />
                </g>
              );
            })}
            {[0.38, 0.62].map((t, k) => {
              const [x, y] = sw.pt(t);
              return [[-4, 7], [3, 9], [0, 14]].map(([dx, dy], j) => (
                <g key={`${k}${j}`}>
                  <circle cx={r1(x + dx)} cy={r1(y + dy)} r="3.1" fill="#A81F2A" />
                  <circle cx={r1(x + dx - 1)} cy={r1(y + dy - 1)} r="0.9" fill="#EE8D95" />
                </g>
              ));
            })}
            {(() => {
              const [x, y] = sw.pt(0.5);
              const red = si % 2 === 0;
              return (
                <g>
                  <line x1={r1(x)} y1={r1(y)} x2={r1(x)} y2={r1(y + 12)} stroke="#B8964E" strokeWidth="1" />
                  <rect x={r1(x - 2.6)} y={r1(y + 10)} width="5.2" height="4" rx="1" fill="#D9AE4B" />
                  <circle cx={r1(x)} cy={r1(y + 22)} r="9" fill={red ? 'url(#xwRedB)' : 'url(#xwGoldB)'} />
                  <ellipse cx={r1(x - 3)} cy={r1(y + 18.5)} rx="2" ry="3" fill="#fff" opacity="0.55" />
                </g>
              );
            })()}
          </g>
        ))}

        {/* ---------- worktable ---------- */}
        <ellipse cx="560" cy="408" rx="196" ry="9" fill="rgba(60,40,20,0.22)" filter="url(#xwB3)" />
        <rect x="392" y="344" width="12" height="62" rx="2" fill="url(#xwWoodD)" />
        <rect x="716" y="344" width="12" height="62" rx="2" fill="url(#xwWoodD)" />
        <rect x="386" y="328" width="348" height="16" rx="2" fill="url(#xwWoodD)" />
        <rect x="378" y="318" width="364" height="11" rx="3" fill="url(#xwWood)" />
        <rect x="378" y="318" width="364" height="2.4" rx="1" fill="rgba(255,255,255,0.35)" />
        <path d="M400 323 H520 M560 324 H700" stroke="rgba(90,60,30,0.2)" strokeWidth="1" />
        {/* red table runner */}
        <rect x="470" y="318" width="170" height="3.4" fill="#A3182A" opacity="0.85" />

        {/* tabletop details: spools, kraft sheet, scissors, loose stems, gift, poinsettia */}
        <g>
          <ellipse cx="452" cy="317" rx="13" ry="3" fill="rgba(60,40,20,0.25)" />
          <rect x="440" y="299" width="24" height="18" rx="3" fill="url(#xwRedB)" />
          <rect x="437" y="297" width="30" height="4" rx="2" fill="#D9AE4B" />
          <rect x="437" y="315" width="30" height="4" rx="2" fill="#D9AE4B" />
          <ellipse cx="478" cy="317" rx="12" ry="3" fill="rgba(60,40,20,0.25)" />
          <rect x="467" y="303" width="22" height="14" rx="3" fill="url(#xwGoldB)" />
          <rect x="464" y="301" width="28" height="4" rx="2" fill="#B8862F" />
          <rect x="464" y="315" width="28" height="4" rx="2" fill="#B8862F" />
          <path d="M489 309 Q510 316 540 313" stroke="#B3202A" strokeWidth="2.2" fill="none" strokeLinecap="round" />
        </g>
        <path d="M520 318 L600 318 L592 312 L528 312Z" fill="url(#xwKraft)" stroke="#BFA070" strokeWidth="0.8" />
        <g stroke="#7A8088" strokeWidth="2" strokeLinecap="round" fill="none">
          <path d="M610 316 L636 304 M610 306 L636 316" />
        </g>
        <circle cx="607" cy="318" r="3" fill="none" stroke="#B3202A" strokeWidth="1.8" />
        <circle cx="607" cy="309" r="3" fill="none" stroke="#B3202A" strokeWidth="1.8" />
        <g stroke="#3F5E2C" strokeWidth="2" strokeLinecap="round">
          <path d="M650 316 L672 308 M654 318 L676 314" />
        </g>
        <Leaf x={650} y={317} a={70} l={12} w={4} />
        <Rose x={662} y={310} r={5.5} base="#92142A" mid="#C42336" hi="#E0485A" />
        <Gift x={684} y={286} w={32} h={32} box="#2F5A2C" rib="#E8C766" bow="#E8C766" />
        {/* poinsettia */}
        <g transform="translate(724 318)">
          <path d="M-12 0 L-10 -16 H10 L12 0Z" fill="#F2E6D0" stroke="#D2BE98" />
          {[-60, -30, 0, 30, 60, -80, 80].map((a, i) => (
            <path key={i} d="M0 -14 C-8 -22 -7 -36 0 -42 C7 -36 8 -22 0 -14Z" transform={`rotate(${a} 0 -14)`} fill={i % 2 ? '#B3202A' : '#C62832'} />
          ))}
          <circle cx="0" cy="-20" r="3" fill="#E8C766" />
        </g>

        {/* ---------- main vase: back, greens that stay, then the bouquet ---------- */}
        <g stroke="#2F4A24" strokeWidth="2.4" strokeLinecap="round">
          <path d="M406 290 L388 262 M406 290 L426 258 M406 290 L399 250 M406 290 L414 248" />
        </g>
        <path d="M388 262 L383 258 M388 262 L382 264 M426 258 L432 254 M426 258 L433 261" stroke="#4C7036" strokeWidth="1.6" strokeLinecap="round" />
        <circle cx="397" cy="252" r="2.6" fill="#B3202A" /><circle cx="418" cy="250" r="2.6" fill="#B3202A" />
        <path d="M392 289 H420 L423 304 Q423 318 406 318 Q389 318 389 304 Z" fill="url(#xwVase)" stroke="#CDB88C" strokeWidth="1" />
        <path d="M395 296 Q393 308 398 314" stroke="rgba(255,255,255,0.6)" strokeWidth="2" fill="none" strokeLinecap="round" />
        <rect x="390" y="287" width="32" height="4" rx="2" fill="url(#xwGoldB)" />

        {/* bouquet: grip point at the vase, then follows Santa's hand */}
        <g transform="translate(406 273.5)">
          <g className="xw-a xw-bouq">
            <g transform="scale(0.7)">
              <Bouquet />
            </g>
          </g>
        </g>

        {/* ---------- SANTA ---------- */}
        <g transform="translate(330 412)">
          <g className="xw-a xw-walk">
            <ellipse cx="4" cy="2" rx="46" ry="6" fill="rgba(50,30,10,0.3)" filter="url(#xwB3)" />
            <g transform="scale(0.88)">
              <SantaLegs />
              <g className="xw-a xw-bob">
                <SantaTorso />
              </g>
            </g>
          </g>
        </g>

        {/* working arm: in front of the bouquet so the glove holds it */}
        <g transform="translate(330 412)">
          <g className="xw-a xw-walk">
            <g transform="scale(0.88)">
              <g className="xw-a xw-bob">
                <SantaArm />
              </g>
            </g>
          </g>
        </g>

        {/* sparkles once the gift is ready */}
        <g className="xw-a xw-sparkwin">
          <g transform="translate(366 262)"><g className="xw-tw" style={{ animationDelay: '0s' }}><path d={STAR} fill="#E3B955" /></g></g>
          <g transform="translate(414 256)"><g className="xw-tw" style={{ animationDelay: '0.6s' }}><path d={STAR} fill="#F0D27A" /></g></g>
          <g transform="translate(390 236)"><g className="xw-tw" style={{ animationDelay: '1.1s' }}><path d={STAR} fill="#E3B955" /></g></g>
          <g transform="translate(424 282)"><g className="xw-tw" style={{ animationDelay: '0.3s' }}><path d={STAR} fill="#F0D27A" transform="scale(0.7)" /></g></g>
        </g>

        {/* foreground snow + warm light + soft vignette */}
        {FG_SNOW.map((s, i) => (
          <g key={i} transform={`translate(${s.x} 0)`}>
            <circle
              className="xw-fsnow" cx="0" cy="0" r={s.r} fill="#fff"
              filter={s.blur ? 'url(#xwB1)' : undefined}
              style={{ animationDelay: `${s.d}s`, animationDuration: `${s.dur}s`, '--dx': `${s.dx}px` }}
            />
          </g>
        ))}
        <rect width="1000" height="460" fill="url(#xwWarm)" pointerEvents="none" />
        <rect width="1000" height="460" fill="url(#xwVig)" pointerEvents="none" />
      </g>
    </svg>
  );
}

// =====================================================
// SECTION PIECES
// =====================================================

function Branch({ className = '', style }) {
  const stem = `M${B0[0]} ${B0[1]} C${B1[0]} ${B1[1]} ${B2[0]} ${B2[1]} ${B3[0]} ${B3[1]}`;
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 300 130"
      className={`xw-branch ${className}`}
      style={{ filter: 'drop-shadow(0 1px 1.5px rgba(70,90,120,0.35))', ...style }}
    >
      {BRANCH.back.map((n, i) => (
        <line key={`b${i}`} x1={n.x1} y1={n.y1} x2={n.x2} y2={n.y2} stroke="#243B1B" strokeWidth="3.2" strokeLinecap="round" />
      ))}
      <path d={stem} stroke="#4A3820" strokeWidth="3.2" strokeLinecap="round" fill="none" />
      {BRANCH.front.map((n, i) => (
        <line key={`f${i}`} x1={n.x1} y1={n.y1} x2={n.x2} y2={n.y2} stroke={n.c} strokeWidth="2.3" strokeLinecap="round" />
      ))}
      {BRANCH.snow.map((n, i) => (
        <line key={`s${i}`} x1={n.x1} y1={n.y1} x2={n.x2} y2={n.y2} stroke="#fff" strokeWidth="2.6" strokeLinecap="round" opacity="0.95" />
      ))}
      <path d={stem} stroke="#fff" strokeWidth="2" strokeLinecap="round" fill="none" opacity="0.9" transform="translate(0,-2)" />
      {[0.42, 0.55, 0.68].map((t, i) => {
        const [x, y] = bz(t);
        return (
          <g key={i}>
            <circle cx={x + 1} cy={y + 7} r="3.8" fill="#A81F2A" />
            <circle cx={x - 0.1} cy={y + 5.8} r="1.1" fill="#EE8D95" />
          </g>
        );
      })}
    </svg>
  );
}

function HangingBaubles() {
  return (
    <div aria-hidden="true" className="xw-hangers">
      {HANGERS.map((h, i) => {
        const [c1, c2, c3] = HANGER_COLORS[h.c];
        const w = h.r * 2 + 6;
        const cx = w / 2;
        const cy = h.len + h.r + 5;
        return (
          <div key={i} className="xw-hang xw-hang-pos" style={{ left: h.left, animationDelay: h.d }}>
            <svg width={w} height={cy + h.r + 4} viewBox={`0 0 ${w} ${cy + h.r + 4}`}>
              <defs>
                <radialGradient id={`xwh${i}`} cx="35%" cy="30%" r="75%">
                  <stop offset="0" stopColor={c1} /><stop offset="0.55" stopColor={c2} /><stop offset="1" stopColor={c3} />
                </radialGradient>
              </defs>
              <line x1={cx} y1="0" x2={cx} y2={h.len + 2} stroke="#B8964E" strokeWidth="1.1" />
              <rect x={cx - h.r * 0.32} y={h.len} width={h.r * 0.64} height="6" rx="1.5" fill="#D9AE4B" />
              <circle cx={cx} cy={cy} r={h.r} fill={`url(#xwh${i})`} />
              <ellipse cx={cx - h.r * 0.34} cy={cy - h.r * 0.4} rx={h.r * 0.2} ry={h.r * 0.32} fill="#fff" opacity="0.55" />
              <path d={`M${cx - h.r * 0.9} ${cy + 1} Q${cx} ${cy + h.r * 0.4} ${cx + h.r * 0.9} ${cy + 1}`} stroke="rgba(255,255,255,0.35)" strokeWidth="1" fill="none" />
            </svg>
          </div>
        );
      })}
    </div>
  );
}

// =====================================================
// SECTION
// =====================================================

export function ChristmasWorkshop({
  products: productsProp,
  logoSrc = DEFAULT_LOGO,
  brandName = DEFAULT_BRAND,
}) {
  const rootRef = useRef(null);
  const [inView, setInView] = useState(false);
  const [fetched, setFetched] = useState(null);
  const [status, setStatus] = useState(productsProp ? 'ready' : 'loading');
  const [logoOk, setLogoOk] = useState(Boolean(logoSrc));
  const onLogoError = useCallback(() => setLogoOk(false), []);

  useEffect(() => {
    setLogoOk(Boolean(logoSrc));
  }, [logoSrc]);

  const load = useCallback(async () => {
    setStatus('loading');
    try {
      // Products of the store's real Christmas category (best sellers first); none if it has none.
      // The section shows only the first four; the collection page shows all eight.
      const { products } = await getChristmasCollection();
      setFetched(products.slice(0, 8));
      setStatus('ready');
    } catch (error) {
      console.error('Unable to load workshop products:', error);
      setStatus('error');
    }
  }, []);

  useEffect(() => {
    if (!productsProp) load();
  }, [productsProp, load]);

  // Start / pause everything only while the section is on screen.
  useEffect(() => {
    const node = rootRef.current;
    if (!node) return undefined;
    if (typeof IntersectionObserver === 'undefined') {
      setInView(true);
      return undefined;
    }
    const io = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { threshold: 0.15 });
    io.observe(node);
    return () => io.disconnect();
  }, []);

  const source = productsProp || fetched || [];

  const workshopProducts = useMemo(() => source.slice(0, WORKSHOP_PRODUCT_COUNT), [source]);
  const shopAllTo = '/christmas-holidays';

  return (
    <section
      ref={rootRef}
      aria-labelledby="xw-title"
      className="ltf xw-section"
      style={{
        '--xw-state': inView ? 'running' : 'paused',
        background: `
          radial-gradient(circle at 8% 22%, rgba(201,162,77,0.12), transparent 30%),
          radial-gradient(circle at 94% 60%, rgba(179,32,42,0.05), transparent 32%),
          linear-gradient(180deg, #FAF7F0 0%, #F8F0E3 45%, #F7EFE2 80%, #FAF7F0 100%)
        `,
      }}
    >
      <style>{CSS}</style>

      {/* snowfall over the whole section (behind content) */}
      <div aria-hidden="true" className="xw-snowlayer">
        {FLAKES.map((s) => (
          <span
            key={s.id}
            className="xw-bgflake"
            style={{
              left: `${s.left}%`,
              width: s.size,
              height: s.size,
              filter: s.size >= 5 ? 'blur(0.7px)' : undefined,
              animationDuration: `${s.dur}s, ${4 + (s.id % 3)}s`,
              animationDelay: `${s.delay}s, 0s`,
              '--dx': `${s.dx}px`,
              '--o': s.o,
            }}
          />
        ))}
      </div>

      {/* frosted pine corners + hanging baubles */}
      <Branch className="xw-branch-left" />
      <Branch className="xw-branch-right" style={{ transform: 'scaleX(-1)' }} />
      <HangingBaubles />

      <div className="xw-container">
        {/* heading */}
        <header className="xw-header">
          {logoOk && (
            <img
              src={logoSrc}
              alt={brandName}
              onError={onLogoError}
              className="xw-header-logo"
              loading="lazy"
            />
          )}
          <p className="xw-kicker">
            <span className="xw-kicker-line" />
            <span>Christmas at {brandName.replace(/'/g, '\u2019')}</span>
            <span className="xw-kicker-line" />
          </p>
          <h2 id="xw-title" className="xw-title">
            Santa&rsquo;s Flower Workshop
          </h2>
          <div className="xw-divider" aria-hidden="true">
            <span className="xw-divider-line is-left" />
            <Snowflake size={16} color="#C9A24D" />
            <span className="xw-divider-line is-right" />
          </div>
          <p className="xw-intro">
            Follow Santa as he lifts a fresh bouquet from the workshop table, wraps it in paper and ties
            a Christmas ribbon &mdash; then choose your own from the collection below.
          </p>
        </header>

        {/* scene */}
        <div
          className="xw-frame"
          style={{ background: 'linear-gradient(135deg, #F3E3B3 0%, #C9A24D 45%, #F3E3B3 100%)' }}
        >
          <div className="xw-scene">
            <WorkshopScene logoSrc={logoSrc} brandName={brandName} logoOk={logoOk} onLogoError={onLogoError} />

            <div className="xw-steps-wrap">
              <div className="xw-steps">
                <ol className="xw-steps-list">
                  {STEPS.map((label, i) => (
                    <li key={label} className={`xw-a xw-chip xw-chip${i + 1} xw-chip-box`}>
                      <span>{i + 1}</span>
                      <span>{label}</span>
                    </li>
                  ))}
                </ol>
                <div className="xw-progress">
                  <div
                    className="xw-a xw-prog xw-progress-bar"
                    style={{ transform: 'scaleX(0)' }}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* products */}
        <div className="xw-products">
          <div className="xw-products-head">
            <div>
              <p className="xw-products-kicker">
                From the workshop table
              </p>
              <h3 className="xw-products-title">Christmas Bouquets</h3>
            </div>
            <Link
              to={shopAllTo}
              className="xw-products-link"
            >
              <span>Shop All Christmas</span>
              <ChevronRight size={16} />
            </Link>
          </div>

          {status === 'loading' && <ProductGridSkeleton count={4} />}

          {status === 'error' && <ErrorState onRetry={load} />}

          {status === 'ready' && workshopProducts.length > 0 && (
            <div className="xw-grid">
              {workshopProducts.map((product) => (
                <div key={product.id} className="xw-item">
                  <ProductCard product={product} />
                </div>
              ))}
            </div>
          )}

          {status === 'ready' && workshopProducts.length === 0 && (
            <div className="xw-center">
              <p className="xw-empty-note">Products aren’t available online right now.</p>
              <Link
                to="/shop-all"
                className="xw-browse-btn"
              >
                <span>Browse All Flowers</span>
                <ChevronRight size={16} />
              </Link>
            </div>
          )}
        </div>
      </div>

      {/* soft snow drift at the bottom */}
      <svg
        aria-hidden="true"
        viewBox="0 0 1440 60"
        preserveAspectRatio="none"
        className="xw-drift"
      >
        <path
          d="M0 60 V30 C120 10 220 38 360 24 C500 10 600 40 760 26 C900 12 1020 38 1160 22 C1280 10 1370 28 1440 20 V60 Z"
          fill="#DCE4EE" opacity="0.55" transform="translate(0,-3)"
        />
        <path
          d="M0 60 V34 C120 14 220 42 360 28 C500 14 600 44 760 30 C900 16 1020 42 1160 26 C1280 14 1370 32 1440 24 V60 Z"
          fill="#FFFFFF"
        />
      </svg>
    </section>
  );
}
export default ChristmasWorkshop;