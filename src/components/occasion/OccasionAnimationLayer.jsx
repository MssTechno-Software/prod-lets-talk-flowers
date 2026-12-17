import { useEffect, useRef } from 'react';

// =====================================================
// OCCASION ANIMATION LAYER — one lightweight canvas per redesigned hero.
//
// Recipes come from occasionConfig (`animation`): glossy balloons rising from both sides,
// occasional confetti bursts, twinkling sparkles, drifting petals, rising hearts, soft pastel
// stars, soft glowing bokeh. Purely decorative (aria-hidden, no pointer events), drawn behind the
// hero copy.
// Optional tap effects per occasion (`interactive`: balloons · hearts · glow · toss · stars) are handled
// by a click listener on the hero that never takes clicks meant for links, buttons or fields.
// Performance: DPR capped at 2, the loop pauses when the hero is off screen or the tab is
// hidden, everything is released on unmount. Reduced motion: nothing animates (one still frame
// of sparkles only).
// =====================================================

const rand = (a, b) => a + Math.random() * (b - a);
const pick = (list) => list[Math.floor(Math.random() * list.length)];
const CONFETTI = ['#F4B8C6', '#E58CA5', '#F2D08A', '#D9A955', '#FFF1DE', '#C9607E'];

function makeBalloon(w, h, colors, initial, text = null) {
  const left = Math.random() < 0.5;
  const small = w < 700;
  // Lettered balloons are a little fuller so their message stays legible.
  const r = text ? (small ? rand(17, 21) : rand(25, 31)) : (small ? rand(11, 17) : rand(16, 28));
  return {
    kind: 'balloon',
    // Both sides of the composition, never across the copy column: on wide heroes the "left" lane
    // is the open band between the copy and the flowers; on phones the canvas covers only the photo.
    x: small
      ? (left ? rand(0.03, 0.2) : rand(0.8, 0.97)) * w
      : (left ? rand(0.46, 0.54) : rand(0.82, 0.985)) * w,
    y: initial ? rand(0.2, 1.1) * h : h + r * 3 + rand(0, 60),
    r,
    vy: -rand(14, 30) * (r / 22),
    sway: rand(0.4, 1.1),
    phase: rand(0, Math.PI * 2),
    colors: pick(colors),
    text,
  };
}

function makePetal(w, h, colors, initial) {
  return {
    kind: 'petal',
    x: rand(0, w),
    y: initial ? rand(-0.1, 1) * h : -20,
    s: rand(5, 10),
    vy: rand(10, 22),
    vx: rand(-6, 10),
    rot: rand(0, Math.PI * 2),
    vr: rand(-1.2, 1.2),
    phase: rand(0, Math.PI * 2),
    color: pick(colors),
  };
}

function makeHeart(w, h, colors, initial) {
  const side = Math.random() < 0.5;
  return {
    kind: 'heart',
    x: side ? rand(0.02, 0.2) * w : rand(0.55, 0.98) * w,
    y: initial ? rand(0.3, 1) * h : h + 20,
    s: rand(6, 13),
    vy: -rand(10, 20),
    phase: rand(0, Math.PI * 2),
    life: 0,
    max: rand(7, 12),
    color: pick(colors),
  };
}

// New Baby: soft pastel stars that rise slowly, sway and twinkle. On wide heroes they stay on the
// photo side of the composition; on phones the canvas covers only the photo.
function makeStar(w, h, colors, initial) {
  const small = w < 700;
  return {
    kind: 'star',
    x: (small ? rand(0.04, 0.96) : rand(0.46, 0.98)) * w,
    y: initial ? rand(0.05, 1) * h : h + 20,
    s: small ? rand(4, 8) : rand(5, 11),
    vy: -rand(6, 14),
    rot: rand(0, Math.PI * 2),
    vr: rand(-0.35, 0.35),
    phase: rand(0, Math.PI * 2),
    color: pick(colors),
  };
}

