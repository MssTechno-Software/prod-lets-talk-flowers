import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, ChevronsDown, Pause, Play } from 'lucide-react';
import { prefersReducedMotion } from '../../flower-gallery/useReveal.js';
import { useNear } from '../../occasion/tributeKit.jsx';
import { celebrationYear } from './Fireworks.jsx';
import { clamp, dye, ease, inTurn } from './bloomStage.js';
import { restOffScreen } from './offScreenRest.js';
import { COUNT, PARTS, STILL, STOPS, build, cityAt, middleOf, paint, secondsAt } from './firstMinuteScene.js';
import '../../../styles/first-minute.css';

// =====================================================
// THE FIRST MINUTE — the 3D story of the New Year homepage, right below the hero.
//
// One stage that stays in view while the visitor scrolls through midnight, the big version of the
// atelier's ritual (Compose, Toast, Bloom):
//   11:59  a golden clock on a panelled wall, in a wreath of rosebuds; the second hand runs with the scrolling
//   12:00  the hands meet: every bud opens, confetti flies and two glasses touch
//   12:01  the clock opens, we fly through its wreath, and over Toronto the fireworks are flowers
// Tapping the scene sends up one more flower. With reduced motion, or when the visitor saves data, the
// toast is a still picture with all words below it; without WebGL the words stand alone.
// The scene itself is in firstMinuteScene.js, the renderer in bloomStage.js.
// =====================================================

const UPRIGHT = '(max-aspect-ratio: 11/10)'; // phones: the scene above, the words below (see first-minute.css)
const copy = (year) => [
  {
    kicker: 'New Year at Let’s Talk Flowers',
    title: `The First Minute of ${year}`,
    text: 'One clock, two glasses and a great many roses. Scroll, and midnight is in your hands.',
  },
  {
    kicker: '11:59 · Compose',
    title: 'Every rose holds its breath',
    text: `The last minute of ${year - 1}. Around the clock the flowers are still buds, tied by hand and waiting for the chime.`,
  },
  {
    kicker: '12:00 · Toast',
    title: 'And midnight opens',
    text: 'All at once, every bud is a rose. Two glasses touch, and the people you love are standing right beside you.',
  },
  {
    kicker: '12:01 · Bloom',
    title: 'Fireworks you can keep in a vase',
    text: `The clock opens over Toronto, and ${year} begins in petals. Send some to everyone you could not kiss at midnight.`,
  },
];

const savesData = () => typeof navigator !== 'undefined' && Boolean(navigator.connection?.saveData);

const TAP_COLOURS = ['blush', 'rose', 'champagne', 'ivory', 'wine', 'gold'].map(dye);

function Words({ words, i, register, as: Tag = 'h3', id, children }) {
  return (
    <article ref={(node) => register(i, node)} className={`nym-words is-${i}`}>
      <p className="nym-kicker">{words.kicker}</p>
      <Tag id={id} className="nym-title">
        {words.title}
      </Tag>
      <p className="nym-text">{words.text}</p>
      {children}
    </article>
  );
}

