import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, ChevronsDown, Pause, Play } from 'lucide-react';
import { prefersReducedMotion } from '../flower-gallery/useReveal.js';
import { clamp, ease, inTurn } from '../home/newyear/bloomStage.js';
import { FLOORS, PARTS, STOPS, build, fonts, hourAt, liftAt, paint, skyAt } from './floorsModel.js';
import { useNear } from './tributeKit.jsx';
import '../../styles/floors-story.css';

// =====================================================
// FLOORS STORY — "Every Floor in Bloom", the 3D story under the hero of the Corporate page (`floors` in
// occasionConfig).
//
// One stage that stays in view while the visitor scrolls: a building in cross-section, and a glass lift that
// brings flowers to four floors through one working day. The brass dial above the words shows where the lift is
// and what time it is. With reduced motion, or when the visitor saves data, the lobby is a still picture with
// all words below it; without WebGL the words stand alone. The scene is in floorsModel.js.
// =====================================================

const UPRIGHT = '(max-aspect-ratio: 11/10)'; // phones: the scene above, the words below (see floors-story.css)
const STILL = 0.24; // the moment of the still picture: the lobby
const NEEDLE = 56; // degrees from the middle of the dial to its ends
const savesData = () => typeof navigator !== 'undefined' && Boolean(navigator.connection?.saveData);
const clockTime = (hour) => {
  const minutes = Math.round((hour * 60) / 5) * 5;
  const h = Math.floor(minutes / 60);
  return `${h > 12 ? h - 12 : h}:${String(minutes % 60).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
};

/** The half-round floor indicator above the door of an old lift. */
function Dial({ floors, needle, time }) {
  const spot = (i, r) => {
    const a = ((i / (floors.length - 1)) * 2 - 1) * NEEDLE * (Math.PI / 180);
    return [100 + Math.sin(a) * r, 96 - Math.cos(a) * r];
  };
  return (
    <div className="fls-dial" aria-hidden="true">
      <svg viewBox="0 0 200 112">
        <path d="M14 96a86 86 0 0 1 172 0z" className="fls-dial-face" />
        <path d="M23 96a77 77 0 0 1 154 0" className="fls-dial-line" />
        {floors.map((floor, i) => {
          const [x, y] = spot(i, 58);
          return (
            <text key={floor} x={x} y={y + 6}>
              {floor}
            </text>
          );
        })}
        <g ref={needle} className="fls-needle">
          <path d="M97.6 96 100 30l2.4 66z" />
        </g>
        <circle cx="100" cy="96" r="7" className="fls-dial-knob" />
      </svg>
      <span ref={time}>9:00 AM</span>
    </div>
  );
}

export default function FloorsStory({ copy }) {
  const [still] = useState(() => prefersReducedMotion() || savesData());
  const [section, near] = useNear('900px');
  const [playing, setPlaying] = useState(true);
  const [part, setPart] = useState(0);
  const [bare, setBare] = useState(false); // no WebGL
  const stageBox = useRef(null);
  const host = useRef(null);
  const needle = useRef(null);
  const time = useRef(null);
  const words = useRef([]);
  const alive = useRef(true);
  alive.current = playing;

  useEffect(() => {
    if (!near || bare) return undefined;
    const root = section.current;
    const box = stageBox.current;
    const header = document.querySelector('.ltf-header');
    const texts = [...words.current];
    const pointer = { x: 0, y: 0, toX: 0, toY: 0 };
    const seen = {};
    let phone = window.matchMedia(UPRIGHT).matches;
    let things = null;
    let top = 0;
    let from = 0; // where the section begins on the page, and how far it scrolls
    let length = 1;
    let tall = 1;
    let scrolled = window.scrollY;
    let high = window.innerHeight;
    let gone = false;
    let onScreen = false;
    let next = 0;
    let before = 0;
    let p = 0;
    let t = 0;

    const goal = () => clamp((scrolled + top - from) / length);
    /** Only its upper edge shows below the hero: the lift waits, so the hero gets the whole computer. */
    const waiting = (aim) => aim === 0 && p === 0 && from - scrolled > high - tall * 0.3;
    const show = () => {
      if (!box.isConnected) return; // the visitor has just left the page
      const moment = still ? STILL : p;
      if (things && !things.stage.lost) {
        paint(things, moment, still ? 6 : t, pointer, phone, still);
        things.stage.show();
      }
      const [above, below] = skyAt(moment);
      if (above + below !== seen.sky) {
        seen.sky = above + below;
        box.style.setProperty('--fls-above', above);
        box.style.setProperty('--fls-below', below);
      }
      if (still || !needle.current) return;
      const lift = liftAt(p);
      needle.current.style.transform = `rotate(${(((lift / (FLOORS - 1)) * 2 - 1) * NEEDLE).toFixed(2)}deg)`;
      const now = clockTime(hourAt(lift));
      if (now !== seen.now) {
        seen.now = now;
        time.current.textContent = now;
      }
      PARTS.forEach((start, i) => {
        const [a, b] = [i ? ease(p, start, start + 0.04) : 1, i < PARTS.length - 1 ? ease(p, PARTS[i + 1] - 0.04, PARTS[i + 1] - 0.004) : 0];
        const k = a * (1 - b);
        const { style } = words.current[i];
        style.opacity = k;
        style.translate = `0 ${((1 - a) * 30 - b * 24).toFixed(1)}px`;
        style.visibility = k ? 'visible' : 'hidden';
        style.pointerEvents = k > 0.5 ? 'auto' : 'none';
      });
      setPart(PARTS.filter((start) => p >= start - 0.0001).length - 1);
    };
    const tick = (now) => {
      next = requestAnimationFrame(tick);
      const aim = goal();
      if (waiting(aim)) {
        before = 0;
        return;
      }
      const passed = before ? Math.min(now - before, 100) : 16;
      if (before) things?.stage.pace(now - before);
      before = now;
      p = Math.abs(aim - p) < 0.0002 ? aim : p + (aim - p) * (1 - Math.exp(-passed / 140));
      if (alive.current) t += passed / 1000;
      pointer.x += (pointer.toX - pointer.x) * 0.06;
      pointer.y += (pointer.toY - pointer.y) * 0.06;
      show();
    };
    const wake = () => {
      cancelAnimationFrame(next);
      before = 0;
      if (onScreen && !still && !document.hidden) next = requestAnimationFrame(tick);
    };
    const place = () => {
      if (!box.isConnected) return;
      const area = root.getBoundingClientRect();
      tall = box.offsetHeight;
      high = window.innerHeight;
      scrolled = window.scrollY;
      from = area.top + scrolled;
      length = Math.max(1, area.height - tall);
    };
    const measure = () => {
      top = header?.offsetHeight ?? 0;
      root.style.setProperty('--fls-top', `${top}px`);
      phone = window.matchMedia(UPRIGHT).matches;
      things?.stage.measure();
      place();
      show();
    };
    const scroll = () => {
      scrolled = window.scrollY;
    };
    const move = (e) => {
      if (e.pointerType !== 'mouse') return;
      const area = box.getBoundingClientRect();
      pointer.toX = ((e.clientX - area.left) / area.width - 0.5) * 2;
      pointer.toY = ((e.clientY - area.top) / area.height - 0.5) * 2;
    };

    measure();
    p = goal();
    // the brass plate in the lobby is written in the site's own script
    const letters = document.fonts
      ? Promise.race([Promise.all(fonts.map((font) => document.fonts.load(font, 'Good Morning'))), new Promise((done) => setTimeout(done, 1500))])
      : Promise.resolve();
    letters
      .catch(() => {})
      .then(async () => {
        for (let i = 0; i < 28 && !gone && waiting(goal()); i += 1) await new Promise((done) => setTimeout(done, 100)); // first the tower of the hero builds itself
      })
      .then(() => inTurn(() => (gone ? null : build(host.current, { phone }))))
      .then((made) => {
        if (gone) {
          made?.stage.close();
          return;
        }
        things = made;
        things.stage.onLost = () => setBare(true);
        show();
        host.current.classList.add('is-on');
      })
      .catch((error) => {
        console.warn(error);
        if (!gone) setBare(true);
      });

    const watcher = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      wake();
    });
    const ruler = new ResizeObserver(measure);
    const above = new ResizeObserver(place); // something further up has changed its height
    above.observe(document.body);
    watcher.observe(root);
    ruler.observe(box);
    if (header) ruler.observe(header);
    window.addEventListener('scroll', scroll, { passive: true });
    window.addEventListener('resize', place);
    box.addEventListener('pointermove', move);
    document.addEventListener('visibilitychange', wake);
    return () => {
      gone = true;
      cancelAnimationFrame(next);
      watcher.disconnect();
      ruler.disconnect();
      above.disconnect();
      window.removeEventListener('scroll', scroll);
      window.removeEventListener('resize', place);
      box.removeEventListener('pointermove', move);
      document.removeEventListener('visibilitychange', wake);
      things?.stage.close();
      for (const article of texts) article.removeAttribute('style'); // without the scene they all stand below each other
    };
  }, [bare, near, section, still]);

  const headerHeight = () => document.querySelector('.ltf-header')?.offsetHeight ?? 0;
  const goTo = (i) => {
    const root = section.current;
    const from = window.scrollY + root.getBoundingClientRect().top - headerHeight();
    window.scrollTo({ top: from + STOPS[i] * (root.offsetHeight - stageBox.current.offsetHeight), behavior: 'smooth' });
  };
  const skip = () => window.scrollTo({ top: window.scrollY + section.current.getBoundingClientRect().bottom - headerHeight(), behavior: 'smooth' });

  const flat = still || bare;
  const floors = copy.parts.filter((one) => one.floor);
  return (
    <section ref={section} className={`fls${flat ? ' is-still' : ''}${bare ? ' is-bare' : ''}`} aria-labelledby="fls-title">
      <div ref={stageBox} className="fls-stage">
        {!bare && <div ref={host} className="fls-scene" role="img" aria-label={copy.imageAlt} />}
        {!flat && <Dial floors={floors.map((one) => one.floor)} needle={needle} time={time} />}
        {copy.parts.map((one, i) => {
          const Tag = i ? 'h3' : 'h2';
          return (
            <article
              key={one.kicker}
              ref={(node) => {
                words.current[i] = node;
              }}
              className={`fls-words is-${i}`}
            >
              <p className="fls-kicker">{one.kicker}</p>
              <Tag id={i ? undefined : 'fls-title'} className="fls-title">
                {one.title}
              </Tag>
              <p className="fls-text">{one.text}</p>
              {i === 0 && !flat && (
                <p className="fls-hint">
                  <ChevronsDown size={16} /> Scroll to call the lift
                </p>
              )}
              {one.cta && (
                <p className="fls-actions">
                  <a href="#ocx-shop" className="ocx-btn is-primary">
                    <span>{one.cta}</span>
                    <ChevronRight size={16} />
                  </a>
                  <Link to={one.secondary.to} className="ocx-btn is-ghost">
                    {one.secondary.label}
                  </Link>
                </p>
              )}
            </article>
          );
        })}
        {!flat && (
          <div className="fls-controls">
            <div className="fls-steps" role="group" aria-label="Go to a floor">
              {floors.map((one, i) => (
                <button key={one.floor} type="button" onClick={() => goTo(i + 1)} aria-current={part === i + 1 ? 'step' : undefined} aria-label={`Floor ${one.floor}: ${one.kicker.split(' · ')[1]}`}>
                  {one.floor}
                </button>
              ))}
            </div>
            <button type="button" className="fls-toggle" onClick={() => setPlaying((on) => !on)} aria-label={playing ? 'Pause the movement' : 'Let it move'}>
              {playing ? <Pause size={14} /> : <Play size={14} />}
            </button>
            <button type="button" onClick={skip}>
              Skip
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
