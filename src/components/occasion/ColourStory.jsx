import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { LazyMotion, domAnimation } from 'framer-motion';
import { ChevronRight, Pause, Play } from 'lucide-react';
import { prefersReducedMotion } from '../flower-gallery/useReveal.js';
import { ClearFilm } from './clearFilm.js';
import { FramePack } from './framePack.js';
import { Petals, clamp, during, scatter, span, useNear, useSceneClock } from './tributeKit.jsx';
import '../../styles/colour-story.css';

// =====================================================
// COLOUR STORY — "Love in Every Colour", the LGBTQ+ section of the Love & Romance page
// (`colours` in occasionConfig).
//
// One stage that stays in view while the visitor scrolls through the story:
//   1. six roses in the Pride colours drift in, each with its meaning
//   2. they gather into one hand-tied bouquet
//   3. she walks up with it and gives it to the woman she loves
//   4. he walks up with one for the man he loves
//   5. a rainbow of roses blooms over them all: love is love
// Scrolling moves the camera and the roses; the two couples walk and give at their own natural pace.
// Everything is an original 3D render (public/romance, see README there). With reduced motion, or when
// the visitor saves data, the last scene is a still picture and all words follow below it.
// =====================================================

const ART = `${import.meta.env.BASE_URL}romance/`;

// The garden picture in metres, and what a couple's film shows of it. Both were made with one camera.
const PLATE = { left: -4.3, top: 3.57, width: 8.6, height: 4.3 };
const FILM = { behind: 2.42, before: 0.78, top: 1.93, height: 2.02 };
const PLACE = 0.88; // how far from the middle each couple stands
const LOOP_FROM = 7.333; // seconds: from here a couple's film can repeat
const WALK = 2; // seconds: the steps up to the other person
const ARRIVED = [2.5, 3.3]; // seconds: the walk is over, the words may appear

const UPRIGHT = '(max-aspect-ratio: 11/10)'; // phones: the scene above, the words below (see colour-story.css)
const FRAMES = { ring: 17, drift: 19, tied: 45 };
const STOPS = [0.13, 0.41, 0.62, 0.8, 1]; // where each part is best seen
const PARTS = [0, 0.26, 0.47, 0.69, 0.85]; // where each part begins

const RED = `${ART}petal-red.webp`;
const BLUSH = `${ART}petal-blush.webp`;
const PETAL_LOOP = 24;
const PETALS = [...scatter(12, { from: 4, to: 104, size: 1.5, falls: [2, 3], z: 5 }), ...scatter(6, { from: 0, to: 100, size: 2.4, falls: [3], z: 7 })].map((p, i) => ({ ...p, sheet: i % 6 === 5 ? BLUSH : RED }));

const lerp = (a, b, k) => a + (b - a) * k;
const inPlate = (x, z, width, height) => ({
  left: `${((x - PLATE.left) / PLATE.width) * 100}%`,
  top: `${((PLATE.top - z) / PLATE.height) * 100}%`,
  width: `${(width / PLATE.width) * 100}%`,
  height: `${(height / PLATE.height) * 100}%`,
});
const FILM_WIDTH = FILM.behind + FILM.before;
const PEOPLE = [
  { id: 'her', place: inPlate(-PLACE - FILM.behind, FILM.top, FILM_WIDTH, FILM.height) },
  { id: 'him', place: inPlate(PLACE - FILM.before, FILM.top, FILM_WIDTH, FILM.height) }, // mirrored: he comes from the right
];

/** The three views of the garden for a stage of this size: { x, z } in metres, k = pixels per metre. */
function viewsFor({ w, h, phone }) {
  const near = phone ? Math.min(w / 1.72, h / 2.08) : h / 2.08;
  const wide = phone ? Math.max(w / PLATE.width, Math.min(w / 4.25, h / 3.75)) : Math.max(w / PLATE.width, h / PLATE.height);
  const half = w / near / 2;
  const aside = phone ? 0 : half * 0.42; // room for the words
  const inside = (x) => Math.max(PLATE.left + half, Math.min(-PLATE.left - half, x));
  const tall = h / wide / 2;
  const middle = PLATE.top - PLATE.height / 2;
  return {
    near,
    all: { x: 0, z: tall * 2 >= PLATE.height ? middle : Math.max(PLATE.top - PLATE.height + tall, Math.min(PLATE.top - tall, phone ? 1.52 : 1.36)), k: wide },
    her: { x: inside(-PLACE - aside), z: 0.94, k: near },
    him: { x: inside(PLACE + aside), z: 0.94, k: near },
  };
}
/** Width of the roses' picture before they gather, in pixels. */
const roseWidth = ({ w, h, phone }) => (phone ? Math.min(w * 1.08, h * 1.6) : Math.min(w * 1.04, h * 1.6));
/** Which frame of the roses belongs to this point of the story. */
const frameAt = (p) => {
  if (p < 0.12) return (1 - (1 - p / 0.12) ** 1.6) * FRAMES.ring;
  if (p < 0.27) return lerp(FRAMES.ring, FRAMES.drift, (p - 0.12) / 0.15);
  return lerp(FRAMES.drift, FRAMES.tied, clamp((p - 0.27) / 0.16));
};
const between = (a, b, k) => ({ x: lerp(a.x, b.x, k), z: lerp(a.z, b.z, k), k: a.k * (b.k / a.k) ** k });

