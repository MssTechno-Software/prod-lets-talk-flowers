import { useEffect, useRef, useState } from 'react';
import { prefersReducedMotion } from '../../flower-gallery/useReveal.js';
import { celebrationYear } from './Fireworks.jsx';
import * as balloons from './balloonScene.js';
import * as globe from './globeScene.js';
import { clamp, inTurn } from './bloomStage.js';

// =====================================================
// HERO SCENE — plays the live 3D slides of the New Year hero (`scene` in data/heroSlides.js):
//   balloons  the year in golden foil above opening roses
//   globe     Toronto at midnight in a crystal globe
//
// The scenes follow the pointer a little and answer a tap. They begin anew the moment their slide comes
// round, and rest while another one is showing. Each is made ahead of time, before its slide is due. With reduced motion one still picture is drawn;
// without WebGL the year is shown in golden roses.
// =====================================================

const SCENES = { balloons, globe };
const ART = `${import.meta.env.BASE_URL}anniversary/`; // the rose numbers also used by WishForTheYear

export default function HeroScene({ name, active }) {
  const play = SCENES[name];
  const host = useRef(null);
  const show = useRef(null); // set while the scene is alive: (active) => void
  const showing = useRef(active);
  const [bare, setBare] = useState(false);
  const year = celebrationYear();

  useEffect(() => {
    showing.current = active;
    show.current?.(active);
  }, [active]);

  useEffect(() => {
    const box = host.current;
    const slide = box.closest('article') || box;
    const still = prefersReducedMotion();
    const pointer = { x: 0, y: 0, toX: 0, toY: 0 };
    let scene = null;
    let next = 0;
    let before = 0;
    let s = 0;
    let onScreen = true;
    let leaving = 0;

    const draw = () => {
      if (scene.stage.lost) return;
      play.paint(scene, still ? 7 : s, pointer);
      scene.stage.show();
    };
    const tick = (now) => {
      next = requestAnimationFrame(tick);
      const passed = Math.min(now - before, 140);
      if (before) scene.stage.pace(now - before);
      before = now;
      s += passed / 1000;
      pointer.x += (pointer.toX - pointer.x) * 0.06;
      pointer.y += (pointer.toY - pointer.y) * 0.06;
      draw();
      if (leaving && now > leaving) {
        cancelAnimationFrame(next); // another slide is showing: rest, ready to begin the moment this one comes round
        next = 0;
        leaving = 0;
        rewind();
      }
    };
    const rewind = () => {
      s = 0;
      play.restart(scene);
      draw();
    };
    const wake = () => {
      cancelAnimationFrame(next);
      next = 0;
      before = 0;
      if (scene && !still && onScreen && !document.hidden && (showing.current || leaving)) next = requestAnimationFrame(tick);
    };
    const turn = (on) => {
      if (!scene) {
        if (on) make();
        return;
      }
      leaving = on || still ? 0 : performance.now() + 1100;
      wake();
    };
    const move = (e) => {
      if (e.pointerType !== 'mouse') return;
      const area = slide.getBoundingClientRect();
      pointer.toX = clamp(((e.clientX - area.left) / area.width - 0.5) * 2, -1, 1);
      pointer.toY = clamp(((e.clientY - area.top) / area.height - 0.5) * 2, -1, 1);
    };
    const tap = (e) => {
      if (!scene?.stage.view || still || !showing.current || e.target.closest('a, button, .nyc-obj')) return;
      const area = box.getBoundingClientRect();
      play.tap(scene, e.clientX - area.left, e.clientY - area.top, s);
    };

    let gone = false;
    let making = false;
    const make = async () => {
      if (making) return;
      making = true;
      if (play.fonts) await Promise.race([Promise.all(play.fonts.map((font) => document.fonts?.load(font))), new Promise((done) => setTimeout(done, 900))]).catch(() => {});
      let made = null;
      try {
        made = await inTurn(() => (gone ? null : play.build(box, year)));
      } catch (error) {
        console.warn(error);
        if (!gone) setBare(true);
        return;
      }
      if (gone) {
        made?.stage.close();
        return;
      }
      scene = made;
      scene.stage.onLost = () => setBare(true);
      rewind();
      box.classList.add('is-on');
      wake();
    };
    // the slide that is showing comes first; a slide further on is made ready soon after
    const begin = setTimeout(make, showing.current ? 0 : 600);

    show.current = turn;
    const ruler = new ResizeObserver(() => {
      if (!scene || !box.isConnected) return;
      scene.stage.measure();
      if (showing.current || leaving) draw();
    });
    ruler.observe(box);
    const watcher = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      wake();
    });
    watcher.observe(slide.closest('section') || slide); // the hero as a whole: slides move sideways without telling
    slide.addEventListener('pointermove', move);
    slide.addEventListener('pointerdown', tap);
    document.addEventListener('visibilitychange', wake);
    return () => {
      gone = true;
      clearTimeout(begin);
      cancelAnimationFrame(next);
      show.current = null;
      ruler.disconnect();
      watcher.disconnect();
      slide.removeEventListener('pointermove', move);
      slide.removeEventListener('pointerdown', tap);
      document.removeEventListener('visibilitychange', wake);
      scene?.stage.close();
    };
  }, [play, year]);

  return (
    <div className={`nyw-scene is-${name}`} role="img" aria-label={play.label(year)}>
      <div ref={host} className="nyw-stage" />
      {bare && (
        <div className="nyw-bare">
          {[...String(year)].map((d, i) => (
            <img key={i} src={`${ART}gold-${d}.webp`} alt="" />
          ))}
        </div>
      )}
    </div>
  );
}
