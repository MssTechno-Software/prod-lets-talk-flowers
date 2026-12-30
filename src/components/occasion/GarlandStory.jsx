import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, Pause, Play } from 'lucide-react';
import { prefersReducedMotion } from '../flower-gallery/useReveal.js';
import { ClearFilm } from './clearFilm.js';
import { MOVES, PLACE, flowers } from './garlandShape.js';
import { clamp, during, span, useNear } from './tributeKit.jsx';
import '../../styles/garland-story.css';

// =====================================================
// GARLAND STORY — "Every Year, in Every Colour", the LGBTQ+ section of the Anniversary page
// (`garlandStory` in occasionConfig).
//
// One stage that stays in view while the visitor scrolls. One garland of roses in the six Pride colours:
//   1. it floats through a white colonnade in a garden
//   2. it winds round two women who have danced together for ten years
//   3. it flows on to two men who have danced together for twenty-five
//   4. it opens into an infinity sign, with a couple dancing in each half: love without end
// Scrolling moves the camera and the garland; the couples dance and the roses travel on their own.
// Where every rose is: garlandShape.js. Artwork: original 3D renders (public/anniversary, see README
// there). With reduced motion, or when the visitor saves data, the last scene is a still picture and all
// words follow below it.
// =====================================================

const ART = `${import.meta.env.BASE_URL}anniversary/`;
const GARDEN = `${ART}garland-garden.webp`;
const UPRIGHT = '(max-aspect-ratio: 11/10)'; // phones: the scene above, the words below (see garland-story.css)

// The garden picture in metres, and what a couple's film shows of it. All were made with one camera.
const PLATE = { left: -4.3, top: 3.57, width: 8.6, height: 4.3 };
const MORE = 2.15; // it goes on for a quarter of its width on both sides, mirrored (it ends in the middle of a column)
const FILM = { width: 1.5, top: 1.945 };
const PEOPLE = [
  { id: 'her', side: -1, from: 0 }, // from: seconds into the film, so that they do not turn in step
  { id: 'him', side: 1, from: 4.5 },
];
const SHEET = { cells: 7, rose: 0.079, leaf: 0.17, core: 0.118 }; // garland-roses.webp: 7 x 7 pictures; half a picture in metres (roses), a whole one (leaves)
const LEANS = [0, 28, 52, 74, 96].map((d) => (d * Math.PI) / 180); // how far the roses of the first five rows are turned away

const STOPS = [0, 0.4, 0.69, 1]; // where each part is best seen
const PARTS = [0, 0.2, 0.52, 0.8]; // where each part begins

const lerp = (a, b, k) => a + (b - a) * k;
const between = (a, b, k) => ({ x: lerp(a.x, b.x, k), z: lerp(a.z, b.z, k), k: a.k * (b.k / a.k) ** k });

/** The four views for a stage of this size: { x, z } in metres, k = pixels per metre. */
function viewsFor({ w, h, phone }) {
  const near = phone ? Math.min(w / 1.98, h / 2.5) : h / 2.55;
  const wide = phone ? Math.max(w / PLATE.width, Math.min(w / 5.35, h / 3.1)) : Math.max(w / PLATE.width, h / PLATE.height);
  const first = phone ? Math.max(wide, h / 4.9) : wide; // the opening may come closer on phones: nothing at the sides is needed yet
  const half = w / near / 2;
  const aside = phone ? 0 : half * 0.3; // room for the words
  const inside = (x) => Math.max(PLATE.left - MORE + half, Math.min(MORE - PLATE.left - half, x));
  const whole = (k) => {
    const tall = h / k / 2;
    return { x: 0, z: Math.max(PLATE.top - PLATE.height + tall, Math.min(PLATE.top - tall, phone ? 1.2 : 1.24 - 0.22 * clamp((620 - h) / 130))), k };
  };
  return { near, open: whole(first), all: whole(wide), her: { x: inside(-PLACE - aside), z: 1.1, k: near }, him: { x: inside(PLACE + aside), z: 1.1, k: near } };
}

/** A soft round spot of one colour: shade on the floor, or the deep green between the roses. */
function spot(colour, firm) {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const pen = canvas.getContext('2d');
  const soft = pen.createRadialGradient(32, 32, 0, 32, 32, 32);
  soft.addColorStop(0, `rgba(${colour}, 1)`);
  soft.addColorStop(0.5, `rgba(${colour}, ${firm})`);
  soft.addColorStop(1, `rgba(${colour}, 0)`);
  pen.fillStyle = soft;
  pen.fillRect(0, 0, 64, 64);
  return canvas;
}

