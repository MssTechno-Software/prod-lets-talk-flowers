import { useCallback, useEffect, useRef, useState } from 'react';

// =====================================================
// OCCASION DECOR — small, reusable decorative interactions for the redesigned occasion pages.
// Purely visual: aria-hidden, no pointer events on the particles, nothing is focusable, and
// nothing happens when the visitor prefers reduced motion. Styles: occasion-decor.css.
// =====================================================

const reducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/**
 * A tiny particle burst at the point of a click/tap inside the element it is attached to.
 * Returns `trigger` (an onClick handler) and `particles` (render inside a position:relative box).
 *
 * @param {{ glyph?: string, colors: string[], count?: number }} options
 */
export function useDecorBurst({ glyph = '♥', colors, count = 10 }) {
  const [bursts, setBursts] = useState([]);
  const timers = useRef([]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const trigger = useCallback(
    (e) => {
      if (reducedMotion()) return;
      const box = e.currentTarget.getBoundingClientRect();
      const id = `${Date.now()}-${Math.random()}`;
      const parts = Array.from({ length: count }, (_, i) => {
        const angle = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.5;
        const dist = 40 + Math.random() * 46;
        return {
          dx: Math.cos(angle) * dist,
          dy: Math.sin(angle) * dist - 18,
          size: 9 + Math.random() * 9,
          color: colors[i % colors.length],
          delay: Math.random() * 80,
        };
      });
      // A keyboard "click" has no pointer position: burst from the centre.
      const x = e.clientX ? e.clientX - box.left : box.width / 2;
      const y = e.clientY ? e.clientY - box.top : box.height / 2;
      setBursts((list) => [...list.slice(-2), { id, x, y, parts }]);
      timers.current.push(setTimeout(() => setBursts((list) => list.filter((b) => b.id !== id)), 1400));
    },
    [colors, count],
  );

  const particles = bursts.map((b) => (
    <span key={b.id} className="ocx-burst" style={{ left: b.x, top: b.y }} aria-hidden="true">
      {b.parts.map((p, i) => (
        <span
          key={i}
          className="ocx-burst-p"
          style={{ '--dx': `${p.dx}px`, '--dy': `${p.dy}px`, fontSize: p.size, color: p.color, animationDelay: `${p.delay}ms` }}
        >
          {glyph}
        </span>
      ))}
    </span>
  ));

  return { trigger, particles };
}
