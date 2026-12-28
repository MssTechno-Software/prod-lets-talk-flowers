// =====================================================
// DOOR SCENE — the doors to the new year, drawn for MidnightDoors.jsx.
//
// Two tall ivory doors under an arched window, in a frame of roses. Their four panels are plates that turn over
// with every day, hour, minute and second that passes. When the year begins the doors swing open; the visitor
// scrolls through them, out onto a terrace high above Toronto (doorCity.js).
// The floor is at y = 0, the front of the wall at z = 0; one unit is about 80 centimetres.
// =====================================================

import { boxes, ground, merge, sphere, tube } from '../../occasion/officeShapes.js';
import { board, lathe, loosePlan, pack, ring, rosePlan, seeded } from './bloomShapes.js';
import { GOLD, Stage, TAU, breath, clamp, dye, ease, lerp, multiply, pose } from './bloomStage.js';
import { buildCity, drawBuildings, paintCity } from './doorCity.js';

const FOV = 30;
const HALF = Math.tan((FOV * Math.PI) / 360);
const WIDE = 1.45; // half the width of the doorway
const SPRING = 3.05; // where its arch begins
const BACK = -0.2; // the doors stand a little back in the wall
const LEAF = [1.44, 2.97, 0.09]; // one door
const PLATE = [1.1, 1.2]; // one panel in it
const ROWS = [2.22, 0.86]; // the middle of the upper and the lower panels
const SWING = 2.3; // seconds the doors take
const TURN = 0.52; // seconds a panel takes to turn over
const END = [0, 2.66, -2.7]; // where the visitor stands in the end

export const LABELS = ['Days', 'Hours', 'Minutes', 'Seconds'];

const IVORY = { base: [1.04, 0.96, 0.84], rough: 0.34 };
const WALL = { base: [0.72, 0.77, 0.62], rough: 0.85 }; // pale sage
const MARBLE = { base: [1.02, 0.96, 0.88], rough: 0.16, look: 'marble', office: true, grid: [1.1, 1.1, 0.008, 0] };

// ---------------- shapes ----------------

/** The way round the doorway, from the floor on the right over the arch to the floor on the left: [x, y, out x, out y]. */
function doorway(steps = 48) {
  const line = [[WIDE, 0, 1, 0], [WIDE, SPRING, 1, 0]];
  for (let i = 1; i < steps; i += 1) {
    const a = (i / steps) * Math.PI;
    line.push([Math.cos(a) * WIDE, SPRING + Math.sin(a) * WIDE, Math.cos(a), Math.sin(a)]);
  }
  line.push([-WIDE, SPRING, -1, 0], [-WIDE, 0, -1, 0]);
  return line;
}

/** A moulding: a profile of [outwards, forwards] points carried along a line. */
function moulding(profile, line, closed = false) {
  const points = [];
  const faces = [];
  const n = line.length;
  for (let i = 1; i < profile.length; i += 1) {
    const [a, b] = [profile[i - 1], profile[i]];
    const size = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const [out, front] = [-(b[1] - a[1]) / size, (b[0] - a[0]) / size];
    const first = points.length;
    for (const [x, y, ox, oy] of line) for (const [d, z] of [a, b]) points.push([x + ox * d, y + oy * d, z, ox * out, oy * out, front, 0, 0]);
    for (let k = 0; k < (closed ? n : n - 1); k += 1) {
      const [p, q] = [first + k * 2, first + ((k + 1) % n) * 2];
      faces.push(p, p + 1, q, p + 1, q + 1, q);
    }
  }
  return pack(points, faces);
}

/** A rectangle to carry a moulding round, its corners mitred. */
const around = (x, y, w, h) => [[1, -1], [1, 1], [-1, 1], [-1, -1]].map(([i, j]) => [x + (i * w) / 2, y + (j * h) / 2, i, j]);

const curve = (from, to, steps, f) => Array.from({ length: steps + 1 }, (_, i) => f(from + ((to - from) * i) / steps));
const bead = (d, z, r, steps = 8) => curve(0, Math.PI, steps, (a) => [d - Math.cos(a) * r, z + Math.sin(a) * r]);

