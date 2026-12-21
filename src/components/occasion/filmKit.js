// Shared drawing kit for the canvas film (proposalScene.js).

export const TAU = Math.PI * 2;
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, k) => a + (b - a) * k;
export const ease = (k) => k * k * k * (k * (k * 6 - 15) + 10);
export const span = (t, a, b) => ease(clamp((t - a) / (b - a)));
export const mix = (a, b, k) => ({ x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k) });

/** Eased keyframes: key(t, [time, value], …); values are numbers or [x, y]. */
export function key(t, ...ks) {
  if (t <= ks[0][0]) return ks[0][1];
  for (let i = 1; i < ks.length; i += 1) {
    if (t <= ks[i][0]) {
      const k = span(t, ks[i - 1][0], ks[i][0]);
      const [a, b] = [ks[i - 1][1], ks[i][1]];
      return Array.isArray(a) ? a.map((v, n) => lerp(v, b[n], k)) : lerp(a, b, k);
    }
  }
  return ks[ks.length - 1][1];
}

export function seeded(seed) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export const makeCanvas = (w, h) => {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return c;
};

/* ---------------------------------------------------------------------------- flowers, light */

export const REDS = ['#5f0b1e', '#a3142f', '#cf2f48', '#ee7283'];
export const PINKS = ['#b05a70', '#dc8c9d', '#f2b7c0', '#fde2e0'];
export const CREAMS = ['#c59a7c', '#ecc9a8', '#f8e3cb', '#fff6e8'];

export function rose(g, x, y, r, c, turn = 0) {
  g.save();
  g.translate(x, y);
  g.rotate(turn);
  g.scale(r, r);
  g.fillStyle = c[0];
  for (let i = 0; i < 6; i += 1) {
    g.beginPath();
    g.ellipse(Math.cos((i * TAU) / 6) * 0.42, Math.sin((i * TAU) / 6) * 0.42, 0.62, 0.54, (i * TAU) / 6, 0, TAU);
    g.fill();
  }
  for (let ring = 0; ring < 3; ring += 1) {
    const n = 5 - ring;
    const d = 0.5 - ring * 0.17;
    const s = 0.5 - ring * 0.12;
    for (let i = 0; i < n; i += 1) {
      const a = (i / n) * TAU + ring * 0.7;
      g.fillStyle = c[ring === 1 ? 1 : 2];
      g.beginPath();
      g.ellipse(Math.cos(a) * d, Math.sin(a) * d, s, s * 0.8, a + Math.PI / 2, 0, TAU);
      g.fill();
      g.strokeStyle = i % 2 ? c[3] : c[0];
      g.globalAlpha = 0.5;
      g.lineWidth = 0.06;
      g.stroke();
      g.globalAlpha = 1;
    }
  }
  g.strokeStyle = c[0];
  g.lineWidth = 0.09;
  g.beginPath();
  g.arc(0.03, 0, 0.2, 0.3, 4.6);
  g.stroke();
  g.beginPath();
  g.arc(0, 0.02, 0.09, 0, 4);
  g.stroke();
  g.restore();
}

export function leaf(g, x, y, len, a, color) {
  g.save();
  g.translate(x, y);
  g.rotate(a);
  g.fillStyle = color;
  g.beginPath();
  g.moveTo(0, 0);
  g.quadraticCurveTo(len * 0.45, -len * 0.34, len, 0);
  g.quadraticCurveTo(len * 0.45, len * 0.34, 0, 0);
  g.fill();
  g.restore();
}

export function glowSprite(rgb) {
  const c = makeCanvas(64, 64);
  const g = c.getContext('2d');
  const f = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  f.addColorStop(0, `rgba(${rgb}, 1)`);
  f.addColorStop(0.12, `rgba(${rgb}, 0.75)`);
  f.addColorStop(0.35, `rgba(${rgb}, 0.2)`);
  f.addColorStop(1, `rgba(${rgb}, 0)`);
  g.fillStyle = f;
  g.fillRect(0, 0, 64, 64);
  return c;
}

