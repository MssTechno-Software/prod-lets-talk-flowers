import { useMemo, useRef } from 'react';
import { celebrationYear } from './Fireworks.jsx';

// =====================================================
// NEW YEAR BACKDROP — the New Year counterpart of ChristmasBackdrop.
// Same API and the same content spacing (so wrapped sections keep their layout):
//   <NewYearBackdrop> <div className="home-container"> … </div> </NewYearBackdrop>
// Champagne bunting with gilded sequins across the top, soft golden glows, twinkling
// sparkles and a slow drift of gold glitter. Decorative layers are aria-hidden and
// animations stop with "reduce motion".
// Occasion cards inside it tilt in 3D under the mouse (styles: ltf-newyear.css, section 12).
// =====================================================

const SEQUINS = [6, 14, 22, 30, 38, 46, 54, 62, 70, 78, 86, 94];
const SPARKLES = [
  { left: '6%', top: '34%', size: 18, d: '0s' },
  { left: '93%', top: '22%', size: 22, d: '-1.3s' },
  { left: '88%', top: '68%', size: 14, d: '-2.1s' },
  { left: '4%', top: '78%', size: 16, d: '-0.6s' },
  { left: '51%', top: '96%', size: 12, d: '-1.8s' },
  { left: '74%', top: '12%', size: 11, d: '-2.7s' },
  { left: '24%', top: '15%', size: 12, d: '-3.2s' },
];
const GLITTER = Array.from({ length: 22 }, (_, i) => ({
  id: i,
  left: (i * 41 + 9) % 100,
  size: 2 + (i % 3),
  dur: 14 + (i % 6) * 2.5,
  delay: -((i * 3.1) % 24),
  dx: (i % 2 ? 1 : -1) * (6 + (i % 4) * 6),
}));

// sequin y-position along each bunting swag (5 swags across the width)
const swagY = (x) => 8 + 20 * Math.sin(Math.PI * ((x % 20) / 20));

export function NewYearBackdrop({ children, className = '', as: Tag = 'section' }) {
  const wire = useMemo(() => {
    let d = `M0,${swagY(0)}`;
    for (let x = 0.5; x <= 100; x += 0.5) d += ` L${x},${x % 20 === 0 ? 8 : swagY(x)}`;
    return d;
  }, []);

  // the occasion card under the mouse, and where on it the mouse is: 0 … 1 across and down
  const tilted = useRef(null);
  const settle = () => {
    tilted.current?.classList.remove('is-tilted');
    tilted.current = null;
  };
  const tilt = (e) => {
    const card = e.pointerType === 'mouse' ? e.target.closest('.cc-card.is-ny') : null;
    if (card !== tilted.current) settle();
    if (!card) return;
    const area = card.getBoundingClientRect();
    const box = card.querySelector('.cc-box').offsetHeight;
    card.style.setProperty('--cc-x', ((e.clientX - area.left) / area.width).toFixed(3));
    card.style.setProperty('--cc-y', Math.min(1, Math.max(0, (e.clientY - area.top) / box)).toFixed(3));
    card.classList.add('is-tilted');
    tilted.current = card;
  };

  return (
    <Tag className={`ltf nyb-section ${className}`}>
      <div className="nyb-glow is-a" aria-hidden="true" />
      <div className="nyb-glow is-b" aria-hidden="true" />

      <div className="nyb-glitter" aria-hidden="true">
        {GLITTER.map((g) => (
          <span
            key={g.id}
            className="nyb-glint"
            style={{
              left: `${g.left}%`,
              width: g.size,
              height: g.size,
              animationDuration: `${g.dur}s`,
              animationDelay: `${g.delay}s`,
              '--dx': `${g.dx}px`,
            }}
          />
        ))}
      </div>

      {SPARKLES.map((s, i) => (
        <span
          key={i}
          className="nyb-sparkle"
          aria-hidden="true"
          style={{ left: s.left, top: s.top, fontSize: s.size, animationDelay: s.d }}
        >
          ✦
        </span>
      ))}

      {/* champagne bunting: a fine gold chain with gilded sequins */}
      <div className="nyb-bunting" aria-hidden="true">
        <svg className="nyb-wire" viewBox="0 0 100 40" preserveAspectRatio="none">
          <path d={wire} fill="none" stroke="url(#nyb-chain)" strokeWidth="1.4" vectorEffect="non-scaling-stroke" />
          <defs>
            <linearGradient id="nyb-chain" x1="0" x2="1">
              <stop offset="0" stopColor="#D8B15E" />
              <stop offset="0.5" stopColor="#F5DFA4" />
              <stop offset="1" stopColor="#D8B15E" />
            </linearGradient>
          </defs>
        </svg>
        {SEQUINS.map((x, i) => (
          <span
            key={x}
            className={`nyb-sequin${i % 3 === 1 ? ' is-star' : ''}`}
            style={{ left: `${x}%`, top: `${swagY(x)}px`, animationDelay: `${(i % 5) * 0.45}s` }}
          />
        ))}
      </div>

      <div className="nyb-goldline" aria-hidden="true" />
      <div className="xbg-content nyb-content" onPointerMove={tilt} onPointerLeave={settle}>{children}</div>
    </Tag>
  );
}

