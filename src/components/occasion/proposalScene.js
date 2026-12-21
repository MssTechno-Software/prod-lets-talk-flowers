import { CREAMS, PINKS, REDS, TAU, blink, clamp, createFigureLayers, ease, glowSprite, key, leaf, lerp, makeCanvas, mix, rose, seeded, span, treeLine } from './filmKit.js';
import { drawMan, drawWoman, drawWomanNearArm, smooth } from './proposalFigures.js';

// =====================================================
// THE PROPOSAL — a short film drawn on canvas for the Romance page (FilmStory.jsx).
//
//  0 – 8 s   he walks through the rose garden towards her; she has her back to him
//  8 – 13 s  she turns, gasps, smiles and leans in to the roses he holds out
// 13 – 20 s  he kneels and offers the bouquet; she nods and takes it
// 20 – 32 s  he rises, they embrace, the garden lights glow and petals fall
//
// Every frame is a pure function of time, so the film can be paused, resumed or drawn at one
// moment (the still for reduced motion). Scenery is painted once per size and then only moved.
// =====================================================

export const DURATION = 32;
export const STILL_AT = 27;
export const FINALE_AT = 24.6;

const BQ = 2.4; // bouquet sprite pixels per unit
function bouquetSprite() {
  const c = makeCanvas(150 * BQ, 190 * BQ);
  const g = c.getContext('2d');
  const rnd = seeded(77);
  g.scale(BQ, BQ);
  g.translate(75, 140); // the grip
  g.strokeStyle = '#4b5a34';
  g.lineWidth = 3;
  for (let i = -3; i <= 3; i += 1) {
    g.beginPath();
    g.moveTo(i * 3, -10);
    g.lineTo(i * 5, 38);
    g.stroke();
  }
  for (let i = 0; i < 16; i += 1) leaf(g, 0, -34, 60 + rnd() * 22, -Math.PI / 2 + (i - 7.5) * 0.17, i % 2 ? '#48592f' : '#64753f');
  const paper = g.createLinearGradient(-50, 0, 50, 0);
  paper.addColorStop(0, '#d9a08f');
  paper.addColorStop(0.5, '#fbe3d6');
  paper.addColorStop(1, '#e9b7a6');
  g.fillStyle = paper;
  smooth(g, [[-9, 14], [-12, 0], [-54, -66], [-30, -80], [0, -70], [30, -80], [54, -66], [12, 0], [9, 14]]);
  g.fill();
  const spots = [[0, -112], [-22, -106], [22, -106], [-40, -92], [40, -92], [-11, -95], [12, -95], [-28, -82], [28, -82], [0, -80], [-46, -74], [46, -74], [-14, -68], [15, -67]];
  spots.forEach(([x, y], i) => rose(g, x, y, 14.5 + rnd() * 2, i % 6 === 4 ? PINKS : REDS, rnd() * 6));
  g.fillStyle = '#fff4ea';
  for (let i = 0; i < 26; i += 1) {
    g.beginPath();
    g.arc((rnd() - 0.5) * 104, -64 - rnd() * 58, 1.7, 0, TAU);
    g.fill();
  }
  // front fold of the wrap and a ribbon
  g.fillStyle = 'rgba(253, 234, 224, 0.96)';
  smooth(g, [[-8, 12], [-10, 0], [-42, -52], [-14, -46], [4, -34], [36, -56], [10, 0], [8, 12]]);
  g.fill();
  g.strokeStyle = '#8f1f3a';
  g.lineWidth = 7;
  g.beginPath();
  g.moveTo(-11, 1);
  g.lineTo(11, 1);
  g.stroke();
  g.lineWidth = 3.4;
  g.beginPath();
  g.moveTo(2, 2);
  g.quadraticCurveTo(16, 20, 8, 44);
  g.moveTo(-1, 2);
  g.quadraticCurveTo(-14, 18, -12, 40);
  g.stroke();
  return c;
}

/* ----------------------------------------------------------------------------------- scenery */

const GARDEN = { x0: -2450, x1: 1500, top: -760, bottom: 330 };
const ARCH = { x: -70, half: 285, top: -640 };

