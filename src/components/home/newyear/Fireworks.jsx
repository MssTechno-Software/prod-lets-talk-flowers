import { useEffect, useRef } from 'react';

// =====================================================
// NEW YEAR FIREWORKS (canvas)
//
// A lightweight, dependency-free fireworks engine used by the New Year homepage theme.
// Each firework is a real sequence: a rocket climbs with a sparkling trail, bursts
// (peony / ring / willow / crackle), its stars expand, fall with gravity, twinkle and fade.
// Ambient golden glitter drifts upward between bursts.
//
// Performance: one <canvas>, devicePixelRatio capped at 2, a particle budget, and the loop
// runs only while the canvas is on screen and the tab is visible.
// Accessibility: purely decorative (aria-hidden). With "reduce motion" a single still frame
// of soft golden sparkles is drawn instead of the animation.
// =====================================================

const PALETTES = {
  // light-on-dark (midnight panels, dusk sky): additive glow
  champagne: ['#FFE7A3', '#F6C65B', '#FFF4D6', '#F3B7A8', '#FFD98A', '#FFFFFF'],
  // dark-on-light (cream sections): deeper golds so bursts read on ivory
  gilded: ['#C8922E', '#B57A1F', '#DDA94A', '#C98A6E', '#A8781F', '#E3B860'],
  // hero: champagne, warm gold, soft pink, rose gold, a subtle festive red and ivory
  celebration: ['#FFE3A0', '#F2B84B', '#F7A8C4', '#E9A48C', '#E35468', '#FFF1D6', '#F6C65B', '#F29BB0'],
  // the love slides: deep rose, ruby and gold, to be seen on pink
  romance: ['#E0245E', '#F2B84B', '#C2185B', '#FFD36B', '#D81B4A', '#E8A020'],
};

// deeper partner tone for each colour: the halo drawn in 'dual' mode so bursts also read on light imagery
const DEEP = {
  '#FFE7A3': '#C8922E', '#F6C65B': '#B57A1F', '#FFF4D6': '#C9A04A', '#F3B7A8': '#C27A6A',
  '#FFD98A': '#B98B38', '#FFFFFF': '#D4A548',
  '#FFE3A0': '#C8922E', '#F2B84B': '#A8701A', '#F7A8C4': '#C2577A', '#E9A48C': '#B76E5A',
  '#E35468': '#A8243A', '#FFF1D6': '#C9A04A', '#F29BB0': '#B9506E',
  '#E0245E': '#8E0F3A', '#C2185B': '#7A0C36', '#FFD36B': '#B57A1F', '#D81B4A': '#8A0E2C', '#E8A020': '#9A5F10',
};
const deepOf = (c) => DEEP[c] || c;

const TAU = Math.PI * 2;
const rand = (a, b) => a + Math.random() * (b - a);
const pick = (list) => list[Math.floor(Math.random() * list.length)];

function prefersReducedMotion() {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
}

/**
 * @param {object} props
 * @param {string} [props.className]
 * @param {'champagne'|'gilded'|'celebration'|'romance'} [props.palette]
 * @param {'lighter'|'source-over'|'dual'} [props.blend]  additive glow on dark, normal on light,
 *   'dual' = deep-gold halo (normal) + bright additive core, for scenes that mix dark sky and light imagery
 * @param {number} [props.density]  1 = default launch rate / burst size
 * @param {{x0:number,x1:number,y0:number,y1:number}} [props.zone]  burst area (fractions of the canvas)
 * @param {{x0:number,x1:number,y0:number,y1:number}} [props.mobileZone]  burst area below 640px wide
 * @param {number} [props.glitter]  ambient golden glitter count
 * @param {number} [props.startDelay]  ms before the first rocket
 * @param {number} [props.scale]  burst size / star thickness multiplier
 * @param {Array<{x0:number,x1:number,y0:number,y1:number,alpha?:number,scale?:number}>} [props.zones]
 *   several burst areas, visited in turn in a shuffled order (overrides zone); `alpha` / `scale`
 *   soften or enlarge bursts in that area (e.g. softer behind text)
 * @param {Array} [props.mobileZones]  the same below 640px wide
 * @param {number} [props.rise]  rocket climb as a fraction of the height (1 = from the bottom edge)
 * @param {{current: any}} [props.api]  receives { burstAt(x, y, scale) } for bursts on demand
 *   (x / y in CSS px relative to the canvas), e.g. when a visitor pops a balloon
 */