/** Draws the garland: what is behind the couples on one canvas, what is in front of them on the other. */
class Garland {
  constructor(back, front) {
    this.pens = [back.getContext('2d'), front.getContext('2d')];
    this.shade = spot('70, 48, 40', 0.42);
    this.green = spot('38, 62, 30', 0.94);
    this.list = [];
    this.sheet = null;
  }

  async load(url, signal) {
    const answer = await fetch(url, { signal });
    if (!answer.ok) throw new Error(`${url}: ${answer.status}`);
    this.sheet = await createImageBitmap(await answer.blob());
  }

  resize(w, h, ratio) {
    for (const { canvas } of this.pens) {
      canvas.width = Math.round(w * ratio);
      canvas.height = Math.round(h * ratio);
    }
    Object.assign(this, { w, h, ratio });
  }

  draw(cam, moves, t, couples) {
    const { pens, sheet, ratio } = this;
    for (const pen of pens) {
      pen.setTransform(1, 0, 0, 1, 0, 0);
      pen.clearRect(0, 0, pen.canvas.width, pen.canvas.height);
    }
    const m = cam.k * ratio; // canvas pixels per metre
    const [ox, oy] = [(this.w / 2) * ratio - cam.x * m, (this.h / 2) * ratio + cam.z * m];
    const [back] = pens;
    const dark = (x, z, wide, high, alpha) => {
      back.globalAlpha = alpha;
      back.drawImage(this.shade, ox + (x - wide / 2) * m, oy - (z + high / 2) * m, wide * m, high * m);
    };
    for (const { side, there } of couples) {
      dark(side * PLACE, 0, 1.25, 0.2, 0.5 * there);
      dark(side * PLACE, 0.005, 0.72, 0.1, 0.55 * there);
    }
    if (!sheet) return;
    const list = flowers(moves, t, this.list);
    for (const f of list) if (f.part.core) dark(f.x, f.floor, 0.72, 0.15, 0.055 * f.grow * clamp(1.15 - f.height / 2.4));
    const cell = sheet.width / SHEET.cells;
    const { width: right, height: low } = back.canvas;
    for (const f of list) {
      const x = ox + f.x * m;
      const y = oy - f.z * m;
      const half = (f.part.core ? SHEET.core : f.part.leaf ? SHEET.leaf / 2 : SHEET.rose) * f.part.size * f.k * f.grow * m;
      if (x < -half * 2 || y < -half * 2 || x > right + half * 2 || y > low + half * 2) continue;
      const pen = pens[f.y > 0 ? 0 : 1];
      const cos = Math.cos(f.angle);
      const sin = Math.sin(f.angle);
      pen.setTransform(cos, sin, -sin, cos, x, y);
      if (f.part.core) {
        pen.globalAlpha = 0.9;
        pen.drawImage(this.green, -half, -half, half * 2, half * 2);
        continue;
      }
      if (f.part.leaf) {
        pen.globalAlpha = 1;
        pen.drawImage(sheet, 6 * cell, f.part.kind * cell, cell, cell, -half, -half * 1.7, half * 2, half * 2);
        continue;
      }
      const column = f.part.kind * cell;
      if (f.part.half) {
        pen.globalAlpha = 1;
        pen.drawImage(sheet, column, (f.lean < 0.75 ? 5 : 6) * cell, cell, cell, -half, -half, half * 2, half * 2);
        continue;
      }
      let row = 0;
      while (row < 3 && f.lean > LEANS[row + 1]) row += 1;
      const next = clamp(((f.lean - LEANS[row]) / (LEANS[row + 1] - LEANS[row]) - 0.3) / 0.4); // one view melts into the next
      pen.globalAlpha = 1;
      if (next < 1) pen.drawImage(sheet, column, row * cell, cell, cell, -half, -half, half * 2, half * 2);
      if (next > 0) {
        pen.globalAlpha = next;
        pen.drawImage(sheet, column, (row + 1) * cell, cell, cell, -half, -half, half * 2, half * 2);
      }
    }
    for (const pen of pens) pen.globalAlpha = 1;
  }
}