function paintGarden(res) {
  const { x0, x1, top, bottom } = GARDEN;
  const c = makeCanvas((x1 - x0) * res, (bottom - top) * res);
  const g = c.getContext('2d');
  const rnd = seeded(4711);
  g.scale(res, res);
  g.translate(-x0, -top);

  // lawn and a pale stone path running past the couple
  const lawn = g.createLinearGradient(0, -70, 0, bottom);
  lawn.addColorStop(0, 'rgba(178, 148, 88, 0)');
  lawn.addColorStop(0.08, '#b0965c');
  lawn.addColorStop(0.3, '#83743f');
  lawn.addColorStop(1, '#3f3a22');
  g.fillStyle = lawn;
  g.fillRect(x0, -70, x1 - x0, bottom + 70);
  const path = g.createLinearGradient(0, -30, 0, 90);
  path.addColorStop(0, '#f7d9b2');
  path.addColorStop(0.4, '#dcae8a');
  path.addColorStop(1, '#a8775f');
  g.fillStyle = path;
  g.beginPath();
  g.moveTo(x0, -26);
  for (let x = x0; x <= x1; x += 90) g.lineTo(x, -28 + Math.sin(x * 0.006) * 4);
  for (let x = x1; x >= x0; x -= 90) g.lineTo(x, 88 + Math.sin(x * 0.008) * 9);
  g.fill();
  g.strokeStyle = 'rgba(120, 72, 58, 0.24)';
  g.lineWidth = 2;
  for (let i = 0; i < 150; i += 1) {
    const y = -18 + rnd() * 96;
    const x = x0 + rnd() * (x1 - x0);
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(x + 24, y - 3 + rnd() * 6, x + 40 + rnd() * 50, y + (rnd() - 0.5) * 5);
    g.stroke();
  }
  for (let i = 0; i < 1500; i += 1) {
    const near = i % 3 === 0;
    const x = x0 + rnd() * (x1 - x0);
    const y = near ? 92 + rnd() * 220 : -30 - rnd() * 34;
    g.strokeStyle = ['#a79a55', '#6d6a35', '#d3b46c'][i % 3];
    g.lineWidth = near ? 2.6 : 1.4;
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(x + 2, y - 10, x + (rnd() - 0.5) * 14, y - (near ? 22 : 11));
    g.stroke();
  }

  const GREENS = ['#39431f', '#4d5829', '#6b7034', '#93883f'];
  const bush = (x, y, w, h, colors) => {
    for (let i = 0; i < w * h * 0.018; i += 1) {
      const a = rnd() * Math.PI;
      const d = Math.sqrt(rnd());
      leaf(g, x + Math.cos(a) * d * w, y - Math.sin(a) * d * h, 16 + rnd() * 14, rnd() * TAU, GREENS[Math.min(3, Math.floor(rnd() * 2.4 + Math.sin(a) * d * 1.6))]);
    }
    for (let i = 0; i < w * 0.26; i += 1) {
      const a = rnd() * Math.PI;
      const d = Math.sqrt(rnd()) * 0.95;
      rose(g, x + Math.cos(a) * d * w, y - Math.sin(a) * d * h, 8 + rnd() * 7, colors[Math.floor(rnd() * colors.length)], rnd() * 6);
    }
  };
  for (let x = x0 + 40; x < x1; x += 165 + rnd() * 70) {
    if (Math.abs(x - ARCH.x) < ARCH.half - 60) continue;
    bush(x, -34, 105 + rnd() * 40, 95 + rnd() * 75, [[PINKS, CREAMS], [REDS, PINKS], [CREAMS, PINKS]][Math.floor(rnd() * 3)]);
  }

  // rose arch over the place where they meet
  const archPoint = (u) => {
    // u 0 … 1 from the left foot, over the top, to the right foot
    const straight = 0.3;
    const spring = ARCH.top + ARCH.half;
    if (u < straight) return [ARCH.x - ARCH.half, lerp(-30, spring, u / straight)];
    if (u > 1 - straight) return [ARCH.x + ARCH.half, lerp(spring, -30, (u - 1 + straight) / straight)];
    const a = Math.PI - ((u - straight) / (1 - 2 * straight)) * Math.PI;
    return [ARCH.x + Math.cos(a) * ARCH.half, spring - Math.sin(a) * ARCH.half];
  };
  for (let i = 0; i < 900; i += 1) {
    const [x, y] = archPoint(rnd());
    leaf(g, x + (rnd() - 0.5) * 60, y + (rnd() - 0.5) * 60, 18 + rnd() * 18, rnd() * TAU, GREENS[Math.floor(rnd() * 4)]);
  }
  for (let i = 0; i < 210; i += 1) {
    const [x, y] = archPoint(i / 210);
    rose(g, x + (rnd() - 0.5) * 54, y + (rnd() - 0.5) * 54, 9 + rnd() * 11, [PINKS, CREAMS, PINKS, REDS][Math.floor(rnd() * 4)], rnd() * 6);
  }
  bush(ARCH.x - ARCH.half, -24, 95, 115, [PINKS, REDS, CREAMS]);
  bush(ARCH.x + ARCH.half, -24, 95, 115, [PINKS, REDS, CREAMS]);

  // petals already on the path
  for (let i = 0; i < 170; i += 1) {
    g.fillStyle = ['#c2364f', '#e89aa8', '#f8d8d2'][i % 3];
    g.beginPath();
    g.ellipse(ARCH.x + (rnd() - 0.5) * 1500, -14 + rnd() * 92, 5.5, 2.4, rnd() * 3, 0, TAU);
    g.fill();
  }
  // golden haze where the light comes through
  const haze = g.createLinearGradient(0, -260, 0, 0);
  haze.addColorStop(0, 'rgba(255, 214, 160, 0)');
  haze.addColorStop(1, 'rgba(255, 206, 150, 0.3)');
  g.globalCompositeOperation = 'source-atop';
  g.fillStyle = haze;
  g.fillRect(x0, -260, x1 - x0, 260);

  const lights = [];
  for (let i = 0; i <= 46; i += 1) {
    const [x, y] = archPoint(i / 46);
    lights.push([x + (rnd() - 0.5) * 34, y + (rnd() - 0.5) * 34, 15 + rnd() * 9, rnd() * 6]);
  }
  // strings of lights along the path
  for (let sx = -2400; sx < 1500; sx += 380) {
    if (sx > ARCH.x - ARCH.half - 80 && sx < ARCH.x + ARCH.half) continue;
    for (let i = 0; i < 13; i += 1) {
      const u = i / 12;
      lights.push([sx + u * 380, -500 + Math.sin(u * Math.PI) * 82, 13 + rnd() * 7, rnd() * 6]);
    }
  }
  return { canvas: c, lights };
}