/** The wall with its arched opening. */
function wall(right, top) {
  const points = [];
  const faces = [];
  const add = (x, y) => points.push([x, y, 0, 0, 0, 1, x, y]) - 1;
  const quad = (a, b, c, d) => faces.push(a, b, c, a, c, d);
  const r = WIDE + 0.01;
  for (const side of [-1, 1]) quad(add(side * r, 0), add(side * right, 0), add(side * right, top), add(side * r, top));
  let last = null;
  for (let i = 0; i <= 48; i += 1) {
    const a = (i / 48) * Math.PI;
    const now = [add(Math.cos(a) * r, SPRING + Math.sin(a) * r), add(Math.cos(a) * r, top)];
    if (last) quad(last[0], last[1], now[1], now[0]);
    last = now;
  }
  return pack(points, faces);
}

/** Half a disc for the window above the doors; it shows a picture. */
function halfDisc(r) {
  const points = [[0, 0, 0, 0, 0, 1, 0.5, 1]];
  const faces = [];
  for (let i = 0; i <= 40; i += 1) {
    const a = (i / 40) * Math.PI;
    points.push([Math.cos(a) * r, Math.sin(a) * r, 0, 0, 0, 1, 0.5 + Math.cos(a) / 2, 1 - Math.sin(a)]);
    if (i) faces.push(0, i, i + 1);
  }
  return pack(points, faces);
}

const LYING = pose([0, 0, 0], [-Math.PI / 2, 0, 0]);

/** One door, its hinge at x = 0; both edges are alike, so it serves on either side. */
function leaf() {
  const [w, h, d] = LEAF;
  const stile = (w - PLATE[0]) / 2;
  const rails = [[0, ROWS[1] - PLATE[1] / 2], [ROWS[1] + PLATE[1] / 2, ROWS[0] - PLATE[1] / 2], [ROWS[0] + PLATE[1] / 2, h]];
  const frame = boxes([
    { at: [stile / 2, 0, 0], size: [stile, h, d] },
    { at: [w - stile / 2, 0, 0], size: [stile, h, d] },
    ...rails.map(([from, to]) => ({ at: [w / 2, from, 0], size: [PLATE[0] + 0.02, to - from, d - 0.012] })),
  ], 0.008);
  const trim = [[0, 0], [0, 0.02], ...bead(0.026, 0.02, 0.022, 6), [0.052, 0.012], [0.066, 0]];
  return merge([[frame], ...ROWS.map((y) => [moulding(trim, around(w / 2, y, PLATE[0], PLATE[1]), true), { at: [0, 0, d / 2 - 0.004] }])]);
}

// ---------------- pictures ----------------

const FIGURES = "Didot, 'Bodoni 72', 'Times New Roman', 'Noto Serif', serif";
const gilded = (pen, top, bottom) => {
  const gold = pen.createLinearGradient(0, top, 0, bottom);
  [[0, '#c08a2e'], [0.3, '#8f5d12'], [0.52, '#b27a22'], [0.75, '#7a4d0c'], [1, '#a36c1a']].forEach(([at, colour]) => gold.addColorStop(at, colour));
  return gold;
};

/** What stands on a panel: a number and its name, in applied gold. */
function plaque(pen, number, name) {
  const [w, h] = [512, 558];
  const paint = pen.createLinearGradient(0, 0, w, h);
  paint.addColorStop(0, '#fffaf0');
  paint.addColorStop(1, '#f5e9d4');
  pen.setTransform(1, 0, 0, 1, 0, 0);
  pen.shadowColor = 'transparent';
  pen.fillStyle = paint;
  pen.fillRect(0, 0, w, h);
  pen.strokeStyle = '#c59a4c';
  pen.lineWidth = 3;
  pen.strokeRect(27, 27, w - 54, h - 54);
  pen.lineWidth = 1.2;
  pen.strokeRect(36, 36, w - 72, h - 72);
  pen.textAlign = 'center';
  pen.textBaseline = 'alphabetic';
  // a light edge above and a shadow below: the figures stand out from the wood
  pen.font = `700 ${number.length > 2 ? 230 : 318}px ${FIGURES}`;
  pen.fillStyle = 'rgba(255, 255, 255, 0.95)';
  pen.fillText(number, w / 2 - 2.5, 372 - 3);
  pen.shadowColor = 'rgba(92, 52, 14, 0.5)';
  pen.shadowBlur = 9;
  pen.shadowOffsetX = 5;
  pen.shadowOffsetY = 7;
  pen.fillStyle = gilded(pen, 150, 380);
  pen.fillText(number, w / 2, 372);
  pen.shadowColor = 'transparent';
  pen.fillStyle = '#6d4611';
  pen.font = "700 50px 'Plus Jakarta Sans', sans-serif";
  if ('letterSpacing' in pen) pen.letterSpacing = '7px';
  pen.fillText(name.toUpperCase(), w / 2 + 3, 474);
  if ('letterSpacing' in pen) pen.letterSpacing = '0px';
}

