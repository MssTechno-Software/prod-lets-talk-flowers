import { bentPlate, blocks, board, burstPlan, cnTower, lathe, loosePlan, ring, rosePlan, seeded } from './bloomShapes.js';
import { GOLD, Stage, TAU, breath, clamp, dye, ease, multiply, pose, project } from './bloomStage.js';

// =====================================================
// GLOBE SCENE — "Shake Up The New Year", a slide of the New Year hero (played by HeroScene.jsx).
//
// Toronto at midnight in a crystal globe: a golden CN Tower among roses, fireworks that open like
// chrysanthemums, and gold confetti instead of snow. The globe is set down on a polished table; a tap
// shakes it, the confetti whirls up and all the fireworks go off together.
// Everything in the globe is measured from the middle of its foot; the ball has radius 1.15.
// =====================================================

export const label = (year) => `A crystal globe with a golden CN Tower among roses, flower fireworks and golden confetti, engraved Happy New Year ${year}`;
export const fonts = ['700 120px "Cormorant Garamond"'];

const FOV = 26;
const FAR = 9; // from the camera to the globe
const HIGH = 2 * FAR * Math.tan((FOV * Math.PI) / 360); // height of the picture at the globe
const BALL = 1.15;
const HEART = 1.36; // height of the middle of the ball
const GROUND = 0.62;
const LANDS = 0.6; // seconds until the globe stands on the table
const ROUND = 7; // seconds from one round of fireworks to the next

// Fireworks: [seconds after the shake, x, y, z, reach, colour], from the middle of the ball
const FLOWERS = [
  [0.25, 0.5, 0.42, -0.12, 0.42, 'rose'],
  [0.5, -0.54, 0.3, -0.05, 0.4, 'champagne'],
  [0.85, -0.2, 0.68, -0.25, 0.33, 'blush'],
  [1.15, 0.62, -0.1, -0.2, 0.3, 'gold'],
  [1.5, -0.68, -0.14, -0.25, 0.27, 'wine'],
];

/** The golden plate on the foot of the globe. */
function engraving(year) {
  const paper = document.createElement('canvas');
  paper.width = 1024;
  paper.height = 288;
  const pen = paper.getContext('2d');
  const gold = pen.createLinearGradient(0, 0, 1024, 288);
  [[0, '#f0c469'], [0.35, '#ffe9ae'], [0.6, '#eec06a'], [1, '#f9dc98']].forEach(([at, colour]) => gold.addColorStop(at, colour));
  pen.fillStyle = gold;
  pen.fillRect(0, 0, 1024, 288);
  pen.strokeStyle = '#8a5a16';
  pen.lineWidth = 5;
  pen.strokeRect(20, 20, 984, 248);
  pen.fillStyle = '#5b3608';
  pen.textAlign = 'center';
  pen.textBaseline = 'middle';
  pen.font = "700 158px 'Cormorant Garamond', Georgia, serif";
  pen.fillText(String(year).split('').join(' '), 512, 116);
  pen.font = "700 41px 'Cormorant Garamond', Georgia, serif";
  pen.fillText('H A P P Y   N E W   Y E A R   ·   T O R O N T O', 512, 222);
  return paper;
}

/** The garden round the tower: high at the back, low in front so the city can be seen. */
function garden() {
  const next = seeded(27);
  const colours = ['blush', 'ivory', 'rose', 'champagne', 'ivory', 'wine', 'blush', 'champagne'].map(dye);
  const roses = [];
  for (let i = 0; i < 21; i += 1) {
    const a = (i / 21) * TAU + (next() - 0.5) * 0.1;
    const r = 0.66 + (i % 2) * 0.13;
    const front = Math.sin(a) > 0.2;
    roses.push({ at: [Math.cos(a) * r, GROUND + (front ? 0.02 : 0.1) + next() * 0.04, Math.sin(a) * r], size: 0.15 + next() * 0.045, look: [Math.cos(a) * 0.7, 0.9, Math.sin(a) * 0.7 + 0.35], colour: colours[(i * 3) % 8], petals: 20, leaves: 2 });
  }
  return rosePlan(roses, 5);
}

/** A few cut roses on the table beside the globe. */
function cutRoses() {
  const next = seeded(52);
  const places = [[-2.05, 0.35, 0.4, 'blush'], [-1.55, 0.85, 0.34, 'ivory'], [-2.6, 0.75, 0.33, 'champagne'], [-1.72, 0.1, 0.29, 'rose'], [1.62, 0.8, 0.37, 'wine'], [2.12, 0.3, 0.4, 'ivory'], [2.62, 0.7, 0.35, 'blush'], [1.75, 0.05, 0.28, 'champagne'], [-3.1, 0.3, 0.27, 'ivory'], [3.1, 0.25, 0.28, 'rose']];
  return rosePlan(
    places.map(([x, z, size, colour]) => ({ at: [x, size * 0.42, z], size, look: [x * 0.14 + (next() - 0.5) * 0.5, 0.75, 1], colour: dye(colour), petals: 24, leaves: 4, late: next() * 0.6 })),
    31,
  );
}

