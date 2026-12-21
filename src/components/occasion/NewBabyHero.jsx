import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { LazyMotion, domAnimation, m, useAnimationFrame, useMotionValue, useTransform } from 'framer-motion';
import { ChevronRight, Pause, Play } from 'lucide-react';
import { prefersReducedMotion, scrollToElement } from '../flower-gallery/useReveal.js';
import { usePausedOffscreen } from './usePausedOffscreen.js';
import '../../styles/new-baby-hero.css';

// =====================================================
// NEW BABY HERO — animated welcome (`layout: 'welcome'` in occasionConfig).
//
// A ten second loop: the baby crawls onto a cloud, sits, takes the balloons, celebrates among
// butterflies and confetti, then hides in the cloud, which is where the next round begins.
// Every layer reads one shared clock through its own curves, so layers can be tuned on their own
// but never drift apart. Artwork: public/newbaby (original renders, see README there).
// Paused off screen and in hidden tabs; a still of the celebration with reduced motion.
// =====================================================

const LOOP = 10;
const STILL_AT = 6.45;
const ART = `${import.meta.env.BASE_URL}newbaby/`;
const THEMES = [
  { id: 'boy', label: 'Boy' },
  { id: 'girl', label: 'Girl' },
  { id: 'surprise', label: 'Surprise' },
];
const FLOWERS = { boy: 'floral-decoration-boy', girl: 'floral-decoration-girl', surprise: 'floral-decoration' };

const clamp = (v) => Math.min(1, Math.max(0, v));
const ease = (k) => k * k * (3 - 2 * k);
const span = (t, a, b) => ease(clamp((t - a) / (b - a)));
/** 0 → 1 → 0: fades in over [a, b] and out over [c, d]. */
const during = (t, a, b, c, d) => span(t, a, b) * (1 - span(t, c, d));
const wave = (t, cycles, phase = 0) => Math.sin((t / LOOP) * Math.PI * 2 * cycles + phase); // whole cycles: loops cleanly

/** Same picture in each theme, cross-faded. Only the chosen theme loads at first. */
function Themed({ theme, ready, file, width, height }) {
  return THEMES.filter(({ id }) => id === theme || ready).map(({ id }) => (
    <img key={id} className={id === theme ? 'is-on' : ''} src={`${ART}${file(id)}.webp`} width={width} height={height} alt="" decoding="async" />
  ));
}

function Clouds({ t }) {
  const x1 = useTransform(t, (v) => `${wave(v, 1) * 7}%`);
  const x2 = useTransform(t, (v) => `${wave(v, 1, 2.1) * -9}%`);
  return (
    <>
      <m.img className="nb-cloud is-back-left" style={{ x: x1 }} src={`${ART}clouds.webp`} width="1000" height="460" alt="" />
      <m.img className="nb-cloud is-back-right" style={{ x: x2 }} src={`${ART}clouds.webp`} width="1000" height="460" alt="" />
    </>
  );
}

const HANGING = [
  { x: 5, len: 17, size: 6 },
  { x: 14, len: 7, size: 4.4 },
  { x: 62, len: 5, size: 4.2 },
  { x: 77, len: 32, size: 5.6 },
  { x: 87, len: 13, size: 4.6 },
  { x: 95, len: 25, size: 6.4 },
];

function HangingStar({ t, star, i }) {
  const rotate = useTransform(t, (v) => wave(v, 2, i * 1.4) * 3.4);
  return (
    <m.span className="nb-star" style={{ left: `${star.x}%`, rotate }}>
      <i style={{ height: `${star.len}cqw` }} />
      <img src={`${ART}gold-star.webp`} style={{ width: `${star.size}cqw` }} width="140" height="140" alt="" />
    </m.span>
  );
}

const BLINKS = [3.75, 5.55, 5.85, 7.7];

