// =====================================================
// FIRST MINUTE, THE SCENE — everything on the stage of FirstMinute.jsx, and where it is at each
// moment `p` (0 … 1) of the story. `t` is the running time, for breath and bubbles.
//
// A golden clock hangs in an opening of a panelled wall. At midnight its wreath blooms; then its face
// opens, we fly through it, and beyond the wall chrysanthemum fireworks open over the city.
// =====================================================

import { board, burstPlan, coupe, garlandPlan, hand, lathe, loosePlan, plate, ring, rosePlan, seeded } from './bloomShapes.js';
import { GOLD, Stage, TAU, breath, clamp, dye, ease, lerp, multiply, pose, settle } from './bloomStage.js';

const FOV = 30;
const HALF = Math.tan((FOV * Math.PI) / 360);

// The story, 0 … 1
export const COUNT = [0.1, 0.38]; // the last sixty seconds of the year
export const STRIKE = 0.385; // midnight
const CLINK = 0.545;
const OPENS = [0.65, 0.745]; // the clock face opens
const THROUGH = [0.665, 0.82]; // the flight through the wreath
export const PARTS = [0, 0.13, 0.4, 0.74]; // where each part begins
export const STOPS = [0, 0.27, 0.565, 1]; // and where it is best seen
export const STILL = 0.565; // the moment shown when nothing moves

// Fireworks: [begins, x, y, z, reach, colour]
const FLOWERS = [
  [0.72, 0.5, 0.45, -10, 1.45, 'champagne'],
  [0.765, -1.55, 1.25, -11.5, 1.15, 'blush'],
  [0.795, 2.75, 1.0, -11, 1.35, 'rose'],
  [0.83, 1.5, -0.85, -9.6, 0.72, 'ivory'],
  [0.855, -0.85, -0.6, -10.6, 0.8, 'wine'],
  [0.875, 1.35, 2.2, -13.5, 1.0, 'gold'],
  [0.895, 3.6, -0.7, -11.5, 0.85, 'blush'],
];
const RISES = 0.05; // how long a rocket climbs
const OPENING = 0.12; // how long its flower takes to open

// ---------------- the things on stage ----------------

/** The clock face, drawn once. */
function face() {
  const paper = document.createElement('canvas');
  paper.width = 1024;
  paper.height = 1024;
  const pen = paper.getContext('2d');
  const m = 512;
  const cream = pen.createRadialGradient(m, m, 40, m, m, m);
  cream.addColorStop(0, '#fffaf0');
  cream.addColorStop(0.72, '#fbeed6');
  cream.addColorStop(1, '#ead3a6');
  pen.fillStyle = cream;
  pen.fillRect(0, 0, 1024, 1024);
  pen.translate(m, m);
  // engine-turned centre, as on old dials
  pen.strokeStyle = 'rgba(176, 130, 52, 0.17)';
  pen.lineWidth = 1.6;
  for (let i = 0; i < 72; i += 1) {
    pen.save();
    pen.rotate((i / 72) * TAU);
    pen.beginPath();
    pen.arc(0, 138, 138, 0, TAU);
    pen.stroke();
    pen.restore();
  }
  pen.strokeStyle = '#b98b38';
  for (const [r, w] of [[486, 5], [430, 2], [286, 2.5]]) {
    pen.lineWidth = w;
    pen.beginPath();
    pen.arc(0, 0, r, 0, TAU);
    pen.stroke();
  }
  for (let i = 0; i < 60; i += 1) {
    pen.save();
    pen.rotate((i / 60) * TAU);
    pen.fillStyle = i % 5 ? '#b98f42' : '#7c5312';
    pen.fillRect(i % 5 ? -2 : -5, -480, i % 5 ? 4 : 10, i % 5 ? 28 : 46);
    pen.restore();
  }
  pen.textAlign = 'center';
  pen.textBaseline = 'middle';
  pen.fillStyle = '#4c320d';
  pen.font = "700 106px 'Cormorant Garamond', Georgia, serif";
  ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].forEach((numeral, i) => {
    pen.save();
    pen.rotate((i / 12) * TAU);
    pen.translate(0, -356);
    if (i > 3 && i < 9) pen.rotate(Math.PI);
    pen.fillText(numeral, 0, 4);
    pen.restore();
  });
  pen.fillStyle = '#8a5f1a';
  pen.font = "400 62px 'Great Vibes', 'Cormorant Garamond', Georgia, serif";
  pen.fillText('Let’s Talk Flowers', 0, 142);
  pen.font = "600 22px 'Plus Jakarta Sans', sans-serif";
  pen.fillText('T O R O N T O', 0, 194);
  return paper;
}

