import { useEffect, useRef } from 'react';
import { BALLOON_STYLES, Balloon } from './CelebrationLayer.jsx';

// =====================================================
// NEW YEAR HERO — a few balloons "joining from outside".
//
// A hero-level layer (clipped by the hero section, so nothing reaches the header, other
// sections or causes horizontal scrolling). Balloons enter from beyond the left / right
// edges in a high band above the copy and drift across to exit the opposite side, or rise
// from the bottom through the side gutters. Never more than MAX visible, launched at
// staggered intervals. Visible only while a New Year slide is active (`active`): otherwise
// it fades out and its loop pauses. Tap / click pops a balloon with a small golden burst.
// =====================================================

const STYLES = BALLOON_STYLES.filter((s) => ['champagne', 'blush', 'rosegold'].includes(s.id));
const POOL = 4;
const rand = (a, b) => a + Math.random() * (b - a);

export function OutsideBalloons({ active }) {
  const layerRef = useRef(null);
  const activeRef = useRef(active);
  const controlRef = useRef(null);

  useEffect(() => {
    activeRef.current = active;
    controlRef.current?.(active);
  }, [active]);

  useEffect(() => {
    const layer = layerRef.current;
    if (!layer) return undefined;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return undefined;

    const items = [...layer.querySelectorAll('.nyo-obj')].map((el, i) => ({ el, i, live: false }));
    let width = layer.clientWidth;
    let height = layer.clientHeight;
    let raf = 0;
    let running = false;
    let onScreen = true;
    let last = 0;
    let nextSpawn = 0;
    let side = Math.random() < 0.5 ? 1 : -1;

    const max = () => (width < 640 ? 2 : 3);
    const liveCount = () => items.filter((o) => o.live).length;

    function spawn(o) {
      const small = width < 640;
      const size = small ? rand(22, 30) : rand(30, 46);
      side = -side; // alternate left / right
      const fromBottom = Math.random() < 0.35;
      o.size = size;
      if (fromBottom) {
        // rise through the side gutter, partly outside the slide card
        o.x = side > 0 ? rand(4, small ? 14 : 34) : width - rand(4, small ? 14 : 34);
        o.y = height + size * 1.9;
        o.vx = side * rand(1, 4);
        o.vy = -rand(26, 40);
      } else {
        // drift across a high band, entering beyond one edge and leaving beyond the other
        o.x = side > 0 ? -size : width + size;
        o.y = rand(0.06, small ? 0.1 : 0.16) * height + size * 0.6;
        o.vx = side * rand(small ? 34 : 46, small ? 52 : 78);
        o.vy = -rand(1, 4);
      }
      o.phase = rand(0, Math.PI * 2);
      o.rot = rand(-6, 6);
      o.live = true;
      o.el.style.setProperty('--nyc-size', `${size}px`);
      o.el.classList.remove('is-popping');
      o.el.style.opacity = '';
    }

    const frame = (now) => {
      if (!running) return;
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now;
      if (activeRef.current && now >= nextSpawn && liveCount() < max()) {
        const free = items.find((o) => !o.live && !o.popping);
        if (free) spawn(free);
        nextSpawn = now + rand(3000, 7000);
      }
      for (const o of items) {
        if (!o.live || o.popping) continue;
        o.x += o.vx * dt;
        o.y += o.vy * dt;
        o.phase += dt * 2.2;
        const bob = Math.sin(o.phase) * 4;
        o.el.style.transform = `translate3d(${o.x.toFixed(1)}px, ${(o.y + bob).toFixed(1)}px, 0) translate(-50%, -50%) rotate(${(o.rot + Math.cos(o.phase) * 4).toFixed(2)}deg)`;
        if (o.x < -o.size * 2 || o.x > width + o.size * 2 || o.y < -o.size * 2.4) {
          o.live = false;
          o.el.style.opacity = '0';
        }
      }
      raf = requestAnimationFrame(frame);
    };

    const start = () => {
      if (running || !onScreen || document.hidden || !activeRef.current) return;
      running = true;
      last = 0;
      raf = requestAnimationFrame(frame);
    };
    const stop = () => {
      running = false;
      cancelAnimationFrame(raf);
    };
    controlRef.current = (on) => {
      if (on) {
        nextSpawn = performance.now() + 900;
        start();
      } else {
        stop();
      }
    };

    const onPointerDown = (event) => {
      const el = event.target.closest?.('.nyo-obj');
      const o = items.find((x) => x.el === el);
      if (!o || !o.live || o.popping) return;
      const rect = layer.getBoundingClientRect();
      const pop = document.createElement('span');
      pop.className = 'nyo-pop';
      pop.style.left = `${event.clientX - rect.left}px`;
      pop.style.top = `${event.clientY - rect.top}px`;
      for (let k = 0; k < 12; k += 1) {
        const dot = document.createElement('i');
        dot.style.setProperty('--a', `${k * 30}deg`);
        dot.style.setProperty('--c', ['#F2C870', '#F7B3C6', '#FFF1D6', '#E2A48C'][k % 4]);
        pop.appendChild(dot);
      }
      layer.appendChild(pop);
      window.setTimeout(() => pop.remove(), 900);
      o.popping = true;
      el.classList.add('is-popping');
      window.setTimeout(() => {
        o.popping = false;
        o.live = false;
        el.style.opacity = '0';
      }, 320);
    };
    layer.addEventListener('pointerdown', onPointerDown);

    const ro = typeof ResizeObserver !== 'undefined'
      ? new ResizeObserver(() => { width = layer.clientWidth; height = layer.clientHeight; })
      : null;
    ro?.observe(layer);
    const io = typeof IntersectionObserver !== 'undefined'
      ? new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; if (onScreen) start(); else stop(); }, { threshold: 0.05 })
      : null;
    io?.observe(layer);
    const onVisibility = () => (document.hidden ? stop() : start());
    document.addEventListener('visibilitychange', onVisibility);

    nextSpawn = performance.now() + 1500;
    start();
    return () => {
      stop();
      controlRef.current = null;
      layer.removeEventListener('pointerdown', onPointerDown);
      ro?.disconnect();
      io?.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  return (
    <div ref={layerRef} className={`nyo-layer${active ? '' : ' is-hidden'}`} aria-hidden="true">
      {Array.from({ length: POOL }, (_, n) => (
        <div key={n} className="nyc-obj nyo-obj nyc-balloon" style={{ opacity: 0 }}>
          <Balloon style={STYLES[n % STYLES.length]} uid={`o${n}`} label="" />
        </div>
      ))}
    </div>
  );
}

export default OutsideBalloons;