function Baby({ t }) {
  // position on the cloud: crawls in from the left, later sinks into the cloud
  const x = useTransform(t, (v) => `${-74 * (1 - clamp(v / 2.6)) * (v < 9.95 ? 1 : 0)}%`);
  const y = useTransform(t, (v) => {
    const hop = Math.abs(Math.sin((v - 4) * 3.4)) * during(v, 4, 4.4, 8.2, 8.6);
    return `${-2.6 * hop + 62 * span(v, 8.95, 9.75)}%`;
  });
  const opacity = useTransform(t, (v) => span(v, 0.05, 0.6) * (1 - span(v, 9.4, 9.8)));
  const scaleY = useTransform(t, (v) => 1 + 0.011 * Math.sin(v * 3.77) * span(v, 3.3, 3.8));
  const rotate = useTransform(t, (v) => Math.sin(v * 2.5) * 1.6 * during(v, 3.6, 4.2, 8.4, 9));
  // crawl sheet: 16 frames of crawling (two rounds), then 9 frames of sitting down
  const frame = useTransform(t, (v) => (v < 2.6 ? Math.floor((v / 1.3) * 16) % 16 : Math.min(24, 16 + Math.floor(((v - 2.6) / 0.75) * 9))));
  const backgroundPosition = useTransform(frame, (f) => `${(f % 5) * 25}% ${Math.floor(f / 5) * 25}%`);
  const crawling = useTransform(t, (v) => (v < 3.35 ? 1 : 0));
  const blinking = (v) => BLINKS.some((b) => v > b && v < b + 0.15);
  const smiling = (v) => v > 4.05 && v < 8.9;
  const sit = useTransform(t, (v) => (v >= 3.35 && !blinking(v) && !smiling(v) ? 1 : 0));
  const blink = useTransform(t, (v) => (v >= 3.35 && blinking(v) ? 1 : 0));
  const smile = useTransform(t, (v) => (v >= 3.35 && !blinking(v) && smiling(v) ? 1 : 0));
  return (
    <m.div className="nb-baby" style={{ x, y, opacity, scaleY, rotate }}>
      <m.span className="nb-baby-crawl" style={{ backgroundImage: `url(${ART}baby-crawl.webp)`, backgroundPosition, opacity: crawling }} />
      <m.img style={{ opacity: sit }} src={`${ART}baby-sitting.webp`} width="760" height="760" alt="" fetchPriority="high" />
      <m.img style={{ opacity: blink }} src={`${ART}baby-blink.webp`} width="760" height="760" alt="" />
      <m.img style={{ opacity: smile }} src={`${ART}baby-smile.webp`} width="760" height="760" alt="" />
    </m.div>
  );
}

function Balloons({ t, theme, ready }) {
  // drift down into the raised hand, sway on their strings, then float away
  const y = useTransform(t, (v) => `${-75 * (1 - span(v, 2.7, 4.05)) - 120 * span(v, 8.6, 9.8) + wave(v, 3) * 0.9}%`);
  const x = useTransform(t, (v) => `${14 * (1 - span(v, 2.7, 4.05)) - 16 * span(v, 8.6, 9.8)}%`);
  const rotate = useTransform(t, (v) => wave(v, 3, 0.6) * 2.6);
  const opacity = useTransform(t, (v) => during(v, 2.7, 3.3, 9, 9.7));
  return (
    <m.div className="nb-balloons nb-themed" style={{ x, y, rotate, opacity }}>
      <Themed theme={theme} ready={ready} file={(id) => `balloons-${id}`} width={680} height={900} />
    </m.div>
  );
}

function WelcomeWords({ t }) {
  const opacity = useTransform(t, (v) => during(v, 3.9, 4.7, 8.6, 9.2));
  const y = useTransform(t, (v) => `${(1 - span(v, 3.9, 4.8)) * 24 + wave(v, 2) * 3}%`);
  const rotate = useTransform(t, (v) => -5 + wave(v, 2, 1) * 0.8);
  return (
    <m.p className="nb-words" style={{ opacity, y, rotate }}>
      Welcome <span>Baby</span>
    </m.p>
  );
}

