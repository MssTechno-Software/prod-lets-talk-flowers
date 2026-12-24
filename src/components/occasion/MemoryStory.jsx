import { useRef, useState } from 'react';
import { LazyMotion, animate, domAnimation, m, useMotionTemplate, useMotionValueEvent, useTransform } from 'framer-motion';
import { Pause, Play } from 'lucide-react';
import { prefersReducedMotion } from '../flower-gallery/useReveal.js';
import { ART, Butterfly, Petals, cell, clamp, during, scatter, span, useNear, useSceneClock } from './tributeKit.jsx';
import '../../styles/sympathy-tribute.css';

// =====================================================
// MEMORY STORY — "Love Lives in Every Memory", below the Sympathy hero (`story` in occasionConfig).
//
// One memorial garden, three quiet scenes: a wreath and white lilies at dawn; a butterfly and falling
// petals; then sunlight fills the garden and the buds open around the closing message. A petal writes
// "Let's Talk Flowers" in gold script. The garden was rendered twice (dawn, sunlight) with one camera,
// so the light really changes. All words are HTML except the script, which has a text alternative.
// Artwork loads when the section is near. With reduced motion the last scene is shown still.
// =====================================================

const LOOP = 24;
const SCENES = [0, 7, 14, LOOP]; // when each scene starts
const STILL_AT = 19.3; // open flowers, open wings
const END = [22.4, 23.8]; // the light returns to dawn

const wave = (t, cycles, phase = 0) => Math.sin((t / LOOP) * Math.PI * 2 * cycles + phase);
const daylight = (t) => during(t, 13.6, 17, ...END);

function Relit({ t, file, className, x, y, w, px }) {
  const sun = useTransform(t, daylight);
  const place = { left: `${x}%`, top: `${y}%`, width: `${w}%` };
  const img = { width: px[0], height: px[1], alt: '', decoding: 'async' };
  return (
    <>
      <img className={`ms-layer ${className}`} style={place} src={`${ART}${file}-dawn.webp`} {...img} />
      <m.img className={`ms-layer ${className}`} style={{ ...place, opacity: sun }} src={`${ART}${file}-sun.webp`} {...img} />
    </>
  );
}

const FRAMES = 16;

/** Bed of buds that opens frame by frame; neighbouring frames are blended so the movement is smooth. */
function LilyBed({ t, className, delay = 0 }) {
  const frame = useTransform(t, (v) => during(v, 14 + delay, 18.6 + delay, ...END) * (FRAMES - 1));
  const under = useTransform(frame, (f) => cell(Math.floor(f), 4, 4));
  const over = useTransform(frame, (f) => cell(Math.min(FRAMES - 1, Math.floor(f) + 1), 4, 4));
  const blend = useTransform(frame, (f) => f % 1);
  const skewX = useTransform(t, (v) => wave(v, 4, delay * 3) * 0.7);
  const backgroundImage = `url(${ART}lily-bed.webp)`;
  return (
    <m.div className={`ms-bed ${className}`} style={{ skewX }}>
      <m.i style={{ backgroundImage, backgroundPosition: under }} />
      <m.i style={{ backgroundImage, backgroundPosition: over, opacity: blend }} />
    </m.div>
  );
}

const PETALS = [...scatter(11, { from: 4, to: 104, size: 1.7, falls: [2, 3], z: 9 }), ...scatter(5, { from: 10, to: 96, size: 2.7, falls: [3], z: 9 })];
const falling = (t) => 0.25 + 0.75 * during(t, 6.6, 8.5, ...END);

const ROUTE = [
  [0, 112, 30, 1],
  [6.8, 112, 30, 1],
  [8.2, 84, 20, 1.05],
  [9.6, 62, 36, 1.15],
  [11, 43, 22, 1],
  [12.4, 22, 8, 0.9],
  [13.8, 12, 30, 1],
  [15.2, 33.5, 31, 0.95],
  [20.6, 33.5, 31, 0.95],
  [22, 52, 12, 1],
  [23.4, 80, -8, 1],
];

/** A petal glides along and the gold lettering appears behind it, as if it were the pen. */
function GoldScript({ t, text }) {
  const pen = (v) => clamp((v - 1) / 4.4);
  const edge = useTransform(t, (v) => pen(v) * 112);
  const soft = useTransform(edge, (e) => e - 9);
  const maskImage = useMotionTemplate`linear-gradient(97deg, #000 ${soft}%, transparent ${edge}%)`;
  const opacity = useTransform(t, (v) => 1 - span(v, ...END));
  const x = useTransform(t, (v) => `${pen(v) * 104 - 3}%`);
  const y = useTransform(t, (v) => `${Math.sin(pen(v) * 34) * 17 + 2 - 90 * span(v, 5.3, 6.6)}%`);
  const petal = useTransform(t, (v) => during(v, 0.5, 1.1, 5.5, 6.6));
  const backgroundPosition = useTransform(t, (v) => cell(Math.floor(((v * 0.8) % 1) * 24), 8, 3));
  return (
    <div className="ms-script" role="img" aria-label={text}>
      <m.img src={`${ART}script.webp`} width="1500" height="298" alt="" decoding="async" style={{ maskImage, WebkitMaskImage: maskImage, opacity }} />
      <m.span className="ms-pen" style={{ x, y, opacity: petal }}>
        <m.i style={{ backgroundPosition, backgroundImage: `url(${ART}petal.webp)` }} />
      </m.span>
    </div>
  );
}

