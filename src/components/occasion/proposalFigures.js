// Figures for the proposal film (proposalScene.js): a jointed man and woman seen in profile, lit
// from behind. World units: ground is y = 0, up is negative, the man is about 470 units tall.
// Feet and hands are given as targets; knees and elbows are solved, so feet stay planted.

const TAU = Math.PI * 2;
const lerp = (a, b, k) => a + (b - a) * k;

/** Knee / elbow position between two ends (two-bone inverse kinematics). */
function joint(a, b, l1, l2, bend) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const d = Math.min(Math.max(Math.hypot(dx, dy), 1), l1 + l2 - 0.5);
  const along = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
  const off = Math.sqrt(Math.max(0, l1 * l1 - along * along)) * bend;
  const m = Math.hypot(dx, dy) || 1;
  const ux = dx / m;
  const uy = dy / m;
  return { mid: { x: a.x + ux * along + uy * off, y: a.y + uy * along - ux * off }, end: { x: a.x + ux * d, y: a.y + uy * d } };
}

/** Smooth closed (or open) curve through points. */
export function smooth(g, pts, closed = true) {
  const n = pts.length;
  const at = (i) => (closed ? pts[(i + n) % n] : pts[Math.min(n - 1, Math.max(0, i))]);
  g.beginPath();
  g.moveTo(pts[0][0], pts[0][1]);
  for (let i = 0; i < (closed ? n : n - 1); i += 1) {
    const [p0, p1, p2, p3] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    g.bezierCurveTo(p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6, p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6, p2[0], p2[1]);
  }
  if (closed) g.closePath();
}

/** One tapered limb segment with round ends. */
function segment(g, a, b, ra, rb) {
  const t = Math.atan2(b.y - a.y, b.x - a.x);
  g.beginPath();
  g.arc(a.x, a.y, ra, t + Math.PI / 2, t - Math.PI / 2);
  g.arc(b.x, b.y, rb, t - Math.PI / 2, t + Math.PI / 2);
  g.closePath();
  g.fill();
}

/** Limb shaded as a round form: shadow edge, body colour, lit edge. `c` = [shadow, base, light]. */
function limb(g, a, m, b, r, c) {
  const across = (p, q, w) => {
    const d = Math.hypot(q.x - p.x, q.y - p.y) || 1;
    let nx = -(q.y - p.y) / d;
    let ny = (q.x - p.x) / d;
    // the light comes from ahead and above
    if (nx * 0.8 - ny * 0.6 < 0) {
      nx = -nx;
      ny = -ny;
    }
    const f = g.createLinearGradient(p.x - nx * w, p.y - ny * w, p.x + nx * w, p.y + ny * w);
    f.addColorStop(0, c[0]);
    f.addColorStop(0.5, c[1]);
    f.addColorStop(0.86, c[2]);
    f.addColorStop(1, c[1]);
    return f;
  };
  g.fillStyle = across(a, m, r[0]);
  segment(g, a, m, r[0], r[1]);
  g.fillStyle = across(m, b, r[1]);
  segment(g, m, b, r[1], r[2]);
}

/** Soft cloth fold: a wide faint stroke under a narrow one. */
function fold(g, pts, rgb, w = 5) {
  g.lineCap = 'round';
  for (const [k, o] of [[1, 0.13], [0.45, 0.18]]) {
    g.strokeStyle = `rgba(${rgb}, ${o})`;
    g.lineWidth = w * k;
    smooth(g, pts, false);
    g.stroke();
  }
}

function hand(g, from, at, color, s = 1) {
  g.save();
  g.translate(at.x, at.y);
  g.rotate(Math.atan2(at.y - from.y, at.x - from.x));
  g.scale(s, s);
  g.fillStyle = color;
  smooth(g, [[-5, -5], [6, -6], [15, -4], [20, 0], [15, 4], [6, 6], [-5, 5]]);
  g.fill();
  smooth(g, [[2, -4], [9, -9], [13, -8], [9, -3]]);
  g.fill();
  g.restore();
}

