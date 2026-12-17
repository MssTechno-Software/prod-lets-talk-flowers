import { useEffect, useRef } from 'react';
import { celebrationYear } from './Fireworks.jsx';

// =====================================================
// NEW YEAR HERO — interactive floating balloons + flying year numerals.
//
// Rendered only inside the ACTIVE New Year hero slide (HeroCarousel mounts it with the
// fireworks canvas), so it stops when the carousel moves to another slide and starts
// fresh when the visitor returns. Objects rise from the bottom-left / bottom-right edges
// (diagonal or almost vertical), each with its own size, speed, sway and rotation.
// Clicking / tapping one pops it: a circular firework + glow ring at the exact point
// (via the Fireworks canvas API), the object fades away and a new one launches shortly after.
//
// Performance: one requestAnimationFrame loop writes transforms directly to the DOM
// (no React state per frame); it pauses off-screen / in background tabs.
// Accessibility: decorative (aria-hidden); with "reduce motion" nothing is rendered.
// =====================================================

export const BALLOON_STYLES = [
  { id: 'champagne', light: '#FFF3D2', mid: '#E9C46F', dark: '#A97C24' },
  { id: 'blush', light: '#FFE6EC', mid: '#F0AFC0', dark: '#B86F84' },
  { id: 'rosegold', light: '#FBE0D4', mid: '#E2A48C', dark: '#9E604C' },
  { id: 'ivory', light: '#FFFFFF', mid: '#F6EBD3', dark: '#C9B58C' },
  { id: 'glass', light: 'rgba(255,255,255,0.75)', mid: 'rgba(255,240,215,0.32)', dark: 'rgba(201,160,74,0.55)' },
];

const rand = (a, b) => a + Math.random() * (b - a);

export function Balloon({ style, label, uid }) {
  const g = `nyc-b-${uid}`;
  const glass = style.id === 'glass';
  return (
    <svg viewBox="0 0 60 110" className="nyc-balloon-svg" aria-hidden="true">
      <defs>
        <radialGradient id={g} cx="36%" cy="30%" r="72%">
          <stop offset="0" stopColor={style.light} />
          <stop offset="0.55" stopColor={style.mid} />
          <stop offset="1" stopColor={style.dark} />
        </radialGradient>
      </defs>
      {/* string */}
      <path d="M30 74 C26 82 34 90 29 98 C25 104 31 108 30 110" fill="none" stroke="#D8BC80" strokeWidth="0.9" opacity="0.85" />
      {/* knot */}
      <path d="M27 72 L33 72 L31 76 L29 76 Z" fill={style.dark} />
      {/* body */}
      <path
        d="M30 2 C46 2 56 15 56 31 C56 50 42 66 30 72 C18 66 4 50 4 31 C4 15 14 2 30 2 Z"
        fill={`url(#${g})`}
        stroke={glass ? 'rgba(255,255,255,0.85)' : 'none'}
        strokeWidth={glass ? 1 : 0}
      />
      {glass && (
        <g fill="#D9AE4B" opacity="0.9">
          <circle cx="22" cy="44" r="1.6" /><circle cx="34" cy="52" r="1.3" /><circle cx="40" cy="38" r="1.5" />
          <rect x="27" y="58" width="3" height="1.4" transform="rotate(30 27 58)" /><circle cx="18" cy="30" r="1" />
        </g>
      )}
      {/* glossy reflections */}
      <ellipse cx="19" cy="18" rx="6.5" ry="10" fill="#FFFFFF" opacity="0.55" transform="rotate(-24 19 18)" />
      <ellipse cx="41" cy="50" rx="3" ry="6" fill="#FFFFFF" opacity="0.16" transform="rotate(20 41 50)" />
      {label && (
        <text x="30" y="40" textAnchor="middle" className="nyc-balloon-year">
          {label}
        </text>
      )}
    </svg>
  );
}

function Numeral({ year }) {
  return (
    <span className="nyc-numeral-inner">
      <span className="nyc-numeral-text">{year}</span>
      <span className="nyc-numeral-trail" />
      <span className="nyc-numeral-spark is-a">✦</span>
      <span className="nyc-numeral-spark is-b">✧</span>
    </span>
  );
}

/**
 * @param {object} props
 * @param {{current: {burstAt: Function} | null}} props.fireworksApi  the hero Fireworks canvas API
 */