export async function build(host, year) {
  const stage = await Stage.open(host, { sharpest: 1.5, needs: ['special'] });
  const round = (from, to, n, f) => Array.from({ length: n + 1 }, (_, i) => f(from + ((to - from) * i) / n));
  const next = seeded(14);
  // the houses stand in half a circle behind and beside the tower
  const houses = Array.from({ length: 13 }, (_, i) => {
    const a = Math.PI * (0.94 + (i / 12) * 1.12);
    const r = 0.3 + (i % 3) * 0.1;
    return [Math.cos(a) * r, Math.sin(a) * r * 0.8, 0.09 + next() * 0.06, 0.09 + next() * 0.05, 0.24 + next() * 0.42, next() * 0.7];
  });
  const plans = [];
  for (const plan of [garden, cutRoses, cnTower]) {
    plans.push(plan());
    await breath();
  }
  return {
    stage,
    shaken: LANDS,
    stirred: 0,
    table: stage.mesh(board(20, 7)),
    foot: stage.mesh(lathe([[0.001, 0], [1.02, 0], [1.045, 0.015], [1.05, 0.05], [1.045, 0.09], [1.0, 0.115], [0.965, 0.14], [0.95, 0.17], [0.915, 0.33], [0.875, 0.47], [0.86, 0.5], [0.84, 0.53], [0.7, 0.55], [0.001, 0.55]], { around: 96 })),
    low: stage.mesh(ring(0.975, 0.024, 96)),
    high: stage.mesh(ring(0.852, 0.026, 96)),
    plate: stage.mesh(bentPlate([0.966, 0.175], [0.902, 0.455], 0.62)),
    words: stage.picture(engraving(year)),
    ball: stage.mesh(lathe(round(-1.5707, 1.5707, 80, (a) => [Math.cos(a) * BALL + 0.0004, Math.sin(a) * BALL]), { around: 144 })),
    ground: stage.mesh(lathe([[0.9, GROUND - 0.06], [0.7, GROUND + 0.01], [0.4, GROUND + 0.05], [0.001, GROUND + 0.06]], { around: 48 })),
    tower: stage.mesh(plans[2]),
    houses: stage.mesh(blocks(houses.filter((_, i) => i % 4 !== 1))),
    golden: stage.mesh(blocks(houses.filter((_, i) => i % 4 === 1))),
    dome: stage.mesh(lathe(round(0, 1.5707, 10, (a) => [Math.cos(a) * 0.17 + 0.0004, Math.sin(a) * 0.11]), { around: 40 })),
    garden: stage.bunch(plans[0], 5, 5),
    cut: stage.bunch(plans[1], 6, 6),
    flower: stage.bunch(burstPlan(64, 34), 2, 4),
    sparks: stage.loose(loosePlan(60, { seed: 15, ball: true })),
    trail: stage.loose(loosePlan(40, { seed: 19 })),
    flakes: stage.loose(loosePlan(230, { seed: 12, wide: [0.02, 0.036], long: [0.026, 0.05], colours: [5, 5, 0, 1, 2] })),
    drift: stage.loose(loosePlan(46, { seed: 33 })),
    at: [0, 0, 0],
    size: 1,
  };
}