/** Head in profile facing +x. `k` = 1 full profile … 0 seen from behind. */
function head(g, o) {
  const { r, tilt = 0, smile = 0, open = 0, lids = 0, brow = 0, k = 1, skin, shade, lip } = o;
  g.save();
  g.translate(o.x, o.y);
  g.rotate(tilt);
  g.scale(r, r);
  const j = open * 0.1;
  const sq = 0.35 + 0.65 * k;
  const P = [
    [0.2, -1], [0.56, -0.8], [0.73, -0.45], [0.74, -0.24], [0.69, -0.1], [0.82, 0.08], [0.95, 0.22], [0.9, 0.31], [0.76, 0.34],
    [0.83, 0.44], [0.75, 0.5], [0.8, 0.6 + j], [0.7, 0.7 + j], [0.74, 0.84 + j], [0.64, 0.98 + j], [0.42, 1 + j * 0.8],
    [0.08, 0.76 + j * 0.3], [-0.2, 0.5], [-0.72, 0.32], [-0.93, -0.2], [-0.72, -0.76], [-0.25, -1.02],
  ].map(([x, y]) => [x > 0 ? x * sq : x, y]);
  const fill = g.createLinearGradient(-0.5, 0, 1, 0.1);
  fill.addColorStop(0, shade);
  fill.addColorStop(1, skin);
  g.fillStyle = fill;
  smooth(g, P);
  g.fill();
  if (k > 0.6) {
    g.lineCap = 'round';
    // soft modelling: eye socket, under the cheekbone, jaw, light on brow, nose and cheek
    const soft = (x, y, rx, ry, rgb, o) => {
      g.save();
      g.translate(x, y);
      g.scale(rx, ry);
      const f = g.createRadialGradient(0, 0, 0, 0, 0, 1);
      f.addColorStop(0, `rgba(${rgb}, ${o})`);
      f.addColorStop(1, `rgba(${rgb}, 0)`);
      g.fillStyle = f;
      g.beginPath();
      g.arc(0, 0, 1, 0, TAU);
      g.fill();
      g.restore();
    };
    g.save();
    smooth(g, P);
    g.clip();
    soft(0.56, -0.13, 0.24, 0.17, '92, 40, 28', 0.34);
    soft(0.3, 0.52, 0.34, 0.26, '92, 40, 28', 0.3);
    soft(0.3, 0.96, 0.55, 0.2, '70, 26, 20', 0.42);
    soft(0.62, 0.36, 0.1, 0.08, '92, 40, 28', 0.3);
    soft(0.6, -0.56, 0.24, 0.26, '255, 222, 186', 0.42);
    soft(0.86, 0.13, 0.1, 0.2, '255, 226, 194', 0.5);
    soft(0.5, 0.15, 0.22, 0.13, '255, 214, 180', 0.38);
    soft(0.68, 0.86, 0.13, 0.12, '255, 214, 180', 0.3);
    g.restore();
    // cheek warmth, ear
    const blush = g.createRadialGradient(0.42, 0.3, 0, 0.42, 0.3, 0.34);
    blush.addColorStop(0, `rgba(214, 84, 84, ${0.2 + smile * 0.22})`);
    blush.addColorStop(1, 'rgba(214, 84, 84, 0)');
    g.fillStyle = blush;
    g.beginPath();
    g.arc(0.38, 0.3, 0.32, 0, TAU);
    g.fill();
    if (o.ear) {
      g.fillStyle = skin;
      g.beginPath();
      g.ellipse(-0.14, 0.05, 0.12, 0.2, 0.2, 0, TAU);
      g.fill();
      g.strokeStyle = shade;
      g.lineWidth = 0.04;
      g.beginPath();
      g.arc(-0.13, 0.03, 0.08, 2, 5.6);
      g.stroke();
    }
    // brow
    g.strokeStyle = o.browColor;
    g.lineWidth = o.browWidth ?? 0.07;
    g.beginPath();
    g.moveTo(0.36, -0.29 - brow * 0.1);
    g.quadraticCurveTo(0.54, -0.41 - brow * 0.13, 0.7, -0.3 - brow * 0.07);
    g.stroke();
    // eye: open almond, or a happy closed curve
    const e = 1 - lids;
    if (e > 0.25) {
      g.fillStyle = '#f7e9df';
      g.beginPath();
      g.moveTo(0.42, -0.08);
      g.quadraticCurveTo(0.55, -0.08 - 0.13 * e, 0.65, -0.1);
      g.quadraticCurveTo(0.57, -0.02, 0.42, -0.08);
      g.fill();
      g.fillStyle = '#2a1510';
      g.beginPath();
      g.ellipse(0.59, -0.1, 0.04, 0.062 * e, 0, 0, TAU);
      g.fill();
    }
    g.strokeStyle = '#2a1310';
    g.lineWidth = o.lash ?? 0.04;
    g.beginPath();
    g.moveTo(0.4, -0.07);
    g.quadraticCurveTo(0.55, -0.07 - 0.14 * e + lids * 0.09, 0.68, -0.1);
    if (o.lash) g.lineTo(0.75, -0.13 + lids * 0.09);
    g.stroke();
    // mouth
    const cx = 0.52 - smile * 0.08;
    const cy = 0.52 - smile * 0.13;
    if (open > 0.05) {
      g.fillStyle = '#571a22';
      g.beginPath();
      g.moveTo(0.77, 0.49);
      g.quadraticCurveTo(0.64, 0.51, cx, cy);
      g.quadraticCurveTo(0.6, 0.6 + j, 0.77, 0.56 + j);
      g.fill();
      g.strokeStyle = '#fff3ea';
      g.lineWidth = 0.045;
      g.beginPath();
      g.moveTo(0.75, 0.51);
      g.quadraticCurveTo(0.65, 0.53, cx + 0.06, cy + 0.04);
      g.stroke();
    }
    g.strokeStyle = lip;
    g.lineWidth = o.lipWidth ?? 0.045;
    g.beginPath();
    g.moveTo(0.79, 0.49);
    g.quadraticCurveTo(0.64, 0.53, cx, cy);
    g.stroke();
    if (open > 0.05) {
      g.beginPath();
      g.moveTo(0.78, 0.58 + j);
      g.quadraticCurveTo(0.62, 0.62 + j, cx, cy);
      g.stroke();
    }
    if (o.stubble) {
      g.fillStyle = 'rgba(45, 22, 18, 0.26)';
      smooth(g, [[0.7, 0.68 + j], [0.72, 0.86 + j], [0.62, 0.97 + j], [0.4, 0.98 + j], [0.06, 0.74], [-0.08, 0.35], [0.06, 0.4], [0.3, 0.68]]);
      g.fill();
    }
  }
  o.hair(g, k);
  g.restore();
}