/** The window above the doors, with the year on it. */
function yearGlass(year) {
  const paper = document.createElement('canvas');
  paper.width = 1024;
  paper.height = 512;
  const pen = paper.getContext('2d');
  const light = pen.createRadialGradient(512, 512, 30, 512, 512, 520);
  [[0, '#fffdf6'], [0.42, '#fff6e2'], [0.75, '#ffeccb'], [1, '#fbdcae']].forEach(([at, colour]) => light.addColorStop(at, colour));
  pen.fillStyle = light;
  pen.fillRect(0, 0, 1024, 512);
  pen.textAlign = 'center';
  pen.font = `700 176px ${FIGURES}`;
  pen.shadowColor = 'rgba(120, 72, 16, 0.4)';
  pen.shadowBlur = 8;
  pen.shadowOffsetY = 4;
  pen.fillStyle = gilded(pen, 330, 470);
  pen.fillText(String(year), 512, 462);
  return paper;
}

// ---------------- flowers ----------------

/** Roses all round the doorway, largest at the top, and leaves between them. */
function garland(phone) {
  const next = seeded(27);
  const big = ['blush', 'ivory', 'rose', 'champagne', 'ivory', 'wine', 'blush', 'champagne', 'ivory', 'rose'].map(dye);
  const small = ['ivory', 'gold', 'blush', 'champagne', 'rose'].map(dye);
  const roses = [];
  const long = SPRING - 0.35 + (Math.PI * (WIDE + 0.2)) / 2; // from its lower end to the top
  const put = (way, side, off, size, more) => {
    const straight = SPRING - 0.35;
    const up = way < straight;
    const a = up ? 0 : (way - straight) / (WIDE + 0.2);
    const r = WIDE + 0.2 + off;
    const [x, y, ox, oy] = up ? [side * r, 0.35 + way, side, 0] : [side * Math.cos(a) * r, SPRING + Math.sin(a) * r, side * Math.cos(a), Math.sin(a)];
    roses.push({ at: [x, y, 0.13 + next() * 0.07], size, look: [ox * 0.45 + off * ox * 1.5 + (next() - 0.5) * 0.3, oy * 0.45 + off * oy * 1.5 + (next() - 0.5) * 0.3, 1], late: 1 - way / long, ...more });
  };
  const count = phone ? 19 : 23;
  for (const side of [-1, 1]) {
    for (let i = 0; i < count; i += 1) {
      const k = (i + 0.5 + (next() - 0.5) * 0.3) / count;
      put(k * long, side, (i % 2 ? 0.1 : -0.07) * (0.6 + k * 0.6), lerp(0.195, 0.27, k ** 1.3) * (0.88 + next() * 0.26), { colour: big[(i * 3 + (side > 0 ? 4 : 0)) % 10], petals: 19, leaves: 3 });
    }
    for (let i = 0; i < count * 0.8; i += 1) {
      const k = (i + 0.5) / (count * 0.8);
      put(k * long, side, (i % 2 ? -0.17 : 0.25) * (0.7 + k * 0.5), 0.1 + next() * 0.055, { colour: small[(i * 2 + (side > 0 ? 1 : 0)) % 5], petals: 11, leaves: 2 });
    }
  }
  return rosePlan(roses, 12);
}

const BALL = 0.43;
/** A little tree: a ball of roses on a stem, and a few more in its pot. */
function tree() {
  const next = seeded(61);
  const colours = ['ivory', 'blush', 'champagne', 'ivory', 'rose', 'blush'].map(dye);
  const roses = [];
  const count = 62;
  for (let i = 0; i < count; i += 1) {
    const y = 1 - (2 * (i + 0.5)) / count;
    const r = Math.sqrt(1 - y * y);
    const a = i * 2.399963;
    const d = [Math.cos(a) * r, y, Math.sin(a) * r];
    if (d[2] < -0.3) continue; // nobody walks round it
    roses.push({ at: [d[0] * BALL, 1.72 + d[1] * BALL, d[2] * BALL], size: 0.125 + next() * 0.035, look: d, colour: colours[i % 6], petals: 14, leaves: i % 2 ? 2 : 0, late: next() * 0.7 });
  }
  for (let i = 0; i < 9; i += 1) {
    const a = (i / 9) * TAU;
    roses.push({ at: [Math.cos(a) * 0.2, 0.66 + next() * 0.03, Math.sin(a) * 0.2], size: 0.115, look: [Math.cos(a), 0.8, Math.sin(a) + 0.3], colour: colours[(i * 2) % 6], petals: 13, leaves: 3, late: next() * 0.7 });
  }
  return rosePlan(roses, 19);
}