function Garden({ t, stopped, script }) {
  const near = useTransform(t, (v) => `${wave(v, 1) * 0.35}%`);
  const far = useTransform(t, (v) => `${wave(v, 1) * -0.45}%`);
  const sun = useTransform(t, daylight);
  const mist = useTransform(sun, (s) => 0.85 - s * 0.7);
  return (
    <div className={`ms-art${stopped ? ' is-stopped' : ''}`} aria-hidden={script ? undefined : 'true'}>
      <m.div className="ms-plane is-far" style={{ x: far }}>
        <Relit t={t} file="garden" className="is-back" x={-1.5} y={-1.5} w={103} px={[1800, 810]} />
      </m.div>
      <m.span className="ms-mist" style={{ opacity: mist }} />
      <m.div className="ms-plane" style={{ x: near }}>
        <Relit t={t} file="tribute" className="is-tribute" x={6.6} y={23.22} w={43.65} px={[873, 691]} />
      </m.div>
      <m.span className="ms-sun" style={{ opacity: sun }} />
      {script && <GoldScript t={t} text={script} />}
      <LilyBed t={t} className="is-right" />
      <LilyBed t={t} className="is-left" delay={0.35} />
      <Petals t={t} loop={LOOP} petals={PETALS} amount={falling} />
      <Butterfly t={t} loop={LOOP} route={ROUTE} rests={[[15.2, 20.6]]} visible={(v) => during(v, 6.8, 7.4, 22.6, 23.3)} />
    </div>
  );
}

function SceneButton({ t, i, title, active, onPick }) {
  const scaleX = useTransform(t, (v) => clamp((v - SCENES[i]) / (SCENES[i + 1] - SCENES[i])));
  return (
    <button type="button" onClick={onPick} aria-label={`Scene ${i + 1}: ${title}`} aria-current={active ? 'step' : undefined}>
      <i>
        <m.b style={{ scaleX }} />
      </i>
    </button>
  );
}

export default function MemoryStory({ copy }) {
  const [still] = useState(prefersReducedMotion);
  const [playing, setPlaying] = useState(true);
  const [ref, near] = useNear();
  const [scene, setScene] = useState(still ? 2 : 0);
  const { ref: stage, t, held, stopped } = useSceneClock({ loop: LOOP, stillAt: STILL_AT, still, playing });
  const move = useRef(null);
  useMotionValueEvent(t, 'change', (v) => setScene(v >= SCENES[2] ? 2 : v >= SCENES[1] ? 1 : 0));

  /** Winds the garden forward or back to a scene, rather than cutting to it. */
  const goTo = (i) => {
    move.current?.stop();
    held.current = true;
    const release = () => {
      held.current = false;
    };
    move.current = animate(t, SCENES[i] + 0.01, { duration: still ? 0 : 1.1, ease: 'easeInOut', onComplete: release, onStop: release });
  };

  return (
    <LazyMotion features={domAnimation} strict>
      <section ref={ref} className="ms" aria-labelledby="ms-title">
        <div ref={stage} className="ms-stage">{near && <Garden t={t} stopped={stopped} script={copy.script} />}</div>
        <div className="ocx-wrap ms-inner">
          <div className="ms-copy">
            <h2 id="ms-title" className="ms-title">{copy.title}</h2>
            <p className="ms-text">{copy.text}</p>
            <div className="ms-lines">
              {copy.scenes.map((title, i) => (
                <p key={title} className={`ms-line${i === scene ? ' is-on' : ''}`}>
                  {i === 2 ? (
                    <>
                      <small>{title}</small>
                      {copy.message}
                    </>
                  ) : (
                    title
                  )}
                </p>
              ))}
            </div>
          </div>
          {!still && (
            <div className="ms-nav" role="group" aria-label={`${copy.title}: scenes`}>
              {copy.scenes.map((title, i) => (
                <SceneButton key={title} t={t} i={i} title={title} active={i === scene} onPick={() => goTo(i)} />
              ))}
              <button type="button" className="ms-toggle" onClick={() => setPlaying((v) => !v)} aria-label={playing ? 'Pause animation' : 'Play animation'}>
                {playing ? <Pause size={15} /> : <Play size={15} />}
              </button>
            </div>
          )}
        </div>
      </section>
    </LazyMotion>
  );
}