function makeSpark(w, h, color) {
  return { kind: 'spark', x: rand(0, w), y: rand(0, h), s: rand(1.2, 3), phase: rand(0, Math.PI * 2), speed: rand(0.6, 1.6), color };
}

function makeGlow(w, h, initial, hues) {
  return {
    kind: 'glow',
    x: rand(0, w),
    y: initial ? rand(0, h) : h + 30,
    r: rand(6, 22),
    vy: -rand(5, 12),
    phase: rand(0, Math.PI * 2),
    hue: hues ? pick(hues) : Math.random() < 0.6 ? '255, 196, 206' : '255, 226, 180',
  };
}

// ---------------------------------------------------------------------------------------------
// Tap / click effects (recipe.interactive). Short-lived particles, removed when they fade.
//   balloons : pop a balloon → confetti, a burst ring, shards and sparkles; a new balloon rises later
//   hearts   : tap a floating heart → a small burst of tiny hearts and sparkles
//   glow     : tap a glowing light or heart → a quiet rose-gold shimmer (lower intensity)
//   toss     : tap the photo → a gentle toss of petals with gold sparkles (wedding, anniversary)
//   stars    : tap a floating star → a tiny twinkle of pastel stars (new baby)

/** Elements a tap must never be taken from (CTAs, links, form fields …). */
const INTERACTIVE = 'a, button, input, select, textarea, label, summary, [role="button"], [contenteditable="true"]';

function ring(x, y, r, color, max = 0.5) {
  return { kind: 'ring', x, y, r, grow: r * 1.8, color, life: 0, max };
}

function miniHearts(x, y, colors, n, speed = 1) {
  return Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2 + rand(-0.25, 0.25);
    const v = rand(40, 95) * speed;
    return { kind: 'mini', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 25, s: rand(3, 6), phase: rand(0, 6), life: 0, max: rand(1, 1.6), color: pick(colors) };
  });
}

function shards(b, n) {
  return Array.from({ length: n }, () => {
    const a = rand(0, Math.PI * 2);
    const v = rand(70, 140);
    return { kind: 'shard', x: b.x, y: b.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, rot: rand(0, 6), vr: rand(-10, 10), s: b.r * rand(0.18, 0.3), life: 0, max: rand(0.45, 0.7), color: b.colors[1] };
  });
}

function miniStars(x, y, colors, n) {
  return Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2 + rand(-0.3, 0.3);
    const v = rand(35, 80);
    return { kind: 'ministar', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 20, s: rand(2.5, 5), rot: rand(0, 6), vr: rand(-3, 3), life: 0, max: rand(1, 1.5), color: pick(colors) };
  });
}

function tossPetals(x, y, colors, n) {
  return Array.from({ length: n }, () => ({
    kind: 'toss', x, y, vx: rand(-70, 70), vy: rand(-150, -70), s: rand(4, 8), rot: rand(0, 6), vr: rand(-3, 3), phase: rand(0, 6), life: 0, max: rand(1.8, 2.6), color: pick(colors),
  }));
}

function drawBalloon(ctx, b) {
  const { x, y, r } = b;
  const [light, deep] = b.colors;
  // string
  ctx.strokeStyle = 'rgba(150, 120, 100, 0.45)';
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(x, y + r * 1.18);
  ctx.quadraticCurveTo(x + Math.sin(b.phase) * r * 0.5, y + r * 2.2, x - Math.sin(b.phase) * r * 0.3, y + r * 3.4);
  ctx.stroke();
  // knot
  ctx.fillStyle = deep;
  ctx.beginPath();
  ctx.moveTo(x, y + r * 1.08);
  ctx.lineTo(x - r * 0.14, y + r * 1.26);
  ctx.lineTo(x + r * 0.14, y + r * 1.26);
  ctx.closePath();
  ctx.fill();
  // body
  const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.45, r * 0.1, x, y, r * 1.2);
  g.addColorStop(0, '#FFFFFF');
  g.addColorStop(0.18, light);
  g.addColorStop(1, deep);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(x, y, r * 0.88, r * 1.1, 0, 0, Math.PI * 2);
  ctx.fill();
  // gloss
  ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.beginPath();
  ctx.ellipse(x - r * 0.36, y - r * 0.46, r * 0.16, r * 0.3, -0.5, 0, Math.PI * 2);
  ctx.fill();
  if (b.text) drawBalloonText(ctx, b);
}

