import { useRef } from 'react';
import { usePausedOffscreen } from './usePausedOffscreen.js';

// =====================================================
// FALLING PETALS — Sympathy (`fallingPetals`) and Romance hearts (`fallingHearts`) in occasionConfig.
//
// A few white and ivory petals and muted red leaves drift slowly down behind the page content and fade out near
// the bottom of the screen. Decorative: aria-hidden, never takes clicks, sits below text, photos
// of products and buttons. Pure CSS motion (translate / transform / opacity only); paused while
// the tab is hidden or the page is scrolled out of view; not shown with reduced motion.
// =====================================================

const TONES = ['white', 'ivory', 'leaf'];
// Fixed, evenly scattered values: no randomness, so a re-render never moves a petal.
const PETALS = Array.from({ length: 14 }, (_, i) => {
  const duration = 20 + ((i * 7) % 12);
  return {
    tone: TONES[i % TONES.length],
    style: {
      left: `${(i * 37 + 4) % 98}%`,
      '--size': `${13 + ((i * 5) % 10)}px`,
      '--drift': `${(i % 2 ? 1 : -1) * (30 + ((i * 17) % 60))}px`,
      '--fall': `${duration}s`,
      '--sway': `${7 + (i % 4) * 1.5}s`,
      // negative: petals are already spread down the screen when the page opens
      '--delay': `${-((i * duration * 0.381) % duration).toFixed(1)}s`,
    },
  };
});

const HEART_TONES = ['heart-red', 'heart-rose', 'heart-blush'];

export function FallingPetals({ hearts = false }) {
  const ref = useRef(null);
  const paused = usePausedOffscreen(ref);

  return (
    <div className={`ocx-petals${paused ? ' is-paused' : ''}`} aria-hidden="true">
      <div ref={ref} className="ocx-petals-view">
        {PETALS.map((petal, i) => (
          <span key={petal.style.left} className={`ocx-petal is-${hearts ? HEART_TONES[i % HEART_TONES.length] : petal.tone}`} style={petal.style} />
        ))}
      </div>
    </div>
  );
}

export default FallingPetals;
