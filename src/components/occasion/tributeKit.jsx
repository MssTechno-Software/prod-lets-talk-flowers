import { useEffect, useRef, useState } from 'react';
import { m, useAnimationFrame, useMotionValue, useTransform } from 'framer-motion';
import { usePausedOffscreen } from './usePausedOffscreen.js';
import '../../styles/tribute-kit.css';

// =====================================================
// TRIBUTE KIT — shared by the two Sympathy scenes (TributeScene, MemoryStory) and the Love & Romance
// hero (LoveScene).
//
// Same method as the New Baby hero: every layer reads one shared clock through its own curves, so
// layers can be tuned on their own but never drift apart. Artwork: public/sympathy unless the caller
// names another folder (original 3D renders, see the README there).
// =====================================================

export const ART = `${import.meta.env.BASE_URL}sympathy/`;

export const clamp = (v) => Math.min(1, Math.max(0, v));
export const span = (t, a, b) => {
  const k = clamp((t - a) / (b - a));
  return k * k * (3 - 2 * k);
};
/** 0 → 1 → 0: fades in over [a, b] and out over [c, d]. */
export const during = (t, a, b, c, d) => span(t, a, b) * (1 - span(t, c, d));

/** A looping clock in seconds that stops off screen, in hidden tabs, when paused and when `still`. */
export function useSceneClock({ loop, stillAt, still, playing = true }) {
  const ref = useRef(null);
  const held = useRef(false); // set while something else moves the clock
  const offscreen = usePausedOffscreen(ref);
  const t = useMotionValue(still ? stillAt : 0);
  const stopped = still || offscreen || !playing;
  useAnimationFrame((_, delta) => {
    if (!stopped && !held.current) t.set((t.get() + Math.min(delta, 100) / 1000) % loop);
  });
  return { ref, t, held, stopped };
}

/** Position of frame `i` in a sprite sheet, for background-position. */
export const cell = (i, cols, rows) => `${((i % cols) / (cols - 1)) * 100}% ${(Math.floor(i / cols) / (rows - 1)) * 100}%`;

// ---------- butterfly ----------

const mix = (a, b, c, d, k) => 0.5 * (2 * b + (c - a) * k + (2 * a - 5 * b + 4 * c - d) * k * k + (3 * b - a - 3 * c + d) * k * k * k);

/** Smooth closed route through [time, x%, y%, size] points. Two equal neighbours are a rest. */
function routeAt(route, loop, t) {
  const n = route.length;
  let i = n - 1;
  while (i > 0 && route[i][0] > t) i -= 1;
  const at = (k) => route[(k + n) % n];
  const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
  const end = i === n - 1 ? loop + c[0] : c[0];
  const k = (t - b[0]) / (end - b[0]);
  const resting = b[1] === c[1] && b[2] === c[2];
  return [1, 2, 3].map((j) => (resting ? b[j] : mix(a[j], b[j], c[j], d[j], k)));
}

const WINGS = 16;

/**
 * `route`: see routeAt. `rests`: [from, to] times when the wings slow down. `behind`: [from, to] when it
 * flies behind the layers above `z.behind`. The scene around it is sized in percentages of the stage.
 */
export function Butterfly({ t, loop, route, rests = [], behind, z = { front: 10, behind: 3 }, visible, art = ART }) {
  const slow = (v) => rests.reduce((sum, [a, b]) => sum + Math.max(0, Math.min(v, b) - a), 0);
  const beats = (v) => (v - slow(v)) * 3.1 + slow(v) * 0.45;
  const fit = Math.round(beats(loop)) / beats(loop); // whole beats: loops cleanly
  const spot = useTransform(t, (v) => routeAt(route, loop, v));
  const x = useTransform(spot, ([px]) => `${px}%`);
  const y = useTransform(spot, ([, py]) => `${py}%`);
  const scale = useTransform(spot, ([, , s]) => s);
  const speed = useTransform(t, (v) => routeAt(route, loop, (v + 0.15) % loop)[0] - routeAt(route, loop, (v - 0.15 + loop) % loop)[0]);
  const scaleX = useTransform(speed, (s) => Math.tanh(s * 0.9 + 0.55)); // turns to face its way
  const rotate = useTransform(speed, (s) => Math.max(-26, Math.min(26, s * 5)));
  const backgroundPosition = useTransform(t, (v) => cell(Math.floor(((beats(v) * fit) % 1) * WINGS), 8, 2));
  const zIndex = useTransform(t, (v) => (behind && v > behind[0] && v < behind[1] ? z.behind : z.front));
  const opacity = useTransform(t, (v) => (visible ? visible(v) : 1));
  return (
    <m.span className="tr-flight" style={{ x, y, zIndex, opacity }}>
      <m.i className="tr-butterfly" style={{ scale, rotate }}>
        <m.b style={{ scaleX, backgroundPosition, backgroundImage: `url(${art}butterfly.webp)` }} />
      </m.i>
    </m.span>
  );
}

// ---------- petals ----------

const TUMBLE = 24;

function Petal({ t, loop, p, amount }) {
  const fall = (v) => ((v / loop) * p.falls + p.delay) % 1;
  const x = useTransform(t, (v) => `${p.x + Math.sin(fall(v) * 6.3 + p.delay * 9) * p.sway - fall(v) * p.drift}%`);
  const y = useTransform(t, (v) => `${p.top + fall(v) * (p.floor - p.top)}%`);
  const opacity = useTransform(t, (v) => clamp(fall(v) * 9) * clamp((1 - fall(v)) * 6) * (amount ? amount(v) : 1));
  const backgroundPosition = useTransform(t, (v) => cell(Math.floor(((fall(v) * p.turns + p.delay) % 1) * TUMBLE), 8, 3));
  return (
    <m.span className="tr-flight" style={{ x, y, opacity, zIndex: p.z }}>
      <m.i className="tr-petal" style={{ width: `${p.size}cqw`, rotate: p.angle, backgroundPosition, backgroundImage: `url(${p.sheet ?? `${ART}petal.webp`})` }} />
    </m.span>
  );
}

/** Evenly scattered petals; the same ones on every visit. */
export const scatter = (count, { from = 0, to = 100, top = -8, floor = 96, size = 4, falls = [1, 2], z = 9 } = {}) =>
  Array.from({ length: count }, (_, i) => ({
    x: from + ((i * 61.8 + 9) % 100) * ((to - from) / 100),
    top,
    floor: floor - ((i * 7) % 5) * 2.5,
    delay: ((i * 0.618) % 1),
    falls: falls[i % falls.length],
    turns: 2 + (i % 3),
    sway: 2.5 + (i % 4),
    drift: 5 + ((i * 5) % 9),
    size: size * (0.7 + ((i * 3) % 5) * 0.13),
    angle: (i * 73) % 360,
    z,
  }));

export function Petals({ t, loop, petals, amount }) {
  return petals.map((p, i) => <Petal key={i} t={t} loop={loop} p={p} amount={amount} />);
}

/** Whether the visitor has scrolled near enough for the artwork to load. */
export function useNear(margin = '700px') {
  const ref = useRef(null);
  const [near, setNear] = useState(typeof IntersectionObserver === 'undefined');
  useEffect(() => {
    if (near) return undefined;
    const observer = new IntersectionObserver(([entry]) => entry.isIntersecting && setNear(true), { rootMargin: `${margin} 0px` });
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [near, margin]);
  return [ref, near];
}