/** Everything on the stage at one point of the story, 0 … 1. */
function paint(p, t, size, el, garland) {
  const views = viewsFor(size);
  let cam = between(views.open, views.her, span(p, 0.1, 0.27));
  cam = between(cam, views.him, span(p, 0.47, 0.63));
  cam = between(cam, views.all, span(p, 0.74, 0.89));
  const x = size.w / 2 - (cam.x - PLATE.left) * cam.k;
  const y = size.h / 2 - (PLATE.top - cam.z) * cam.k;
  el.world.style.width = `${PLATE.width * views.near}px`;
  el.world.style.transform = `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0) scale(${(cam.k / views.near).toFixed(5)})`;
  // the women step out of the picture while it is all about the men
  const there = { her: span(p, 0.13, 0.22) * (1 - during(p, 0.55, 0.62, 0.75, 0.81)), him: span(p, 0.44, 0.52) };
  for (const { id, side } of PEOPLE) {
    const { style } = el[id];
    const left = size.w / 2 + (side * PLACE - FILM.width / 2 - cam.x) * cam.k;
    const top = size.h / 2 - (FILM.top - cam.z) * cam.k;
    style.width = `${(FILM.width * views.near).toFixed(1)}px`;
    style.transform = `translate3d(${left.toFixed(2)}px,${top.toFixed(2)}px,0) scale(${(cam.k / views.near).toFixed(5)})`;
    style.opacity = there[id];
    style.visibility = there[id] ? 'visible' : 'hidden';
  }
  el.veil.style.opacity = 1 - span(p, 0.08, 0.2);
  const moves = Object.fromEntries(Object.entries(MOVES).map(([name, [from, to]]) => [name, clamp((p - from) / (to - from))]));
  garland.draw(cam, moves, t, PEOPLE.map(({ id, side }) => ({ side, there: there[id] })));

  const said = [1 - span(p, 0.09, 0.14), during(p, 0.29, 0.34, 0.45, 0.49), during(p, 0.59, 0.64, 0.74, 0.78), span(p, 0.9, 0.95)];
  said.forEach((k, i) => {
    const { style } = el.words[i];
    style.opacity = k;
    style.translate = `0 ${((1 - k) * 16).toFixed(1)}px`;
    style.setProperty('--gs-touch', k > 0.5 ? 'auto' : 'none');
  });
  return there;
}