/* -------------------------------------------------------------------------------------- man */

const SUIT = ['#1d0f18', '#38212f', '#5d3a48'];
const SUIT_FAR = ['#150a11', '#22131c', '#33202b'];
const LEG = ['#170c13', '#2b1a25', '#4a303b'];
const LEG_FAR = ['#10080c', '#1b0f17', '#2b1a23'];
const WEAR = { suit: SUIT, suitFar: SUIT_FAR, leg: LEG, legFar: LEG_FAR, jacket: ['#24131d', '#3b2231', '#54303f'], flower: '#b3203a' };
const M_SKIN = '#c4855f';
const M_SHADE = '#7d4632';

function manHair(g) {
  g.fillStyle = '#24120f';
  smooth(g, [[0.6, -0.72], [0.72, -0.92], [0.52, -1.16], [0.1, -1.26], [-0.45, -1.18], [-0.88, -0.82], [-1.02, -0.3], [-0.9, 0.18], [-0.66, 0.42], [-0.44, 0.3], [-0.34, -0.08], [-0.12, -0.2], [-0.04, -0.02], [0.03, -0.3], [0.12, -0.58], [0.36, -0.76]]);
  g.fill();
  // fine strands swept back from the forehead
  g.lineWidth = 0.022;
  for (let i = 0; i < 26; i += 1) {
    const u = i / 25;
    g.strokeStyle = i % 3 ? `rgba(168, 104, 70, ${0.34 - u * 0.2})` : 'rgba(12, 5, 4, 0.5)';
    g.beginPath();
    g.moveTo(0.6 - u * 0.55, -0.82 - Math.sin(u * 3) * 0.1);
    g.bezierCurveTo(0.35 - u * 0.5, -1.16 + u * 0.32, -0.3 - u * 0.35, -1.14 + u * 0.42, -0.62 - u * 0.28, -0.78 + u * 0.86);
    g.stroke();
  }
}

