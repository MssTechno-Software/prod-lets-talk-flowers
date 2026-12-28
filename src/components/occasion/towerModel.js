import { cnTower, loosePlan, rosePlan, seeded } from '../home/newyear/bloomShapes.js';
import { GOLD, Stage, TAU, breath, clamp, dye, ease, lerp, pose, project, settle } from '../home/newyear/bloomStage.js';
import { boxes, ground, merge, oval, sphere } from './officeShapes.js';

// =====================================================
// TOWER MODEL — the scene of the Corporate hero (TowerScene.jsx): an architect's model of downtown Toronto in
// ivory and brass, and in its middle a tower that turns a little with every floor. It builds itself from the
// ground up, and on each terrace the roses open. A tap sends a turn through all its floors.
// One unit is about 60 metres; the tower stands at 0, 0, 0.
// =====================================================

const FOV = 24;
const FAR = 12.5; // from the camera to the tower
const HIGH = 2 * FAR * Math.tan((FOV * Math.PI) / 360); // height of the picture at the tower
const FLOORS = 15;
const STEP = 0.222; // from floor to floor
const TWIST = 0.15; // radians from floor to floor
const WIDE = 0.86; // half of the oval
const DEEP = 0.5;
const TOP = FLOORS * STEP;
const PLAZA = 1.55;
const FADE = [1.5, -0.8, 3.4, 6.2]; // the city melts into the light

/** Roses along the edge of one terrace. */
function terrace(seed) {
  const next = seeded(seed);
  const colours = ['ivory', 'blush', 'ivory', 'rose', 'blush', 'ivory', 'blush', 'champagne', 'ivory', 'wine'].map(dye);
  const roses = [];
  const count = 17;
  for (let i = 0; i < count; i += 1) {
    const a = (i / count) * TAU + (next() - 0.5) * 0.18;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    if (next() < 0.22) continue; // here one looks into the building
    const size = 0.062 + next() * 0.036;
    roses.push({ at: [c * WIDE * 0.95, 0.04 + size * 0.2, s * DEEP * 0.93], size, look: [c, 0.9 + next() * 0.5, s], colour: colours[Math.floor(next() * colours.length)], petals: 15, leaves: 5 });
  }
  return rosePlan(roses, seed + 3);
}

/** The rose garden on the roof. */
function crown() {
  const next = seeded(77);
  const colours = ['blush', 'ivory', 'rose', 'champagne', 'ivory'].map(dye);
  const roses = [];
  for (let i = 0; i < 26; i += 1) {
    const a = i * 2.399963;
    const r = Math.sqrt((i + 0.5) / 26);
    roses.push({ at: [Math.cos(a) * r * WIDE * 0.84, 0.05 + (1 - r) * 0.2, Math.sin(a) * r * DEEP * 0.82], size: 0.115 + next() * 0.035, look: [Math.cos(a) * r, 1.1, Math.sin(a) * r + 0.3], colour: colours[Math.floor(next() * 5)], petals: 18, leaves: 3 });
  }
  return rosePlan(roses, 9);
}

/** Rose beds and shrubs on the plaza, and trees along the streets. */
function gardens() {
  const next = seeded(31);
  const colours = ['ivory', 'blush', 'rose', 'champagne'].map(dye);
  const plants = [];
  for (let i = 0; i < 46; i += 1) {
    const a = (i / 46) * TAU;
    if (Math.abs(Math.sin(a * 2)) < 0.26) continue; // the ways in
    const r = 1.24 + (i % 2) * 0.13;
    const size = 0.085 + next() * 0.04;
    plants.push({ at: [Math.cos(a) * r, 0.07, Math.sin(a) * r], size, look: [Math.cos(a) * 0.3, 1, Math.sin(a) * 0.3 + 0.4], colour: colours[i % 4], petals: 15, leaves: 5 });
  }
  return rosePlan(plants, 12);
}