function Words({ copy, i, register, onReach, as: Tag = 'h3', id }) {
  return (
    <article ref={(node) => register(i, node)} className={`gs-words is-${i}`}>
      {copy.kicker && <p className="ocx-kicker is-left">{copy.kicker}</p>}
      <Tag id={id} className="ocx-h2">
        {copy.title}
      </Tag>
      <p className="ocx-sub">{copy.text}</p>
      {copy.cta && (
        <p className="gs-actions" onFocus={onReach}>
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

export default function GarlandStory({ copy }) {
  const [still] = useState(() => prefersReducedMotion() || savesData());
  const [section, near] = useNear('1200px');
  const [playing, setPlaying] = useState(true);
  const [part, setPart] = useState(0);
  const [failed, setFailed] = useState({});
  const stage = useRef(null);
  const view = useRef(null);
  const world = useRef(null);
  const veil = useRef(null);
  const back = useRef(null);
  const front = useRef(null);
  const people = useRef({});
  const words = useRef([]);
  const alive = useRef(true);
  alive.current = playing;
  const register = (i, node) => {
    words.current[i] = node;
  };

  useEffect(() => {
    if (!near) return undefined;
    const root = section.current;
    const el = { world: world.current, veil: veil.current, words: words.current, her: people.current.her, him: people.current.him };
    const header = document.querySelector('.ltf-header');
    const abort = new AbortController();
    const size = { w: 1, h: 1, top: 0, phone: false };
    const garland = new Garland(back.current, front.current);
    const measure = () => {
      size.top = header?.offsetHeight ?? 0;
      root.style.setProperty('--gs-top', `${size.top}px`);
      size.phone = window.matchMedia(UPRIGHT).matches;
      size.w = view.current.clientWidth;
      size.h = view.current.clientHeight;
      garland.resize(size.w, size.h, Math.min(window.devicePixelRatio || 1, size.phone ? 2 : 1.5));
    };

    if (still) {
      // one picture: the infinity sign round both couples; the words stay where the page puts them
      const quiet = el.words.map(() => ({ style: { setProperty() {} } }));
      const picture = () => {
        measure();
        paint(1, 0, size, { ...el, words: quiet }, garland);
      };
      picture();
      garland.load(`${ART}garland-roses.webp`, abort.signal).then(picture, () => {});
      const ruler = new ResizeObserver(picture);
      ruler.observe(view.current);
      return () => {
        abort.abort();
        ruler.disconnect();
      };
    }

    garland.load(`${ART}garland-roses.webp`, abort.signal).catch(() => {}); // without it the couples still dance
    const films = PEOPLE.map(({ id }) => [
      id,
      new ClearFilm(el[id].querySelector('canvas'), el[id].querySelector('video'), { loop: 0, onFail: () => setFailed((old) => ({ ...old, [id]: true })) }),
    ]);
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
      p = Math.abs(aim - p) < 0.0002 ? aim : p + (aim - p) * (1 - Math.exp(-passed / 130));
      if (alive.current) t += passed / 1000;
      const there = paint(p, t, size, el, garland);
      for (const [id, film] of films) {
        if (alive.current && there[id]) film.play();
        else if (film.playing) film.stop();
      }
      setPart(PARTS.filter((from) => p >= from - 0.0001).length - 1);
    };
    const wake = () => {
      cancelAnimationFrame(next);
      if (onScreen && !document.hidden) next = requestAnimationFrame(tick);
      else for (const [, film] of films) film.stop();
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
    paint(p, t, size, el, garland);
    return () => {
      abort.abort();
      cancelAnimationFrame(next);
      watcher.disconnect();
      ruler.disconnect();
      document.removeEventListener('visibilitychange', wake);
      for (const [, film] of films) film.close();
    };
  }, [near, section, still]);

  const goTo = (i) => {
    const root = section.current;
    const from = window.scrollY + root.getBoundingClientRect().top - (document.querySelector('.ltf-header')?.offsetHeight ?? 0);
    window.scrollTo({ top: from + STOPS[i] * (root.offsetHeight - stage.current.offsetHeight) });
  };

  const { parts } = copy;
  return (
    <section ref={section} className={`gs${still ? ' is-still' : ''}`} aria-labelledby="gs-title">
      <div ref={stage} className="gs-stage">
        <div ref={view} className="gs-view" role="img" aria-label={copy.imageAlt}>
          <div ref={world} className="gs-world">
            {near && (
              <>
                <img src={GARDEN} width="2400" height="1200" alt="" decoding="async" />
                <span className="gs-more" style={{ backgroundImage: `url(${GARDEN})` }} />
                <span className="gs-more is-right" style={{ backgroundImage: `url(${GARDEN})` }} />
              </>
            )}
          </div>
          <div ref={veil} className="gs-veil" />
          <canvas ref={back} className="gs-garland" />
          {PEOPLE.map(({ id, from }) => (
            <div
              key={id}
              ref={(node) => {
                people.current[id] = node;
              }}
              className="gs-couple"
            >
              {near && (still || failed[id]) && <img src={`${ART}garland-${id}.webp`} width="640" height="1000" alt="" decoding="async" />}
              {!still && !failed[id] && <canvas />}
              {!still && (
                <video
                  src={near ? `${ART}garland-${id}.mp4` : undefined}
                  muted
                  loop
                  playsInline
                  preload="auto"
                  tabIndex={-1}
                  aria-hidden="true"
                  onLoadedMetadata={(e) => {
                    e.currentTarget.currentTime = from;
                  }}
                />
              )}
            </div>
          ))}
          <canvas ref={front} className="gs-garland" />
        </div>
        <Words copy={parts[0]} i={0} register={register} as="h2" id="gs-title" />
        {parts.slice(1).map((c, i) => (
          <Words key={c.title} copy={c} i={i + 1} register={register} onReach={still ? undefined : () => goTo(i + 1)} />
        ))}
        {!still && (
          <div className="gs-controls">
            <div className="gs-steps" role="group" aria-label="Parts of the story">
              {parts.map((c, i) => (
                <button key={c.title} type="button" onClick={() => goTo(i)} aria-label={`${i + 1}: ${c.title}`} aria-current={part === i ? 'step' : undefined} />
              ))}
            </div>
            <button type="button" className="gs-toggle" onClick={() => setPlaying((v) => !v)} aria-label={playing ? 'Pause animation' : 'Play animation'}>
              {playing ? <Pause size={15} /> : <Play size={15} />}
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
