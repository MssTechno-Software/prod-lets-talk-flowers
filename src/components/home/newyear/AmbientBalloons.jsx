import { useEffect, useRef } from 'react';
import { BALLOON_STYLES, Balloon } from './CelebrationLayer.jsx';

// =====================================================
// NEW YEAR — RARE BALLOONS BELOW THE HERO
//
// Every so often one (occasionally two) small balloon drifts up through the page while the
// visitor browses the other homepage sections. Deliberately rare and quiet:
//  - runs only while the hero is scrolled out of view (the hero has its own balloons);
//  - long random gaps (desktop 28–50 s, mobile 40–70 s), max 2 visible (1 on mobile);
//  - travels only in the outer side lanes of the viewport, at low opacity, and fades out
//    before reaching the content column; never interactive (pointer-events: none), no pops,
//    no fireworks;
//  - a fixed, clipped layer under the header: no layout shift, no horizontal scroll;
//  - the animation frame loop runs only while a balloon is in flight; everything stops on
//    tab hide, unmount or reduced motion.
// =====================================================

const STYLES = BALLOON_STYLES.filter((s) => ['champagne', 'blush', 'rosegold'].includes(s.id));
const POOL = 3; // one per colour; at most 2 fly at once
const rand = (a, b) => a + Math.random() * (b - a);

export function AmbientBalloons() {
  const layerRef = useRef(null);

  useEffect(() => {
    const layer = layerRef.current;
    if (!layer) return undefined;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return undefined;

    const items = [...layer.querySelectorAll('.nya-obj')].map((el) => ({ el, live: false }));
    let raf = 0;
    let timer = 0;
    let heroVisible = true;
    let last = 0;
    let side = Math.random() < 0.5 ? 1 : -1;

    const small = () => window.innerWidth < 768;
    const maxLive = () => (small() ? 1 : 2);

    // Outer lane width: the gutter beside the 1400px content column, or a slim edge strip.
    const lane = () => {
      const w = window.innerWidth;
      const gutter = (w - 1400) / 2;
      return Math.max(small() ? 34 : 64, Math.min(gutter + 24, 180));
    };

    function launch(o) {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const size = small() ? rand(20, 26) : rand(26, 40);
      const L = lane();
      side = -side;
      o.size = size;
      o.age = 0;
      o.phase = rand(0, Math.PI * 2);
      o.rot = rand(-6, 6);
      o.peak = small() ? rand(0.32, 0.42) : rand(0.42, 0.58);
      if (Math.random() < 0.55) {
        // gentle rise through the side lane
        o.x = side > 0 ? rand(size * 0.2, L - size * 0.6) : w - rand(size * 0.2, L - size * 0.6);
        o.y = h + size * 1.6;
        o.vx = side * rand(0, 5);
        o.vy = -rand(60, 80); // a brief pass: ~12–15 s across a typical viewport
        o.life = (h + size * 4) / -o.vy;
      } else {
        // short diagonal from just outside the edge, fading out before the content column
        o.x = side > 0 ? -size : w + size;
        o.y = h * rand(0.55, 0.85);
        o.vx = side * rand(22, 32);
        o.vy = -rand(24, 34);
        o.life = (L + size * 1.4) / Math.abs(o.vx);
      }
      o.live = true;
      o.el.style.setProperty('--nyc-size', `${size}px`);
    }

    const frame = (now) => {
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now;
      let any = false;
      for (const o of items) {
        if (!o.live) continue;
        o.age += dt;
        o.x += o.vx * dt;
        o.y += o.vy * dt;
        o.phase += dt * 1.8;
        const t = o.age / o.life;
        if (t >= 1) {
          o.live = false;
          o.el.style.opacity = '0';
          continue;
        }
        any = true;
        const fade = Math.min(1, t / 0.15, (1 - t) / 0.3);
        o.el.style.opacity = (o.peak * Math.max(0, fade)).toFixed(3);
        const bob = Math.sin(o.phase) * 3;
        o.el.style.transform = `translate3d(${o.x.toFixed(1)}px, ${(o.y + bob).toFixed(1)}px, 0) translate(-50%, -50%) rotate(${(o.rot + Math.cos(o.phase) * 3).toFixed(2)}deg)`;
      }
      if (any) raf = requestAnimationFrame(frame);
      else {
        raf = 0;
        last = 0;
      }
    };

    const ensureLoop = () => {
      if (!raf) {
        last = 0;
        raf = requestAnimationFrame(frame);
      }
    };

    const schedule = (min, max) => {
      window.clearTimeout(timer);
      timer = window.setTimeout(tick, rand(min, max));
    };

    function tick() {
      if (heroVisible || document.hidden) return; // resumes via observers
      const liveCount = items.filter((o) => o.live).length;
      const idle = items.filter((o) => !o.live);
      const free = idle[Math.floor(Math.random() * idle.length)];
      if (free && liveCount < maxLive()) {
        launch(free);
        ensureLoop();
        // rarely, a companion follows a few seconds later
        if (!small() && liveCount === 0 && Math.random() < 0.3) {
          schedule(3500, 6000);
          return;
        }
      }
      if (small()) schedule(40000, 70000);
      else schedule(28000, 50000);
    }

    const resume = () => {
      if (!heroVisible && !document.hidden) schedule(small() ? 14000 : 9000, small() ? 24000 : 18000);
    };
    const pause = () => {
      window.clearTimeout(timer);
    };

    const hero = document.querySelector('.ltf-hero');
    const io = hero && typeof IntersectionObserver !== 'undefined'
      ? new IntersectionObserver(([entry]) => {
          heroVisible = entry.isIntersecting;
          if (heroVisible) pause();
          else resume();
        }, { threshold: 0 })
      : null;
    if (io) io.observe(hero);
    else {
      heroVisible = false;
      resume();
    }

    const onVisibility = () => {
      if (document.hidden) {
        pause();
        cancelAnimationFrame(raf);
        raf = 0;
      } else {
        if (items.some((o) => o.live)) ensureLoop();
        resume();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      pause();
      cancelAnimationFrame(raf);
      io?.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  return (
    <div ref={layerRef} className="nya-layer" aria-hidden="true">
      {Array.from({ length: POOL }, (_, n) => (
        <div key={n} className="nyc-obj nya-obj nyc-balloon" style={{ opacity: 0 }}>
          <Balloon style={STYLES[n % STYLES.length]} uid={`a${n}`} label="" />
        </div>
      ))}
    </div>
  );
}

export default AmbientBalloons;