/** The flowers of the wreath: large roses, small ones between them. */
function wreath() {
  const next = seeded(33);
  const big = ['blush', 'ivory', 'champagne', 'rose', 'ivory', 'blush', 'champagne', 'wine'].map(dye);
  const small = ['ivory', 'gold', 'blush', 'champagne'].map(dye);
  const roses = [];
  for (let i = 0; i < 22; i += 1) {
    const a = (i / 22) * TAU + (next() - 0.5) * 0.08;
    const r = 1.41 + (i % 2) * 0.1;
    roses.push({ at: [Math.cos(a) * r, Math.sin(a) * r, 0.1 + next() * 0.05], size: 0.235 + next() * 0.06, look: [Math.cos(a) * 0.5, Math.sin(a) * 0.5, 1], colour: big[(i * 3) % 8], petals: 24, late: ((i / 22 + 0.75) % 1) * 0.8 });
  }
  for (let i = 0; i < 20; i += 1) {
    const a = ((i + 0.5) / 20) * TAU + (next() - 0.5) * 0.12;
    const r = i % 3 ? 1.68 : 1.22;
    roses.push({ at: [Math.cos(a) * r, Math.sin(a) * r, i % 3 ? 0.02 : 0.2], size: 0.115 + next() * 0.05, look: [Math.cos(a) * 0.6, Math.sin(a) * 0.6, 1], colour: small[i % 4], petals: 15 });
  }
  return rosePlan(roses, 12);
}

/** Roses along the lower edge at the end. */
function bank() {
  const next = seeded(8);
  const colours = ['ivory', 'blush', 'champagne', 'rose', 'ivory', 'wine', 'blush'].map(dye);
  const roses = [];
  for (let i = 0; i < 30; i += 1) {
    const back = i % 2;
    const x = ((i + 0.5) / 30 - 0.5) * 11;
    roses.push({ at: [x, (back ? 0.3 : -0.06) + (next() - 0.5) * 0.18, back ? -0.4 : 0.35], size: (back ? 0.3 : 0.4) * (0.85 + next() * 0.35), look: [(next() - 0.5) * 0.6, 0.6, 1], colour: colours[(i * 2) % 7], petals: 20, leaves: 3 });
  }
  return rosePlan(roses, 14);
}