/** Soft, very near blooms and leaves that slide past the lens. */
function paintForeground() {
  const c = makeCanvas(300, 80);
  const g = c.getContext('2d');
  const rnd = seeded(915);
  for (let i = 0; i < 120; i += 1) leaf(g, rnd() * 300, 80 - rnd() * 26, 12 + rnd() * 14, -rnd() * Math.PI, ['#2c2a16', '#43401f', '#5a4a26'][i % 3]);
  for (let i = 0; i < 26; i += 1) {
    g.fillStyle = ['#8f2440', '#d77f90', '#f0b9b4', '#b43a52'][i % 4];
    g.beginPath();
    g.arc(8 + rnd() * 284, 58 + rnd() * 20, 3.5 + rnd() * 4.5, 0, TAU);
    g.fill();
  }
  return c;
}

/* ------------------------------------------------------------------------------ choreography */

const STEP = 124;
const STOP = -222; // where he stops; she stands at x = 0
const ARRIVE = 8;
const START = STOP - STEP * 11;

/** Steady pace, easing to a halt over the last moments. */
function walkX(t) {
  const slow = 1.6;
  const v = (STOP - START) / (ARRIVE - slow / 2);
  if (t < ARRIVE - slow) return START + v * t;
  const u = clamp((t - (ARRIVE - slow)) / slow);
  return START + v * (ARRIVE - slow) + v * slow * (u - (u * u) / 2);
}