// Balloon lettering (e.g. "Happy" / "Birthday"): the hero's script face, one word per line,
// each line shrunk to fit inside the balloon, inked in a deep shade of the balloon's own colour.
const BALLOON_FONT = "'Great Vibes', 'Alex Brush', cursive";
function shade(hex, amount) {
  const n = parseInt(hex.slice(1), 16);
  const c = (v) => Math.round(v * (1 - amount));
  return `rgb(${c((n >> 16) & 255)}, ${c((n >> 8) & 255)}, ${c(n & 255)})`;
}
function drawBalloonText(ctx, b) {
  const { x, y, r, text } = b;
  const lines = Array.isArray(text) ? text : [text];
  const maxWidth = r * 1.5;
  const lineHeight = r * 0.56;
  const top = y - ((lines.length - 1) * lineHeight) / 2 + r * 0.06;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = shade(b.colors[1], 0.58);
  ctx.shadowColor = 'rgba(255, 255, 255, 0.85)';
  ctx.shadowBlur = 2;
  lines.forEach((line, i) => {
    let size = r * 0.68;
    ctx.font = `${size}px ${BALLOON_FONT}`;
    const width = ctx.measureText(line).width;
    if (width > maxWidth) {
      size *= maxWidth / width;
      ctx.font = `${size}px ${BALLOON_FONT}`;
    }
    ctx.fillText(line, x, top + i * lineHeight);
  });
  ctx.restore();
}

function drawPetal(ctx, p) {
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.rot);
  ctx.scale(1, 0.55 + Math.abs(Math.sin(p.phase)) * 0.45); // gentle tumble
  ctx.fillStyle = p.color;
  ctx.globalAlpha *= 0.85;
  ctx.beginPath();
  ctx.moveTo(0, -p.s);
  ctx.bezierCurveTo(p.s * 0.9, -p.s * 0.6, p.s * 0.7, p.s * 0.8, 0, p.s);
  ctx.bezierCurveTo(-p.s * 0.7, p.s * 0.8, -p.s * 0.9, -p.s * 0.6, 0, -p.s);
  ctx.fill();
  ctx.restore();
}

function drawHeart(ctx, hrt) {
  const { x, y, s } = hrt;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.sin(hrt.phase) * 0.18);
  ctx.fillStyle = hrt.color;
  ctx.beginPath();
  ctx.moveTo(0, s * 0.35);
  ctx.bezierCurveTo(-s * 1.1, -s * 0.35, -s * 0.5, -s * 1.15, 0, -s * 0.45);
  ctx.bezierCurveTo(s * 0.5, -s * 1.15, s * 1.1, -s * 0.35, 0, s * 0.35);
  ctx.fill();
  ctx.restore();
}