export async function build(host, phone) {
  const stage = await Stage.open(host, { sharpest: phone ? 1.75 : 1.5, special: true });
  const round = (from, to, n, f) => Array.from({ length: n + 1 }, (_, i) => f(from + ((to - from) * i) / n));
  const cup = coupe();
  const plans = [];
  for (const plan of [wreath, () => garlandPlan(phone ? 66 : 96, 1.45, { size: 0.34 }), bank, face, () => burstPlan(phone ? 90 : 130, phone ? 50 : 70)]) {
    plans.push(plan());
    await breath();
  }
  return {
    stage,
    wall: stage.mesh(board(26, 14)),
    rim: stage.mesh(lathe([...round(-0.4, 3.3, 18, (a) => [1.13 + Math.cos(a) * 0.12, Math.sin(a) * 0.13])], { around: 128, flat: true })),
    bead: stage.mesh(ring(1.005, 0.026, 128)),
    vine: stage.mesh(ring(1.44, 0.032, 64)),
    plate: stage.mesh(plate(1.01, 128)),
    picture: stage.picture(plans[3]),
    hour: stage.mesh(hand([[0.03, -0.16], [0.034, 0], [0.026, 0.3], [0.07, 0.42], [0.028, 0.5], [0.002, 0.6]], 0.03)),
    minute: stage.mesh(hand([[0.024, -0.2], [0.028, 0], [0.02, 0.5], [0.05, 0.62], [0.02, 0.7], [0.002, 0.86]], 0.026)),
    second: stage.mesh(hand([[0.022, -0.3], [0.008, -0.12], [0.009, 0.4], [0.002, 0.9]], 0.012)),
    cap: stage.mesh(lathe(round(0, 1.5708, 8, (a) => [Math.cos(a) * 0.06 + 0.0005, Math.sin(a) * 0.045]), { around: 32, flat: true })),
    wave: stage.mesh(ring(1, 0.012, 128)),
    glass: stage.mesh(cup.glass),
    lip: stage.mesh(cup.lip),
    wine: stage.mesh(cup.wine),
    cup,
    wreath: stage.bunch(plans[0], 5, 5),
    garland: stage.bunch(plans[1], 2, 4),
    bank: stage.bunch(plans[2], 5, 5),
    flower: stage.bunch(plans[4], 2, 5),
    drift: stage.loose(loosePlan(phone ? 60 : 110, { seed: 6 })),
    thrown: stage.loose(loosePlan(phone ? 150 : 260, { seed: 9, ball: true, wide: [0.03, 0.055], long: [0.05, 0.11] })),
    sparks: stage.loose(loosePlan(110, { seed: 15, ball: true })),
    trail: stage.loose(loosePlan(70, { seed: 19 })),
    glow: stage.loose(loosePlan(46, { seed: 23 })),
  };
}

// ---------------- one moment of the story ----------------

/** The seconds since 11:59:00; the hand moves in small ticks. */
export const secondsAt = (p) => {
  const s = p < COUNT[1] ? clamp((p - COUNT[0]) / (COUNT[1] - COUNT[0])) * 60 : 60 + clamp((p - COUNT[1]) / (PARTS[3] + 0.02 - COUNT[1])) * 60;
  return Math.floor(s) + ease(s % 1, 0.55, 1);
};

/** The city (first-minute.css) stands so that its tower is seen through the clock, then slides to its place: % of the stage. */
export const cityAt = (p, phone) => [lerp(phone ? 30 : 26, 0, ease(p, 0.72, 0.95)), lerp(1.08, 1, ease(p, 0.72, 0.95))];

/** Where the middle of the scene is on the stage: -1 … 1 across and up. */
export const middleOf = (p, phone) => (phone ? [0, 0.32] : [lerp(0.36, 0.3, ease(p, ...THROUGH)), 0]);

/** The clock and its wreath, once for their shadows and once for the picture. */
function drawClock({ stage, ...it }, p, t, { clock, iris, bloom, seconds }) {
  const on = (z, spin = 0, size = 1) => multiply(clock, pose([0, 0, z], [0, 0, spin], size));
  stage.solid(it.rim, clock, GOLD);
  stage.solid(it.vine, on(0.02), { base: [0.13, 0.1, 0.045], rough: 0.8 });
  stage.petals(it.garland, clock, { time: t });
  stage.petals(it.wreath, clock, { time: t, open: bloom });
  if (iris >= 1) return;
  const fold = 1 - ease(p, OPENS[0] - 0.03, OPENS[0] + 0.012); // the hands draw back before the face opens
  if (fold > 0.01) {
    const dark = { base: [0.3, 0.14, 0.04], metal: 0.9, rough: 0.14 };
    stage.solid(it.hour, on(0.075, -((11 + 59 / 60 + seconds / 3600) / 12) * TAU, fold), dark);
    stage.solid(it.minute, on(0.105, -((59 + seconds / 60) / 60) * TAU, fold), dark);
    stage.solid(it.second, on(0.135, -(seconds / 60) * TAU, fold), { base: [0.75, 0.08, 0.18], metal: 0.5, rough: 0.2 });
    stage.solid(it.cap, on(0.12, 0, fold), GOLD);
  }
  if (stage.casting) return;
  stage.solid(it.bead, on(0.05), { ...GOLD, rough: 0.14 });
  stage.solid(it.plate, on(0.03), { picture: it.picture, rough: 0.1, iris, soft: 0.002 });
  if (iris > 0.02) stage.solid(it.wave, on(0.035, 0, iris * 1.004), GOLD);
}

