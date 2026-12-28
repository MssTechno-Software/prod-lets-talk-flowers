import { useEffect, useRef, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import { prefersReducedMotion } from '../flower-gallery/useReveal.js';
import { ClearFilm } from './clearFilm.js';
import { clamp } from './tributeKit.jsx';
import '../../styles/waltz-scene.css';

// =====================================================
// WALTZ SCENE — the Anniversary hero (`hero.scene` in occasionConfig; without it the
// photograph is shown).
//
// A bright ballroom by day: ivory panelling, tall arched windows on a garden, polished oak. Two people
// walk in from both sides, embrace, and begin to dance under a crystal chandelier. Layers of one
// picture, all original 3D renders (public/anniversary, see README there): the room (still), the couple
// with their reflection (a silent film, ClearFilm: the meeting once, then the dance again and again),
// the chandelier, which hangs nearer to us and twinkles, and a few falling petals. The pointer moves the layers a little against each other, and on scrolling the
// camera walks up to the dancers. Rests off screen; with reduced motion nothing moves.
// =====================================================

const ART = `${import.meta.env.BASE_URL}anniversary/`;
const PETAL = `${import.meta.env.BASE_URL}romance/petal-blush.webp`; // 8 x 3 sheet of 112 px frames

const DANCE = 6.5; // seconds into the film: from here on it repeats

const cycle = (v) => v - Math.floor(v);
const spread = (i, k) => cycle(i * k + 0.13);

// Where crystals of the chandelier catch the light (shares of its picture).
const GLINTS = [[0.165, 0.41], [0.208, 0.487], [0.241, 0.407], [0.31, 0.503], [0.316, 0.284], [0.377, 0.485], [0.392, 0.392], [0.419, 0.221], [0.444, 0.141], [0.446, 0.547], [0.468, 0.366], [0.512, 0.603], [0.515, 0.17], [0.53, 0.52], [0.536, 0.387], [0.562, 0.299], [0.598, 0.554], [0.628, 0.25], [0.668, 0.4], [0.693, 0.284], [0.742, 0.422], [0.829, 0.462]];
const FALLING = Array.from({ length: 10 }, (_, i) => ({ x: 0.3 + spread(i, 0.618) * 0.76, at: spread(i, 0.377), size: 0.013 + spread(i, 0.53) * 0.012, pace: 0.03 + spread(i, 0.29) * 0.022, s: i * 1.3 }));

const load = (src) => {
  const img = new Image();
  img.src = src;
  return img;
};
const ready = (img) => img.complete && img.naturalWidth > 0;

/** Sizes a canvas to its box; returns its pen in CSS pixels. */
function pen(canvas) {
  const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  if (canvas.width !== Math.round(w * ratio) || canvas.height !== Math.round(h * ratio)) {
    canvas.width = Math.round(w * ratio);
    canvas.height = Math.round(h * ratio);
  }
  const p = canvas.getContext('2d');
  p.setTransform(ratio, 0, 0, ratio, 0, 0);
  p.clearRect(0, 0, w, h);
  return { p, w, h };
}

/** Small four-pointed lights that come and go, one after another. */
function drawGlints(canvas, t) {
  const { p, w } = pen(canvas);
  p.fillStyle = '#fffdf6';
  GLINTS.forEach(([x, y], i) => {
    const k = Math.max(0, Math.sin(t * (0.9 + spread(i, 0.29) * 0.8) + i * 2.4)) ** 7;
    if (k < 0.04) return;
    const r = w * (0.016 + spread(i, 0.53) * 0.02) * k;
    p.globalAlpha = k;
    p.beginPath();
    for (let q = 0; q < 8; q += 1) {
      const far = q % 2 ? r * 0.16 : r;
      p.lineTo(x * w + Math.cos((q * Math.PI) / 4) * far, y * canvas.clientHeight + Math.sin((q * Math.PI) / 4) * far);
    }
    p.fill();
  });
  p.globalAlpha = 1;
}

function drawPetals(canvas, img, t) {
  const { p, w, h } = pen(canvas);
  if (!ready(img)) return;
  const unit = Math.max(w * 0.62, h);
  for (const one of FALLING) {
    const k = cycle(one.at + t * one.pace);
    const frame = Math.floor(cycle(k * 3 + one.s) * 24);
    const size = one.size * unit;
    p.globalAlpha = clamp(k * 8) * clamp((1 - k) * 6) * 0.95;
    p.drawImage(img, (frame % 8) * 112, Math.floor(frame / 8) * 112, 112, 112, (one.x - k * 0.08) * w + Math.sin(t * 0.7 + one.s) * unit * 0.02, k * h * 0.9 - size, size, size);
  }
  p.globalAlpha = 1;
}

export default function WaltzScene({ label }) {
  const [still] = useState(prefersReducedMotion);
  const [playing, setPlaying] = useState(true);
  const [failed, setFailed] = useState(false);
  const [film, setFilm] = useState(false); // the film is asked for after the picture
  const scene = useRef(null);
  const world = useRef(null);
  const light = useRef(null);
  const glints = useRef(null);
  const air = useRef(null);
  const couple = useRef(null);
  const video = useRef(null);
  const canvas = useRef(null);
  const alive = useRef(true);
  alive.current = playing;

  useEffect(() => {
    if (still) return undefined;
    const hero = scene.current.closest('section');
    const petal = load(PETAL);
    const dance = film && new ClearFilm(canvas.current, video.current, { loop: DANCE, onFail: () => setFailed(true) });
    const pointer = window.matchMedia('(hover: hover) and (min-width: 900px)').matches;
    let aim = 0;
    let x = 0;
    let go = 0;
    let t = 6;
    let before = 0;
    let next = 0;
    let onScreen = false;
    const follow = (e) => {
      aim = e.clientX / window.innerWidth - 0.5;
    };
    const tick = (now) => {
      next = requestAnimationFrame(tick);
      const passed = Math.min(now - before, 100) / 1000;
      before = now;
      if (alive.current) {
        t += passed;
        dance?.play?.();
      } else dance?.stop?.();
      const ease = 1 - Math.exp(-passed * 4);
      const box = hero.getBoundingClientRect();
      x += (aim - x) * ease;
      go += (clamp(-box.top / Math.max(1, box.height)) - go) * (1 - Math.exp(-passed * 12));
      world.current.style.transform = `translate3d(${(x * -1.1).toFixed(3)}%,0,0) scale(${(1.03 + go * 0.42).toFixed(4)})`;
      couple.current.style.transform = `translate3d(${(x * 0.32).toFixed(3)}%,0,0) scale(${(1 + go * 0.16).toFixed(4)})`; // nearer than the wall, so they come closer sooner
      light.current.style.transform = `translate3d(${(x * -2.6).toFixed(3)}%,${(go * -30).toFixed(2)}%,0) scale(${(1 + go * 0.25).toFixed(4)}) rotate(${(Math.sin(t * 0.7) * 0.35).toFixed(3)}deg)`;
      air.current.style.transform = `translate3d(${(x * 2.4).toFixed(3)}%,${(go * -14).toFixed(2)}%,0) scale(1.05)`;
      hero.style.setProperty('--wz-go', go.toFixed(3));
      drawGlints(glints.current, t);
      drawPetals(air.current, petal, t);
    };
    const wake = () => {
      cancelAnimationFrame(next);
      if (onScreen && !document.hidden) next = requestAnimationFrame(tick);
      else dance?.stop?.();
    };
    const watcher = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      wake();
    });
    watcher.observe(hero);
    document.addEventListener('visibilitychange', wake);
    if (pointer) hero.addEventListener('pointermove', follow, { passive: true });
    return () => {
      cancelAnimationFrame(next);
      watcher.disconnect();
      document.removeEventListener('visibilitychange', wake);
      hero.removeEventListener('pointermove', follow);
      dance?.close?.();
    };
  }, [film, still]);

  return (
    <>
      <div ref={scene} className="wz-scene" role="img" aria-label={label}>
        <div ref={world} className="wz-world">
          <img className="wz-plate" src={`${ART}ballroom.webp`} width="2400" height="1200" alt="" fetchPriority="high" onLoad={() => setFilm(!still)} />
          <div ref={couple} className="wz-couple">
            {still || failed ? (
              <img src={`${ART}waltz.webp`} width="640" height="1000" alt="" />
            ) : (
              <>
                {film && <canvas ref={canvas} />}
                <video ref={video} src={film ? `${ART}waltz.mp4` : undefined} muted playsInline preload="auto" tabIndex={-1} aria-hidden="true" />
              </>
            )}
          </div>
          <div ref={light} className="wz-light">
            <img src={`${ART}chandelier.webp`} width="756" height="612" alt="" />
            {!still && <canvas ref={glints} />}
          </div>
        </div>
        <span className="wz-shade" />
        {!still && <canvas ref={air} className="wz-air" />}
      </div>
      {!still && (
        <button type="button" className="wz-toggle" onClick={() => setPlaying((v) => !v)} aria-label={playing ? 'Pause animation' : 'Play animation'}>
          {playing ? <Pause size={15} /> : <Play size={15} />}
        </button>
      )}
    </>
  );
}