/** A soft, rounded five-point star with a faint glow. */
function drawStar(ctx, st) {
  const { s } = st;
  ctx.save();
  ctx.translate(st.x, st.y);
  ctx.rotate(st.rot);
  ctx.fillStyle = st.color;
  ctx.strokeStyle = st.color;
  ctx.lineWidth = s * 0.35;
  ctx.lineJoin = 'round';
  ctx.shadowColor = 'rgba(255, 255, 255, 0.9)';
  ctx.shadowBlur = s * 1.4;
  ctx.beginPath();
  for (let i = 0; i < 10; i += 1) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const r = i % 2 ? s * 0.48 : s;
    if (i) ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    else ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawSpark(ctx, s, t) {
  const a = 0.25 + 0.75 * Math.max(0, Math.sin(t * s.speed + s.phase));
  ctx.globalAlpha = a;
  ctx.fillStyle = s.color;
  const r = s.s;
  ctx.beginPath();
  ctx.moveTo(s.x, s.y - r * 2.4);
  ctx.quadraticCurveTo(s.x, s.y, s.x + r * 2.4, s.y);
  ctx.quadraticCurveTo(s.x, s.y, s.x, s.y + r * 2.4);
  ctx.quadraticCurveTo(s.x, s.y, s.x - r * 2.4, s.y);
  ctx.quadraticCurveTo(s.x, s.y, s.x, s.y - r * 2.4);
  ctx.fill();
  ctx.globalAlpha = 1;
}

/** A soft radial glow behind a hovered decoration. */
function drawHalo(ctx, x, y, r, rgb) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(${rgb}, 0.45)`);
  g.addColorStop(1, `rgba(${rgb}, 0)`);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

/** Advances and draws the tap effects; returns the ones still alive. */
function drawEffects(ctx, list, dt) {
  const alive = [];
  for (const p of list) {
    p.life += dt;
    const t = p.life / p.max;
    if (t >= 1) continue;
    ctx.save();
    switch (p.kind) {
      case 'ring': {
        const ease = 1 - (1 - t) ** 3;
        ctx.globalAlpha = 1 - t;
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 1.6 * (1 - t) + 0.4;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r + p.grow * ease, 0, Math.PI * 2);
        ctx.stroke();
        break;
      }
      case 'mini': {
        p.vx *= 0.97;
        p.vy = p.vy * 0.97 - 18 * dt; // drifts upward as it slows
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.phase += dt * 3;
        ctx.globalAlpha = Math.min(1, (1 - t) * 1.8) * 0.9;
        drawHeart(ctx, p);
        break;
      }
      case 'shard': {
        p.vx *= 0.94;
        p.vy = p.vy * 0.94 + 160 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rot += p.vr * dt;
        ctx.globalAlpha = 1 - t;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.moveTo(0, -p.s);
        ctx.lineTo(p.s * 0.7, p.s * 0.6);
        ctx.lineTo(-p.s * 0.7, p.s * 0.6);
        ctx.closePath();
        ctx.fill();
        break;
      }
      case 'toss': {
        p.vx *= 0.985;
        p.vy = Math.min(p.vy + 120 * dt, 34); // thrown up, then floats down slowly
        p.phase += dt * 2;
        p.x += (p.vx + Math.sin(p.phase) * 18) * dt;
        p.y += p.vy * dt;
        p.rot += p.vr * dt;
        ctx.globalAlpha = Math.min(1, (1 - t) * 2.2);
        drawPetal(ctx, p);
        break;
      }
      case 'ministar': {
        p.vx *= 0.96;
        p.vy = p.vy * 0.96 - 10 * dt; // floats gently upward as it slows
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rot += p.vr * dt;
        ctx.globalAlpha = Math.min(1, (1 - t) * 1.8) * 0.95;
        drawStar(ctx, p);
        break;
      }
      default:
    }
    ctx.restore();
    alive.push(p);
  }
  return alive;
}

export function OccasionAnimationLayer({ recipe, className = '' }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !recipe) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let w = 0;
    let h = 0;
    let dpr = 1;
    let raf = 0;
    let running = false;
    let onScreen = true;
    let last = 0;
    let time = 0;
    let nextBurst = rand(2.5, 4.5);
    let items = [];
    let confetti = [];
    let fx = []; // tap / click effects
    let hovered = null; // the decoration under the mouse (soft glow)

    const sparkColor = recipe.sparkleColor ?? '#FFF4DC';
    const heartColors = recipe.heartColors ?? recipe.petalColors;

    const populate = () => {
      const small = w < 700;
      const scale = small ? 0.55 : 1;
      items = [];
      fx = [];
      hovered = null;
      for (let i = 0; i < Math.round((recipe.balloons ?? 0) * scale); i += 1) items.push(makeBalloon(w, h, recipe.balloonColors, true, recipe.balloonText));
      for (let i = 0; i < Math.round((recipe.petals ?? 0) * scale); i += 1) items.push(makePetal(w, h, recipe.petalColors, true));
      for (let i = 0; i < Math.round((recipe.hearts ?? 0) * scale); i += 1) items.push(makeHeart(w, h, heartColors, true));
      for (let i = 0; i < Math.round((recipe.stars ?? 0) * scale); i += 1) items.push(makeStar(w, h, recipe.starColors, true));
      for (let i = 0; i < Math.round((recipe.glow ?? 0) * scale); i += 1) items.push(makeGlow(w, h, true, recipe.glowHues));
      for (let i = 0; i < Math.round((recipe.sparkles ?? 0) * scale); i += 1) items.push(makeSpark(w, h, sparkColor));
    };

    const fadingSparks = (x, y, n, spread, color = sparkColor) => {
      for (let i = 0; i < n; i += 1) items.push({ ...makeSpark(w, h, color), x: x + rand(-spread, spread), y: y + rand(-spread, spread), fade: 1.6 });
    };

    /** Confetti from a point (same particles as the automatic celebration bursts). */
    const confettiAt = (x, y, n, extraColors = []) => {
      const colors = [...CONFETTI, ...extraColors];
      for (let i = 0; i < n; i += 1) {
        const a = rand(0, Math.PI * 2);
        const v = rand(50, 150);
        confetti.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 50, rot: rand(0, 6), vr: rand(-8, 8), w: rand(3, 5.5), h: rand(5, 9), color: pick(colors), life: 0, max: rand(1.8, 2.8) });
      }
    };

    /** Runs the effect for a tapped decoration (or the tap point, for `toss`). */
    function celebrate(target, x, y) {
      const small = w < 700;
      // How many tap effects have run (read by the automated browser checks; no visual effect).
      canvas.dataset.fx = String(Number(canvas.dataset.fx || 0) + 1);
      switch (recipe.interactive) {
        case 'balloons':
          target.popping = 0; // swells for a moment, then pops in frame()
          break;
        case 'hearts':
          fx.push(...miniHearts(target.x, target.y, heartColors, small ? 8 : 11), ring(target.x, target.y, target.s * 1.4, 'rgba(226, 71, 94, 0.55)'));
          fadingSparks(target.x, target.y, 5, 22);
          target.life = target.max; // the tapped heart is replaced by a new one rising from below
          break;
        case 'glow':
          fx.push(ring(target.x, target.y, Math.max(8, target.r ?? target.s), 'rgba(230, 185, 138, 0.5)', 0.9));
          fx.push(...miniHearts(target.x, target.y, ['#E6B98A', '#F2A9B8', '#F3D9D4'], small ? 3 : 4, 0.5));
          fadingSparks(target.x, target.y, 5, 26, '#F3CBA5');
          break;
        case 'toss':
          fx.push(...tossPetals(x, y, recipe.petalColors, small ? 9 : 14));
          fadingSparks(x, y, small ? 4 : 6, 30);
          break;
        case 'stars':
          fx.push(...miniStars(target.x, target.y, recipe.starColors, small ? 7 : 10), ring(target.x, target.y, target.s * 1.6, 'rgba(160, 196, 232, 0.6)', 0.7));
          fadingSparks(target.x, target.y, 4, 20);
          target.done = true; // the tapped star is replaced by a new one rising from below
          break;
        default:
      }
    }

    /** The decoration at a point, or null. Touch targets are at least ~44px across. */
    function hitTest(x, y) {
      let best = null;
      let bestD = Infinity;
      for (const it of items) {
        let d = Infinity;
        if (recipe.interactive === 'balloons' && it.kind === 'balloon' && it.popping == null) {
          const rx = Math.max(it.r * 0.88, 20);
          const ry = Math.max(it.r * 1.1, 22);
          const e = ((x - it.x) / rx) ** 2 + ((y - it.y) / ry) ** 2;
          if (e <= 1) d = e;
        } else if (recipe.interactive === 'hearts' && it.kind === 'heart') {
          const dd = Math.hypot(x - it.x, y - it.y);
          if (dd <= Math.max(it.s * 1.8, 22)) d = dd;
        } else if (recipe.interactive === 'stars' && it.kind === 'star' && !it.done) {
          const dd = Math.hypot(x - it.x, y - it.y);
          if (dd <= Math.max(it.s * 2, 22)) d = dd;
        } else if (recipe.interactive === 'glow' && (it.kind === 'glow' || it.kind === 'heart')) {
          const dd = Math.hypot(x - it.x, y - it.y);
          if (dd <= Math.max((it.r ?? it.s) * 1.2, 22)) d = dd;
        }
        if (d < bestD) {
          bestD = d;
          best = it;
        }
      }
      return best;
    }

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      w = Math.max(1, rect.width);
      h = Math.max(1, rect.height);
      dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      populate();
      if (reduce) drawStill();
    };

    function burst() {
      // a soft celebration burst high on the right side of the composition
      const cx = rand(w < 700 ? 0.6 : 0.58, 0.92) * w;
      const cy = rand(0.12, 0.34) * h;
      const n = w < 700 ? 22 : 38;
      for (let i = 0; i < n; i += 1) {
        const a = rand(0, Math.PI * 2);
        const v = rand(60, 170);
        confetti.push({ x: cx, y: cy, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, rot: rand(0, 6), vr: rand(-8, 8), w: rand(3, 6), h: rand(5, 10), color: pick(CONFETTI), life: 0, max: rand(2.4, 3.6) });
      }
      for (let i = 0; i < 10; i += 1) items.push({ ...makeSpark(w, h, sparkColor), x: cx + rand(-40, 40), y: cy + rand(-30, 30), fade: 1.6 });
    }

    function drawStill() {
      ctx.clearRect(0, 0, w, h);
      for (const it of items) if (it.kind === 'spark') drawSpark(ctx, it, 1);
    }

    const frame = (now) => {
      if (!running) return;
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now;
      time += dt;
      ctx.clearRect(0, 0, w, h);

      if (recipe.bursts || recipe.confetti) {
        nextBurst -= dt;
        if (nextBurst <= 0) {
          burst();
          nextBurst = rand(6.5, 10);
        }
      }

      const keep = [];
      for (const it of items) {
        switch (it.kind) {
          case 'balloon': {
            if (it.popping != null) {
              // A tapped balloon swells briefly, then bursts; a fresh one rises from below later.
              it.popping += dt;
              const t = Math.min(1, it.popping / 0.14);
              if (t >= 1) {
                const small = w < 700;
                confettiAt(it.x, it.y, small ? 16 : 26, it.colors);
                fx.push(ring(it.x, it.y, it.r * 1.1, 'rgba(255, 255, 255, 0.85)', 0.4), ring(it.x, it.y, it.r * 0.8, it.colors[1], 0.55), ...shards(it, 7));
                fadingSparks(it.x, it.y, small ? 5 : 8, it.r * 1.6, '#FFF4DC');
                if (hovered === it) hovered = null;
                keep.push(makeBalloon(w, h, recipe.balloonColors, false, recipe.balloonText));
                break;
              }
              ctx.save();
              ctx.translate(it.x, it.y);
              ctx.scale(1 + t * 0.2, 1 + t * 0.14);
              ctx.translate(-it.x, -it.y);
              ctx.globalAlpha = 0.92;
              drawBalloon(ctx, it);
              ctx.restore();
              keep.push(it);
              break;
            }
            it.y += it.vy * dt;
            it.phase += dt * it.sway;
            it.x += Math.sin(it.phase) * 6 * dt;
            if (hovered === it) drawHalo(ctx, it.x, it.y, it.r * 1.9, '255, 236, 214');
            ctx.globalAlpha = 0.92;
            drawBalloon(ctx, it);
            ctx.globalAlpha = 1;
            keep.push(it.y < -it.r * 4 ? makeBalloon(w, h, recipe.balloonColors, false, recipe.balloonText) : it);
            break;
          }
          case 'petal': {
            it.phase += dt * 1.4;
            it.y += it.vy * dt;
            it.x += (it.vx + Math.sin(it.phase) * 14) * dt;
            it.rot += it.vr * dt;
            ctx.globalAlpha = 0.8;
            drawPetal(ctx, it);
            ctx.globalAlpha = 1;
            keep.push(it.y > h + 20 || it.x > w + 30 ? makePetal(w, h, recipe.petalColors, false) : it);
            break;
          }
          case 'heart': {
            it.life += dt;
            it.phase += dt * 1.6;
            it.y += it.vy * dt;
            it.x += Math.sin(it.phase) * 8 * dt;
            const t = it.life / it.max;
            if (hovered === it) drawHalo(ctx, it.x, it.y, it.s * 3.2, recipe.interactive === 'glow' ? '230, 185, 138' : '242, 139, 160');
            ctx.globalAlpha = Math.max(0, Math.min(1, t * 5, (1 - t) * 2)) * (hovered === it ? 0.95 : 0.7);
            drawHeart(ctx, it);
            ctx.globalAlpha = 1;
            if (t >= 1 && hovered === it) hovered = null;
            keep.push(t >= 1 ? makeHeart(w, h, heartColors, false) : it);
            break;
          }
          case 'star': {
            it.phase += dt * 1.2;
            it.y += it.vy * dt;
            it.x += Math.sin(it.phase) * 7 * dt;
            it.rot += it.vr * dt;
            if (hovered === it) drawHalo(ctx, it.x, it.y, it.s * 3.4, '196, 220, 244');
            ctx.globalAlpha = (0.55 + 0.35 * Math.sin(it.phase * 1.7)) * (hovered === it ? 1 : 0.85);
            drawStar(ctx, it);
            ctx.globalAlpha = 1;
            const gone = it.done || it.y < -20;
            if (gone && hovered === it) hovered = null;
            keep.push(gone ? makeStar(w, h, recipe.starColors, false) : it);
            break;
          }
          case 'glow': {
            it.phase += dt;
            it.y += it.vy * dt;
            it.x += Math.sin(it.phase) * 4 * dt;
            const g = ctx.createRadialGradient(it.x, it.y, 0, it.x, it.y, it.r);
            const a = 0.18 + 0.14 * Math.sin(it.phase * 1.3) + (hovered === it ? 0.25 : 0);
            g.addColorStop(0, `rgba(${it.hue}, ${a + 0.1})`);
            g.addColorStop(1, `rgba(${it.hue}, 0)`);
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(it.x, it.y, it.r, 0, Math.PI * 2);
            ctx.fill();
            if (it.y < -30 && hovered === it) hovered = null;
            keep.push(it.y < -30 ? makeGlow(w, h, false, recipe.glowHues) : it);
            break;
          }
          case 'spark': {
            if (it.fade != null) {
              it.fade -= dt;
              if (it.fade <= 0) break;
              ctx.globalAlpha = it.fade / 1.6;
            }
            drawSpark(ctx, it, time);
            keep.push(it);
            break;
          }
          default:
            keep.push(it);
        }
      }
      items = keep;

      if (confetti.length) {
        const alive = [];
        for (const c of confetti) {
          c.life += dt;
          c.vx *= 0.985;
          c.vy = c.vy * 0.985 + 90 * dt;
          c.x += c.vx * dt;
          c.y += c.vy * dt;
          c.rot += c.vr * dt;
          const t = c.life / c.max;
          if (t >= 1) continue;
          ctx.save();
          ctx.globalAlpha = Math.min(1, (1 - t) * 1.6) * 0.9;
          ctx.translate(c.x, c.y);
          ctx.rotate(c.rot);
          ctx.scale(1, Math.cos(c.rot * 1.7));
          ctx.fillStyle = c.color;
          ctx.fillRect(-c.w / 2, -c.h / 2, c.w, c.h);
          ctx.restore();
          alive.push(c);
        }
        confetti = alive;
      }

      if (fx.length) fx = drawEffects(ctx, fx, dt);

      raf = requestAnimationFrame(frame);
    };

    const start = () => {
      if (reduce || running || !onScreen || document.hidden) return;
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
    const io = typeof IntersectionObserver !== 'undefined'
      ? new IntersectionObserver(([e]) => {
          onScreen = e.isIntersecting;
          if (onScreen) start();
          else stop();
        })
      : null;
    io?.observe(canvas);
    const onVisibility = () => (document.hidden ? stop() : start());
    document.addEventListener('visibilitychange', onVisibility);
    start();

    // Taps / clicks on the decorations. The canvas itself never takes pointer events: the hero
    // section listens, and ignores anything that starts on a link, button or form field, so CTAs,
    // navigation and scrolling behave exactly as before. `click` (not pointerdown) means a swipe
    // to scroll never triggers an effect. Off when reduced motion is preferred.
    const host = recipe.interactive && !reduce ? canvas.parentElement : null;
    const pointAt = (e) => {
      const r = canvas.getBoundingClientRect();
      const x = e.clientX - r.left;
      const y = e.clientY - r.top;
      return x >= 0 && y >= 0 && x <= r.width && y <= r.height ? { x, y } : null;
    };
    const isOwnTarget = (e) => !(e.target instanceof Element && e.target.closest(INTERACTIVE));
    const onClick = (e) => {
      if (!running || !isOwnTarget(e)) return;
      const p = pointAt(e);
      if (!p) return;
      if (recipe.interactive === 'toss') {
        // Only on the open photo area, not on the heading and copy.
        if (e.target instanceof Element && e.target.closest('.ocx-hero-copy')) return;
        celebrate(null, p.x, p.y);
        return;
      }
      const target = hitTest(p.x, p.y);
      if (target) celebrate(target, p.x, p.y);
    };
    let moveQueued = false;
    let lastMove = null;
    const onMove = (e) => {
      if (e.pointerType !== 'mouse' || recipe.interactive === 'toss') return;
      lastMove = e;
      if (moveQueued) return;
      moveQueued = true;
      requestAnimationFrame(() => {
        moveQueued = false;
        const p = running && lastMove && isOwnTarget(lastMove) ? pointAt(lastMove) : null;
        hovered = p ? hitTest(p.x, p.y) : null;
        host.classList.toggle('ocx-anim-hit', Boolean(hovered));
      });
    };
    const onLeave = () => {
      hovered = null;
      host.classList.remove('ocx-anim-hit');
    };
    host?.addEventListener('click', onClick);
    host?.addEventListener('pointermove', onMove, { passive: true });
    host?.addEventListener('pointerleave', onLeave);

    return () => {
      stop();
      ro?.disconnect();
      io?.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      host?.removeEventListener('click', onClick);
      host?.removeEventListener('pointermove', onMove);
      host?.removeEventListener('pointerleave', onLeave);
      host?.classList.remove('ocx-anim-hit');
      items = [];
      confetti = [];
      fx = [];
    };
  }, [recipe]);

  if (!recipe) return null;
  return <canvas ref={canvasRef} className={`ocx-anim ${className}`} aria-hidden="true" />;
}

export default OccasionAnimationLayer;