function shoe(g, foot, color) {
  g.save();
  g.translate(foot.x, foot.y);
  g.rotate(foot.pitch);
  g.fillStyle = color;
  smooth(g, [[-14, 12], [-15, 0], [-9, -9], [6, -8], [20, 0], [36, 5], [40, 11], [34, 14], [0, 14]]);
  g.fill();
  g.restore();
}

/**
 * s: { x, hip, lean, tilt, feet: [near, far], hands: [near, far], …expression }, facing +x.
 * `drawBouquet(g)` is called between the far arm and the near arm.
 */
export function drawMan(g, s, drawBouquet) {
  const hip = { x: s.x, y: -s.hip };
  const up = (d, f = 0) => ({ x: hip.x + Math.sin(s.lean) * d + Math.cos(s.lean) * f, y: hip.y - Math.cos(s.lean) * d + Math.sin(s.lean) * f });
  const pt = (d, f) => {
    const p = up(d, f);
    return [p.x, p.y];
  };
  const leg = (f, far) => {
    const h = { x: hip.x + (far ? 3 : -2), y: hip.y };
    const k = joint(h, f, 113, 111, 1);
    limb(g, h, k.mid, k.end, [29, 18.5, 12.5], far ? WEAR.legFar : WEAR.leg);
    if (!far) {
      // creases behind the knee and where the trouser breaks on the shoe
      fold(g, [[k.mid.x - 14, k.mid.y - 9], [k.mid.x - 2, k.mid.y - 3], [k.mid.x + 9, k.mid.y - 7]], '10, 4, 8');
      fold(g, [[k.mid.x - 13, k.mid.y + 8], [k.mid.x, k.mid.y + 6], [k.mid.x + 8, k.mid.y + 1]], '10, 4, 8');
      fold(g, [[k.end.x - 9, k.end.y - 17], [k.end.x + 1, k.end.y - 13], [k.end.x + 10, k.end.y - 18]], '10, 4, 8', 4);
    }
    shoe(g, { ...f, x: k.end.x, y: k.end.y }, far ? '#120a0d' : '#1d1012');
  };
  const arm = (h, far) => {
    const tw = s.twist ?? 0;
    const a = far ? up(134, 9 - tw) : up(134, -5 + tw);
    const e = joint(a, h, 80, 76, -1);
    limb(g, a, e.mid, e.end, [18, 13.5, 10], far ? WEAR.suitFar : WEAR.suit);
    // shirt cuff, then the hand
    const dx = e.end.x - e.mid.x;
    const dy = e.end.y - e.mid.y;
    const m = Math.hypot(dx, dy) || 1;
    g.fillStyle = far ? '#c9a498' : '#f0d9cd';
    segment(g, e.end, { x: e.end.x + (dx / m) * 3, y: e.end.y + (dy / m) * 3 }, 8.4, 8);
    hand(g, e.mid, { x: e.end.x + (dx / m) * 8, y: e.end.y + (dy / m) * 8 }, far ? M_SHADE : M_SKIN);
    if (!far) {
      const ex = (a.x - e.mid.x) / 80;
      const ey = (a.y - e.mid.y) / 80;
      for (const o of [6, 15, 25]) {
        const c = [e.mid.x + ex * o, e.mid.y + ey * o];
        fold(g, [[c[0] - ey * 11, c[1] + ex * 11], [c[0] + ex * 3, c[1] + ey * 3], [c[0] + ey * 7, c[1] - ex * 7]], '12, 4, 9', 4.5);
      }
    }
  };

  arm(s.hands[1], true);
  leg(s.feet[1], true);
  leg(s.feet[0], false);

  // neck
  const nb = up(146, 3);
  const base = up(196, 10);
  const hd = { x: base.x + s.headX, y: base.y + s.headY };
  g.fillStyle = M_SHADE;
  segment(g, nb, { x: lerp(nb.x, hd.x, 0.7) - 3, y: lerp(nb.y, hd.y, 0.7) }, 15, 13);
  // jacket
  const jacket = g.createLinearGradient(...pt(70, -34), ...pt(70, 36));
  jacket.addColorStop(0, WEAR.jacket[0]);
  jacket.addColorStop(0.55, WEAR.jacket[1]);
  jacket.addColorStop(1, WEAR.jacket[2]);
  g.fillStyle = jacket;
  smooth(g, [pt(156, -10), pt(150, -25), pt(120, -33), pt(70, -28), pt(30, -28), pt(-6, -33), pt(-34, -33), pt(-38, 4), pt(-30, 30), pt(10, 31), pt(60, 29), pt(108, 35), pt(138, 28), pt(154, 12)]);
  g.fill();
  for (const [a, b, c] of [[[104, -20], [82, -10], [52, 6]], [[66, 22], [44, 10], [30, -8]], [[20, -20], [0, -14], [-24, -16]], [[14, 18], [-6, 14], [-24, 18]]]) fold(g, [pt(...a), pt(...b), pt(...c)], '12, 4, 9', 8);
  // shirt front, lapel and a rose
  g.fillStyle = '#f4dfd3';
  smooth(g, [pt(162, 5), pt(158, 17), pt(136, 28), pt(98, 34), pt(118, 24), pt(142, 12)]);
  g.fill();
  g.strokeStyle = 'rgba(18, 8, 14, 0.55)';
  g.lineWidth = 2;
  smooth(g, [pt(158, 0), pt(134, 15), pt(100, 29), pt(60, 26), pt(10, 25)], false);
  g.stroke();
  g.fillStyle = WEAR.flower;
  g.beginPath();
  g.arc(...pt(116, 15), 5, 0, TAU);
  g.fill();

  head(g, { ...s, x: hd.x, y: hd.y, r: 29.5, skin: M_SKIN, shade: M_SHADE, lip: '#7c3630', browColor: '#24120f', browWidth: 0.08, ear: true, stubble: true, hair: manHair });
  drawBouquet?.(g);
  arm(s.hands[0], false);
}

