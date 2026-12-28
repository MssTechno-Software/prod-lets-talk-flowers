import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, Pause, Play } from 'lucide-react';
import { prefersReducedMotion } from '../flower-gallery/useReveal.js';
import { FramePack } from './framePack.js';
import { RoseNumbers, drawNumber } from './roseNumber.js';
import { clamp, during, span, useNear } from './tributeKit.jsx';
import '../../styles/years-story.css';

// =====================================================
// YEARS STORY — "Every Turn, Another Year", first section of the Anniversary page (`years` in
// occasionConfig).
//
// One stage that stays in view while the visitor scrolls. A couple keeps dancing; behind them roses
// fly together into the number of their years: 1, 10, 25, 50. With every number the two have grown
// older, and the place around them changes its light. The dial behind them counts the years between.
// Artwork: original 3D renders (public/anniversary, see README there). With reduced motion, or when the
// visitor saves data, the last scene is a still picture and all words follow below it.
// =====================================================

const ART = `${import.meta.env.BASE_URL}anniversary/`;
const UPRIGHT = '(max-aspect-ratio: 11/10)'; // phones: the scene above, the words below (see years-story.css)
const YEARS = [1, 10, 25, 50];
const MOODS = ['blush', 'red', 'silver', 'gold'];

// The story, 0 … 1: when each number comes and goes, and where it is best seen.
const COMES = [[0.07, 0.21], [0.31, 0.43], [0.53, 0.65], [0.75, 0.89]];
const GOES = [[0.29, 0.38], [0.51, 0.6], [0.73, 0.82], [2, 3]];
const STOPS = [0, 0.25, 0.47, 0.69, 1];
const PARTS = [0, 0.12, 0.34, 0.56, 0.78]; // where each part begins

// The dance (couple.bin): five degrees of a turn in each frame. They face us at 0, 180, 360 and 540
// degrees; the years pass while one of them has turned away.
const DANCE = { from: -60, step: 5, width: 560, height: 876 };
const METRES = { wide: 1.5, high: 2.345, overFeet: 1.945, person: 1.78 }; // what one of its frames shows
const TURNS = [[0, -60], [0.2, -8], [0.28, 14], [0.4, 172], [0.5, 194], [0.62, 352], [0.72, 374], [0.85, 532], [1, 560]];

const lerp = (a, b, k) => a + (b - a) * k;
/** A smooth way through [story, value] points. */
function along(points, p) {
  let i = 0;
  while (i < points.length - 2 && points[i + 1][0] < p) i += 1;
  const [[a, from], [b, to]] = [points[i], points[i + 1]];
  return lerp(from, to, clamp((p - a) / (b - a)));
}
const frameAt = (p) => (along(TURNS, p) - DANCE.from) / DANCE.step;
/** The year the dial shows: it runs between the numbers. */
const yearAt = (p) => Math.round(along([[0, 1], [0.27, 1], [0.41, 10], [0.49, 10], [0.63, 25], [0.71, 25], [0.87, 50], [1, 50]], p));

/** Where the number and the couple stand, for a stage of this size. */
function placeFor({ w, h, phone }, part) {
  const alone = part === 0; // the 1: they dance beside it
  const wide = phone ? w * 0.94 : w * 0.6;
  const size = Math.min(h * (phone ? 0.5 : 0.62), wide / 1.86); // height of the digits
  const x = phone ? w / 2 : Math.min(w * 0.665, w - wide / 2 - 24);
  const floor = h * (phone ? 0.86 : 0.85);
  return { size, x: x - (alone ? size * 0.34 : 0), floor, couple: x + (alone ? size * 0.3 : 0), tall: Math.min(size * (phone ? 1.18 : 1.02), h * 0.72), middle: x };
}

const savesData = () => typeof navigator !== 'undefined' && Boolean(navigator.connection?.saveData);
const DUST = Array.from({ length: 30 }, (_, i) => ({ x: (i * 0.618) % 1, y: (i * 0.377) % 1, r: 0.8 + ((i * 7) % 5) * 0.5, v: 0.012 + ((i * 3) % 7) * 0.004, s: (i * 1.7) % 6.28 }));