/** Everything on the stage at one point of the story, 0 … 1. */
function paint(p, size, el, films) {
  const views = viewsFor(size);
  const { near } = views;
  const { phone } = size;
  const seconds = (id) => (films[id]?.failed ? 99 : (films[id]?.video.currentTime ?? 0));

  // the camera; on a phone it goes along with the one who walks
  const along = (id, side) => (phone ? side * 1.25 * (1 - span(seconds(id), 0.2, 2.2)) : 0);
  const her = { ...views.her, x: views.her.x + along('her', -1) };
  const him = { ...views.him, x: views.him.x + along('him', 1) };
  let cam = between(views.all, her, span(p, 0.38, 0.49));
  cam = between(cam, him, span(p, 0.655, 0.71));
  cam = between(cam, views.all, span(p, 0.835, 0.91));
  const x = size.w / 2 - (cam.x - PLATE.left) * cam.k;
  const y = size.h / 2 - (PLATE.top - cam.z) * cam.k;
  el.world.style.width = `${PLATE.width * near}px`;
  el.world.style.transform = `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0) scale(${(cam.k / near).toFixed(5)})`;
  el.veil.style.opacity = 1 - span(p, 0.4, 0.475);
  el.her.style.opacity = span(p, 0.476, 0.492);
  el.him.style.opacity = span(p, 0.655, 0.69);
  for (const id of ['her', 'him']) el[id].style.setProperty('--cl-go', clamp(seconds(id) / WALK));

  // the rainbow opens from the left foot of the arch to the right one
  const angle = span(p, 0.86, 0.965) * 282;
  const mask = angle < 282 ? `conic-gradient(from 222deg at 50% var(--cl-turn), #000 ${angle}deg, transparent ${angle + 5}deg)` : 'none';
  el.arch.style.visibility = angle ? 'visible' : 'hidden';
  el.arch.style.maskImage = mask;
  el.arch.style.webkitMaskImage = mask;

  // the roses: they drift in, gather, and the bouquet goes to her hand
  const gather = span(p, 0.27, 0.42);
  const start = roseWidth(size);
  const hand = span(p, 0.425, 0.488);
  const free = { w: lerp(start, phone ? Math.min(size.w * 1.75, size.h * 1.56) : Math.min(start, size.h * 1.45), gather), cx: size.w * (phone ? 0.5 : lerp(0.5, 0.67, gather)), cy: size.h * lerp(0.51, phone ? 0.51 : 0.48, gather) };
  const held = { w: HAND.width * cam.k, cx: size.w / 2 + (-PLACE + HAND.x - cam.x) * cam.k, cy: size.h / 2 - (HAND.z - cam.z) * cam.k };
  const w = lerp(free.w, held.w, hand);
  const tie = HAND.tie * hand; // it is led by the place where it is held
  const cx = lerp(free.cx, held.cx, hand);
  const cy = lerp(free.cy, held.cy, hand ** 1.4) - (tie * w) / 1.6;
  el.bouquet.style.width = `${start}px`;
  el.bouquet.style.transform = `translate3d(${(cx - w / 2).toFixed(2)}px,${(cy - w / 3.2).toFixed(2)}px,0) scale(${(w / start).toFixed(5)})`;
  el.bouquet.style.opacity = 1 - span(p, 0.486, 0.497);
  el.bouquet.style.visibility = p > 0.497 ? 'hidden' : 'visible';
  el.meanings.style.opacity = during(p, 0.09, 0.13, 0.255, 0.285);

  // words; beside a couple they wait until the walk is over, below the scene (phones) they need not
  const met = (id) => (phone ? 1 : span(seconds(id), ...ARRIVED));
  const said = [
    1 - span(p, 0.26, 0.29),
    during(p, 0.345, 0.385, 0.44, 0.465),
    Math.min(during(p, 0.52, 0.55, 0.645, 0.668), met('her')),
    Math.min(during(p, 0.715, 0.745, 0.825, 0.845), met('him')),
    span(p, 0.925, 0.965),
  ];
  said.forEach((k, i) => {
    const { style } = el.words[i];
    style.opacity = k;
    style.translate = `0 ${((1 - k) * 16).toFixed(1)}px`;
    style.pointerEvents = k > 0.5 ? 'auto' : 'none';
  });
  el.petals.style.opacity = span(p, 0.44, 0.52) * lerp(0.75, 1, span(p, 0.86, 0.93));
  el.stage.style.setProperty('--cl-arch-y', `${(size.h / 2 - (2.1 - cam.z) * cam.k).toFixed(1)}px`);
}