const FLIGHTS = [
  { x: 71, y: 38, rx: 8, ry: 6, a: 1, b: 2, ph: 0, s: 8.4 },
  { x: 16, y: 56, rx: 9, ry: 9, a: 1, b: 3, ph: 2.2, s: 6.4 },
  { x: 84, y: 50, rx: 8, ry: 7, a: 2, b: 1, ph: 4, s: 5.4 },
];

function Butterfly({ t, f }) {
  const left = useTransform(t, (v) => `${f.x + wave(v, f.a, f.ph) * f.rx}%`);
  const top = useTransform(t, (v) => `${f.y + wave(v, f.b, f.ph * 1.7) * f.ry}%`);
  const rotate = useTransform(t, (v) => wave(v, f.a, f.ph + 1.57) * 24);
  const opacity = useTransform(t, (v) => during(v, 4.6, 5.5, 8.9, 9.7));
  const wing = { backgroundImage: `url(${ART}butterflies.webp)` };
  return (
    <m.span className="nb-butterfly" style={{ left, top, rotate, opacity, width: `${f.s}cqw` }}>
      <i style={wing} />
      <i style={wing} />
    </m.span>
  );
}

const CONFETTI = Array.from({ length: 26 }, (_, i) => ({ x: (i * 37 + 6) % 97, delay: ((i * 11) % 26) / 26, turn: i % 2 ? 1 : -1, size: 0.9 + ((i * 7) % 5) * 0.16, tone: (i % 3) + 1, round: i % 4 === 0 }));

function Confetto({ t, c }) {
  const p = (v) => clamp((v - 4.6 - c.delay * 2.3) / 2.6);
  const top = useTransform(t, (v) => `${-4 + p(v) * 84}%`);
  const x = useTransform(t, (v) => `${Math.sin(p(v) * 7 + c.x) * 160}%`);
  const rotate = useTransform(t, (v) => p(v) * 420 * c.turn);
  const opacity = useTransform(t, (v) => clamp(p(v) * 8) * (1 - clamp((p(v) - 0.72) / 0.28)));
  return <m.i className={`nb-confetto is-${c.tone}${c.round ? ' is-round' : ''}`} style={{ left: `${c.x}%`, top, x, rotate, opacity, width: `${c.size}cqw` }} />;
}

function Flowers({ t, theme, ready }) {
  const bloom = useTransform(t, (v) => 1 + 0.045 * during(v, 4.4, 5.4, 8.4, 9.4));
  const rock = useTransform(t, (v) => wave(v, 3) * 2.2);
  return (
    <>
      <m.img className="nb-cradle" style={{ rotate: rock }} src={`${ART}baby-cradle.webp`} width="760" height="660" alt="" decoding="async" />
      <m.div className="nb-flowers is-left nb-themed" style={{ scale: bloom }}>
        <Themed theme={theme} ready={ready} file={(id) => FLOWERS[id]} width={620} height={640} />
      </m.div>
      <m.div className="nb-flowers is-right nb-themed" style={{ scale: bloom }}>
        <Themed theme={theme} ready={ready} file={(id) => FLOWERS[id]} width={620} height={640} />
      </m.div>
    </>
  );
}

const SPARKLES = [[8, 34], [24, 12], [45, 4], [70, 18], [92, 44], [55, 30], [80, 64], [4, 66]];