/** The city: [facades, plain stone, brass details, trees]. */
function city() {
  const next = seeded(68);
  const facades = [];
  const stone = [];
  const brass = [];
  const trees = [];
  const pitch = 1.12;
  for (let i = -5; i <= 7; i += 1) {
    for (let j = -7; j <= 3; j += 1) {
      const [x, z] = [i * pitch, j * pitch];
      const far = Math.hypot(x, z);
      if (far < PLAZA + 0.5 || Math.hypot(x - FADE[0], z - FADE[1]) > FADE[3] + 0.6) continue;
      stone.push({ at: [x, 0, z], size: [0.92, 0.03, 0.92] }); // the pavement round a block
      if (next() < 0.13) {
        for (let k = 0; k < 7; k += 1) trees.push([x + (next() - 0.5) * 0.7, z + (next() - 0.5) * 0.7]); // a small park
        continue;
      }
      const grow = z > 0.8 ? 0.42 : lerp(0.75, 1.5, clamp((-z - 0.5) / 5)); // low in front, so the tower is seen
      const split = next() < 0.55;
      for (const [dx, w] of split ? [[-0.22, 0.38], [0.22, 0.38]] : [[0, 0.7]]) {
        const h = (0.28 + next() ** 1.8 * 1.35) * grow;
        const d = 0.5 + next() * 0.28;
        const foot = 0.1 + next() * 0.08;
        stone.push({ at: [x + dx, 0.03, z], size: [w + 0.06, foot, d + 0.06] });
        facades.push({ at: [x + dx, 0.03 + foot, z], size: [w, h, d], edge: 0.004 });
        if (h > 0.7) {
          const less = 0.62 + next() * 0.2;
          facades.push({ at: [x + dx, 0.03 + foot + h, z], size: [w * less, h * 0.32, d * less], edge: 0.004 });
          stone.push({ at: [x + dx, 0.03 + foot + h * 1.32, z], size: [w * less * 0.6, 0.05, d * less * 0.6] });
          if (next() < 0.45) brass.push({ at: [x + dx, 0.08 + foot + h * 1.32, z], size: [0.018, 0.26, 0.018] });
        } else stone.push({ at: [x + dx - w * 0.14, 0.03 + foot + h, z - 0.08], size: [w * 0.42, 0.045, d * 0.4] });
      }
      for (const side of [-1, 1]) if (next() < 0.6) trees.push([x + side * 0.42, z + 0.43], [x + side * 0.16, z + 0.44]);
    }
  }
  return { facades, stone, brass, trees };
}

/** Everything the scene is made of. */
export async function build(host) {
  const opening = Stage.open(host, { sharpest: 1.5, most: 1.4, needs: ['office'] });
  opening.catch(() => {}); // reported by the await below
  const made = [];
  for (const plan of [city, crown, gardens, () => terrace(5), () => terrace(18), () => terrace(41), cnTower]) {
    made.push(plan());
    await breath();
  }
  const [{ facades, stone, brass, trees }, roof, beds, ...rest] = made;
  const ball = sphere(1, 9);
  const next = seeded(8);
  const stage = await opening;
  await breath();
  return {
    stage,
    danced: -9,
    ground: stage.mesh(ground(40, 40)),
    plaza: stage.mesh(oval([[1, 0], [1, 0.022], [0.992, 0.03], [0.001, 0.03]], PLAZA, PLAZA, 96)),
    rings: stage.mesh(merge([PLAZA * 0.985, 1.08].map((r) => [oval([[1, 0.03], [1, 0.036], [0.985, 0.036], [0.985, 0.03]], r, r, 96)]))),
    slab: stage.mesh(oval([[0.001, 0], [0.985, 0], [1, 0.008], [1, 0.03], [0.985, 0.038], [0.001, 0.038]], WIDE, DEEP)),
    edge: stage.mesh(oval([[1.001, 0.009], [1.011, 0.013], [1.011, 0.025], [1.001, 0.029]], WIDE, DEEP)),
    core: stage.mesh(oval([[0.83, 0.03], [0.83, STEP + 0.01]], WIDE, DEEP)),
    terraces: rest.slice(0, 3).map((plan) => stage.bunch(plan, 3, 3)),
    roof: stage.bunch(roof, 3, 3),
    beds: stage.bunch(beds, 3, 3),
    mast: stage.mesh(oval([[1, 0], [0.7, 0.1], [0.4, 0.5], [0.05, 0.9]], 0.022, 0.022, 16)),
    facades: stage.mesh(boxes(facades)),
    stone: stage.mesh(boxes(stone)),
    brass: stage.mesh(boxes(brass, 0.003)),
    trees: stage.mesh(merge(trees.map(([x, z]) => {
      const r = 0.055 + next() * 0.035;
      return [ball, { at: [x, 0.05 + r * 1.15, z], size: r }];
    }))),
    landmark: stage.mesh(rest[3]),
    drift: stage.loose(loosePlan(70, { seed: 21, wide: [0.05, 0.085], long: [0.06, 0.1], colours: [2, 0, 3, 1, 5] })),
    glow: stage.loose(loosePlan(26, { seed: 17 })),
  };
}

const STONE = { base: [1.08, 1.01, 0.91], rough: 0.5, office: true, fade: FADE };

