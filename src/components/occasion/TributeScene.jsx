import { useState } from 'react';
import { LazyMotion, domAnimation, m, useTransform } from 'framer-motion';
import { Pause, Play } from 'lucide-react';
import { prefersReducedMotion } from '../flower-gallery/useReveal.js';
import { ART, Butterfly, Petals, scatter, useSceneClock } from './tributeKit.jsx';
import '../../styles/sympathy-tribute.css';

// =====================================================
// TRIBUTE SCENE — right side of the Sympathy hero (`hero.scene` in occasionConfig).
// "A Beautiful Tribute of Love and Remembrance"
//
// A white lily and rose wreath on a gold easel under a sunlit arch, with an urn arrangement beside it.
// Leaves and flowers are separate layers that move slightly out of step, petals tumble down, and a
// white butterfly flies through the wreath and rests on a lily. Still picture with reduced motion.
// =====================================================

const LOOP = 20;
const wave = (t, cycles, phase = 0) => Math.sin((t / LOOP) * Math.PI * 2 * cycles + phase); // whole cycles: loops cleanly

// Every layer was rendered by one camera, then trimmed: x, y, w are its place on the stage in %.
// `sway` degrees around `pivot`, `cycles` per loop.
const LAYERS = [
  { file: 'arch', x: 1.57, y: 6.36, w: 96.86, px: [1356, 1354], z: 1 },
  { file: 'easel', x: 29.14, y: 16.79, w: 26.79, px: [375, 931], z: 2 },
  { file: 'wreath-leaves', x: 16.5, y: 19.21, w: 51.57, px: [722, 737], z: 4, sway: 0.9, cycles: 3, phase: 0.8, pivot: '50% 4%' },
  { file: 'wreath-flowers', x: 17.29, y: 20, w: 48.71, px: [682, 713], z: 5, sway: 0.5, cycles: 3, phase: 0, pivot: '50% 2%' },
  { file: 'urn-lilies', x: 62.07, y: 43.71, w: 34.21, px: [479, 431], z: 6, sway: 1.7, cycles: 4, phase: 1.9, pivot: '42% 96%' },
  { file: 'urn-leaves', x: 58.79, y: 51.57, w: 34.57, px: [484, 339], z: 7, sway: 1.2, cycles: 3, phase: 3.1, pivot: '50% 90%' },
  { file: 'urn-flowers', x: 58.93, y: 54.43, w: 34.57, px: [484, 322], z: 8, sway: 0.7, cycles: 3, phase: 2.6, pivot: '50% 90%' },
  { file: 'low-flowers', x: 1.64, y: 70, w: 30.93, px: [433, 297], z: 8, sway: 0.6, cycles: 4, phase: 4.4, pivot: '50% 95%' },
];

function Layer({ t, layer }) {
  const { file, x, y, w, px, sway, cycles, phase, pivot, z } = layer;
  const rotate = useTransform(t, (v) => (sway ? (wave(v, cycles, phase) * 0.75 + wave(v, cycles * 2 + 1, phase * 2.3) * 0.25) * sway : 0));
  return (
    <m.img
      className="tr-layer"
      src={`${ART}${file}.webp`}
      width={px[0]}
      height={px[1]}
      alt=""
      decoding="async"
      fetchPriority={sway ? undefined : 'high'}
      style={{ left: `${x}%`, top: `${y}%`, width: `${w}%`, zIndex: z, rotate, transformOrigin: pivot }}
    />
  );
}

const PETALS = [...scatter(8, { from: 6, to: 98, floor: 92, size: 3.6, z: 11 }), ...scatter(4, { from: 26, to: 74, top: 8, floor: 74, size: 2.4, falls: [1], z: 3 })];

// [time, x%, y%, size]: in from the right, through the wreath, round behind it, rest on a lily, away.
const ROUTE = [
  [0, 96, 30, 1],
  [2, 74, 20, 0.95],
  [4, 43, 39, 0.8],
  [5.6, 9, 40, 0.75],
  [7.2, 6, 20, 0.95],
  [8.8, 26, 6, 1],
  [10.4, 45, 23, 0.95],
  [14, 45, 23, 0.95],
  [15.6, 62, 10, 1.05],
  [17.8, 88, 36, 1.1],
];
const MOTES = [[30, 30], [46, 14], [58, 34], [66, 22], [38, 52], [72, 46], [52, 60], [24, 62]];

export default function TributeScene({ label }) {
  const [still] = useState(prefersReducedMotion);
  const [playing, setPlaying] = useState(true);
  const { ref, t, stopped } = useSceneClock({ loop: LOOP, stillAt: 12.6, still, playing });
  return (
    <LazyMotion features={domAnimation} strict>
      <div className="tr-scene">
        <div ref={ref} className={`tr-stage${stopped ? ' is-stopped' : ''}`} role="img" aria-label={label}>
          <span className="tr-halo" />
          {LAYERS.map((layer) => (
            <Layer key={layer.file} t={t} layer={layer} />
          ))}
          <span className="tr-beams" />
          <Petals t={t} loop={LOOP} petals={PETALS} />
          <Butterfly t={t} loop={LOOP} route={ROUTE} rests={[[10.4, 14]]} behind={[4, 6]} z={{ front: 12, behind: 3 }} />
          {MOTES.map(([x, y], i) => (
            <span key={x} className="tr-mote" style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${-i * 1.3}s` }} />
          ))}
        </div>
        {!still && (
          <button type="button" className="tr-toggle" onClick={() => setPlaying((v) => !v)} aria-label={playing ? 'Pause animation' : 'Play animation'}>
            {playing ? <Pause size={15} /> : <Play size={15} />}
          </button>
        )}
      </div>
    </LazyMotion>
  );
}