function Scene({ theme, ready, still, playing }) {
  const ref = useRef(null);
  const offscreen = usePausedOffscreen(ref);
  const t = useMotionValue(still ? STILL_AT : 0);
  const stopped = still || offscreen || !playing;
  useAnimationFrame((_, delta) => {
    if (!stopped) t.set((t.get() + Math.min(delta, 100) / 1000) % LOOP);
  });
  return (
    <div
      ref={ref}
      className={`nb-stage${stopped ? ' is-stopped' : ''}`}
      role="img"
      aria-label="Animated scene: a baby crawls onto a cloud, sits down holding balloons and smiles among flowers, butterflies and a cradle"
    >
      <span className="nb-rays" />
      {HANGING.map((star, i) => (
        <HangingStar key={star.x} t={t} star={star} i={i} />
      ))}
      <Clouds t={t} />
      <img className="nb-cloud is-main" src={`${ART}clouds.webp`} width="1000" height="460" alt="" />
      <Flowers t={t} theme={theme} ready={ready} />
      <Balloons t={t} theme={theme} ready={ready} />
      <Baby t={t} />
      <img className="nb-cloud is-front-left" src={`${ART}clouds.webp`} width="1000" height="460" alt="" />
      <img className="nb-cloud is-front-right" src={`${ART}clouds.webp`} width="1000" height="460" alt="" />
      <WelcomeWords t={t} />
      {FLIGHTS.map((f) => (
        <Butterfly key={f.x} t={t} f={f} />
      ))}
      {CONFETTI.map((c, i) => (
        <Confetto key={i} t={t} c={c} />
      ))}
      {SPARKLES.map(([x, y], i) => (
        <span key={x} className="nb-sparkle" style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${-i * 0.55}s` }} />
      ))}
    </div>
  );
}

export default function NewBabyHero({ config }) {
  const { hero } = config;
  const [theme, setTheme] = useState('surprise');
  const [ready, setReady] = useState(false); // artwork of the other themes
  const [still] = useState(prefersReducedMotion);
  const [playing, setPlaying] = useState(true);

  // Fetch the other themes once the page has settled, or as soon as the selector is touched.
  useEffect(() => {
    const id = setTimeout(() => setReady(true), 4000);
    return () => clearTimeout(id);
  }, []);
  const prepare = () => setReady(true);

  const rise = (delay) => ({ initial: still ? false : { opacity: 0, y: 18 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.8, delay, ease: [0.2, 0.7, 0.2, 1] } });

  return (
    <LazyMotion features={domAnimation} strict>
      <section className={`ocx-hero nb-hero is-${theme}`}>
        {THEMES.map(({ id }) => (
          <span key={id} className={`nb-sky is-${id}${id === theme ? ' is-on' : ''}`} aria-hidden="true" />
        ))}
        <div className="nb-inner">
          <div className="nb-copy">
            <m.p className="ocx-eyebrow" {...rise(0)}>{hero.eyebrow}</m.p>
            <m.h1 className="ocx-hero-title" {...rise(0.12)}>
              {hero.heading.map((line, i) => (
                <span key={line} className={`ocx-hero-line is-${i}`}>
                  {line}{' '}
                </span>
              ))}
            </m.h1>
            <span className="ocx-hero-rule" aria-hidden="true" />
            <m.p className="ocx-hero-text" {...rise(0.24)}>{hero.text}</m.p>
            <m.div className="ocx-hero-actions" {...rise(0.36)}>
              <a
                href="#ocx-shop"
                className="ocx-btn is-primary"
                onClick={(e) => {
                  const shop = document.getElementById('ocx-shop');
                  if (!shop) return;
                  e.preventDefault();
                  scrollToElement(shop);
                }}
              >
                <span>{hero.cta}</span>
                <ChevronRight size={16} />
              </a>
              <Link to={hero.secondary.to} className="ocx-btn is-ghost">
                <span>{hero.secondary.label}</span>
              </Link>
            </m.div>
            <m.fieldset className="nb-themes" onPointerEnter={prepare} onFocus={prepare} {...rise(0.48)}>
              <legend>Choose a theme</legend>
              <div>
                {THEMES.map(({ id, label }) => (
                  <label key={id} className={`nb-theme is-${id}`}>
                    <input type="radio" name="new-baby-theme" value={id} checked={theme === id} onChange={() => setTheme(id)} />
                    <span>
                      <i aria-hidden="true" />
                      {label}
                    </span>
                  </label>
                ))}
              </div>
            </m.fieldset>
          </div>
          <div className="nb-scene">
            <Scene theme={theme} ready={ready} still={still} playing={playing} />
            {!still && (
              <button type="button" className="nb-toggle" onClick={() => setPlaying((v) => !v)} aria-label={playing ? 'Pause animation' : 'Play animation'}>
                {playing ? <Pause size={15} /> : <Play size={15} />}
              </button>
            )}
          </div>
        </div>
      </section>
    </LazyMotion>
  );
}
