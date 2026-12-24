import { useRef } from 'react';
import { usePausedOffscreen } from './usePausedOffscreen.js';

// =====================================================
// MEMORIAL FLORALS — Sympathy hero (`heroFlorals` in occasionConfig).
//
// A low bank of white roses, lilies and hydrangea among eucalyptus and olive leaves along the foot
// of the hero, with a few plain ivory candles standing behind them, and a small spray resting at
// the foot of the photograph. Decorative: aria-hidden, never takes clicks, sits behind the copy.
// CSS motion only (occasion-decor.css); still with reduced motion.
// =====================================================

const rotations = (count, from = 0) => Array.from({ length: count }, (_, i) => from + (i * 360) / count);
const range = (count) => Array.from({ length: count }, (_, i) => i);

const ROSE_PETAL = 'M0 2C-19-3-25-25-11-32C-5-35 5-35 11-32C25-25 19-3 0 2Z';
const LILY_PETAL = 'M0 0C-12-10-15-28-3-44C-2-46 1-48 2-46C14-30 13-11 0 0Z';

// Hydrangea: small four-petal florets packed into a dome.
const FLORETS = range(26).map((i) => {
  const r = 29 * Math.sqrt((26 - i) / 26);
  const a = i * 2.4;
  return { x: +(Math.cos(a) * r).toFixed(1), y: +(Math.sin(a) * r * 0.86).toFixed(1), turn: (i * 37) % 90 };
});

// Leaves in pairs up a gently curved stem, smaller towards the tip.
const stemX = (t) => 14 * Math.sin(t * 2.2);
const LEAF_PAIRS = range(8).map((i) => {
  const t = (i + 1) / 8.4;
  return { x: +stemX(t).toFixed(1), y: +(-124 * t).toFixed(1), size: +(1.05 - t * 0.5).toFixed(2) };
});
const STEM = `M0 0${range(9).map((i) => `L${stemX(i / 8).toFixed(1)} ${(-15.6 * i).toFixed(1)}`).join('')}`;

const MIST = [[-26, -84], [-14, -98], [2, -106], [16, -96], [28, -80], [-34, -64], [36, -60], [-8, -80], [10, -76], [-20, -58], [22, -52]];

