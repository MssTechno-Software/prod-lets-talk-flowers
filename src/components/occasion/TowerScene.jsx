import { useEffect, useRef, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import { SafeImage } from '../common/SafeImage.jsx';
import { prefersReducedMotion } from '../flower-gallery/useReveal.js';
import { clamp } from '../home/newyear/bloomStage.js';
import { playScene } from './scenePlayer.js';
import { build, paint, tap } from './towerModel.js';

// =====================================================
// TOWER SCENE — the Corporate hero (`hero.scene` in occasionConfig): a tower of roses that builds itself in an
// ivory and brass model of Toronto (towerModel.js). It follows the pointer, dances when it is tapped, and the
// camera flies towards it on scrolling. With reduced motion it is a still picture; without WebGL the
// photograph of the hero is shown. Styles: occasion-corporate.css.
// =====================================================

export default function TowerScene({ label, image, imageAlt }) {
  const [still] = useState(prefersReducedMotion);
  const [playing, setPlaying] = useState(true);
  const [bare, setBare] = useState(false);
  const host = useRef(null);
  const player = useRef(null);

  useEffect(() => {
    const box = host.current;
    const hero = box.closest('section');
    let from = 0;
    let tall = 1;
    let aim = 0;
    let go = 0;
    const place = () => {
      const area = hero.getBoundingClientRect();
      from = area.top + window.scrollY;
      tall = Math.max(1, area.height);
    };
    const scroll = () => {
      aim = clamp((window.scrollY - Math.min(from, 160)) / tall);
    };
    place();
    scroll();
    const scene = playScene(box, {
      build,
      still,
      area: hero,
      onReady: () => box.classList.add('is-on'),
      onBare: () => setBare(true),
      paint: (things, now) => {
        if (Math.abs(aim - go) > 0.0005) {
          go += (aim - go) * (1 - Math.exp(-now.passed * 9));
          hero.style.setProperty('--tw-go', go.toFixed(3));
        }
        paint(things, now, still ? 0 : go);
      },
    });
    player.current = scene;
    const press = (e) => {
      if (still || !scene.things || e.target.closest('a, button')) return;
      const area = box.getBoundingClientRect();
      tap(scene.things, e.clientX - area.left, e.clientY - area.top, scene.seconds);
    };
    hero.addEventListener('click', press);
    if (!still) window.addEventListener('scroll', scroll, { passive: true });
    window.addEventListener('resize', place);
    return () => {
      hero.removeEventListener('click', press);
      window.removeEventListener('scroll', scroll);
      window.removeEventListener('resize', place);
      scene.close();
    };
  }, [still]);

  useEffect(() => player.current?.play(playing), [playing]);

  if (bare) {
    return (
      <div className="ocx-hero-media">
        <SafeImage src={image.src} webp={image.webp} alt={imageAlt} wrapperClassName="ocx-hero-img" className="ocx-hero-img-el" loading="eager" />
        <div className="ocx-hero-wash" />
      </div>
    );
  }
  return (
    <>
      <div ref={host} className="tw-scene" role="img" aria-label={label} />
      {!still && (
        <button type="button" className="tw-toggle" onClick={() => setPlaying((v) => !v)} aria-label={playing ? 'Pause animation' : 'Play animation'}>
          {playing ? <Pause size={15} /> : <Play size={15} />}
        </button>
      )}
    </>
  );
}