// ---------------- the stage ----------------

export async function build(host, { year, phone }) {
  const fonts = document.fonts ? Promise.race([Promise.all(['700 50px "Plus Jakarta Sans"', '800 50px "Plus Jakarta Sans"', '400 50px "Great Vibes"'].map((font) => document.fonts.load(font, 'DAYS 0'))), new Promise((done) => setTimeout(done, 1200))]).catch(() => {}) : null;
  const [stage] = await Promise.all([Stage.open(host, { sharpest: phone ? 1.75 : 1.5, most: 2.6, needs: ['office'] }), fonts]);
  const plans = [];
  for (const plan of [() => garland(phone), tree, leaf]) {
    plans.push(plan());
    await breath();
  }
  const architrave = [[0, -0.36], [0, 0.05], [0.02, 0.07], [0.12, 0.07], [0.14, 0.045], [0.23, 0.045], ...bead(0.285, 0.045, 0.048), [0.35, 0.03], [0.36, 0]];
  const panel = [[-0.03, 0], ...bead(0, 0, 0.034), [0.05, 0], [0.13, 0], ...bead(0.15, 0, 0.018, 6), [0.17, 0]];
  const side = 11; // half the width of the room
  const pages = LABELS.map(() => [0, 1].map(() => Object.assign(document.createElement('canvas'), { width: 512, height: 558 })));
  const city = await buildCity(stage, { year, phone });
  const things = {
    stage,
    city,
    wall: stage.mesh(wall(side, 9)),
    frame: stage.mesh(moulding(architrave, doorway())),
    trims: stage.mesh(merge([
      ...[-1, 1].map((s) => [moulding(panel, around(s * 6.35, 2.95, 6.2, 4.3), true)]),
      ...[-1, 1].map((s) => [boxes([{ at: [s * (side + 1.81) / 2, 0, 0.03], size: [side - 1.81, 0.3, 0.07] }, { at: [s * (side + 1.81) / 2, 0.3, 0.02], size: [side - 1.81, 0.05, 0.05] }], 0.014)]),
      [boxes([{ at: [0, 2.985, BACK], size: [WIDE * 2, 0.125, 0.18] }], 0.02)],
    ])),
    step: stage.mesh(boxes([{ at: [0, 0, 0.2], size: [3.9, 0.1, 0.9] }], 0.02)),
    floor: stage.mesh(ground(side * 2, 20.2)),
    pool: stage.mesh(ground(7, 5)),
    leaf: stage.mesh(plans[2]),
    knob: stage.mesh(lathe([[0.0005, 0.13], [0.03, 0.128], [0.052, 0.11], [0.058, 0.088], [0.05, 0.064], [0.026, 0.05], [0.022, 0.02], [0.05, 0.012], [0.062, 0]], { around: 32, flat: true })),
    plate: stage.mesh(board(PLATE[0] - 0.02, PLATE[1] - 0.02)),
    glass: stage.mesh(halfDisc(WIDE + 0.01)),
    glassPicture: stage.picture(yearGlass(year)),
    bars: stage.mesh(merge([
      ...[0.2, 0.4, 0.6, 0.8].map((k) => [tube([0.72, WIDE].map((r) => [Math.cos(k * Math.PI) * r, Math.sin(k * Math.PI) * r, 0]), 0.015)]),
      [tube(curve(0, Math.PI, 40, (a) => [Math.cos(a) * 0.72, Math.sin(a) * 0.72, 0]), 0.02, 10)],
    ])),
    light: stage.mesh(board(WIDE * 2 + 0.6, SPRING + 0.4)),
    pot: stage.mesh(lathe([[0.001, 0], [0.2, 0], [0.215, 0.02], [0.2, 0.05], [0.12, 0.09], [0.11, 0.13], [0.2, 0.22], [0.27, 0.38], [0.29, 0.52], [0.325, 0.56], [0.33, 0.6], [0.3, 0.61], [0.27, 0.56], [0.001, 0.56]], { around: 48 })),
    band: stage.mesh(ring(0.292, 0.014, 56)),
    stem: stage.mesh(merge([[lathe([[0.034, 0.5], [0.028, 0.9], [0.032, 1.5]], { around: 14 })]])),
    heart: stage.mesh(sphere(BALL * 0.9, 28)),
    garland: stage.bunch(plans[0], 5, 5),
    tree: stage.bunch(plans[1], 4, 5),
    drift: stage.loose(loosePlan(phone ? 40 : 90, { seed: 6 })),
    thrown: stage.loose(loosePlan(phone ? 150 : 240, { seed: 9, ball: true, wide: [0.03, 0.055], long: [0.05, 0.11] })),
    glow: stage.loose(loosePlan(30, { seed: 23 })),
    swing: 0, // how far the doors are open: 0 … 1
    trip: 0, // how far the visitor has walked through them: 0 … 1
    since: 0, // seconds since they began to open
    calm: 0, // seconds without a late frame
    raised: 0, // how often the picture was made sharper again
    panels: LABELS.map((name, i) => ({
      name,
      pen: pages[i].map((page) => page.getContext('2d')),
      pictures: pages[i].map((page) => stage.picture(page)),
      shown: '',
      face: 0, // the side that is in front
      turn: 1,
    })),
  };
  return things;
}

