import { useEffect, useRef, useState } from 'react';
import { useDecorBurst } from './OccasionDecor.jsx';
import { usePausedOffscreen } from './usePausedOffscreen.js';

// =====================================================
// STAR FIELD — New Baby (`starField` in occasionConfig).
//
// Pastel stars drift down over the whole page; tapping one bursts it into little stars, and it
// returns a few seconds later. Decorative: aria-hidden and never focusable. Only the stars take
// pointer events. Not shown with reduced motion.
// =====================================================

const COLORS = ['#f0a0b8', '#86b2e4', '#e9bd55', '#c3a6e0'];
const BURST = { glyph: '★', colors: COLORS, count: 18 };
const RETURN_AFTER = 3500;
// Fixed, evenly scattered values: no randomness, so a re-render never moves a star.
const STARS = Array.from({ length: 28 }, (_, i) => {
  const duration = 22 + ((i * 7) % 14);
  return {
    color: COLORS[i % COLORS.length],
    style: {
      left: `${(i * 37 + 3) % 97}%`,
      '--size': `${16 + ((i * 7) % 16)}px`,
      '--drift': `${(i % 2 ? 1 : -1) * (20 + ((i * 17) % 50))}px`,
      '--fall': `${duration}s`,
      '--delay': `${-((i * duration * 0.381) % duration).toFixed(1)}s`,
    },
  };
});

export function StarField() {
  const ref = useRef(null);
  const paused = usePausedOffscreen(ref);
  const burst = useDecorBurst(BURST);
  const [popped, setPopped] = useState([]);
  const timers = useRef([]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const pop = (i, event) => {
    burst.trigger(event);
    setPopped((list) => [...list, i]);
    timers.current.push(setTimeout(() => setPopped((list) => list.filter((n) => n !== i)), RETURN_AFTER));
  };

  return (
    <div className={`ocx-petals ocx-starfield${paused ? ' is-paused' : ''}`} aria-hidden="true">
      <div ref={ref} className="ocx-petals-view">
        {STARS.map((star, i) => (
          <span
            key={star.style.left}
            className={`ocx-star${popped.includes(i) ? ' is-popped' : ''}`}
            style={{ ...star.style, color: star.color }}
            // The star sits inside the view, so the burst is positioned against the view.
            onPointerDown={(e) => pop(i, { currentTarget: ref.current, clientX: e.clientX, clientY: e.clientY })}
          >
            ★
          </span>
        ))}
        {burst.particles}
      </div>
    </div>
  );
}

export default StarField;