function dust(pen, { w, h }, t, colour, amount) {
  pen.fillStyle = colour;
  for (const d of DUST) {
    pen.globalAlpha = amount * (0.35 + 0.35 * Math.sin(t * 1.3 + d.s));
    pen.beginPath();
    pen.arc((d.x + Math.sin(t * 0.21 + d.s) * 0.02) * w, (1 - ((d.y + t * d.v) % 1)) * h, d.r, 0, 6.2832);
    pen.fill();
  }
  pen.globalAlpha = 1;
}

/** The floor mirrors what stands on it. */
function mirror(pen, canvas, floor, depth, ratio) {
  const y = Math.round(floor * ratio);
  const d = Math.round(depth * ratio);
  pen.save();
  pen.setTransform(1, 0, 0, -1, 0, 2 * y);
  pen.globalAlpha = 0.3;
  pen.drawImage(canvas, 0, y - d, canvas.width, d, 0, y - d, canvas.width, d);
  pen.setTransform(1, 0, 0, 1, 0, 0);
  pen.beginPath();
  pen.rect(0, y, canvas.width, canvas.height - y);
  pen.clip();
  pen.globalAlpha = 1;
  pen.globalCompositeOperation = 'destination-in';
  const fade = pen.createLinearGradient(0, y, 0, y + d);
  fade.addColorStop(0, '#000');
  fade.addColorStop(1, 'transparent');
  pen.fillStyle = fade;
  pen.fillRect(0, y, canvas.width, canvas.height - y);
  pen.restore();
}

/** Everything on the stage at one point of the story. */
function paint(p, t, size, el, numbers, seen) {
  const pen = el.number.getContext('2d');
  pen.setTransform(1, 0, 0, 1, 0, 0);
  pen.clearRect(0, 0, el.number.width, el.number.height);
  pen.setTransform(size.ratio, 0, 0, size.ratio, 0, 0);
  let floor = 0;
  YEARS.forEach((_, i) => {
    const come = clamp((p - COMES[i][0]) / (COMES[i][1] - COMES[i][0]));
    const go = clamp((p - GOES[i][0]) / (GOES[i][1] - GOES[i][0]));
    const at = placeFor(size, i);
    floor = at.floor;
    drawNumber(pen, numbers[i], { x: at.x, y: at.floor - at.size * 0.015, h: at.size, come, go });
  });
  mirror(pen, el.number, floor, size.h - floor, size.ratio);
  dust(pen, size, t, p > 0.33 && p < 0.77 ? '#ffe9c4' : '#fffaf0', 0.9);

  // the couple goes from beside the 1 to the middle of the larger numbers
  const from = placeFor(size, 0);
  const to = placeFor(size, 1);
  const x = lerp(from.couple, to.couple, span(p, 0.28, 0.4));
  const metre = to.tall / METRES.person;
  const width = METRES.wide * metre;
  el.couple.style.width = `${width.toFixed(1)}px`;
  el.couple.style.transform = `translate3d(${(x - width / 2).toFixed(2)}px,${(to.floor + metre * 0.05 - METRES.overFeet * metre).toFixed(2)}px,0)`;
  el.couple.style.opacity = span(p, 0.05, 0.13);

  // the light of each year
  const lights = [1 - span(p, 0.32, 0.4), during(p, 0.3, 0.38, 0.54, 0.62), during(p, 0.52, 0.6, 0.76, 0.84), span(p, 0.74, 0.82)];
  lights.forEach((k, i) => {
    el.moods[i].style.opacity = k;
    el.moods[i].style.visibility = k ? 'visible' : 'hidden';
  });
  el.stage.dataset.mood = MOODS[p < 0.35 ? 0 : p < 0.57 ? 1 : p < 0.79 ? 2 : 3];

  // the dial
  const year = yearAt(p);
  if (year !== seen.year) {
    seen.year = year;
    el.count.textContent = year;
    el.dial.style.setProperty('--yr-share', (year / 50).toFixed(3));
  }
  el.dial.style.setProperty('--yr-turn', `${(p * -210).toFixed(2)}deg`);
  el.dial.style.opacity = span(p, 0.08, 0.16);
  el.dial.style.left = `${to.middle}px`;
  el.dial.style.top = `${to.floor - to.size * 0.52}px`;
  el.dial.style.width = `${Math.min(to.size * 1.62, size.phone ? size.w * 1.2 : size.h * 1.02)}px`;
  el.year.style.left = `${to.middle}px`;
  el.year.style.opacity = span(p, 0.12, 0.18);

  // words
  const said = [1 - span(p, 0.05, 0.1), during(p, 0.17, 0.21, 0.28, 0.315), during(p, 0.4, 0.435, 0.5, 0.535), during(p, 0.62, 0.655, 0.72, 0.755), span(p, 0.86, 0.91)];
  said.forEach((k, i) => {
    const { style } = el.words[i];
    style.opacity = k;
    style.translate = `0 ${((1 - k) * 18).toFixed(1)}px`;
    style.pointerEvents = k > 0.5 ? 'auto' : 'none';
    style.visibility = k ? 'visible' : 'hidden';
  });
}