/* ------------------------------------------------------------------------------------ woman */

const W_SKIN = '#dfa283';
const W_SHADE = '#a2624c';
const W_FAR = '#b87860';
const W_ARM = ['#b26f56', '#dc9e7f', '#f6c6a8'];
const W_ARM_FAR = ['#945945', '#b0705a', '#c98a70'];

function womanArm(g, a, h, far) {
  const e = joint(a, h, 72, 69, -1);
  const color = far ? W_FAR : W_SKIN;
  limb(g, a, e.mid, e.end, [10.5, 8.3, 5.4], far ? W_ARM_FAR : W_ARM);
  const m = Math.hypot(e.end.x - e.mid.x, e.end.y - e.mid.y) || 1;
  hand(g, e.mid, { x: e.end.x + ((e.end.x - e.mid.x) / m) * 5, y: e.end.y + ((e.end.y - e.mid.y) / m) * 5 }, color, 0.82);
}

const womanFrame = (s) => {
  const side = Math.sign(s.turn || 1);
  return {
    side,
    up: (d, f = 0) => ({ x: Math.sin(s.lean) * d + Math.cos(s.lean) * f, y: -s.hip - Math.cos(s.lean) * d + Math.sin(s.lean) * f }),
    local: (p) => ({ x: (p.x - s.x) * side, y: p.y }),
  };
};