const LYING = pose([0, 0, 0], [-Math.PI / 2, 0, 0]);
const UPRIGHT = [Math.PI / 2, 0, 0]; // rings are made lying in the picture
const MIRROR = new Float32Array([1, 0, 0, 0, 0, -1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
const PORCELAIN = { base: [0.96, 0.88, 0.77], rough: 0.16 };
const settled = (s) => 1.4 * (1 - Math.exp(-Math.max(0, s) / 1.4)); // how much a shake has stirred after `s` seconds

/** Draws the scene `s` seconds after it began. */
export function paint(things, s, pointer) {
  const { stage } = things;
  const aspect = stage.width / stage.height;
  const phone = stage.width < 600;
  const size = phone ? 0.77 : Math.min(1.34, (HIGH * aspect * 0.33) / 2.3);
  const floor = phone ? -1.84 : -1.78;
  const since = s - things.shaken;
  const force = since > 0 ? Math.exp(-since * 2.5) : 0;

  // where the globe is: it comes down from above and rocks when it is shaken
  const fall = (1 - clamp(s / LANDS)) ** 2;
  const rock = Math.sin(since * 12) * force;
  const globe = pose([rock * 0.1 * size, floor + fall * 3.4 + Math.abs(rock) * 0.05, 0], [pointer.y * 0.05, Math.sin(s * 0.32) * 0.2 + pointer.x * 0.5 + fall * 2.2, rock * -0.12], size);
  const on = (at, turn, scale) => multiply(globe, pose(at, turn, scale));
  const inside = (x, y, z) => [0, 1, 2].map((i) => globe[i] * x + globe[4 + i] * (HEART + y) + globe[8 + i] * z + globe[12 + i]);
  things.at = inside(0, 0, 0);
  things.size = size;

  const foot = (model) => {
    stage.solid(things.foot, model, PORCELAIN);
    stage.solid(things.low, multiply(model, pose([0, 0.13, 0], UPRIGHT)), GOLD);
    stage.solid(things.high, multiply(model, pose([0, 0.525, 0], UPRIGHT)), GOLD);
    stage.solid(things.plate, model, { picture: things.words, metal: 1, rough: 0.2 });
  };
  const solids = () => {
    foot(globe);
    stage.solid(things.ground, globe, { base: [0.97, 0.9, 0.8], rough: 0.7 });
    stage.solid(things.tower, on([0, GROUND + 0.03, 0], [0, 0.5, 0], 1.66), { ...GOLD, rough: 0.16 });
    stage.solid(things.houses, on([0, GROUND + 0.02, 0]), { base: [1, 0.93, 0.84], rough: 0.22 });
    stage.solid(things.golden, on([0, GROUND + 0.02, 0]), { ...GOLD, rough: 0.24 });
    stage.solid(things.dome, on([-0.3, GROUND + 0.02, 0.24]), { base: [1, 0.96, 0.9], rough: 0.14 });
    stage.petals(things.garden, globe, { time: s, open: 0.35 + 0.65 * ease(s, 0.1, 1.5) });
    stage.petals(things.cut, pose([0, floor, 0], [0, 0, 0], phone ? 0.6 : Math.min(1, size / 1.2)), { time: s, open: 0.3 + 0.7 * ease(s, 0.1, 1.5) });
  };
  stage.cast({ centre: [0, floor + 1.5, 0], half: [phone ? 2.2 : 3.7, 2.5], deep: 6 }, solids);

  stage.begin({ eye: [pointer.x * 0.35, 0.62 - pointer.y * 0.2, FAR], look: [0, phone ? 0 : -0.02, 0], fov: FOV, shift: [phone ? 0 : 0.45, 0], shadows: true });
  // the table mirrors the foot of the globe
  foot(multiply(pose([0, floor * 2, 0]), multiply(MIRROR, globe)));
  stage.solid(things.table, multiply(pose([0, floor, 1]), LYING), { base: [0.98, 0.9, 0.8], rough: 0.32, alpha: 0.8, soft: 0.012 });
  stage.solid(things.ball, on([0, HEART, 0]), { base: [1, 0.9, 0.84], rough: 0.9, alpha: 0.16 }); // the air in the globe
  solids();

  // the fireworks, round after round
  const shot = (since % ROUND) / ROUND;
  if (since > 0) {
    for (const [from, x, y, z, reach, colour] of FLOWERS) {
      const age = shot * ROUND - from;
      const fade = 1 - ease(age, 3.6, 4.7);
      const at = inside(x, y, z);
      stage.dots(things.trail, { way: 2, time: s, age: (age + 0.45) / 0.62, size: 0.07, centre: at, spread: [0.3, 1.1 * size, 0], base: [0.85, 0.56, 0.16], crisp: 1 });
      if (age <= 0 || fade <= 0) continue;
      stage.petals(things.flower, pose(at, [0.25, s * 0.08 + x * 3, x], 1), { time: s, burst: clamp(age / 1.5), reach: reach * size * fade, colour: dye(colour) });
      stage.dots(things.sparks, { way: 1, time: s, age: age / 1.7, size: 0.07, centre: at, spread: [reach * 1.5 * size, reach * 1.5 * size, reach * size], base: [0.87, 0.6, 0.2], crisp: 1 });
    }
  }
  // golden confetti instead of snow
  const stirred = things.stirred + settled(since);
  stage.foil(things.flakes, { time: s, age: s * 0.035 + stirred * 0.42, whirl: s * 0.22 + stirred * 3.4, centre: things.at, spread: [1.06 * size, 1.06 * size, 1.06 * size], amount: 0.42 + 0.58 * Math.exp(-Math.max(0, since) / 3.2) });

  stage.solid(things.ball, on([0, HEART, 0]), { look: 'glass' });
  stage.foil(things.drift, { time: s + 9, centre: [0, 0.2, 1], spread: [phone ? 4 : 7, 5.4, 2.4], amount: 0.55 * ease(s, 0.1, 1) });
}

/** The slide has just come round: the globe is set down again. */
export function restart(things) {
  things.shaken = LANDS;
  things.stirred = 0;
}

/** x, y in pixels from the top left of the scene. */
export function tap(things, x, y, s) {
  const { stage, at, size, shaken } = things;
  const [cx, cy] = project(stage.view, at, stage.width, stage.height);
  if (s - shaken < 0.9 || Math.hypot(x - cx, (y - cy) * 0.85) > (stage.height / HIGH) * size * BALL * 1.15) return;
  things.stirred += settled(s - shaken);
  things.shaken = s;
}