/** Foot for a body position: planted for 60 % of the cycle, then swung to the next foothold. */
function walkFoot(x, parity) {
  const c = (x - START) / STEP / 2 + parity / 2 + 0.3;
  const n = Math.floor(c);
  const f = c - n;
  const plant = START + (2 * (n - 0.3) - parity) * STEP + 0.6 * STEP;
  const stance = 0.6;
  if (f < stance) {
    const heelOff = clamp((f - 0.36) / 0.24);
    const strike = clamp(1 - f / 0.08);
    return { x: plant + heelOff * heelOff * 14, y: -14 - heelOff * heelOff * 24, pitch: heelOff * heelOff * 0.62 - strike * 0.26 };
  }
  const s = (f - stance) / (1 - stance);
  const e = s * s * (3 - 2 * s);
  return { x: plant + 14 * (1 - s) + e * 2 * STEP, y: -14 - 24 * (1 - s) ** 2 - Math.sin(s * Math.PI) * 9, pitch: lerp(0.62, -0.26, ease(clamp(s * 1.1))) };
}

const blendFoot = (a, b, k, lift = 0) => ({ x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k) - Math.sin(k * Math.PI) * lift, pitch: lerp(a.pitch, b.pitch, k) });

function pose(t) {
  const breath = Math.sin(t * 1.9);
  const wx = walkX(t);
  const walking = 1 - span(t, ARRIVE - 0.9, ARRIVE + 0.2);
  const phase = ((wx - START) / STEP) * Math.PI; // one step = half a cycle
  const kneel = span(t, 13.2, 15.1) * (1 - span(t, 20.2, 22));
  const hug = span(t, 21.7, 23.3);

  /* ---- him ---- */
  const mx = lerp(wx + kneel * 6, -43, hug);
  const gait = Math.cos(phase * 2) * 4 * walking; // highest as one leg passes the other
  const hip = lerp(lerp(232, 230, walking) + gait, 124, kneel) + breath * 0.7;
  const stand = [{ x: STOP - 10, y: -14, pitch: 0 }, { x: STOP + 12, y: -14, pitch: 0 }];
  const settle = span(t, ARRIVE - 0.35, ARRIVE + 0.35);
  let near = blendFoot(walkFoot(wx, 0), stand[0], settle, 8);
  let far = blendFoot(walkFoot(wx, 1), stand[1], settle, 5);
  // near leg goes back and down, far leg steps forward
  const back = span(t, 13, 14.3) * (1 - span(t, 20.9, 22));
  const fwd = span(t, 13.1, 13.9) * (1 - span(t, 21, 21.9));
  near = blendFoot(near, { x: STOP - 116, y: -30, pitch: 1.12 }, back, 10);
  far = blendFoot(far, { x: STOP + 108, y: -14, pitch: 0 }, fwd, 14);
  near = blendFoot(near, { x: -58, y: -14, pitch: 0 }, span(t, 21.8, 22.7), 12);
  far = blendFoot(far, { x: -36, y: -14, pitch: 0 }, span(t, 22.3, 23.2), 12);

  const lean = 0.03 + 0.008 * Math.cos(phase * 2) * walking + key(t, [8, 0], [9.2, 0.07], [12.4, 0.05], [14, 0.13], [15.2, 0.04], [18, 0.08], [20.2, 0.02], [21, 0.24], [22, 0.05]);
  const shoulder = { x: mx + Math.sin(lean) * 134, y: -hip - Math.cos(lean) * 134 };
  const rel = (v) => ({ x: shoulder.x + v[0], y: shoulder.y + v[1] });
  const g0 = rel(key(t, [7, [62, 74]], [8.2, [72, 72]], [9.4, [122, 66]], [12.6, [118, 68]], [13.8, [70, 66]], [14.9, [80, 52]], [16, [132, 12]], [19.6, [136, 6]]));
  const manGrip = { x: g0.x, y: g0.y + breath * 0.8 + Math.sin(phase * 2) * 2.5 * walking };
  const release = span(t, 19.4, 20.5);
  const swing = Math.sin(phase + 0.5);
  const idle = rel([14 + swing * 40 * walking + Math.max(0, swing) * 10, 150 - Math.max(0, swing) * 22 * walking]);
  const both = span(t, 8, 9.2);
  const own = rel(key(t, [20.4, [52, 118]], [21.6, [40, 120]], [23.2, [48, 92]]));
  const own2 = rel(key(t, [20.4, [60, 116]], [21.4, [70, 96]], [23, [50, 48]]));
  const gripFar = { x: manGrip.x - 3, y: manGrip.y + 14 };
  const man = {
    x: mx,
    twist: -Math.sin(phase + 0.5) * 5 * walking, // shoulders turn against the hips
    hip,
    lean,
    feet: [near, far],
    hands: [mix(manGrip, own, release), mix(mix(idle, gripFar, both), own2, release)],
    headX: key(t, [22, 0], [23.4, 3]),
    headY: key(t, [22, 0], [23.4, 6]),
    tilt: key(t, [7, 0.02], [9, 0.1], [12.6, 0.1], [14, 0.16], [15.2, -0.3], [20, -0.3], [21.6, 0.05], [23.4, 0.34]) + Math.sin(phase * 2) * 0.012,
    smile: key(t, [0, 0.45], [8.6, 0.6], [9.8, 1], [13.4, 0.55], [16, 0.7], [17.6, 0.9], [18.4, 1]),
    open: key(t, [9, 0], [9.6, 0.35], [10.6, 0.2], [13, 0], [15.8, 0], [16.1, 0.5], [16.4, 0.2], [16.7, 0.6], [17, 0.15], [17.3, 0.45], [17.8, 0.1], [18.4, 0.55], [21, 0.4], [23, 0.06]),
    lids: Math.max(key(t, [22.4, 0], [23.4, 1]), blink(t + 1.3)),
    brow: key(t, [8, 0.1], [9.4, 0.5], [13, 0.2], [16, 0.8], [18.2, 0.6], [22, 0.2]),
  };

  /* ---- her ---- */
  const turn = key(t, [7.7, 1], [8.9, -1]);
  const herX = lerp(key(t, [8.9, 0], [9.5, 12], [10.8, 2]), 31, span(t, 21.5, 23));
  const wLean = key(t, [7.6, 0.01], [8.9, -0.03], [9.4, -0.1], [10.4, -0.03], [11.4, 0.13], [12.4, 0.04], [14.4, 0.05], [15.8, -0.05], [16.8, 0.05], [18.6, 0.17], [19.8, 0.1], [21, 0.02], [23, 0.05]);
  const wHip = 216 + breath * 0.6 + key(t, [22, 0], [23.4, 7]);
  const d = turn < 0 ? -1 : 1;
  const ws = { x: herX + Math.sin(wLean) * 122 * d, y: -wHip - Math.cos(wLean) * 122 };
  const manAngle = key(t, [7.5, 0.3], [9.4, 0.2], [12.8, 0.2], [14, 0.2], [16, 0.12]) + Math.sin(phase * 2) * 0.03 * walking;
  // after the handover the bouquet belongs to her: held to the heart, then behind his shoulder
  const taken = span(t, 19.4, 20.4);
  const held = key(t, [20.4, [-42, 86]], [21.8, [-44, 74]], [23.2, [-124, -4]]);
  const grip = mix(manGrip, { x: ws.x + held[0], y: ws.y + held[1] }, taken);
  const angle = lerp(manAngle, key(t, [20.6, -0.12], [21.8, -0.2], [23.2, -0.62]), taken);
  const bloom = { x: grip.x + Math.sin(angle) * 74, y: grip.y - Math.cos(angle) * 74 };
  const at = (v) => ({ x: ws.x + v[0] * d * (0.5 + 0.5 * Math.abs(turn)), y: ws.y + v[1] });
  // hands: at rest → to her mouth → touching the roses → to her heart → mouth again → taking the bouquet
  const nearRest = at(key(t, [7.8, [22, 118]], [8.8, [26, 60]], [9.3, [27, -28]], [10.5, [26, -22]], [12.6, [24, 34]], [14.6, [22, 30]], [15.5, [27, -28]], [17.2, [25, -22]], [18.4, [28, 30]]));
  const farRest = at(key(t, [7.8, [28, 114]], [9, [30, 44]], [9.5, [31, -22]], [10.3, [28, 26]], [12.6, [28, 42]], [15.3, [26, 40]], [15.8, [31, -20]], [17, [28, 34]], [18.4, [30, 40]]));
  const reach = span(t, 18.4, 19.4);
  let herNear = mix(nearRest, { x: bloom.x + 24, y: bloom.y + 10 }, span(t, 10.7, 11.5) * (1 - span(t, 12, 12.8)));
  herNear = mix(herNear, { x: grip.x + 5, y: grip.y - 5 }, reach);
  let herFar = mix(farRest, { x: grip.x + 4, y: grip.y + 13 }, reach);
  herFar = mix(herFar, { x: -66, y: -hip - 82 }, span(t, 22, 23.2));
  const nod = t > 17.2 && t < 18.5 ? Math.sin(((t - 17.2) / 1.3) * Math.PI * 4) * 0.11 : 0;
  const woman = {
    x: herX,
    hip: wHip,
    lean: wLean,
    turn,
    sway: Math.sin(t * 1.15) * 0.2 + Math.sin(t * 0.7 + 2) * 0.12 + key(t, [7.8, 0], [8.4, 0.75], [9.3, -0.35], [10.2, 0], [21.6, 0], [22.3, 0.6], [23.6, 0]),
    hands: [herNear, herFar],
    headX: key(t, [22, 0], [23.4, -1]),
    headY: 0,
    tilt: key(t, [0, 0.12], [3, -0.04], [6, 0.1], [7.7, -0.02], [9.3, -0.08], [10.4, 0.04], [11.4, 0.32], [12.4, 0.12], [14.8, 0.34], [18.4, 0.38], [20, 0.24], [20.8, 0.1], [22, -0.05], [23.4, -0.2]) + nod,
    smile: key(t, [0, 0.35], [8.6, 0.2], [9.2, 0], [10.2, 0.9], [11.4, 1], [14.6, 0.6], [15.4, 0.3], [16.6, 1]),
    open: key(t, [8.7, 0], [9.15, 1], [9.9, 0.7], [10.8, 0.4], [11.6, 0.15], [14.8, 0.1], [15.4, 0.95], [16.6, 0.6], [18.6, 0.7], [20.8, 0.5], [23, 0.12]),
    lids: Math.max(key(t, [0, 0.4], [7.6, 0.25], [8.8, 0], [10.8, 0], [11.5, 0.9], [12.2, 0.2], [15, 0], [17, 0.1], [22.4, 0.1], [23.4, 1]), blink(t)),
    brow: key(t, [8.6, 0.1], [9.2, 1], [10.8, 0.5], [14.6, 0.3], [15.4, 1], [18, 0.6], [22, 0.3]),
  };
  return { man, woman, grip, angle, taken };
}