export function Fireworks({
  className = '',
  palette = 'champagne',
  blend = 'lighter',
  density = 1,
  zone = { x0: 0.1, x1: 0.9, y0: 0.12, y1: 0.45 },
  mobileZone,
  glitter = 36,
  startDelay = 250,
  scale: sizeScale = 1,
  zones,
  mobileZones,
  rise = 1,
  api,
}) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    const colors = PALETTES[palette] || PALETTES.champagne;
    const reduced = prefersReducedMotion();
    let width = 0;
    let height = 0;
    let dpr = 1;
    let raf = 0;
    let running = false;
    let onScreen = true;
    let last = 0;
    let nextLaunch = 0;
    let started = 0;

    const rockets = [];
    const stars = [];
    const flashes = [];
    const rings = [];
    const dust = [];
    const MAX_STARS = Math.round(900 * Math.min(1.4, density));

    // zone rotation: each area gets its turn (shuffled), so bursts spread naturally across the scene
    let queue = [];
    const zoneList = () => {
      if (width < 640 && (mobileZones || mobileZone)) return mobileZones || [mobileZone];
      return zones || [zone];
    };
    const activeZone = () => {
      const list = zoneList();
      if (!queue.length) queue = list.map((z, i) => [Math.random(), z]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
      return queue.shift();
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      dpr = Math.min(2, window.devicePixelRatio || 1);
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      seedDust();
      if (reduced) drawStill();
    };

    function seedDust() {
      dust.length = 0;
      const count = Math.round(glitter * (width < 640 ? 0.55 : 1));
      for (let i = 0; i < count; i += 1) {
        dust.push({
          x: Math.random() * width,
          y: Math.random() * height,
          r: rand(0.6, 1.8),
          vy: rand(0.08, 0.32),
          vx: rand(-0.08, 0.08),
          phase: Math.random() * TAU,
          speed: rand(0.02, 0.06),
          color: pick(colors),
        });
      }
    }

    function launch() {
      const z = activeZone();
      const tx = rand(z.x0, z.x1) * width;
      const ty = rand(z.y0, z.y1) * height;
      const sx = tx + rand(-0.04, 0.04) * width;
      const sy = rise >= 1 ? height + 8 : Math.min(height + 8, ty + rise * height);
      rockets.push({
        x: sx,
        y: sy,
        sx,
        sy,
        tx,
        ty,
        t: 0,
        alpha: z.alpha ?? 1,
        zScale: z.scale ?? 1,
        dur: rise >= 1 ? rand(48, 70) : rand(30, 44), // frames to apex
        color: pick(colors),
        type: pick(['peony', 'peony', 'ring', 'willow', 'crackle']),
      });
    }

    function burst(rocket) {
      const small = width < 640;
      const scale = (small ? 0.6 : 1) * Math.min(1.3, Math.max(0.5, density)) * rocket.zScale;
      const base = rocket.color;
      const accent = pick(colors);
      const { type } = rocket;
      const count = Math.round((type === 'ring' ? 46 : type === 'willow' ? 70 : 84) * scale);
      const power = (type === 'willow' ? 2.3 : 3.1) * (small ? 0.85 : 1) * Math.min(1.25, height / 380 + 0.35) * sizeScale;

      for (let i = 0; i < count && stars.length < MAX_STARS; i += 1) {
        const angle = (i / count) * TAU + rand(-0.05, 0.05);
        const speed = (type === 'ring' ? power : power * Math.sqrt(Math.random()) * rand(0.6, 1.05)) * rocket.zScale;
        stars.push({
          x: rocket.x,
          y: rocket.y,
          px: rocket.x,
          py: rocket.y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 1,
          decay: type === 'willow' ? rand(0.006, 0.009) : rand(0.011, 0.017),
          gravity: type === 'willow' ? 0.028 : 0.04,
          drag: type === 'willow' ? 0.982 : 0.972,
          color: i % 3 === 0 ? accent : base,
          width: (type === 'willow' ? 1.7 : 2.2) * Math.min(blend === 'dual' ? 1.1 : 1.4, sizeScale),
          crackle: type === 'crackle' && Math.random() < 0.55,
          twinkle: Math.random() < 0.35,
          alpha: rocket.alpha,
        });
      }
      flashes.push({ x: rocket.x, y: rocket.y, r: (small ? 46 : 78) * scale * sizeScale, life: rocket.alpha, color: base });
    }

    function step(dt) {
      // rockets: ease-out climb with a sparkling trail
      for (let i = rockets.length - 1; i >= 0; i -= 1) {
        const r = rockets[i];
        r.t += dt;
        const p = Math.min(1, r.t / r.dur);
        const e = 1 - (1 - p) ** 3;
        r.px = r.x;
        r.py = r.y;
        r.x = r.sx + (r.tx - r.sx) * e;
        r.y = r.sy + (r.ty - r.sy) * e;
        if (stars.length < MAX_STARS && Math.random() < 0.7) {
          stars.push({
            x: r.x, y: r.y, px: r.x, py: r.y,
            vx: rand(-0.25, 0.25), vy: rand(0.2, 0.7),
            life: 0.7, decay: rand(0.03, 0.05), gravity: 0.02, drag: 0.95,
            color: '#FFE7A3', width: 1.2, crackle: false, twinkle: true, alpha: r.alpha * (rise >= 1 ? 1 : 0.6),
          });
        }
        if (p >= 1) {
          burst(r);
          rockets.splice(i, 1);
        }
      }

      for (let i = stars.length - 1; i >= 0; i -= 1) {
        const s = stars[i];
        s.px = s.x;
        s.py = s.y;
        s.vx *= s.drag ** dt;
        s.vy = s.vy * s.drag ** dt + s.gravity * dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.life -= s.decay * dt;
        if (s.crackle && s.life < 0.45 && stars.length < MAX_STARS) {
          // crackle: the star splits into a few tiny glittering sparks
          s.crackle = false;
          for (let k = 0; k < 4; k += 1) {
            const a = Math.random() * TAU;
            stars.push({
              x: s.x, y: s.y, px: s.x, py: s.y,
              vx: Math.cos(a) * 0.9, vy: Math.sin(a) * 0.9,
              life: 0.5, decay: 0.04, gravity: 0.03, drag: 0.94,
              color: '#FFF4D6', width: 1, crackle: false, twinkle: true, alpha: s.alpha,
            });
          }
        }
        if (s.life <= 0) stars.splice(i, 1);
      }

      for (let i = rings.length - 1; i >= 0; i -= 1) {
        const g = rings[i];
        g.r += (g.max - g.r) * 0.09 * dt;
        g.life -= 0.035 * dt;
        if (g.life <= 0) rings.splice(i, 1);
      }

      for (let i = flashes.length - 1; i >= 0; i -= 1) {
        flashes[i].life -= 0.06 * dt;
        if (flashes[i].life <= 0) flashes.splice(i, 1);
      }

      for (const d of dust) {
        d.y -= d.vy * dt;
        d.x += d.vx * dt;
        d.phase += d.speed * dt;
        if (d.y < -4) {
          d.y = height + 4;
          d.x = Math.random() * width;
        }
      }
    }

    const dual = blend === 'dual';
    const coreBlend = dual ? 'lighter' : blend;
    const haloBlend = dual ? 'source-over' : blend;

    function draw() {
      ctx.clearRect(0, 0, width, height);
      ctx.globalCompositeOperation = coreBlend;
      ctx.lineCap = 'round';

      for (const f of flashes) {
        const g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r);
        g.addColorStop(0, `rgba(255, 236, 180, ${0.5 * f.life})`);
        g.addColorStop(1, 'rgba(255, 236, 180, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, TAU);
        ctx.fill();
      }

      for (const g of rings) {
        ctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = Math.max(0, g.life) * 0.7;
        ctx.strokeStyle = '#E9C877';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(g.x, g.y, g.r, 0, TAU);
        ctx.stroke();
        ctx.globalAlpha = Math.max(0, g.life) * 0.25;
        ctx.lineWidth = 7;
        ctx.stroke();
      }
      ctx.globalCompositeOperation = coreBlend;
      ctx.globalAlpha = 1;

      for (const d of dust) {
        const a = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(d.phase));
        ctx.globalAlpha = a;
        ctx.fillStyle = d.color;
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.r, 0, TAU);
        ctx.fill();
      }

      for (const r of rockets) {
        ctx.globalAlpha = 0.9 * r.alpha * (rise >= 1 ? 1 : Math.min(1, r.t / 10));
        ctx.strokeStyle = r.color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(r.px ?? r.x, (r.py ?? r.y) + 6);
        ctx.lineTo(r.x, r.y);
        ctx.stroke();
      }

      for (const s of stars) {
        s.a = Math.max(0, Math.min(1, s.life)) * (s.alpha ?? 1);
        if (s.twinkle) s.a *= 0.55 + 0.45 * Math.random();
      }
      // soft glow pass + bright core pass gives each star a luminous streak
      ctx.globalCompositeOperation = haloBlend;
      for (const s of stars) {
        ctx.strokeStyle = dual ? deepOf(s.color) : s.color;
        ctx.globalAlpha = s.a * (dual ? 0.22 : 0.28);
        ctx.lineWidth = s.width * (dual ? 2 : 2.6);
        ctx.beginPath();
        ctx.moveTo(s.px - s.vx * 2.2, s.py - s.vy * 2.2);
        ctx.lineTo(s.x, s.y);
        ctx.stroke();
      }
      if (dual) {
        // light backgrounds: a fine saturated streak (normal blend) so the colour reads on cream
        for (const s of stars) {
          ctx.strokeStyle = s.color === '#FFF1D6' || s.color === '#FFE3A0' ? deepOf(s.color) : s.color;
          ctx.globalAlpha = s.a * 0.95;
          ctx.lineWidth = s.width * 0.7;
          ctx.beginPath();
          ctx.moveTo(s.px - s.vx * 2.4, s.py - s.vy * 2.4);
          ctx.lineTo(s.x, s.y);
          ctx.stroke();
        }
      }
      ctx.globalCompositeOperation = coreBlend;
      for (const s of stars) {
        const a = s.a;
        ctx.strokeStyle = s.color;
        ctx.globalAlpha = a;
        ctx.lineWidth = dual ? s.width * 0.55 : s.width;
        ctx.beginPath();
        // dual: only a short glowing tip on the streak's head
        const tail = dual ? 0.5 : 1.4;
        ctx.moveTo(s.px - s.vx * tail, s.py - s.vy * tail);
        ctx.lineTo(s.x, s.y);
        ctx.stroke();
      }

      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
    }

    function drawStill() {
      ctx.clearRect(0, 0, width, height);
      for (const d of dust) {
        ctx.globalAlpha = 0.65;
        ctx.fillStyle = d.color;
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.r + 0.4, 0, TAU);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    const frame = (now) => {
      if (!running) return;
      if (!last) last = now;
      if (!started) {
        started = now;
        nextLaunch = now + startDelay;
      }
      const dt = Math.min(3, (now - last) / 16.67);
      last = now;
      if (now >= nextLaunch && rockets.length < 4) {
        launch();
        if (Math.random() < 0.28) setTimeout(() => running && launch(), rand(160, 420));
        nextLaunch = now + rand(900, 1800) / Math.max(0.3, density);
      }
      step(dt);
      draw();
      raf = requestAnimationFrame(frame);
    };

    const start = () => {
      if (running || reduced || !onScreen || document.hidden) return;
      running = true;
      last = 0;
      raf = requestAnimationFrame(frame);
    };
    const stop = () => {
      running = false;
      cancelAnimationFrame(raf);
    };

    resize();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    ro?.observe(canvas);

    const io =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(([entry]) => {
            onScreen = entry.isIntersecting;
            if (onScreen) start();
            else stop();
          }, { threshold: 0.05 })
        : null;
    io?.observe(canvas);

    const onVisibility = () => (document.hidden ? stop() : start());
    document.addEventListener('visibilitychange', onVisibility);
    start();

    if (api) {
      api.current = {
        // on-demand circular burst + glow ring at (x, y); used for click / touch "pops"
        burstAt(x, y, burstScale = 1) {
          if (reduced) return;
          burst({ x, y, color: pick(colors), type: 'ring', alpha: 1, zScale: 0.75 * burstScale });
          burst({ x, y, color: pick(colors), type: 'peony', alpha: 1, zScale: 0.55 * burstScale });
          rings.push({ x, y, r: 4, max: 70 * burstScale, life: 1 });
          if (!running) start();
        },
      };
    }

    return () => {
      stop();
      ro?.disconnect();
      io?.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      if (api) api.current = null;
    };
    // zone objects are static per call site; serialise them so a new literal does not restart the show
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [palette, blend, density, glitter, startDelay, sizeScale, rise,
    JSON.stringify(zone), JSON.stringify(mobileZone), JSON.stringify(zones), JSON.stringify(mobileZones)]);

  return <canvas ref={canvasRef} className={`ny-fireworks-canvas ${className}`} aria-hidden="true" />;
}

/** The year being welcomed: next year during December, otherwise the current year. */
export function celebrationYear(today = new Date()) {
  return today.getMonth() === 11 ? today.getFullYear() + 1 : today.getFullYear();
}

export default Fireworks;