function Words({ copy, i, register, as: Tag = 'h3', id }) {
  return (
    <article ref={(node) => register(i, node)} className={`yr-words is-${i}`}>
      {copy.kicker && <p className="ocx-kicker is-left">{copy.kicker}</p>}
      <Tag id={id} className="ocx-h2">
        {copy.title}
      </Tag>
      <p className="ocx-sub">{copy.text}</p>
      {copy.cta && (
        <p className="yr-actions">
          <a href="#ocx-shop" className="ocx-btn is-primary">
            <span>{copy.cta}</span>
            <ChevronRight size={16} />
          </a>
          <Link to={copy.secondary.to} className="ocx-btn is-ghost">
            {copy.secondary.label}
          </Link>
        </p>
      )}
    </article>
  );
}

export default function YearsStory({ copy }) {
  const [still] = useState(() => prefersReducedMotion() || savesData());
  const [section, near] = useNear('1200px');
  const [playing, setPlaying] = useState(true);
  const [part, setPart] = useState(0);
  const [bare, setBare] = useState(false); // the dance could not be loaded: a picture stands in
  const stage = useRef(null);
  const number = useRef(null);
  const couple = useRef(null);
  const dance = useRef(null);
  const dial = useRef(null);
  const year = useRef(null);
  const count = useRef(null);
  const moods = useRef([]);
  const words = useRef([]);
  const alive = useRef(true);
  alive.current = playing;
  const register = (i, node) => {
    words.current[i] = node;
  };

  // reduced motion: the last number, standing still
  useEffect(() => {
    if (!still || !near) return undefined;
    let gone = false;
    const canvas = number.current;
    new RoseNumbers(ART)
      .number(50, 'gold', 0.36)
      .then((made) => {
        if (gone) return;
        const h = canvas.clientHeight * 0.8;
        canvas.width = canvas.clientWidth * 1.5;
        canvas.height = canvas.clientHeight * 1.5;
        const pen = canvas.getContext('2d');
        pen.setTransform(1.5, 0, 0, 1.5, 0, 0);
        drawNumber(pen, made, { x: canvas.clientWidth / 2, y: canvas.clientHeight * 0.9, h: Math.min(h, canvas.clientWidth / 1.9), come: 1 });
      })
      .catch(() => {});
    return () => {
      gone = true;
    };
  }, [near, still]);

  useEffect(() => {
    if (still || !near) return undefined;
    const root = section.current;
    const el = { stage: stage.current, number: number.current, couple: couple.current, dial: dial.current, year: year.current, count: count.current, moods: moods.current, words: words.current };
    const header = document.querySelector('.ltf-header');
    const abort = new AbortController();
    const size = { w: 1, h: 1, top: 0, ratio: 1, phone: false };
    const numbers = [];
    const seen = {};
    const roses = new RoseNumbers(ART);
    YEARS.reduce(
      (before, years, i) =>
        before.then(() =>
          abort.signal.aborted
            ? null
            : roses
                .number(years, MOODS[i], 0.36)
                .then((made) => {
                  numbers[i] = made;
                })
                .catch(() => {}), // the story goes on without this number
        ),
      Promise.resolve(),
    );
    const pack = new FramePack(dance.current);
    pack.load(`${ART}couple.bin`, abort.signal).catch((error) => error.name !== 'AbortError' && setBare(true));

    const measure = () => {
      size.top = header?.offsetHeight ?? 0;
      root.style.setProperty('--yr-top', `${size.top}px`);
      size.phone = window.matchMedia(UPRIGHT).matches;
      const { canvas } = el.number.getContext('2d');
      size.w = canvas.clientWidth;
      size.h = canvas.clientHeight;
      size.ratio = Math.min(window.devicePixelRatio || 1, size.phone ? 2 : 1.5);
      canvas.width = Math.round(size.w * size.ratio);
      canvas.height = Math.round(size.h * size.ratio);
    };
    const goal = () => {
      const box = root.getBoundingClientRect();
      return clamp((size.top - box.top) / Math.max(1, box.height - stage.current.offsetHeight));
    };
    measure();
    let p = goal();
    let t = 0;
    let before = 0;
    let next = 0;
    let onScreen = false;
    const tick = (now) => {
      next = requestAnimationFrame(tick);
      const passed = Math.min(now - before, 100);
      before = now;
      const aim = goal();
      p = Math.abs(aim - p) < 0.0002 ? aim : p + (aim - p) * (1 - Math.exp(-passed / 140));
      if (alive.current) t += passed / 1000;
      paint(p, t, size, el, numbers, seen);
      pack.show(frameAt(p));
      setPart(PARTS.filter((from) => p >= from - 0.0001).length - 1);
    };
    const wake = () => {
      cancelAnimationFrame(next);
      if (onScreen && !document.hidden) next = requestAnimationFrame(tick);
    };
    const watcher = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      wake();
    });
    const ruler = new ResizeObserver(measure);
    watcher.observe(root);
    ruler.observe(stage.current);
    if (header) ruler.observe(header);
    document.addEventListener('visibilitychange', wake);
    paint(p, t, size, el, numbers, seen);
    return () => {
      abort.abort();
      cancelAnimationFrame(next);
      watcher.disconnect();
      ruler.disconnect();
      document.removeEventListener('visibilitychange', wake);
      pack.close();
    };
  }, [near, section, still]);

  const goTo = (i) => {
    const root = section.current;
    const from = window.scrollY + root.getBoundingClientRect().top - (document.querySelector('.ltf-header')?.offsetHeight ?? 0);
    window.scrollTo({ top: from + STOPS[i] * (root.offsetHeight - stage.current.offsetHeight) });
  };

  const { parts } = copy;
  return (
    <section ref={section} className={`yr${still ? ' is-still' : ''}`} aria-labelledby="yr-title">
      <div ref={stage} className="yr-stage" data-mood={still ? 'gold' : 'blush'}>
        <div className="yr-scene" role="img" aria-label={copy.imageAlt}>
          {MOODS.map((mood, i) => (
            <div
              key={mood}
              ref={(node) => {
                moods.current[i] = node;
              }}
              className={`yr-mood is-${mood}`}
            />
          ))}
          <svg ref={dial} className="yr-dial" viewBox="0 0 400 400" aria-hidden="true">
            <circle cx="200" cy="200" r="190" className="yr-dial-line" />
            <circle cx="200" cy="200" r="190" pathLength="1" className="yr-dial-share" />
            <circle cx="200" cy="200" r="180" pathLength="100" className="yr-dial-ticks" />
            <circle cx="200" cy="200" r="178" pathLength="10" className="yr-dial-tens" />
          </svg>
          <canvas ref={number} className="yr-number" />
          <div ref={couple} className="yr-couple">
            {near && (still || bare) && <img src={`${ART}couple.webp`} width={DANCE.width} height={DANCE.height} alt="" decoding="async" />}
            {!still && !bare && <canvas ref={dance} />}
          </div>
          {!still && (
            <p ref={year} className="yr-year" aria-hidden="true">
              Year <b ref={count}>1</b>
            </p>
          )}
        </div>
        <Words copy={parts[0]} i={0} register={register} as="h2" id="yr-title" />
        {parts.slice(1).map((c, i) => (
          <Words key={c.title} copy={c} i={i + 1} register={register} />
        ))}
        {!still && (
          <div className="yr-controls">
            <div className="yr-steps" role="group" aria-label="Parts of the story">
              {parts.map((c, i) => (
                <button key={c.title} type="button" onClick={() => goTo(i)} aria-label={`${i + 1}: ${c.title}`} aria-current={part === i ? 'step' : undefined} />
              ))}
            </div>
            <button type="button" className="yr-toggle" onClick={() => setPlaying((v) => !v)} aria-label={playing ? 'Pause animation' : 'Play animation'}>
              {playing ? <Pause size={15} /> : <Play size={15} />}
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