export function blink(t) {
  const p = t % 3.7;
  return p < 0.18 ? Math.sin((p / 0.18) * Math.PI) : 0;
}

/** Out-of-focus tree line: painted small and scaled up, which blurs it on every browser. */
export function treeLine(seed, colors, base, tall) {
  const c = makeCanvas(420, 110);
  const g = c.getContext('2d');
  const rnd = seeded(seed);
  for (let i = 0; i < 420; i += 1) {
    const x = rnd() * 420;
    const swell = 0.6 + 0.4 * Math.sin((x / 420) * TAU * 3 + seed);
    const r = 2.5 + rnd() * 6;
    g.globalAlpha = 0.55;
    g.fillStyle = colors[Math.floor(rnd() * colors.length)];
    const y = base - rnd() * tall * swell;
    for (const wrap of [-420, 0, 420]) {
      g.beginPath();
      g.ellipse(x + wrap, y, r, r * 0.9, 0, 0, TAU);
      g.fill();
    }
  }
  g.globalAlpha = 1;
  g.fillStyle = colors[0];
  g.fillRect(0, base, 420, 110);
  return c;
}

/**
 * Figures are painted on a layer of their own, which then gets a cast shadow, a soft shaded side
 * and a golden edge where the low sun catches it.
 */
export function createFigureLayers() {
  const buffer = makeCanvas(1, 1);
  const rim = makeCanvas(1, 1);
  const soft = makeCanvas(1, 1);
  const b = buffer.getContext('2d');
  const r = rim.getContext('2d');
  const v = soft.getContext('2d');

  const tint = (color) => {
    r.setTransform(1, 0, 0, 1, 0, 0);
    r.globalCompositeOperation = 'copy';
    r.drawImage(buffer, 0, 0);
    r.globalCompositeOperation = 'source-in';
    r.fillStyle = color;
    r.fillRect(0, 0, rim.width, rim.height);
  };

  return {
    resize(W, H) {
      for (const c of [buffer, rim]) {
        c.width = W;
        c.height = H;
      }
      soft.width = Math.max(1, Math.round(W / 9));
      soft.height = Math.max(1, Math.round(H / 9));
    },
    /** layer(paint, side, shadow): `side` 1 is lit from the right, -1 from the left. */
    begin(ctx, { W, H, s, left, top, shade = 0.42, glow = 0.62 }) {
      return (paint, side, shadow = true) => {
        b.setTransform(1, 0, 0, 1, 0, 0);
        b.clearRect(0, 0, W, H);
        b.setTransform(s, 0, 0, s, -left * s, -top * s);
        paint(b);
        if (shadow) {
          v.globalCompositeOperation = 'copy';
          v.drawImage(buffer, 0, 0, soft.width, soft.height);
          v.globalCompositeOperation = 'destination-out';
          v.drawImage(buffer, (side * 15 * s * soft.width) / W, (-9 * s * soft.height) / H, soft.width, soft.height);
          v.globalCompositeOperation = 'source-in';
          v.fillStyle = '#2a0c18';
          v.fillRect(0, 0, soft.width, soft.height);
          b.setTransform(1, 0, 0, 1, 0, 0);
          b.globalCompositeOperation = 'source-atop';
          b.globalAlpha = shade;
          b.drawImage(soft, 0, 0, W, H);
          b.globalAlpha = 1;
          b.globalCompositeOperation = 'source-over';
          const gy = -top * s;
          tint('#3a1420');
          ctx.save();
          ctx.globalAlpha = 0.2;
          ctx.transform(1, 0, side * 0.32, -0.3, side * -0.32 * gy, gy * 1.3);
          ctx.drawImage(rim, 0, 0);
          ctx.restore();
        }
        ctx.drawImage(buffer, 0, 0);
        tint('#ffd596');
        r.globalCompositeOperation = 'destination-out';
        r.drawImage(buffer, -side * 2.6 * s, 2.2 * s);
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = glow;
        ctx.drawImage(rim, 0, 0);
        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = 'source-over';
      };
    },
  };
}