function drawGlass({ stage, cup, ...it }, [x, y, z], lean, t) {
  const size = 1.06;
  const at = pose([x, y, z], [0.12, 0, lean], size);
  stage.solid(it.wine, at, { look: 'wine' });
  const up = [Math.sin(-lean), Math.cos(lean)];
  const level = (cup.level - 0.33) * size;
  stage.dots(it.trail, { way: 3, time: t, size: 0.034, centre: [x + up[0] * level, y + up[1] * level, z + 0.12], spread: [cup.top * 0.95, 0.34, 0.3], base: [1, 0.95, 0.78], alpha: 0.95, count: 34 });
  stage.solid(it.glass, at, { look: 'glass' });
  stage.solid(it.lip, at, { ...GOLD, rough: 0.12 });
}

/**
 * Draws the moment `p`.
 * @param {{x:number, y:number}} pointer  -1 … 1, the scene turns a little towards it
 * @param {Array<{x:number, y:number, t:number, colour:number}>} taps  flowers sent up by the visitor
 */
export function paint(things, p, t, pointer = { x: 0, y: 0 }, taps = [], phone = false) {
  const { stage } = things;
  const aspect = stage.width / stage.height;
  const far = Math.max(phone ? 13.4 : 8.1, 1.98 / (HALF * aspect)); // far enough to see the whole wreath, on upright screens above the words
  const fly = ease(p, ...THROUGH);
  const eyeZ = lerp(lerp(far + 1, far, ease(p, 0, 0.3)), -1.6, fly);
  const free = 1 - fly * 0.8;
  const shift = things.alone ? [0, 0] : middleOf(p, phone);
  const strike = p - STRIKE;
  const before = eyeZ > -0.4; // still on this side of the wall

  // ---- the clock now, and the shadows round it
  const chime = strike > 0 ? Math.sin(strike * 160) * Math.exp(-strike * 46) : 0;
  const rest = 1 - ease(p, 0.56, THROUGH[0] + 0.02);
  const now = {
    clock: pose(
      [0, 0, 0.12],
      [(0.02 + Math.sin(t * 0.55) * 0.008 + pointer.y * 0.03) * rest, (Math.sin(t * 0.42) * 0.012 + pointer.x * 0.045) * rest, Math.sin(t * 0.5) * 0.006 * rest + chime * 0.05],
      1 + chime * 0.03,
    ),
    iris: ease(p, ...OPENS) * 1.03,
    bloom: 0.26 + 0.14 * ease(p, 0.05, COUNT[1]) + 0.6 * ease(p, STRIKE, STRIKE + 0.14),
    seconds: secondsAt(p),
  };
  if (before) stage.cast({ half: [2.35, 2.35], deep: 4 }, () => drawClock(things, p, t, now));

  const side = lerp(-1.7, 0, ease(p, 0, 0.34)) * (phone ? 0.5 : 1); // the visitor walks in from the left
  stage.begin({
    eye: [(side + pointer.x * 0.5) * free * (1 - fly), (0.1 - pointer.y * 0.25) * (1 - fly), eyeZ],
    look: [pointer.x * 0.08 * (1 - fly), 0, eyeZ - far],
    fov: FOV,
    shift,
    shadows: before,
  });

  if (before) {
    const night = 1 - 0.1 * ease(p, 0, 0.1) + 0.5 * Math.max(0, 1 - Math.abs(strike - 0.014) / 0.05); // the flash of midnight
    stage.solid(things.wall, pose([0, 0, -0.06]), { look: 'wall', base: [1.06 * night, 0.94 * night, 0.78 * night], soft: 0.011, iris: phone ? 1 : 0 });
    drawClock(things, p, t, now);
    for (const wait of [0, 0.035]) {
      const wave = clamp((strike - wait) / 0.16);
      if (wave > 0 && wave < 1) stage.solid(things.wave, pose([0, 0, 0.35], [0, 0, 0], 1.5 + ease(wave) * 1.1), { ...GOLD, alpha: (1 - wave) * 0.5 });
    }
  } else stage.dots(things.glow, { time: t, size: 0.36, centre: [0, 0, eyeZ - 11], spread: [13, 7, 2], base: [1, 0.86, 0.62], alpha: 0.5 * ease(p, 0.76, 0.84), crisp: 2 });

  // ---- beyond the wall: fireworks that are flowers
  for (const [from, x, y, z, reach, colour] of FLOWERS) {
    const at = [x * (phone ? 0.52 : 1), y * (phone ? 0.86 : 1), z];
    stage.dots(things.trail, { way: 2, time: t, age: (p - from + RISES) / (RISES * 1.7), size: 0.14, centre: at, spread: [1, 3.6, 0], base: [0.85, 0.56, 0.16], crisp: 1 });
    const burst = clamp((p - from) / OPENING);
    if (burst <= 0) continue;
    const size = reach * (phone ? 0.8 : 1);
    stage.petals(things.flower, pose(at, [0.25, t * 0.05 + x, x * 0.3], 1), { time: t, burst, reach: size, colour: dye(colour) });
    stage.dots(things.sparks, { way: 1, time: t, age: burst * 0.98, size: 0.15, centre: at, spread: [size * 1.8, size * 1.8, size], base: [0.87, 0.6, 0.2], crisp: 1 });
  }

  stage.foil(things.drift, { time: t + 20, centre: [0, 0, eyeZ - 5.4], spread: [9, 5.6, 3.4], amount: lerp(0.06, 0.75, ease(p, STRIKE, STRIKE + 0.12)) });
  stage.foil(things.thrown, { time: t, age: strike / 0.27, thrown: true, centre: [0, 0, 0.7], spread: [4.6, 3.4, 3.2], weight: 4.4 });

  // ---- the toast
  const come = ease(p, 0.43, CLINK - 0.012);
  const leave = ease(p, 0.62, 0.69);
  if (come > 0 && leave < 1) {
    const touch = Math.exp(-(((p - CLINK) / 0.016) ** 2));
    const after = ease(p, CLINK, CLINK + 0.05);
    for (const hand_ of [-1, 1]) {
      const x = hand_ * (lerp(3.8, 0.845, settle(come)) + after * 0.1 + leave * 1.4);
      const y = lerp(-3.6, -1.86, settle(come)) + Math.sin(t * 0.8 + hand_) * 0.02 - leave * 3;
      drawGlass(things, [x, y, 1.75], hand_ * (lerp(-0.25, 0.17, come) + touch * 0.045 - after * 0.09 + leave * 0.2), t + hand_ * 5);
    }
    stage.dots(things.sparks, { way: 1, time: t, age: (p - CLINK) / 0.1, size: 0.13, centre: [0, -0.33, 1.8], spread: [1.5, 1.3, 1], base: [0.93, 0.68, 0.26], crisp: 1 });
    stage.dots(things.sparks, { way: 1, time: t, age: (p - CLINK) / 0.05, size: 0.95, centre: [0, -0.33, 1.9], spread: [0.02, 0.02, 0], base: [1, 0.95, 0.8], alpha: 0.6, count: 2 });
  }

  // ---- the end: roses all along the edge (on phones the words stand there)
  const rise = phone ? 0 : ease(p, 0.85, 0.97);
  if (rise > 0) stage.petals(things.bank, pose([-1, -HALF * 6.6 - 1.1 + rise * 1.06, eyeZ - 6.6]), { time: t, open: ease(p, 0.88, 0.99) });

  for (const tap of taps) {
    const age = (t - tap.t) / 1.5;
    const out = 1 - ease(t - tap.t, 2.4, 3.4);
    if (age <= 0 || out <= 0) continue;
    const at = [tap.x * HALF * 6 * aspect, tap.y * HALF * 6, eyeZ - 6];
    stage.petals(things.flower, pose(at, [0.2, t * 0.2, tap.t], 1), { time: t, burst: clamp(age), reach: 0.6 * out, colour: tap.colour });
    stage.dots(things.sparks, { way: 1, time: t, age, size: 0.1, centre: at, spread: [1.1, 1.1, 0.8], base: [0.87, 0.6, 0.2], crisp: 1 });
  }
}