/** Puts the numbers on the panels; one that has changed turns over. */
function count({ stage, panels }, numbers, passed, still) {
  panels.forEach((panel, i) => {
    panel.turn = Math.min(1, panel.turn + passed / TURN);
    if (panel.shown === numbers[i] || (panel.turn < 1 && !still)) return;
    const first = !panel.shown;
    panel.shown = numbers[i];
    panel.face = 1 - panel.face;
    const pen = panel.pen[panel.face];
    plaque(pen, panel.shown, panel.name);
    stage.picture(pen.canvas, panel.pictures[panel.face]);
    panel.turn = first || still ? 1 : 0;
  });
}

/** Both doors with their panels. */
function drawDoors(things, angle, tremble) {
  const { stage } = things;
  for (const side of [-1, 1]) {
    // the hinge is at the outer edge; the doors open away from the visitor
    const door = multiply(pose([side * WIDE, 0.012, BACK], [0, -side * (angle + tremble * (side > 0 ? 1 : 0.7)), 0]), pose([side < 0 ? 0.005 : -LEAF[0] - 0.005, 0, 0]));
    const on = (at, turn, size) => multiply(door, pose(at, turn, size));
    stage.solid(things.leaf, door, IVORY);
    if (!stage.casting) stage.solid(things.knob, on([side < 0 ? LEAF[0] - 0.085 : 0.085, 1.54, LEAF[2] / 2]), GOLD);
    ROWS.forEach((y, row) => {
      const panel = things.panels[row * 2 + (side < 0 ? 0 : 1)];
      const k = panel.turn;
      const roll = (k < 1 ? 1 - (1 - k) ** 3 * (1 + 2.2 * k) : 1) * Math.PI;
      const plate = multiply(on([LEAF[0] / 2, y, 0]), pose([0, 0, 0], [roll - Math.PI, 0, 0]));
      stage.solid(things.plate, multiply(plate, pose([0, 0, 0.014])), { picture: panel.pictures[panel.face], rough: 0.3 });
      if (k < 1) stage.solid(things.plate, multiply(plate, pose([0, 0, -0.014], [Math.PI, 0, 0])), { picture: panel.pictures[1 - panel.face], rough: 0.3 });
    });
  }
}

/**
 * While the page is still loading, frames come late and the stage draws fewer pixels (Stage.pace). Once they have come
 * in time for a while it gets them back, a few times at most, so a slow device keeps the smooth picture it settled on.
 */
function sharpen(things, passed) {
  const { stage } = things;
  things.calm = passed > 0 && passed < 0.022 ? things.calm + passed : 0;
  if (things.calm < 1.2 || stage.quality >= 1 || things.raised >= 5) return;
  stage.quality = Math.min(1, stage.quality / 0.85);
  stage.measure();
  things.calm = 0;
  things.raised += 1;
}