/** Camera: centre and visible height; always wide enough for the action on narrow screens. */
function camera(t, aspect) {
  const x = lerp(walkX(t) + 150, -98, span(t, 4.6, 8)) + key(t, [14, 0], [15.6, 4], [20.5, 4], [23, 92], [32, 88]) + Math.sin(t * 0.4) * 4;
  const y = key(t, [0, -262], [6, -278], [10, -326], [12.6, -322], [15, -232], [18.4, -262], [20.4, -262], [23.4, -330], [26, -330], [31, -312]) + Math.sin(t * 0.53) * 3;
  const h = key(t, [0, 740], [5, 690], [8, 610], [10.2, 372], [12.6, 392], [15, 560], [18.2, 440], [20.4, 500], [23.6, 400], [25.4, 420], [32, 640]);
  const min = key(t, [0, 330], [7, 470], [10.2, 350], [12.6, 350], [15, 430], [20.4, 420], [23.4, 270], [32, 380]);
  const view = Math.max(h, min / aspect);
  return { x, y: y + (view - h) * 0.12, h: view };
}

/* ------------------------------------------------------------------------------------ render */

export function createScene(canvas) {
  const ctx = canvas.getContext('2d');
  const figures = createFigureLayers();
  const warm = glowSprite('255, 214, 150');
  const rosy = glowSprite('255, 178, 170');
  const bouquet = bouquetSprite();
  const farTrees = treeLine(31, ['#dba277', '#e8b487', '#d3926f', '#f0c598'], 84, 66);
  const midTrees = treeLine(58, ['#8d6a42', '#a47d4b', '#775a3c', '#bd9458'], 92, 72);
  const front = paintForeground();
  let garden = null;
  let W = 1;
  let H = 1;

  const rnd = seeded(2027);
  const petals = Array.from({ length: 46 }, () => ({ x: rnd(), y: rnd(), z: 0.45 + rnd() * 1.1, sp: 0.6 + rnd() * 0.7, ph: rnd() * TAU, c: ['#c2324c', '#e58a9b', '#f7cfcb', '#a81f3b'][Math.floor(rnd() * 4)] }));
  const bokeh = Array.from({ length: 30 }, () => ({ x: rnd(), y: rnd() * 0.62, s: 0.05 + rnd() * 0.11, ph: rnd() * TAU, rosy: rnd() < 0.4 }));

  function resize(width, height, dpr) {
    W = Math.max(1, Math.round(width * dpr));
    H = Math.max(1, Math.round(height * dpr));
    canvas.width = W;
    canvas.height = H;
    figures.resize(W, H);
    const res = clamp((H / 560) * 1.05, 0.7, 1.5);
    if (!garden || Math.abs(garden.res - res) > 0.12) garden = { ...paintGarden(res), res };
  }

  function draw(t) {
    const cam = camera(t, W / H);
    const s = H / cam.h;
    const left = cam.x - W / s / 2;
    const top = cam.y - cam.h / 2;
    const p = pose(t);
    const finale = span(t, 22, 25);
    const sun = { x: (-90 - left) * s * 0.35 + W * 0.36, y: (-330 - top) * s * 0.35 + H * 0.2 };
    const size = Math.max(W, H);

    /* sky and sun */
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#e9a7a0');
    sky.addColorStop(0.35, '#f6c8a4');
    sky.addColorStop(0.7, '#fde3b8');
    sky.addColorStop(1, '#e8b98a');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'lighter';
    const sr = size * (0.75 + 0.05 * Math.sin(t * 0.8) + finale * 0.12);
    ctx.globalAlpha = 0.7;
    ctx.drawImage(warm, sun.x - sr, sun.y - sr, sr * 2, sr * 2);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';

    /* distant trees, then nearer ones: parallax and soft focus */
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    const band = (img, depth, base, tall) => {
      const zs = lerp(H / 640, s, depth);
      const bw = tall * (img.width / img.height) * zs;
      const y = (-40 - top) * s - tall * zs * base;
      let x = -((left * depth * zs) % bw);
      if (x > 0) x -= bw;
      for (; x < W; x += bw) ctx.drawImage(img, x, y, bw + 1, tall * zs);
    };
    band(farTrees, 0.18, 0.8, 520);
    ctx.globalAlpha = 0.85;
    band(midTrees, 0.42, 0.86, 430);

    ctx.globalCompositeOperation = 'lighter';
    for (const o of bokeh) {
      const x = ((((o.x * 1.6 - (left * 0.3 * s) / W) % 1.4) + 1.4) % 1.4) - 0.2;
      ctx.globalAlpha = (0.14 + 0.12 * Math.sin(t * 0.9 + o.ph)) * (1 + finale * 0.8);
      ctx.beginPath();
      ctx.fillStyle = o.rosy ? '#e8908a' : '#f3bd72';
      ctx.arc(x * W, o.y * H, o.s * size * (1 + finale * 0.35) * 0.28, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';

    /* garden */
    const { x0, top: gt } = GARDEN;
    const sx = Math.max(0, (left - x0) * garden.res);
    const sw = Math.min(garden.canvas.width - sx, (W / s) * garden.res);
    const sy = Math.max(0, (top - gt) * garden.res);
    const sh = Math.min(garden.canvas.height - sy, cam.h * garden.res);
    ctx.drawImage(garden.canvas, sx, sy, sw, sh, (x0 + sx / garden.res - left) * s, (gt + sy / garden.res - top) * s, (sw / garden.res) * s, (sh / garden.res) * s);

    /* fairy lights */
    ctx.globalCompositeOperation = 'lighter';
    for (const [lx, ly, ls, ph] of garden.lights) {
      const x = (lx - left) * s;
      const y = (ly + Math.sin(t * 0.8 + lx * 0.01) * 2.5 - top) * s;
      if (x < -60 || x > W + 60 || y < -60 || y > H + 60) continue;
      const q = ls * s * (1.25 + finale * 0.7);
      ctx.globalAlpha = clamp(0.62 + 0.3 * Math.sin(t * 2 + ph) + finale * 0.2);
      ctx.drawImage(warm, x - q, y - q, q * 2, q * 2);
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';

    /* figures */
    const flowers = (g) => {
      g.save();
      g.translate(p.grip.x, p.grip.y);
      g.rotate(p.angle);
      g.drawImage(bouquet, -61, -114, 122, 154.5);
      g.restore();
    };
    const layer = figures.begin(ctx, { W, H, s, left, top });
    layer((g) => drawWoman(g, p.woman), -1);
    if (p.taken > 0.5) {
      layer((g) => drawMan(g, p.man), 1);
      layer((g) => {
        flowers(g);
        drawWomanNearArm(g, p.woman);
      }, -1, false);
    } else {
      layer((g) => drawMan(g, p.man, flowers), 1);
      layer((g) => drawWomanNearArm(g, p.woman), -1, false);
    }

    /* light falling through the arch */
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 6; i += 1) {
      const a = 0.55 + i * 0.36 + Math.sin(t * 0.17 + i) * 0.05;
      const len = size * 1.5;
      const beam = ctx.createLinearGradient(sun.x, sun.y, sun.x + Math.cos(a) * len, sun.y + Math.sin(a) * len);
      beam.addColorStop(0, `rgba(255, 214, 150, ${0.07 + 0.03 * Math.sin(t * 0.6 + i * 2) + finale * 0.03})`);
      beam.addColorStop(1, 'rgba(255, 190, 150, 0)');
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(sun.x, sun.y);
      ctx.lineTo(sun.x + Math.cos(a - 0.09) * len, sun.y + Math.sin(a - 0.09) * len);
      ctx.lineTo(sun.x + Math.cos(a + 0.09) * len, sun.y + Math.sin(a + 0.09) * len);
      ctx.fill();
    }
    ctx.globalAlpha = 0.16 + finale * 0.1;
    ctx.drawImage(rosy, W * 0.1, H * 0.1, W * 0.9, H * 0.9);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';

    /* petals: a few throughout, a gentle fall in the finale */
    petals.forEach((o, i) => {
      const shown = i < 14 ? 1 : span(t, 21 + (i % 8) * 0.25, 23.5 + (i % 8) * 0.25);
      if (shown <= 0) return;
      const y = (o.y + t * 0.05 * o.sp * o.z) % 1.12;
      const x = (((o.x + Math.sin(t * 0.55 * o.sp + o.ph) * 0.045 - ((left * s) / W) * 0.6 * o.z) % 1.1) + 1.1) % 1.1;
      const q = size * 0.0105 * o.z;
      ctx.save();
      ctx.translate((x - 0.05) * W, (y - 0.06) * H);
      ctx.rotate(t * 0.7 * o.sp + o.ph);
      ctx.scale(1, 0.35 + 0.65 * Math.abs(Math.sin(t * 1.3 * o.sp + o.ph)));
      ctx.globalAlpha = shown * (o.z > 1.25 ? 0.6 : 0.92);
      ctx.fillStyle = o.c;
      ctx.beginPath();
      ctx.moveTo(-q, 0);
      ctx.bezierCurveTo(-q * 0.6, -q * 0.95, q * 0.7, -q * 0.9, q, -q * 0.1);
      ctx.bezierCurveTo(q * 0.75, q * 0.8, -q * 0.6, q * 0.8, -q, 0);
      ctx.fill();
      ctx.restore();
    });

    /* near blooms slide past the lens */
    const fh = H * 0.24;
    const fw = fh * (front.width / front.height) * 1.2;
    let fx = -((left * s * 1.35) % fw);
    if (fx > 0) fx -= fw;
    ctx.globalAlpha = 0.92;
    for (; fx < W; fx += fw) ctx.drawImage(front, fx, H - fh * (0.62 + 0.03 * Math.sin(t * 0.7)), fw + 1, fh);
    ctx.globalAlpha = 1;

    /* a glow that opens and closes the film so the loop has no cut */
        const veil = Math.max(1 - span(t, 0, 1.3), span(t, DURATION - 1.3, DURATION));
    if (veil > 0) {
      ctx.fillStyle = `rgba(253, 236, 222, ${veil})`;
      ctx.fillRect(0, 0, W, H);
    }
  }

  return { resize, draw };
}