// The bouquet in its last frame, and her hand when she sets off: metres from the couple's place, and the
// distance from the middle of the bouquet's picture down to the ribbon, as a share of its height.
const HAND = { x: -1.505, z: 1.08, width: 0.77, tie: 0.077 };

/** Starts, stops and rewinds the two films as the story passes them. */
function direct(p, films, awake) {
  const { her, him } = films;
  if (!her || !him) return;
  if (!awake) {
    her.stop();
    him.stop();
    return;
  }
  if (p < 0.45) her.rewind();
  else if (p > 0.74 && p < 0.82) {
    her.stop(); // out of the picture
    her.finish();
  } else if (p > 0.487) {
    if (p >= 0.82) her.finish();
    her.play();
  }
  if (p < 0.64) him.rewind();
  else if (p > 0.695) him.play();
}

function Words({ copy, i, register, onReach, as: Tag = 'h3', id }) {
  return (
    <article ref={(node) => register(i, node)} className={`cl-words is-${i + 1}`}>
      {copy.kicker && <p className="ocx-kicker is-left">{copy.kicker}</p>}
      <Tag id={id} className="ocx-h2">
        {copy.title}
      </Tag>
      <p className="ocx-sub">{copy.text}</p>
      {copy.cta && (
        <p className="cl-actions" onFocus={onReach}>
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

const savesData = () => typeof navigator !== 'undefined' && Boolean(navigator.connection?.saveData);

export default function ColourStory({ copy }) {
  const [still] = useState(() => prefersReducedMotion() || savesData());
  const [section, near] = useNear('1100px');
  const [playing, setPlaying] = useState(true);
  const [part, setPart] = useState(0);
  const [failed, setFailed] = useState({});
  const { ref: view, t } = useSceneClock({ loop: PETAL_LOOP, stillAt: 6, still, playing });
  const stage = useRef(null);
  const world = useRef(null);
  const veil = useRef(null);
  const arch = useRef(null);
  const bouquet = useRef(null);
  const meanings = useRef(null);
  const petals = useRef(null);
  const words = useRef([]);
  const people = useRef({});
  const wanted = useRef(true);
  wanted.current = playing;
  const register = (i, node) => {
    words.current[i] = node;
  };

  useEffect(() => {
    if (still || !near) return undefined;
    const root = section.current;
    const el = { stage: stage.current, world: world.current, veil: veil.current, arch: arch.current, bouquet: bouquet.current, meanings: meanings.current, petals: petals.current, words: words.current, her: people.current.her, him: people.current.him };
    const header = document.querySelector('.ltf-header');
    const abort = new AbortController();
    const size = { w: 1, h: 1, top: 0, phone: false };
    const films = {};
    for (const { id } of PEOPLE) {
      films[id] = new ClearFilm(el[id].querySelector('canvas'), el[id].querySelector('video'), {
        loop: LOOP_FROM,
        onFail: () => setFailed((old) => ({ ...old, [id]: true })),
      });
    }
    const pack = new FramePack(bouquet.current);
    pack.load(`${ART}colour-bouquet.bin`, abort.signal).catch(() => {}); // without it the story starts with the words

    const measure = () => {
      size.top = header?.offsetHeight ?? 0;
      root.style.setProperty('--cl-top', `${size.top}px`);
      size.phone = window.matchMedia(UPRIGHT).matches;
      size.w = view.current.clientWidth;
      size.h = view.current.clientHeight;
      root.style.setProperty('--cl-roses', `${roseWidth(size)}px`);
      root.style.setProperty('--cl-metre', `${viewsFor(size).all.k}px`);
      root.style.setProperty('--cl-middle', `${size.h * 0.51}px`);
    };
    const goal = () => {
      const box = root.getBoundingClientRect();
      return clamp((size.top - box.top) / Math.max(1, box.height - stage.current.offsetHeight));
    };
    measure();
    let p = goal();
    let before = 0;
    let next = 0;
    let onScreen = false;
    const tick = (now) => {
      next = requestAnimationFrame(tick);
      const aim = goal();
      p = Math.abs(aim - p) < 0.0002 ? aim : p + (aim - p) * (1 - Math.exp(-Math.min(now - before, 100) / 130));
      before = now;
      paint(p, size, el, films);
      pack.show(frameAt(p));
      direct(p, films, wanted.current);
      setPart(PARTS.filter((from) => p >= from - 0.0001).length - 1);
    };
    const wake = () => {
      cancelAnimationFrame(next);
      if (onScreen && !document.hidden) next = requestAnimationFrame(tick);
      else direct(p, films, false);
    };
    const watcher = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      wake();
    });
    const ruler = new ResizeObserver(measure);
    watcher.observe(root);
    ruler.observe(view.current);
    if (header) ruler.observe(header);
    document.addEventListener('visibilitychange', wake);
    paint(p, size, el, films);
    return () => {
      abort.abort();
      cancelAnimationFrame(next);
      watcher.disconnect();
      ruler.disconnect();
      document.removeEventListener('visibilitychange', wake);
      pack.close();
      films.her.close();
      films.him.close();
    };
  }, [near, section, still, view]);

  const goTo = (i) => {
    const root = section.current;
    const from = window.scrollY + root.getBoundingClientRect().top - (document.querySelector('.ltf-header')?.offsetHeight ?? 0);
    window.scrollTo({ top: from + STOPS[i] * (root.offsetHeight - stage.current.offsetHeight) });
  };

  const { parts, colours } = copy;
  return (
    <LazyMotion features={domAnimation} strict>
      <section ref={section} className={`cl${still ? ' is-still' : ''}`} aria-labelledby="cl-title">
        <div ref={stage} className="cl-stage">
          <div ref={view} className="cl-view">
            <div ref={world} className="cl-world" role="img" aria-label={copy.imageAlt}>
              {near && <img className="cl-garden" src={`${ART}colour-garden.webp`} width="2400" height="1200" alt="" decoding="async" />}
              <div ref={arch} className="cl-arch">{near && <img src={`${ART}colour-arch.webp`} width="822" height="699" alt="" decoding="async" />}</div>
              {PEOPLE.map(({ id, place }) => (
                <div
                  key={id}
                  ref={(node) => {
                    people.current[id] = node;
                  }}
                  className={`cl-couple is-${id}`}
                  style={place}
                >
                  {near && (still || failed[id]) && <img src={`${ART}colour-${id}.webp`} width="1216" height="768" alt="" decoding="async" />}
                  {!still && !failed[id] && <canvas />}
                  {!still && <video src={near ? `${ART}colour-${id}.mp4` : undefined} muted playsInline preload="auto" tabIndex={-1} aria-hidden="true" />}
                </div>
              ))}
            </div>
            {!still && (
              <>
                <div ref={veil} className="cl-veil" />
                <canvas ref={bouquet} className="cl-bouquet" />
                <div ref={petals} className="cl-petals" aria-hidden="true">
                  <Petals t={t} loop={PETAL_LOOP} petals={PETALS} />
                </div>
              </>
            )}
          </div>
          <Words copy={parts[0]} i={0} register={register} as="h2" id="cl-title" />
          <ul ref={meanings} className="cl-meanings" aria-label="What each colour stands for">
            {colours.map((c) => (
              <li key={c.name} className={`is-${c.name.toLowerCase()}`}>
                <i aria-hidden="true" />
                <span className="ltf-sr-only">{c.name}: </span>
                {c.meaning}
              </li>
            ))}
          </ul>
          {parts.slice(1).map((c, i) => (
            <Words key={c.title} copy={c} i={i + 1} register={register} onReach={still ? undefined : () => goTo(i + 1)} />
          ))}
          {!still && (
            <div className="cl-controls">
              <div className="cl-steps" role="group" aria-label="Parts of the story">
                {parts.map((c, i) => (
                  <button key={c.title} type="button" onClick={() => goTo(i)} aria-label={`${i + 1}: ${c.title}`} aria-current={part === i ? 'step' : undefined} />
                ))}
              </div>
              <button type="button" className="cl-toggle" onClick={() => setPlaying((v) => !v)} aria-label={playing ? 'Pause animation' : 'Play animation'}>
                {playing ? <Pause size={15} /> : <Play size={15} />}
              </button>
            </div>
          )}
        </div>
      </section>
    </LazyMotion>
  );
}