const TREES = [[-2.42, 0.02, 0.62], [2.42, 0.02, 0.62]];

function drawTree(things, at, s, open) {
  const { stage } = things;
  const tree = pose(at, [0, at[0] < 0 ? 0.25 : -0.25, 0]);
  stage.solid(things.pot, tree, { base: [1.05, 0.98, 0.88], rough: 0.2 });
  stage.solid(things.stem, tree, { base: [0.3, 0.19, 0.09], rough: 0.7 });
  stage.solid(things.heart, multiply(tree, pose([0, 1.72, 0])), { base: [0.13, 0.2, 0.08], rough: 0.9 });
  stage.petals(things.tree, tree, { time: s, open });
  if (!stage.casting) stage.solid(things.band, multiply(tree, multiply(pose([0, 0.5, 0]), LYING)), GOLD);
}

/**
 * Draws one moment.
 * @param {object} now
 * @param {number} now.s  seconds since the scene began
 * @param {number} now.passed  seconds since the last picture
 * @param {string[]} now.numbers  days, hours, minutes and seconds as they stand on the doors
 * @param {number} now.close  0 … 1: how near midnight is, over the last ten seconds
 * @param {boolean} now.open  the year has begun
 * @param {number} now.walk  0 … 1: how far the visitor has walked through the open doors
 * @param {boolean} now.still  reduced motion
 */
