import { inTurn } from '../home/newyear/bloomStage.js';

// =====================================================
// SCENE PLAYER — plays one live 3D scene of the Corporate page in its box: makes it in the background, draws it
// only while it is in view and the tab is showing, follows the pointer a little, and keeps up with changes of size.
// =====================================================

/**
 * @param {HTMLElement} host  the box the picture fills
 * @param {object} scene
 * @param {(host: HTMLElement) => Promise<{stage: object}>} scene.build  makes everything the scene shows
 * @param {(things: object, now: {s: number, passed: number, pointer: {x: number, y: number}}) => void} scene.paint
 *   draws one moment; `s`: seconds since the scene began, `passed`: since the last picture
 * @param {HTMLElement} [scene.area]  where the pointer is followed, and what has to be in view
 * @param {boolean} [scene.still]  reduced motion: one picture, drawn again only when something changes
 * @param {() => void} [scene.onReady]
 * @param {() => void} [scene.onBare]  there is no WebGL here, or it was lost
 */
export function playScene(host, { build, paint, area = host, still = false, onReady, onBare }) {
  const pointer = { x: 0, y: 0, toX: 0, toY: 0 };
  let things = null;
  let next = 0;
  let before = 0;
  let s = 0;
  let onScreen = false;
  let playing = true;
  let gone = false;

  const draw = (passed = 0) => {
    if (gone || !things || things.stage.lost || !host.isConnected) return;
    paint(things, { s: still ? 60 : s, passed, pointer });
    things.stage.show();
  };
  const tick = (now) => {
    next = requestAnimationFrame(tick);
    const passed = before ? Math.min(now - before, 120) / 1000 : 0.016;
    if (before) things.stage.pace(now - before);
    before = now;
    if (playing) s += passed;
    pointer.x += (pointer.toX - pointer.x) * 0.06;
    pointer.y += (pointer.toY - pointer.y) * 0.06;
    draw(passed);
  };
  const wake = () => {
    cancelAnimationFrame(next);
    next = 0;
    before = 0;
    if (things && !still && onScreen && !document.hidden) next = requestAnimationFrame(tick);
  };
  const follow = (e) => {
    if (e.pointerType !== 'mouse') return;
    const box = area.getBoundingClientRect();
    pointer.toX = Math.max(-1, Math.min(1, ((e.clientX - box.left) / box.width - 0.5) * 2));
    pointer.toY = Math.max(-1, Math.min(1, ((e.clientY - box.top) / box.height - 0.5) * 2));
  };

  inTurn(() => (gone ? null : build(host))).then(
    (made) => {
      if (gone) {
        made?.stage.close();
        return;
      }
      things = made;
      things.stage.onLost = onBare;
      draw();
      onReady?.();
      wake();
    },
    (error) => {
      console.warn(error);
      if (!gone) onBare?.();
    },
  );

  const watcher = new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting;
    wake();
  });
  watcher.observe(area);
  const ruler = new ResizeObserver(() => {
    if (!things || !host.isConnected) return;
    things.stage.measure();
    draw();
  });
  ruler.observe(host);
  area.addEventListener('pointermove', follow, { passive: true });
  document.addEventListener('visibilitychange', wake);

  return {
    get things() {
      return things;
    },
    get seconds() {
      return s;
    },
    play(on) {
      playing = on;
    },
    draw,
    close() {
      gone = true;
      cancelAnimationFrame(next);
      watcher.disconnect();
      ruler.disconnect();
      area.removeEventListener('pointermove', follow);
      document.removeEventListener('visibilitychange', wake);
      things?.stage.close();
    },
  };
}