export default function FirstMinute() {
  const [still] = useState(() => prefersReducedMotion() || savesData());
  const [section, near] = useNear('900px');
  const [playing, setPlaying] = useState(true);
  const [part, setPart] = useState(0);
  const [bare, setBare] = useState(false); // no WebGL
  const stageBox = useRef(null);
  const host = useRef(null);
  const clock = useRef(null);
  const city = useRef(null);
  const words = useRef([]);
  const alive = useRef(true);
  alive.current = playing;
  const year = celebrationYear();
  const parts = copy(year);
  const register = (i, node) => {
    words.current[i] = node;
  };

  useEffect(() => restOffScreen(section.current.closest('.home-root')), [section]);

  useEffect(() => {
    if (!near || bare) return undefined;
    const root = section.current;
    const box = stageBox.current;
    const header = document.querySelector('.ltf-header');
    const texts = [...words.current];
    const pointer = { x: 0, y: 0, toX: 0, toY: 0 };
    const seen = {};
    let taps = [];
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
    /** Only its upper edge shows below the hero: the clock waits, so the hero gets the whole computer. */
    const waiting = (aim) => aim === 0 && p === 0 && from - scrolled > high - tall * 0.3;
    const show = () => {
      if (!box.isConnected) return; // the visitor has just left the page
      if (things && !things.stage.lost) {
        paint(things, still ? STILL : p, still ? 6 : t, pointer, taps, phone);
        things.stage.show();
      }
      if (still || !clock.current) return;
      // the time, the light and the words
      const s = secondsAt(p);
      const time = p < COUNT[1] ? `11:59:${String(Math.min(59, Math.floor(s))).padStart(2, '0')}` : s < 120 ? `12:00:${String(Math.floor(s - 60)).padStart(2, '0')}` : '12:01';
      if (time !== seen.time) {
        seen.time = time;
        clock.current.textContent = time;
      }
      const [aside, size] = cityAt(p, phone);
      city.current.style.transform = `translate3d(${aside.toFixed(2)}%,0,0) scale(${size.toFixed(4)})`;
      clock.current.style.opacity = 1 - ease(p, 0.83, 0.88); // the roses come up here
      PARTS.forEach((from, i) => {
        const [a, b] = [i ? ease(p, from, from + 0.045) : 1, i < 3 ? ease(p, PARTS[i + 1] - 0.045, PARTS[i + 1] - 0.005) : 0];
        const k = a * (1 - b);
        const { style } = words.current[i];
        style.opacity = k;
        style.translate = `0 ${((1 - a) * 26 - b * 18).toFixed(1)}px`;
        style.visibility = k ? 'visible' : 'hidden';
        style.pointerEvents = k > 0.5 ? 'auto' : 'none';
      });
      setPart(PARTS.filter((from) => p >= from - 0.0001).length - 1);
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
      p = Math.abs(aim - p) < 0.0002 ? aim : p + (aim - p) * (1 - Math.exp(-passed / 130));
      if (alive.current) t += passed / 1000;
      pointer.x += (pointer.toX - pointer.x) * 0.06;
      pointer.y += (pointer.toY - pointer.y) * 0.06;
      if (taps.length) taps = taps.filter((tap) => t - tap.t < 3.4);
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
      root.style.setProperty('--nym-top', `${top}px`);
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
    const tap = (e) => {
      if (still || !alive.current || !things || e.target.closest('a, button')) return;
      const area = host.current.getBoundingClientRect();
      const [across, up] = middleOf(p, phone);
      const x = ((e.clientX - area.left) / area.width) * 2 - 1 - across;
      const y = 1 - ((e.clientY - area.top) / area.height) * 2 - up;
      taps = [...taps.slice(-3), { x, y, t, colour: TAP_COLOURS[Math.floor(t * 7) % TAP_COLOURS.length] }];
    };

    measure();
    p = goal();
    // the clock face is drawn with the site's own fonts
    const fonts = document.fonts
      ? Promise.race([Promise.all(['600 104px "Cormorant Garamond"', '400 64px "Great Vibes"'].map((f) => document.fonts.load(f, 'XII Let’s'))), new Promise((done) => setTimeout(done, 1500))])
      : Promise.resolve();
    fonts
      .catch(() => {})
      .then(() => new Promise((done) => setTimeout(done, waiting(goal()) ? 900 : 0))) // the hero's first scene goes before
      .then(() => inTurn(() => (gone ? null : build(host.current, phone))))
      .then((made) => {
        if (gone) {
          made?.stage.close();
          return;
        }
        things = made;
        things.alone = still; // the words are below, not beside it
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
    box.addEventListener('click', tap);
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
      box.removeEventListener('click', tap);
      document.removeEventListener('visibilitychange', wake);
      things?.stage.close();
      for (const article of texts) article.removeAttribute('style'); // without the scene they all stand below each other
    };
  }, [bare, near, section, still]);

  const goTo = (i) => {
    const root = section.current;
    const from = window.scrollY + root.getBoundingClientRect().top - (document.querySelector('.ltf-header')?.offsetHeight ?? 0);
    window.scrollTo({ top: from + STOPS[i] * (root.offsetHeight - stageBox.current.offsetHeight), behavior: 'smooth' });
  };
  const skip = () => {
    const root = section.current;
    window.scrollTo({ top: window.scrollY + root.getBoundingClientRect().bottom - (document.querySelector('.ltf-header')?.offsetHeight ?? 0), behavior: 'smooth' });
  };

  const flat = still || bare;
  return (
    <section ref={section} className={`ltf nym${flat ? ' is-still' : ''}${bare ? ' is-bare' : ''}`} aria-labelledby="nym-title">
      <div ref={stageBox} className="nym-stage">
        <div className="nym-sky" aria-hidden="true">
          <div ref={city} />
        </div>
        {!bare && (
          <div
            ref={host}
            className="nym-scene"
            role="img"
            aria-label="A golden clock in a wreath of rosebuds strikes midnight: the roses open, two champagne glasses touch, and fireworks burst into flower petals"
          />
        )}
        {!flat && (
          <p className="nym-time" aria-hidden="true">
            <span ref={clock}>11:59:00</span>
          </p>
        )}
        {parts.map((one, i) => (
          <Words key={one.kicker} words={one} i={i} register={register} as={i ? 'h3' : 'h2'} id={i ? undefined : 'nym-title'}>
            {i === 0 && !flat && (
              <p className="nym-hint">
                <ChevronsDown size={16} /> Scroll to let the clock run
              </p>
            )}
            {i === parts.length - 1 && (
              <p className="nym-actions">
                <Link to="/shop-all" className="nym-btn">
                  <span>Shop New Year Flowers</span>
                  <ChevronRight size={16} />
                </Link>
                <Link to="/love-and-romance" className="nym-btn is-ghost">
                  Love &amp; Romance
                </Link>
              </p>
            )}
          </Words>
        ))}
        {!flat && (
          <div className="nym-controls">
            <div className="nym-steps" role="group" aria-label="Go to a moment of the story">
              {['Start', '11:59', '12:00', '12:01'].map((label, i) => (
                <button key={label} type="button" onClick={() => goTo(i)} aria-current={part === i ? 'step' : undefined}>
                  {label}
                </button>
              ))}
            </div>
            <button type="button" className="nym-toggle" onClick={() => setPlaying((on) => !on)} aria-label={playing ? 'Pause the movement' : 'Let it move'}>
              {playing ? <Pause size={14} /> : <Play size={14} />}
            </button>
            <button type="button" className="nym-skip" onClick={skip}>
              Skip
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