export function Burst({ className = '' }) {
  const rays = Array.from({ length: 16 }, (_, i) => i);
  return (
    <svg viewBox="-50 -50 100 100" className={`nyi-burst ${className}`} aria-hidden="true">
      {rays.map((i) => {
        const a = (i / rays.length) * Math.PI * 2;
        const long = i % 2 === 0;
        const r0 = long ? 10 : 14;
        const r1 = long ? 44 : 30;
        return (
          <line
            key={i}
            x1={Math.cos(a) * r0}
            y1={Math.sin(a) * r0}
            x2={Math.cos(a) * r1}
            y2={Math.sin(a) * r1}
            className={long ? 'nyi-ray is-long' : 'nyi-ray'}
            style={{ animationDelay: `${(i % 4) * 0.12}s` }}
          />
        );
      })}
      {rays.filter((i) => i % 2 === 0).map((i) => {
        const a = (i / rays.length) * Math.PI * 2;
        return <circle key={`d${i}`} cx={Math.cos(a) * 47} cy={Math.sin(a) * 47} r="1.8" className="nyi-dot" />;
      })}
      <circle r="4" className="nyi-core" />
    </svg>
  );
}

/** Celebratory introduction placed at the top of an existing section (decorative + one line of copy). */
export function NewYearIntro({ text }) {
  const year = useMemo(() => celebrationYear(), []);
  return (
    <div className="nyi-band">
      <Burst className="is-left" />
      <div className="nyi-copy">
        <span className="nyi-script">Cheers to {year}</span>
        <span className="nyi-line" aria-hidden="true">
          <span />✦<span />
        </span>
        {text && <span className="nyi-caps">{text}</span>}
      </div>
      <Burst className="is-right" />
    </div>
  );
}

export default NewYearBackdrop;

/** Gilded New Year seal: a slowly turning ring of text around a champagne star (decorative). */
export function NewYearSeal() {
  const year = useMemo(() => celebrationYear(), []);
  const ring = `WELCOMING ${year} · IN LOVING MEMORY · `;
  return (
    <div className="ny-seal" aria-hidden="true">
      <svg viewBox="0 0 120 120" className="ny-seal-svg">
        <defs>
          <radialGradient id="ny-seal-face" cx="40%" cy="35%" r="75%">
            <stop offset="0" stopColor="#FFF7E2" />
            <stop offset="1" stopColor="#F0DDB0" />
          </radialGradient>
          <linearGradient id="ny-seal-rim" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#FFF0C2" />
            <stop offset="0.5" stopColor="#C9A04A" />
            <stop offset="1" stopColor="#8C6420" />
          </linearGradient>
          <path id="ny-seal-path" d="M60 60 m-41 0 a41 41 0 1 1 82 0 a41 41 0 1 1 -82 0" />
        </defs>
        <circle cx="60" cy="60" r="57" fill="url(#ny-seal-rim)" />
        <circle cx="60" cy="60" r="53" fill="url(#ny-seal-face)" />
        <circle cx="60" cy="60" r="31" fill="none" stroke="#C9A04A" strokeWidth="0.8" />
        <g className="ny-seal-ring">
          <text className="ny-seal-text">
            <textPath href="#ny-seal-path" startOffset="0">{ring.repeat(2)}</textPath>
          </text>
        </g>
        <path
          className="ny-seal-star"
          d="M60 40 L64.5 54 L79 55 L67.5 63.5 L71.5 78 L60 69.5 L48.5 78 L52.5 63.5 L41 55 L55.5 54 Z"
          fill="#C9A04A"
        />
      </svg>
    </div>
  );
}