function Defs() {
  return (
    <svg className="ocx-tribute-defs" width="0" height="0">
      <defs>
        <radialGradient id="ocx-tb-rose" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="35">
          <stop offset="0.25" stopColor="#d9ceb2" />
          <stop offset="0.62" stopColor="#f4eddd" />
          <stop offset="1" stopColor="#fffdf8" />
        </radialGradient>
        <linearGradient id="ocx-tb-lily" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="-46">
          <stop offset="0" stopColor="#a9bb86" />
          <stop offset="0.34" stopColor="#eef0e0" />
          <stop offset="1" stopColor="#ffffff" />
        </linearGradient>
        <linearGradient id="ocx-tb-sage" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#b4c4ab" />
          <stop offset="1" stopColor="#7c9379" />
        </linearGradient>
        <linearGradient id="ocx-tb-olive" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#7d9471" />
          <stop offset="1" stopColor="#4c6549" />
        </linearGradient>
        <linearGradient id="ocx-tb-wax" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#d8cfba" />
          <stop offset="0.35" stopColor="#fbf6ea" />
          <stop offset="1" stopColor="#d3c9b2" />
        </linearGradient>
        <radialGradient id="ocx-tb-glow">
          <stop offset="0" stopColor="#fff6df" stopOpacity="0.5" />
          <stop offset="1" stopColor="#fff6df" stopOpacity="0" />
        </radialGradient>

        <g id="ocx-tb-rose-flower" stroke="#a89d80" strokeOpacity="0.45" strokeWidth="0.7">
          {rotations(5).map((a) => <path key={a} d={ROSE_PETAL} fill="url(#ocx-tb-rose)" transform={`rotate(${a})`} />)}
          {rotations(5, 36).map((a) => <path key={a} d={ROSE_PETAL} fill="url(#ocx-tb-rose)" transform={`rotate(${a}) scale(0.76)`} />)}
          {rotations(4, 12).map((a) => <path key={a} d={ROSE_PETAL} fill="url(#ocx-tb-rose)" transform={`rotate(${a}) scale(0.52)`} />)}
          <circle r="8.5" fill="#efe5cd" />
          <path d="M-7 1C-6-7 5-8 7-1C8 5-1 8-4 3C-6-1 0-5 3-2C5 1 1 4-1 2" fill="none" stroke="#a08f68" strokeOpacity="0.7" strokeWidth="1" strokeLinecap="round" />
        </g>

        <g id="ocx-tb-lily-flower">
          {[...rotations(3, 60), ...rotations(3)].map((a) => (
            <g key={a} transform={`rotate(${a})`}>
              <path d={LILY_PETAL} fill="url(#ocx-tb-lily)" stroke="#9aa886" strokeOpacity="0.55" strokeWidth="0.7" />
              <path d="M0-6C-1-18 0-28 1-39" fill="none" stroke="#b6c29c" strokeWidth="0.9" strokeLinecap="round" />
            </g>
          ))}
          {rotations(6, 24).map((a) => (
            <g key={a} transform={`rotate(${a})`}>
              <path d="M0 0C1-7 1-12 0-17" fill="none" stroke="#c3cfa6" strokeWidth="1" />
              <ellipse cy="-18" rx="2.7" ry="1.2" fill="#a88458" />
            </g>
          ))}
        </g>

        <g id="ocx-tb-hydrangea-flower">
          <ellipse rx="33" ry="29" fill="#c9d0b6" />
          {FLORETS.map(({ x, y, turn }) => (
            <g key={`${x},${y}`} transform={`translate(${x} ${y}) rotate(${turn})`}>
              {rotations(4).map((a) => <ellipse key={a} cy="-4.4" rx="3.9" ry="4.6" transform={`rotate(${a})`} fill="#fbfaf2" stroke="#b9c1a3" strokeOpacity="0.7" strokeWidth="0.5" />)}
              <circle r="1.2" fill="#c2cc9f" />
            </g>
          ))}
        </g>

        <g id="ocx-tb-eucalyptus-leaf">
          <path d={STEM} fill="none" stroke="#8b9c80" strokeWidth="1.6" strokeLinecap="round" />
          {LEAF_PAIRS.map(({ x, y, size }) => (
            <g key={y} transform={`translate(${x} ${y}) scale(${size})`}>
              {[-58, 62].map((a) => <ellipse key={a} cy="-13" rx="8.6" ry="12" transform={`rotate(${a})`} fill="url(#ocx-tb-sage)" stroke="#64785f" strokeOpacity="0.4" strokeWidth="0.6" />)}
            </g>
          ))}
          <ellipse cx="12" cy="-130" rx="4" ry="7" fill="url(#ocx-tb-sage)" />
        </g>

        <g id="ocx-tb-olive-leaf">
          <path d={STEM} fill="none" stroke="#5e7355" strokeWidth="1.6" strokeLinecap="round" />
          {LEAF_PAIRS.map(({ x, y, size }) => (
            <g key={y} transform={`translate(${x} ${y}) scale(${size})`}>
              {[-46, 50].map((a) => <path key={a} d="M0 0C-7-9-6-24 0-34C6-24 7-9 0 0Z" transform={`rotate(${a})`} fill="url(#ocx-tb-olive)" stroke="#93a886" strokeOpacity="0.45" strokeWidth="0.6" />)}
            </g>
          ))}
          <path d="M12-124C7-132 8-142 13-150C18-141 18-132 12-124Z" fill="url(#ocx-tb-olive)" />
        </g>

        <g id="ocx-tb-mist-leaf">
          {MIST.map(([x, y]) => <path key={`${x}`} d={`M0 0Q${x * 0.2} ${y * 0.6} ${x} ${y}`} fill="none" stroke="#93a487" strokeWidth="0.8" />)}
          {MIST.map(([x, y]) => (
            <g key={`${x}`} fill="#fdfcf6">
              <circle cx={x} cy={y} r="3.4" />
              <circle cx={x - 5} cy={y + 4} r="2.3" />
              <circle cx={x + 5} cy={y + 5} r="2.5" />
            </g>
          ))}
        </g>
      </defs>
    </svg>
  );
}

