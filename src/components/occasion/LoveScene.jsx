import { useEffect, useRef, useState } from 'react';
import { LazyMotion, domAnimation, m, useMotionValue, useSpring, useTransform } from 'framer-motion';
import { Pause, Play } from 'lucide-react';
import { prefersReducedMotion } from '../flower-gallery/useReveal.js';
import { Butterfly, Petals, during, scatter, useSceneClock } from './tributeKit.jsx';
import '../../styles/love-story.css';

// =====================================================
// LOVE SCENE — the Love & Romance hero, "A Little World Made for Two" (`hero.scene` in occasionConfig).
//
// A couple on a bench in a rose garden: he gives her a bouquet of roses; she takes it in both hands,
// breathes it in and smiles at him.
// Everything is an original 3D render (public/romance, see README there), in layers of one picture:
// the garden (still), the couple (a silent ten-second film that loops, drawn over their own still
// photograph so nothing jumps while it loads), roses near the camera, then petals and butterflies.
// The pointer moves the layers a little against each other. Rests off screen and in hidden tabs;
// with reduced motion the still picture is shown.
// =====================================================

const ART = `${import.meta.env.BASE_URL}romance/`;
const LOOP = 30;

const RED = `${ART}petal-red.webp`;
const BLUSH = `${ART}petal-blush.webp`;
const PETALS = [
  ...scatter(9, { from: 30, to: 104, top: -6, floor: 92, size: 1.15, falls: [2, 3], z: 5 }).map((p, i) => ({ ...p, sheet: i % 3 ? BLUSH : RED })),
  ...scatter(3, { from: 40, to: 100, top: -10, floor: 98, size: 2, falls: [3], z: 7 }).map((p) => ({ ...p, sheet: BLUSH })),
];

// [seconds, x%, y%, size] over the whole picture
const NEAR_ROUTE = [
  [0, 104, 34, 0.9],
  [4, 90, 22, 1],
  [8, 84.5, 47, 0.85],
  [14, 84.5, 47, 0.85],
  [17, 74, 16, 1],
  [21, 58, 24, 0.9],
  [25, 47, 44, 1.05],
  [28, 60, 12, 1],
];
const FAR_ROUTE = [
  [0, 40, 48, 0.5],
  [6, 47, 34, 0.55],
  [12, 55, 42, 0.5],
  [18, 44, 26, 0.55],
  [24, 34, 38, 0.5],
];

/** The couple's film. Starts loading after the still picture, and plays only while the scene is awake. */
function Couple({ stopped }) {
  const film = useRef(null);
  const [load, setLoad] = useState(false);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    if (stopped) film.current?.pause();
    else film.current?.play().catch(() => {}); // refused (battery saver): the photograph stays
  }, [stopped, load]);
  return (
    <div className="lv-couple">
      <img src={`${ART}couple.webp`} width="736" height="696" alt="" fetchPriority="high" onLoad={() => setLoad(true)} />
      {load && <video ref={film} className={shown ? 'is-on' : ''} src={`${ART}couple.mp4`} width="736" height="696" muted loop playsInline preload="auto" tabIndex={-1} aria-hidden="true" onPlaying={() => setShown(true)} />}
    </div>
  );
}

export default function LoveScene({ label }) {
  const [still] = useState(prefersReducedMotion);
  const [playing, setPlaying] = useState(true);
  const { ref, t, stopped } = useSceneClock({ loop: LOOP, stillAt: 11, still, playing });

  // pointer position over the hero, -0.5 … 0.5
  const px = useMotionValue(0);
  const x = useSpring(px, { stiffness: 40, damping: 18 });
  const far = useTransform(x, (v) => `${v * -0.7}%`);
  const near = useTransform(x, (v) => `${v * 2.2}%`);
  useEffect(() => {
    const hero = ref.current.closest('section');
    if (still || !window.matchMedia('(hover: hover) and (min-width: 900px)').matches) return undefined;
    const follow = (e) => px.set(e.clientX / window.innerWidth - 0.5);
    hero.addEventListener('pointermove', follow, { passive: true });
    return () => hero.removeEventListener('pointermove', follow);
  }, [px, ref, still]);

  return (
    <LazyMotion features={domAnimation} strict>
      <div ref={ref} className="lv-scene" role="img" aria-label={label}>
        <div className="lv-art">
          <m.div className="lv-plane" style={{ x: far }}>
            <img className="lv-garden" src={`${ART}garden.webp`} width="2000" height="1000" alt="" fetchPriority="high" />
            {still ? (
              <div className="lv-couple">
                <img src={`${ART}couple-still.webp`} width="736" height="696" alt="" />
              </div>
            ) : (
              <Couple stopped={stopped} />
            )}
            {!still && <Butterfly t={t} loop={LOOP} route={FAR_ROUTE} art={ART} />}
          </m.div>
          <m.img className="lv-front" style={{ x: near }} src={`${ART}roses-front.webp`} width="2000" height="1000" alt="" />
          {!still && (
            <>
              <Petals t={t} loop={LOOP} petals={PETALS} />
              <Butterfly t={t} loop={LOOP} route={NEAR_ROUTE} rests={[[8, 14]]} art={ART} visible={(v) => during(v, 0.4, 1.4, 28.4, 29.6)} />
            </>
          )}
        </div>
      </div>
      {!still && (
        <button type="button" className="lv-toggle" onClick={() => setPlaying((v) => !v)} aria-label={playing ? 'Pause animation' : 'Play animation'}>
          {playing ? <Pause size={15} /> : <Play size={15} />}
        </button>
      )}
    </LazyMotion>
  );
}