/** Drawn on its own so the arm can pass over the man's shoulder in the embrace. */
export function drawWomanNearArm(g, s) {
  const { up, local, side } = womanFrame(s);
  g.save();
  g.translate(s.x, 0);
  g.scale(side, 1);
  womanArm(g, up(122, -4), local(s.hands[0]), false);
  g.restore();
}

/** s.turn: 1 faces +x … 0 back to the viewer … -1 faces -x. s.sway moves dress and hair. */
export function drawWoman(g, s) {
  const { up, local, side } = womanFrame(s);
  const k = Math.abs(s.turn);
  const wide = 1 + (1 - k) * 0.18;
  const pt = (d, f) => {
    const p = up(d, f * wide);
    return [p.x, p.y];
  };
  g.save();
  g.translate(s.x, 0);
  g.scale(side, 1);

  womanArm(g, up(122, 7), local(s.hands[1]), true);

  // shoes
  g.fillStyle = '#7c2a40';
  for (const f of [-8, 10]) {
    smooth(g, [[f - 10, -14], [f + 2, -15], [f + 22, -4], [f + 24, 0], [f + 8, 0], [f - 2, -7], [f - 9, 0], [f - 11, 0]]);
    g.fill();
  }

  // gown: fitted bodice, flowing skirt whose hem trails with the movement
  const w = s.sway;
  const hem = (f, y = -9) => [f * wide + w * 22, y + Math.sin(f * 0.09 + w * 3) * 2.5];
  const gown = g.createLinearGradient(-60, 0, 66, 0);
  gown.addColorStop(0, '#8c3650');
  gown.addColorStop(0.45, '#c9667f');
  gown.addColorStop(0.75, '#e59aa6');
  gown.addColorStop(1, '#d07c8e');
  g.fillStyle = gown;
  smooth(g, [
    pt(128, -9), pt(108, -20), pt(74, -17), pt(48, -18), pt(18, -29), [-33 * wide + w * 3, -s.hip + 34], [-44 * wide + w * 10, -s.hip + 105],
    hem(-66), hem(-34, -5), hem(0, -7), hem(32, -5), hem(58),
    [40 * wide + w * 10, -s.hip + 105], [30 * wide + w * 3, -s.hip + 34], pt(18, 24), pt(48, 16), pt(78, 22), pt(100, 27), pt(116, 18), pt(126, 9),
  ]);
  g.fill();
  g.lineCap = 'round';
  // chiffon: soft overlapping folds of uneven width and length instead of even pleats
  for (let i = 0; i < 15; i += 1) {
    const u = (i + 0.5) / 15;
    const f = -52 + u * 100 + Math.sin(i * 2.7) * 4;
    const start = 30 - (i % 4) * 16;
    const ripple = Math.sin(i * 1.9 + w * 4) * 5;
    const wide2 = 4 + (i % 3) * 3.5;
    for (const [k, o] of [[1, 0.1], [0.5, 0.12]]) {
      g.strokeStyle = i % 2 ? `rgba(255, 226, 214, ${o * 1.5})` : `rgba(92, 18, 46, ${o * 1.5})`;
      g.lineWidth = wide2 * k;
      g.beginPath();
      g.moveTo(f * 0.36, -s.hip - start);
      g.bezierCurveTo(f * 0.52, -s.hip + 50, f * 0.86 + ripple + w * 8, -s.hip + 118, hem(f)[0] + ripple * 0.6, -13);
      g.stroke();
    }
  }
  fold(g, [pt(104, 20), pt(92, 8), pt(80, -8)], '92, 18, 46', 6);
  fold(g, [pt(76, 18), pt(68, 4), pt(58, -10)], '92, 18, 46', 6);
  // champagne sash
  g.strokeStyle = '#e8c28c';
  g.lineWidth = 6;
  g.beginPath();
  g.moveTo(...pt(48, -17));
  g.quadraticCurveTo(...pt(43, 0), ...pt(48, 15));
  g.stroke();

  // neck and shoulders
  const nb = up(126, 1);
  const base = up(180, 9);
  const hd = { x: base.x + s.headX * side, y: base.y + s.headY };
  g.fillStyle = W_SKIN;
  smooth(g, [pt(136, -8), pt(126, -14), pt(112, -10), pt(110, 10), pt(122, 13), pt(136, 8)]);
  g.fill();
  g.fillStyle = W_SHADE;
  segment(g, nb, { x: lerp(nb.x, hd.x, 0.7) - 2, y: lerp(nb.y, hd.y, 0.7) }, 9.5, 9.5);

  const hair = (c, kk) => {
    const b = 1 - kk;
    const q = -w * 0.35; // hair trails a little behind the body
    const fill = c.createLinearGradient(-1.4, 0, 0.4, 0);
    fill.addColorStop(0, '#6b3420');
    fill.addColorStop(0.5, '#3c1a13');
    fill.addColorStop(1, '#55281a');
    c.fillStyle = fill;
    const f = (x) => lerp(x, 1.02, b); // front edge closes over the face as she turns away
    smooth(c, [
      [f(0.54), -0.8], [f(0.36) * 0.9, -1.14], [-0.1, -1.24], [-0.66, -1.08], [-1.05, -0.6], [-1.16, 0.05], [-1.2 + q * 0.3, 0.8], [-1.42 + q * 0.6, 1.5],
      [-1.3 + q, 2.3], [-1.42 + q, 3], [-1.02 + q, 3.42], [-0.6 + q * 0.8, 3.1], [-0.42 + q * 0.5, 2.3], [f(-0.42) * 0.9 + q * 0.3, 1.5], [f(-0.24), 0.8], [f(-0.3), 0.3], [f(-0.06), -0.1], [f(0.18), -0.46],
    ]);
    c.fill();
    // fine strands falling in loose waves
    c.lineWidth = 0.026;
    for (let i = 0; i < 34; i += 1) {
      const u = i / 33;
      const x = -1.12 + u * 0.78;
      const wave = Math.sin(i * 1.3) * 0.07;
      c.strokeStyle = i % 3 === 0 ? 'rgba(24, 8, 5, 0.45)' : `rgba(222, 150, 98, ${0.16 + 0.24 * Math.abs(Math.sin(i * 0.9))})`;
      c.beginPath();
      c.moveTo(0.06 - u * 0.1, -1.2 + u * 0.3);
      c.bezierCurveTo(x - 0.05, -1.05 + u * 0.3, x - 0.08, 0.2, x - 0.05 + wave, 0.9);
      c.bezierCurveTo(x + 0.14 + wave, 1.6, x - 0.32 + q, 2.1, x - 0.1 + wave + q, 2.85 + Math.sin(i * 2.1) * 0.25);
      c.stroke();
    }
    // small rose tucked behind the ear
    if (kk > 0.5) {
      c.fillStyle = '#f3c0c6';
      c.beginPath();
      c.arc(-0.36, -0.12, 0.19, 0, TAU);
      c.fill();
      c.strokeStyle = '#c9647c';
      c.lineWidth = 0.04;
      c.beginPath();
      c.arc(-0.36, -0.12, 0.1, 0.4, 5);
      c.stroke();
    }
  };
  head(g, { ...s, k, x: hd.x, y: hd.y, r: 27, skin: W_SKIN, shade: W_SHADE, lip: '#b3304a', lipWidth: 0.07, browColor: '#4a2418', browWidth: 0.055, lash: 0.065, hair });
  g.restore();
}
