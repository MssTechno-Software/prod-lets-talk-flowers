import { useEffect, useId, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, Minus, Plus } from 'lucide-react';
import { prefersReducedMotion } from '../flower-gallery/useReveal.js';
import { RoseNumbers, colourOf, drawNumber } from './roseNumber.js';
import { cardLine, giftOf, ordinal } from './yearsInFlowers.js';
import { useNear } from './tributeKit.jsx';
import '../../styles/your-years.css';

// =====================================================
// YOUR YEARS — "Your Years, in Flowers", second section of the Anniversary page (`yourYears` in
// occasionConfig).
//
// Visitors choose how many years they are celebrating: the old number lets go of its roses, and new
// ones fly together into theirs. Beside it: what that anniversary is called, words for the card and
// the flowers that suit it. The roses are the renders of YearsStory.
// =====================================================

const ART = `${import.meta.env.BASE_URL}anniversary/`;
const MOST = 70;
const COME = 1700; // milliseconds
const LEAVE = 900;

export default function YourYears({ copy }) {
  const [years, setYears] = useState(copy.start);
  const [section, near] = useNear('600px');
  const canvas = useRef(null);
  const show = useRef(null); // set while the canvas is alive: (years) => void
  const id = useId();
  const colour = colourOf(years);
  const gift = giftOf(years);
  const flowers = copy.flowers[colour];

  useEffect(() => {
    if (!near) return undefined;
    const still = prefersReducedMotion();
    const paper = canvas.current;
    const pen = paper.getContext('2d');
    const roses = new RoseNumbers(ART);
    let numbers = []; // { made, from, left } the last one is the wanted one
    let wanted = 0;
    let next = 0;
    let closed = false;
    const draw = (now) => {
      next = 0;
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      const [w, h] = [paper.clientWidth, paper.clientHeight];
      if (paper.width !== Math.round(w * ratio) || paper.height !== Math.round(h * ratio)) {
        paper.width = Math.round(w * ratio);
        paper.height = Math.round(h * ratio);
      }
      pen.setTransform(ratio, 0, 0, ratio, 0, 0);
      pen.clearRect(0, 0, w, h);
      const size = Math.min(h * 0.76, w / 1.62);
      let busy = false;
      for (const one of numbers) {
        const come = still ? 1 : Math.min(1, (now - one.from) / COME);
        const go = one.left ? (still ? 1 : Math.min(1, (now - one.left) / LEAVE)) : 0;
        one.gone = go === 1;
        busy ||= come < 1 || (one.left && go < 1);
        drawNumber(pen, one.made, { x: w / 2, y: h * 0.88, h: size, come, go });
      }
      numbers = numbers.filter((one) => !one.gone);
      if (busy) next = requestAnimationFrame(draw);
    };
    const wake = () => {
      if (!next && !closed) next = requestAnimationFrame(draw);
    };
    show.current = (value) => {
      if (value === wanted) return;
      wanted = value;
      roses
        .number(value)
        .then((made) => {
          if (closed || wanted !== value) return;
          const now = performance.now();
          for (const one of numbers) one.left ||= now;
          numbers.push({ made, from: now + (numbers.length ? 160 : 0), left: 0 });
          wake();
        })
        .catch(() => {}); // the words beside it say the same
    };
    const ruler = new ResizeObserver(wake);
    ruler.observe(paper);
    return () => {
      closed = true;
      show.current = null;
      cancelAnimationFrame(next);
      ruler.disconnect();
    };
  }, [near]);

  // while the slider is being dragged only the number it stops at is made
  useEffect(() => {
    if (!near) return undefined;
    const soon = setTimeout(() => show.current?.(years), 170);
    return () => clearTimeout(soon);
  }, [near, years]);

  // the number leans a little towards the pointer
  const lean = (e) => {
    if (e.pointerType !== 'mouse') return;
    const box = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--yy-x', ((e.clientX - box.left) / box.width - 0.5).toFixed(3));
    e.currentTarget.style.setProperty('--yy-y', ((e.clientY - box.top) / box.height - 0.5).toFixed(3));
  };
  const rest = (e) => {
    e.currentTarget.style.setProperty('--yy-x', 0);
    e.currentTarget.style.setProperty('--yy-y', 0);
  };
  const set = (n) => setYears(Math.max(1, Math.min(MOST, n)));
  const count = `${years} ${years === 1 ? 'year' : 'years'}`;

  return (
    <section ref={section} className={`yy is-${colour}`} aria-labelledby={`${id}-title`}>
      <div className="yy-wrap">
        <div className="yy-stage" onPointerMove={lean} onPointerLeave={rest}>
          <span className="yy-ring" aria-hidden="true" />
          <canvas ref={canvas} role="img" aria-label={`The number ${years} made of roses`} />
        </div>
        <div className="yy-copy">
          <p className="ocx-kicker is-left">{copy.kicker}</p>
          <h2 id={`${id}-title`} className="ocx-h2">
            {copy.title}
          </h2>
          <p className="ocx-sub">{copy.text}</p>
          <div className="yy-choose">
            <label htmlFor={`${id}-years`}>
              Together for <b>{count}</b>
            </label>
            <div className="yy-slide">
              <button type="button" onClick={() => set(years - 1)} disabled={years === 1} aria-label="One year less">
                <Minus size={18} />
              </button>
              <input
                id={`${id}-years`}
                type="range"
                min="1"
                max={MOST}
                value={years}
                onChange={(e) => set(Number(e.target.value))}
                aria-valuetext={gift ? `${count}, ${gift}` : count}
                style={{ '--yy-at': `${((years - 1) / (MOST - 1)) * 100}%` }}
              />
              <button type="button" onClick={() => set(years + 1)} disabled={years === MOST} aria-label="One year more">
                <Plus size={18} />
              </button>
            </div>
            <div className="yy-picks" role="group" aria-label="Well-loved anniversaries">
              {copy.picks.map((n) => (
                <button key={n} type="button" onClick={() => set(n)} aria-pressed={years === n}>
                  {ordinal(n)}
                </button>
              ))}
            </div>
          </div>
          <div className="yy-result" aria-live="polite">
            <p className="yy-name">
              Your {ordinal(years)}
              {gift ? `, the ${gift} anniversary` : ' anniversary'}
            </p>
            <p className="yy-line">“{cardLine(years)}”</p>
            <p className="yy-hint">{flowers.text}</p>
          </div>
          <p className="yy-actions">
            <Link to={flowers.to} className="ocx-btn is-primary">
              <span>{flowers.cta}</span>
              <ChevronRight size={16} />
            </Link>
            <Link to={copy.secondary.to} className="ocx-btn is-ghost">
              {copy.secondary.label}
            </Link>
          </p>
        </div>
      </div>
    </section>
  );
}