export function paint(things, { s, passed, pointer, numbers, close, open, walk, still, phone }) {
  const { stage } = things;
  count(things, numbers, passed, still);
  // first the doors, then the walk
  things.since = open ? things.since + passed : things.swing > 0 ? things.since : 0;
  things.swing = still ? Number(open) : clamp(things.swing + (open ? passed : -passed * 1.35) / SWING);
  const goal = still ? walk : walk * ease(things.swing, 0.35, 0.95); // nobody walks into a closed door
  things.trip = still || !open || Math.abs(goal - things.trip) < 0.0003 ? goal : lerp(things.trip, goal, 1 - Math.exp(-passed / 0.16));
  sharpen(things, passed);
  const { swing, since, trip } = things;
  const wide = swing < 0.5 ? 4 * swing ** 3 : 1 - (-2 * swing + 2) ** 3 / 2;
  const angle = wide * 1.86;
  const tremble = open || !close ? 0 : Math.sin(s * 34) * 0.004 * ease(close, 0.65, 1) + 0.03 * ease(close, 0.2, 1);
  const light = Math.max(wide, close * 0.6);
  const bloom = 0.42 + 0.12 * Math.sin(s * 0.3) * (still ? 0 : 1) * (1 - light) + 0.6 * Math.max(wide, close * 0.75);

  // on wide screens the words stand beside the doors, on upright ones below
  // (there the picture grows down to the edge of the screen when the doors open: the doors stay where they were)
  const box = phone ? Math.min(stage.width * 1.22, 860) : stage.height;
  const high = phone ? Math.max(5.7, (5.5 * box) / stage.width) : 5.95;
  const far = high / (2 * HALF);
  const fov = (Math.atan((HALF * stage.height) / box) * 360) / Math.PI;
  const middle = phone ? 2.42 : 2.5;
  const way = lerp(trip, trip * trip * (3 - 2 * trip), 0.6); // follows the scrolling, and arrives softly
  const free = 1 - 0.7 * ease(way, 0.35, 0.8) * (1 - ease(way, 0.85, 1)); // no looking round in the doorway itself
  const steps = Math.sin(way * 21) * 0.022 * Math.sin(trip * Math.PI);
  const eye = [
    pointer.x * 0.55 * free + (still ? 0 : Math.sin(s * 0.16) * 0.22 * ease(trip, 0.9, 1)),
    lerp(middle - 0.25, END[1], ease(way, 0.7, 1)) - pointer.y * 0.25 * free + steps,
    lerp(far, END[2], way),
  ];
  const outside = eye[2] < -0.35; // through the wall

  const solids = () => {
    if (!outside) {
      stage.solid(things.frame, pose(), IVORY);
      stage.solid(things.step, pose(), MARBLE);
      stage.petals(things.garland, pose(), { time: s, open: bloom });
    }
    if (eye[2] > -1.9) drawDoors(things, angle, tremble);
    if (!outside) for (const at of TREES) drawTree(things, at, s, 0.5 + 0.5 * bloom);
  };
  if (!outside) stage.cast({ centre: [0, 2.35, 0], half: [3.4, 3.1], deep: 5 }, solids);
  else if (stage.lamp !== things.cityLamp || stage.desk.shadowOf !== stage) {
    // buildings stand still: their shadows are drawn once, and again only after another scene has used the shadow picture
    const before = stage.lamp;
    stage.cast({ centre: [-1, -1, -29], half: [19, 13], deep: 32 }, () => drawBuildings(stage, things.city));
    if (stage.lamp !== before) things.cityLamp = stage.lamp;
  }

  const over = ease(way, 0.55, 1);
  const lift = lerp((middle - 0.06 - (middle - 0.25)) / far, 0.075, over); // looks up a little, in the end over the roofs
  stage.begin({
    eye,
    look: [eye[0] - (pointer.x * 0.45 * free * 10) / far, eye[1] + lift * 10 + pointer.y * 0.2 * (1 - over), eye[2] - 10],
    fov: lerp(fov, phone ? Math.max(50, fov * 1.25) : 42, ease(way, 0.35, 1)),
    shift: [lerp(phone ? 0 : -0.4, phone ? 0.24 : 0, ease(way, 0.25, 0.85)), (1 - box / stage.height) * (1 - ease(way, 0.2, 0.8))],
    shadows: true,
  });

  // the room first: what its wall hides of the city costs nothing
  const below = new Float32Array([1, 0, 0, 0, 0, -1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
  if (!outside) {
    stage.solid(things.wall, pose(), { ...WALL, soft: 0.012 });
    stage.solid(things.trims, pose(), { ...WALL, base: [1, 0.91, 0.78], rough: 0.6 });
    stage.solid(things.glass, pose([0, SPRING + 0.04, BACK]), { picture: things.glassPicture, rough: 0.12 });
  }
  solids();
  if (!outside) {
    for (const at of TREES) stage.solid(things.pot, multiply(below, pose(at)), { base: [1.05, 0.98, 0.88], rough: 0.2 });
    stage.solid(things.wall, below, WALL);
  }

  // ---- behind the doors
  if (wide > 0.001) {
    if (!phone) for (const at of [[-3.1, 0, -6.7], [3.1, 0, -6.7]]) drawTree(things, at, s, 1);
    paintCity(stage, things.city, { s, passed, since, there: way, still, phone });
  }
  if (!outside) {
    // the light that waits behind them
    stage.solid(things.light, pose([0, (SPRING + 0.4) / 2 - 0.1, BACK - 0.75]), { base: [7, 5.8, 4], rough: 1, alpha: 1 - ease(wide, 0.03, 0.55) });
    // the floor mirrors the doors
    stage.solid(things.floor, pose([0, 0, 9.8]), { ...MARBLE, alpha: 0.84, soft: 0.01 });
    stage.solid(things.glass, pose([0, SPRING + 0.04, BACK + 0.004]), { base: [3, 2.5, 1.7], rough: 1, alpha: 0.42 * light });
    stage.solid(things.bars, pose([0, SPRING + 0.04, BACK + 0.02]), GOLD);
    // light falls out of the doorway
    if (light > 0.01) stage.solid(things.pool, pose([0, 0.006, 2.3]), { base: [2.6, 2.1, 1.35], rough: 1, office: true, alpha: 0.7 * light, fade: [0, 0.3, 0.2, 1.4 + 1.3 * light] });
    stage.dots(things.glow, { time: s, size: 0.1, centre: [0, 2.4, 0.9], spread: [4.4, 4.8, 1.4], base: [1, 0.78, 0.36], alpha: (0.5 + 0.5 * light) * (1 - way), crisp: 1 });
  }
  // confetti: in the room, thrown as the doors open, and in the air over the terrace
  stage.foil(things.drift, { time: s + 20, centre: [(phone ? 0 : 1.8) * (1 - over), 2.5 + over * 0.6, Math.min(1.4, eye[2] - 2.9)], spread: [phone ? 6 : 11, 6, 2.4], amount: 0.08 + (outside ? 0.42 : 0.75) * wide });
  stage.foil(things.thrown, { time: s, age: open && !still ? (since - 0.55) / 4.6 : 0, thrown: true, centre: [0, 2.1, Math.min(0.3, eye[2] - 2.7)], spread: [4.4, 3.2, 2.2], weight: 4.2 });
}