export function CelebrationLayer({ fireworksApi }) {
  const layerRef = useRef(null);
  const year = celebrationYear();

  useEffect(() => {
    const layer = layerRef.current;
    if (!layer) return undefined;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return undefined;

    const objects = [...layer.querySelectorAll('.nyc-obj')].map((el, i) => ({
      el,
      kind: el.dataset.kind,
      i,
      active: false,
      respawnAt: 0,
    }));

    let width = layer.clientWidth;
    let height = layer.clientHeight;
    let raf = 0;
    let running = false;
    let onScreen = true;
    let last = 0;

    const small = () => width < 640;

    function launch(o, now, initial = false) {
      const fromLeft = o.i % 2 === 0;
      const mode = Math.random(); // < .55 diagonal, else almost vertical
      const isNum = o.kind === 'num';
      const size = isNum
        ? (small() ? rand(16, 24) : rand(22, 42))
        : (small() ? rand(24, 36) : rand(34, 58));
      o.size = size;
      o.x = fromLeft ? rand(-0.02, 0.12) * width : rand(0.88, 1.02) * width;
      o.y = height + size * 1.9;
      const dir = fromLeft ? 1 : -1;
      o.vx = mode < 0.55 ? dir * rand(14, 30) : dir * rand(1, 5);
      o.vy = -rand(isNum ? 26 : 20, isNum ? 44 : 38) * (small() ? 0.8 : 1);
      o.swayAmp = rand(5, 13);
      o.swayFreq = rand(0.6, 1.2);
      o.phase = rand(0, Math.PI * 2);
      o.rot = isNum ? rand(-14, 14) : rand(-6, 6);
      o.t0 = now;
      o.startAt = now + (initial ? o.i * rand(700, 1300) : rand(400, 1800));
      o.active = true;
      o.popping = false;
      o.el.style.setProperty('--nyc-size', `${size}px`);
      o.el.style.opacity = '0';
      o.el.classList.remove('is-popping');
    }

    function place(o) {
      const sway = Math.sin(o.phase) * o.swayAmp;
      const tilt = o.rot + Math.cos(o.phase) * (o.kind === 'num' ? 3 : 5);
      o.el.style.transform = `translate3d(${(o.x + sway).toFixed(1)}px, ${o.y.toFixed(1)}px, 0) translate(-50%, -50%) rotate(${tilt.toFixed(2)}deg)`;
    }

    const frame = (now) => {
      if (!running) return;
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now;
      for (const o of objects) {
        if (!o.active) {
          if (o.respawnAt && now >= o.respawnAt) launch(o, now);
          continue;
        }
        if (now < o.startAt || o.popping) continue;
        if (o.el.style.opacity === '0') o.el.style.opacity = '';
        o.x += o.vx * dt;
        o.y += o.vy * dt;
        o.phase += o.swayFreq * dt * Math.PI;
        place(o);
        if (o.y < -o.size * 2.2 || o.x < -o.size * 2 || o.x > width + o.size * 2) {
          o.active = false;
          o.respawnAt = now + rand(300, 1600);
        }
      }
      raf = requestAnimationFrame(frame);
    };

    const start = () => {
      if (running || !onScreen || document.hidden) return;
      running = true;
      last = 0;
      raf = requestAnimationFrame(frame);
    };
    const stop = () => {
      running = false;
      cancelAnimationFrame(raf);
    };

    // pop on click / touch (pointerdown covers mouse, pen and touch)
    const onPointerDown = (event) => {
      const el = event.target.closest?.('.nyc-obj');
      if (!el) return;
      const o = objects.find((x) => x.el === el);
      if (!o || !o.active || o.popping) return;
      const rect = layer.getBoundingClientRect();
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;
      fireworksApi?.current?.burstAt(x, y, o.kind === 'num' ? 0.9 : 1);
      o.popping = true;
      el.classList.add('is-popping');
      window.setTimeout(() => {
        o.active = false;
        o.el.style.opacity = '0';
        o.respawnAt = performance.now() + rand(900, 2200);
      }, 320);
    };
    layer.addEventListener('pointerdown', onPointerDown);

    const onResize = () => {
      width = layer.clientWidth;
      height = layer.clientHeight;
    };
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(onResize) : null;
    ro?.observe(layer);

    const io = typeof IntersectionObserver !== 'undefined'
      ? new IntersectionObserver(([entry]) => {
          onScreen = entry.isIntersecting;
          if (onScreen) start();
          else stop();
        }, { threshold: 0.05 })
      : null;
    io?.observe(layer);
    const onVisibility = () => (document.hidden ? stop() : start());
    document.addEventListener('visibilitychange', onVisibility);

    const t = performance.now();
    objects.forEach((o) => launch(o, t, true));
    start();

    return () => {
      stop();
      layer.removeEventListener('pointerdown', onPointerDown);
      ro?.disconnect();
      io?.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [fireworksApi]);

  // Fixed set of objects (fewer shown on mobile via CSS); positions are driven by the loop above.
  const balloons = [0, 1, 2, 3, 4, 5, 6];
  return (
    <div ref={layerRef} className="nyc-layer" aria-hidden="true">
      {balloons.map((n) => {
        const style = BALLOON_STYLES[n % BALLOON_STYLES.length];
        return (
          <div key={`b${n}`} className={`nyc-obj nyc-balloon is-${style.id}${n > 4 ? ' is-extra' : ''}`} data-kind="balloon" style={{ opacity: 0 }}>
            <Balloon style={style} uid={n} label={n === 1 || n === 4 ? String(year) : ''} />
          </div>
        );
      })}
      {[0, 1, 2, 3].map((n) => (
        <div key={`n${n}`} className={`nyc-obj nyc-numeral${n > 1 ? ' is-extra' : ''}`} data-kind="num" style={{ opacity: 0 }}>
          <Numeral year={year} />
        </div>
      ))}
    </div>
  );
}

export default CelebrationLayer;