// Each spray is drawn on a 620 x 230 field that stands on the hero's lower edge.
// leaves: [kind, x, y, scale, angle]   candles: [x, top, width]   flowers: [kind, x, y, scale, angle]
const LEFT = {
  leaves: [
    ['olive', 30, 210, 1.3, -14], ['eucalyptus', 84, 216, 1.32, 8], ['mist', 142, 206, 1.05, 4], ['olive', 178, 220, 1.05, 24],
    ['eucalyptus', 250, 226, 0.98, 30], ['mist', 292, 226, 0.8, 16], ['olive', 330, 232, 0.86, 48], ['eucalyptus', 400, 238, 0.8, 58],
    ['olive', 470, 240, 0.7, 64], ['eucalyptus', 10, 226, 1, 52],
  ],
  candles: [],
  flowers: [
    ['hydrangea', 20, 166, 1.15, 0], ['rose', 262, 206, 0.86, 30], ['hydrangea', 196, 202, 1, 0], ['lily', 92, 162, 1.16, -12],
    ['rose', 146, 206, 1.12, 10], ['rose', 50, 216, 1.1, 50], ['lily', 324, 214, 0.78, 20], ['rose', 392, 226, 0.6, 0],
  ],
};
const RIGHT = {
  leaves: [
    ['olive', 592, 210, 1.3, 14], ['eucalyptus', 506, 216, 1.2, -8], ['mist', 470, 210, 1, -6], ['olive', 430, 222, 1, -26],
    ['eucalyptus', 366, 228, 0.92, -34], ['olive', 286, 234, 0.84, -50], ['eucalyptus', 210, 240, 0.76, -60], ['eucalyptus', 612, 226, 1, -50],
  ],
  candles: [[568, 80, 28], [533, 114, 30]],
  flowers: [
    ['hydrangea', 602, 172, 1.12, 0], ['rose', 356, 210, 0.84, 0], ['hydrangea', 424, 204, 0.98, 0], ['rose', 480, 206, 1.08, 30],
    ['lily', 548, 190, 1.08, 14], ['rose', 598, 218, 1, 60], ['lily', 292, 218, 0.74, -16], ['rose', 232, 228, 0.56, 0],
  ],
};
// In front of the photograph, along its lower edge.
const ARCH = {
  leaves: [
    ['olive', 250, 178, 1.1, -82], ['eucalyptus', 240, 160, 1.12, -64], ['mist', 262, 160, 0.86, -34], ['olive', 290, 150, 0.72, -26],
    ['olive', 370, 178, 1.1, 80], ['eucalyptus', 380, 160, 1.12, 62], ['mist', 356, 160, 0.86, 34], ['eucalyptus', 330, 150, 0.66, 16],
    ['eucalyptus', 270, 180, 0.8, -108], ['eucalyptus', 350, 180, 0.8, 104],
  ],
  candles: [],
  flowers: [
    ['hydrangea', 226, 166, 0.92, 0], ['hydrangea', 396, 164, 0.9, 0], ['rose', 178, 176, 0.72, 20], ['rose', 442, 176, 0.72, 50],
    ['lily', 350, 146, 0.98, 20], ['rose', 272, 152, 1.04, 0], ['rose', 372, 188, 0.86, 40], ['lily', 268, 192, 0.76, -24], ['rose', 318, 184, 1.1, 14],
  ],
};

const place = (x, y, scale, angle) => `translate(${x} ${y}) rotate(${angle}) scale(${scale})`;

function Candle({ x, top, width }) {
  return (
    <g transform={`translate(${x} ${top})`}>
      <circle cy="-14" r="58" fill="url(#ocx-tb-glow)" className="ocx-tribute-glow" />
      <rect x={-width / 2} y="0" width={width} height={236 - top} fill="url(#ocx-tb-wax)" />
      <ellipse rx={width / 2} ry="4.4" fill="#fffaf0" stroke="#d3c9b2" strokeWidth="0.7" />
      <path d="M0 0V-6" stroke="#6b6250" strokeWidth="1.2" strokeLinecap="round" />
      <path d="M0-4C-4.6-8-3.4-15 0-23C3.4-15 4.6-8 0-4Z" fill="#fbe9c0" className="ocx-tribute-flame" />
    </g>
  );
}

function Spray({ spray, className }) {
  return (
    <svg className={`ocx-tribute-spray ${className}`} viewBox="0 0 620 230">
      {spray.leaves.map(([kind, x, y, scale, angle], i) => (
        <g key={`${kind}${x}`} transform={place(x, y, scale, angle)}>
          <use href={`#ocx-tb-${kind}-leaf`} className="ocx-tribute-sway" style={{ '--sway': `${9 + (i % 4) * 1.5}s`, '--at': `${-i * 1.7}s` }} />
        </g>
      ))}
      {spray.candles.map(([x, top, width]) => <Candle key={x} x={x} top={top} width={width} />)}
      {spray.flowers.map(([kind, x, y, scale, angle]) => (
        <use key={`${kind}${x}`} href={`#ocx-tb-${kind}-flower`} transform={place(x, y, scale, angle)} className="ocx-tribute-bloom" />
      ))}
    </svg>
  );
}

/** `sprays` off leaves only the faint leaves in the corners (beside the animated tribute). */
export function HeroMemorialFlorals({ sprays = true }) {
  const ref = useRef(null);
  const paused = usePausedOffscreen(ref);
  return (
    <div ref={ref} className={`ocx-tribute${paused ? ' is-paused' : ''}`} aria-hidden="true">
      <Defs />
      {/* faint leaves in the upper corners, like shadows on a wall */}
      <svg className="ocx-tribute-shade is-left" viewBox="-70 -150 140 160"><use href="#ocx-tb-olive-leaf" /></svg>
      <svg className="ocx-tribute-shade is-right" viewBox="-70 -150 140 160"><use href="#ocx-tb-eucalyptus-leaf" /></svg>
      {sprays && (
        <>
          <Spray spray={LEFT} className="is-left" />
          <Spray spray={RIGHT} className="is-right" />
        </>
      )}
    </div>
  );
}

export function ArchFlorals() {
  const ref = useRef(null);
  const paused = usePausedOffscreen(ref);
  return (
    <div ref={ref} className={`ocx-tribute-front${paused ? ' is-paused' : ''}`} aria-hidden="true">
      <Spray spray={ARCH} className="is-arch" />
    </div>
  );
}

export default HeroMemorialFlorals;