/** Draws the scene `s` seconds after it began; `go`: how far the visitor has scrolled past it, 0 … 1. */
export function paint(things, { s, pointer }, go = 0) {
  const { stage } = things;
  const aspect = stage.width / stage.height;
  const phone = aspect < 1.25;
  const size = Math.min(1, (HIGH * aspect * (phone ? 0.86 : 0.4)) / 2.1);
  const spin = 0.5 + s * 0.07 + pointer.x * 0.4 + go * 1.6;

  const floors = Array.from({ length: FLOORS + 1 }, (_, i) => {
    const come = clamp((s - 0.05 - i * 0.065) / 0.7);
    const turn = ease(s - things.danced - i * 0.05, 0, 1.3) * TAU;
    const wave = Math.sin(clamp((s - things.danced - i * 0.05) / 1.3) * Math.PI);
    const k = settle(come);
    return {
      here: come > 0,
      model: pose([0, (0.03 + i * STEP + (1 - k) * 1.5) * size, 0], [0, spin + i * TWIST + (1 - come) ** 2 * 2.6 + turn, 0], size * (0.55 + 0.45 * k) * (1.06 - i * 0.012) * (1 + wave * 0.05)),
      open: 0.1 + 0.9 * ease(s, 0.5 + i * 0.065, 1.9 + i * 0.065),
    };
  });
  const tower = () => {
    floors.forEach(({ here, model, open }, i) => {
      if (!here) return;
      stage.solid(things.slab, model, { base: [1, 0.965, 0.91], rough: 0.3 });
      if (i < FLOORS) {
        if (!stage.casting) stage.solid(things.edge, model, GOLD);
        stage.solid(things.core, model, { base: [1, 0.9, 0.76], rough: 0.2, look: 'windows', office: true, grid: [0.092, STEP, 0.009, 0.16] });
      }
      if (i === 0) return;
      stage.petals(i === FLOORS ? things.roof : things.terraces[i % 3], model, { time: s + i, open });
    });
    if (floors[FLOORS].here) stage.solid(things.mast, floors[FLOORS].model, GOLD);
  };
  const town = () => {
    stage.solid(things.stone, pose(), STONE);
    stage.solid(things.facades, pose(), { ...STONE, look: 'windows', grid: [0.058, 0.07, 0.014, 0.07], iris: 1 });
    stage.solid(things.trees, pose(), { ...STONE, base: [0.36, 0.46, 0.27], rough: 0.8 });
    stage.solid(things.landmark, pose([2.75, 0, -3.3], [0, 0.4, 0], 3.35), { ...STONE, base: [1, 0.72, 0.36], metal: 1, rough: 0.2 });
    stage.petals(things.beds, pose(), { time: s, open: 0.2 + 0.8 * ease(s, 0.2, 1.6) });
    stage.solid(things.plaza, pose(), { ...STONE, look: 'marble', grid: [0.32, 0.32, 0.006, 0], base: [1, 0.94, 0.86], rough: 0.24, fade: [0, 0, 0, 0] });
  };
  stage.cast({ centre: [0.2, 1.4, -0.4], half: [4.4, 3], deep: 7 }, () => {
    tower();
    town();
  });

  const near = FAR - go * 5.2;
  stage.begin({
    eye: [pointer.x * 0.5 - 0.4, (phone ? 4.1 : 3.7) - pointer.y * 0.35 - go * 1.2, near],
    look: [0, (phone ? 1.62 : 1.74) + go * 0.6, 0],
    fov: FOV,
    shift: [phone ? 0 : 0.4, 0],
    shadows: true,
  });
  // from the front to the back: what is hidden costs nothing
  tower();
  stage.solid(things.rings, pose(), GOLD);
  town();
  stage.solid(things.brass, pose(), { ...STONE, base: GOLD.base, metal: 1, rough: 0.2 });
  stage.solid(things.ground, pose(), { ...STONE, base: [0.98, 0.92, 0.83], soft: 0.005 });
  stage.dots(things.glow, { time: s, size: 0.34, centre: [0, 1.8, -3], spread: [9, 4.4, 1], base: [1, 0.86, 0.6], alpha: 0.4 * ease(s, 0, 0.8), crisp: 2 });
  stage.foil(things.drift, { time: s + 9, centre: [0.4, 2, 1], spread: [phone ? 4.4 : 7, 5, 3.4], amount: 0.7 * ease(s, 0.8, 2) });
  things.size = size;
}

/** A tap at x, y (pixels from the top left): the tower dances once round. Returns whether it was hit. */
export function tap(things, x, y, s) {
  const { stage, size } = things;
  if (!stage.view || s - things.danced < 2.2) return false;
  const [cx, top] = project(stage.view, [0, (TOP + 0.4) * size, 0], stage.width, stage.height);
  const [, foot] = project(stage.view, [0, 0, 0], stage.width, stage.height);
  if (y < top || y > foot || Math.abs(x - cx) > ((stage.height / HIGH) * WIDE + 14) * size) return false;
  things.danced = s;
  return true;
}
