import { balloonDigit, coupe, curl, loosePlan, rosePlan, seeded } from '../home/newyear/bloomShapes.js';
import { GOLD, Stage, TAU, breath, clamp, dye, ease, lerp, pose } from '../home/newyear/bloomStage.js';
import { boxes, ground, merge, oval, sphere, tube } from './officeShapes.js';

// =====================================================
// FLOORS MODEL — the scene of "Every Floor in Bloom" (FloorsStory.jsx): a building in cross-section, and a glass
// lift that carries flowers up through one working day. Lobby, boardroom, a team with something to celebrate,
// and a party on the roof. Measured in metres: the rooms are 5.2 wide and open towards us at z = 0.
// Everything is a pure function of the scroll position `p` (0 … 1) and of the clock `t`.
// =====================================================

const FOV = 28;
const HALF = Math.tan((FOV * Math.PI) / 360);
const RISE = 3.2; // from floor to floor
const LEFT = -2.6;
const RIGHT = 2.6;
const BACK = -3.3;
const LIFT = -3.3; // the middle of the lift
export const FLOORS = 4;

// The story: when the lift stands at each floor, and where each floor is best seen
export const STOPS = [0, 0.24, 0.47, 0.7, 1];
export const PARTS = [0, 0.13, 0.36, 0.59, 0.82]; // where each part of the words begins
const HOURS = [9, 11, 15, 18];
const RIDE = [[0, 0], [0.3, 0], [0.41, 1], [0.53, 1], [0.64, 2], [0.76, 2], [0.89, 3], [1, 3]];

/** Where the lift is: 0 the lobby … 3 the roof. */
export function liftAt(p) {
  let i = 0;
  while (i < RIDE.length - 2 && RIDE[i + 1][0] < p) i += 1;
  const [[a, from], [b, to]] = [RIDE[i], RIDE[i + 1]];
  return lerp(from, to, ease(p, a, b));
}

/** The time of day when the lift is there. */
export const hourAt = (lift) => {
  const i = Math.min(FLOORS - 2, Math.floor(lift));
  return lerp(HOURS[i], HOURS[i + 1], lift - i);
};

/** The colours of the sky through the day: [above, at the horizon]. */
const SKY = [
  [[0, [221, 233, 236]], [0.35, [205, 226, 236]], [0.62, [226, 232, 230]], [0.86, [243, 213, 190]], [1, [240, 200, 178]]],
  [[0, [253, 246, 234]], [0.35, [250, 247, 238]], [0.62, [253, 243, 226]], [0.86, [255, 231, 196]], [1, [255, 224, 184]]],
];
export const skyAt = (p) =>
  SKY.map((line) => {
    let i = 0;
    while (i < line.length - 2 && line[i + 1][0] < p) i += 1;
    const k = clamp((p - line[i][0]) / (line[i + 1][0] - line[i][0]));
    return `rgb(${line[i][1].map((v, n) => Math.round(lerp(v, line[i + 1][1][n], k))).join(' ')})`;
  });

// ---------------- materials ----------------

const IVORY = { base: [1.08, 1.01, 0.915], rough: 0.45 };
const LINEN = { base: [1.1, 1.05, 0.98], rough: 0.85 };
const SAGE = { base: [0.4, 0.5, 0.4], rough: 0.85 };
const GREEN = { base: [0.07, 0.18, 0.13], rough: 0.55 };
const DARK = { base: [0.07, 0.075, 0.075], rough: 0.22 };
const BRASS = { ...GOLD, rough: 0.17 };
const WALNUT = { base: [0.42, 0.22, 0.115], rough: 0.32, look: 'wood', office: true, grid: [9, 9, 0, 0] };
const OAK = { base: [0.86, 0.63, 0.41], rough: 0.4, look: 'wood', office: true, grid: [1.3, 0.17, 0.0035, 0] };
const MARBLE = { base: [1, 0.96, 0.9], rough: 0.14, look: 'marble', office: true, grid: [1.05, 1.05, 0.006, 0] };

// ---------------- flowers ----------------

const palette = (names) => names.map(dye);

/** A rounded bouquet, its middle at 0: [x, y, z, radius, roses, size]. */
function dome([x, y, z], radius, count, size, colours, next, flat = 0.8) {
  return Array.from({ length: count }, (_, i) => {
    const up = 1 - ((i + 0.5) / count) * 1.35; // a little more than the upper half
    const r = Math.sqrt(Math.max(0, 1 - up * up));
    const a = i * 2.399963;
    return {
      at: [x + Math.cos(a) * r * radius, y + up * radius * flat, z + Math.sin(a) * r * radius],
      size: size * (0.85 + next() * 0.32),
      look: [Math.cos(a) * r, up * 0.9 + 0.25, Math.sin(a) * r + 0.35],
      colour: colours[Math.floor(next() * colours.length)],
      petals: 19,
      leaves: i % 2 ? 4 : 2,
    };
  });
}

/** Leaves only, for plants. */
const leaves = ([x, y, z], radius, count, size, next) =>
  Array.from({ length: count }, (_, i) => {
    const up = 1 - ((i + 0.5) / count) * 1.7;
    const r = Math.sqrt(Math.max(0, 1 - up * up));
    const a = i * 2.399963;
    return { at: [x + Math.cos(a) * r * radius, y + up * radius, z + Math.sin(a) * r * radius], size: size * (0.8 + next() * 0.5), look: [Math.cos(a) * r, up + 0.3, Math.sin(a) * r + 0.3], colour: 6, petals: 0, leaves: 5 };
  });

function flowers() {
  const next = seeded(83);
  const soft = palette(['ivory', 'ivory', 'blush', 'champagne', 'ivory', 'blush']);
  const warm = palette(['rose', 'blush', 'ivory', 'wine', 'champagne', 'blush']);
  const table = Array.from({ length: 24 }, (_, i) => {
    const x = ((i + 0.5) / 24 - 0.5) * 2.3;
    return { at: [x, 0.84 + next() * 0.05, -1.55 + (next() - 0.5) * 0.2], size: 0.085 + next() * 0.045, look: [(next() - 0.5) * 0.9, 1, 0.75], colour: soft[i % 6], petals: 19, leaves: 5 };
  });
  const chart = [];
  for (let bar = 0; bar < 5; bar += 1) for (let k = 0; k <= bar + 1; k += 1) chart.push({ at: [1.02 + bar * 0.27, 1.13 + k * 0.172, BACK + 0.13], size: 0.093, look: [0, 0.12, 1], colour: warm[(bar + k) % 6], petals: 18, leaves: k ? 0 : 3, late: Math.min(1, (bar * 1.7 + k) / 11) });
  const arch = Array.from({ length: 46 }, (_, i) => {
    const a = (i / 45) * Math.PI;
    const wide = 1.12 + (next() - 0.5) * 0.12;
    return { at: [0.55 + Math.cos(a) * wide, 1.25 + Math.sin(a) * wide, -2.7 + (next() - 0.5) * 0.14], size: 0.12 + next() * 0.07, look: [Math.cos(a) * 0.7, Math.sin(a) * 0.7, 1], colour: soft[Math.floor(next() * 6)], petals: 19, leaves: 4 };
  });
  for (const side of [-1, 1]) for (let i = 0; i < 9; i += 1) arch.push({ at: [0.55 + side * (1.12 + (next() - 0.5) * 0.2), 0.1 + i * 0.13, -2.66 + (next() - 0.5) * 0.2], size: 0.11 + next() * 0.06, look: [side * 0.4, 0.3, 1], colour: soft[i % 6], petals: 19, leaves: 4 });
  return {
    lobby: [...dome([0.95, 1.62, -1.75], 0.43, 34, 0.15, soft, next), ...leaves([0.95, 1.55, -1.8], 0.5, 9, 0.2, next), ...dome([-1.55, 0.72, -1.2], 0.13, 8, 0.075, warm, next)],
    plants: [...leaves([2.18, 1.3, -2.6], 0.48, 34, 0.24, next), ...leaves([-2.2, 0.95, -2.75], 0.34, 24, 0.2, next)],
    board: table,
    chart,
    team: [[-0.98, 0.98], [0.5, 0.98], [1.95, 0.98]].map(([x, y], i) => dome([x, y + 0.06, -1.5], 0.17, 13, 0.09, i === 1 ? warm : soft, next)),
    cake: dome([0, 0, 0], 0.09, 7, 0.06, warm, next, 0.6),
    roof: arch,
    tables: dome([0, 0, 0], 0.24, 17, 0.115, soft, next),
    hedge: Array.from({ length: 26 }, (_, i) => ({ at: [LEFT + 0.15 + (i / 25) * 5, 0.52 + next() * 0.08, BACK + 0.16 + next() * 0.1], size: 0.12 + next() * 0.06, look: [(next() - 0.5) * 0.8, 0.7, 1], colour: soft[i % 6], petals: i % 3 ? 17 : 0, leaves: 5 })),
    trolley: [...dome([-0.17, 0.93, 0.05], 0.18, 13, 0.095, soft, next), ...dome([0.2, 0.9, -0.03], 0.15, 11, 0.085, warm, next)],
  };
}

// ---------------- furniture ----------------

const vase = (wide, high, neck = 0.6) => oval([[0.001, 0], [0.62, 0], [0.8, 0.05 * high], [1, 0.4 * high], [neck, 0.86 * high], [neck * 1.12, high], [neck * 1.05, high], [neck * 0.94, 0.86 * high]], wide, wide, 32);

/** An office chair for the boardroom, looking along z: [soft parts, brass legs]. */
function chair(x, z, turn, y = 0) {
  const [c, s] = [Math.cos(turn), Math.sin(turn)];
  const at = (dx, dy, dz) => [x + dx * c + dz * s, y + dy, z + dz * c - dx * s];
  return {
    soft: [
      { at: at(0, 0.42, 0), size: [0.5, 0.09, 0.48], turn, edge: 0.035 },
      { at: at(0, 0.5, -0.23), size: [0.48, 0.48, 0.07], turn, edge: 0.03 },
      { at: at(-0.27, 0.5, -0.02), size: [0.05, 0.16, 0.4], turn, edge: 0.02 },
      { at: at(0.27, 0.5, -0.02), size: [0.05, 0.16, 0.4], turn, edge: 0.02 },
    ],
    legs: [[-0.2, 0.18], [0.2, 0.18], [-0.2, -0.2], [0.2, -0.2]].map(([dx, dz]) => ({ at: at(dx, 0, dz), size: [0.022, 0.43, 0.022], turn })),
  };
}

const chairs = (list, y) => {
  const made = list.map(([x, z, turn]) => chair(x, z, turn, y));
  return { soft: made.flatMap((one) => one.soft), legs: made.flatMap((one) => one.legs) };
};

/** A window wall: [brass or ivory bars, sill]. */
function windows(from, to, step, y0 = 0, y1 = RISE - 0.3) {
  const bars = [];
  const count = Math.round((to - from) / step);
  for (let i = 0; i <= count; i += 1) bars.push({ at: [from + ((to - from) * i) / count, y0, BACK], size: [0.045, y1 - y0, 0.07] });
  for (const y of [y0, y0 + (y1 - y0) * 0.72, y1 - 0.05]) bars.push({ at: [(from + to) / 2, y, BACK], size: [to - from + 0.045, 0.05, 0.07] });
  return bars;
}

/** The far city, soft in the light behind the building. */
function skyline() {
  const next = seeded(61);
  const list = [];
  for (let i = 0; i < 120; i += 1) {
    const far = next();
    const x = (next() - 0.5) * lerp(34, 62, far);
    const h = (1.6 + next() ** 2 * 11) * lerp(0.8, 1.25, far);
    const [w, d] = [1 + next() * 1.6, 1 + next() * 1.2];
    const z = lerp(-17, -36, far);
    list.push({ at: [x, -1, z], size: [w, h, d] });
    if (h > 6) list.push({ at: [x, h - 1, z], size: [w * 0.6, h * 0.22, d * 0.6] });
  }
  return list.sort((a, b) => b.at[2] - a.at[2]); // the front ones first: they hide the others
}

/** A brass plate with words. */
function sign(width, height, draw) {
  const paper = document.createElement('canvas');
  paper.width = width;
  paper.height = height;
  const pen = paper.getContext('2d');
  pen.textAlign = 'center';
  pen.textBaseline = 'middle';
  draw(pen, width, height);
  return paper;
}
const greeting = () =>
  sign(1024, 340, (pen, w, h) => {
    const gold = pen.createLinearGradient(0, 0, w, h);
    [[0, '#edc06a'], [0.4, '#fdeab4'], [1, '#e2ae55']].forEach(([at, colour]) => gold.addColorStop(at, colour));
    pen.fillStyle = gold;
    pen.fillRect(0, 0, w, h);
    pen.strokeStyle = '#8a5a16';
    pen.lineWidth = 5;
    pen.strokeRect(20, 20, w - 40, h - 40);
    pen.fillStyle = '#4b2c06';
    pen.font = "400 170px 'Great Vibes', cursive";
    pen.fillText('Good Morning', w / 2, h * 0.5);
  });

export const fonts = ["400 64px 'Great Vibes'"];

/** Everything the scene is made of. */
export async function build(host, { phone = false } = {}) {
  const opening = Stage.open(host, { sharpest: phone ? 1.6 : 1.5, most: 1.4, needs: ['office', 'special'] });
  opening.catch(() => {}); // reported by the await below
  const plans = flowers();
  await breath();
  const bunches = {};
  for (const [name, plan] of Object.entries(plans)) {
    bunches[name] = Array.isArray(plan[0]) ? plan.map((one, i) => rosePlan(one, i + 4)) : rosePlan(plan, 6);
    await breath();
  }
  const [one, nought] = [balloonDigit('1'), balloonDigit('0')];
  const stage = await opening;
  await breath();
  const box = (list, bevel) => stage.mesh(boxes(list, bevel));
  const solid = (material, mesh) => ({ ...material, mesh });
  const lobbySeats = [[-2.05, -1.35, 0.9], [-1.0, -1.35, -0.9]];
  const boardSeats = chairs([[-1.35, -2.3, 0], [-0.45, -2.3, 0], [0.45, -2.3, 0], [-2.05, -1.55, Math.PI / 2], [2.05, -1.55, -Math.PI / 2]]);
  const teamSeats = chairs([[-1.35, -2.15, 0.3], [0.15, -2.15, -0.2], [1.6, -2.15, 0.15]]);
  const desks = [-1.35, 0.12, 1.6];
  const cup = coupe();
  const shell = {
    slab: box([{ at: [0, -0.3, BACK / 2 + 0.02], size: [5.36, 0.3, 3.4], edge: 0.01 }]),
    trim: box([{ at: [0, -0.3, 0.05], size: [5.38, 0.045, 0.03] }, { at: [0, -0.045, 0.05], size: [5.38, 0.045, 0.03] }], 0.005),
    wall: box([{ at: [RIGHT + 0.06, 0, BACK / 2], size: [0.12, RISE - 0.3, 3.3], edge: 0.008 }]),
    rail: box([{ at: [LEFT + 0.02, 0, BACK + 0.5], size: [0.1, RISE - 0.3, 1], edge: 0.008 }, { at: [LEFT + 0.02, 2.3, -1.25], size: [0.1, RISE - 2.6, 2.5], edge: 0.008 }]),
  };
  await breath();

  const rooms = [
    // the lobby
    [
      solid(MARBLE, stage.mesh(ground(5.2, 3.3))),
      solid(WALNUT, box([{ at: [0.85, 0, BACK + 0.02], size: [3.5, RISE - 0.3, 0.05] }, ...Array.from({ length: 30 }, (_, i) => ({ at: [-0.84 + i * 0.1165, 0, BACK + 0.08], size: [0.06, RISE - 0.3, 0.07], edge: 0.01 }))])),
      solid(IVORY, box([...windows(LEFT, -0.92, 0.84), { at: [0.95, 0.06, -1.85], size: [2.3, 0.94, 0.62], edge: 0.03 }, ...Array.from({ length: 38 }, (_, i) => ({ at: [-0.155 + i * 0.0597, 0.08, -1.53], size: [0.036, 0.88, 0.04], edge: 0.014 }))])),
      solid(WALNUT, box([{ at: [0.95, 1, -1.82], size: [2.44, 0.045, 0.76] }])),
      solid(BRASS, box([{ at: [0.95, 0, -1.85], size: [2.2, 0.06, 0.56] }, { at: [0.95, 0.985, -1.44], size: [2.46, 0.022, 0.02] }], 0.004)),
      solid(BRASS, stage.mesh(merge([
        ...[-1.95, -1.55, -1.15].map((x, i) => [sphere(0.1), { at: [x, 2.05 + (i % 2) * 0.24, -1.3] }]), // lamps
        ...[-1.95, -1.55, -1.15].map((x, i) => [tube([[x, 2.13 + (i % 2) * 0.24, -1.3], [x, 2.9, -1.3]], 0.006, 6)]),
        [oval([[0.001, 0.5], [1, 0.5], [1, 0.47], [0.001, 0.47]], 0.3, 0.3, 40), { at: [-1.55, 0, -1.2] }],
        [oval([[0.8, 0], [0.12, 0.03], [0.1, 0.47]], 0.24, 0.24, 32), { at: [-1.55, 0, -1.2] }],
      ]))),
      solid({ ...SAGE, base: [0.62, 0.66, 0.55] }, stage.mesh(merge([[oval([[1, 0], [0.99, 0.015], [0.001, 0.015]], 1.05, 0.95, 60), { at: [-1.5, 0, -1.25] }]]))),
      solid(SAGE, box(lobbySeats.flatMap(([x, z, turn]) => {
        const [c, s] = [Math.cos(turn), Math.sin(turn)];
        const at = (dx, dy, dz) => [x + dx * c + dz * s, dy, z + dz * c - dx * s];
        return [{ at: at(0, 0.14, 0.03), size: [0.52, 0.24, 0.56], turn, edge: 0.06 }, { at: at(0, 0.14, -0.27), size: [0.66, 0.58, 0.14], turn, edge: 0.06 }, { at: at(-0.31, 0.14, 0), size: [0.13, 0.38, 0.62], turn, edge: 0.055 }, { at: at(0.31, 0.14, 0), size: [0.13, 0.38, 0.62], turn, edge: 0.055 }];
      }))),
      solid(DARK, box([{ at: [1.62, 1.09, -1.92], size: [0.5, 0.32, 0.025] }, { at: [1.62, 1.045, -1.94], size: [0.05, 0.1, 0.04] }], 0.006)),
      solid({ rough: 0.35, picture: stage.picture(greeting()) }, null),
      solid(IVORY, stage.mesh(merge([[vase(0.24, 0.62, 0.8), { at: [2.18, 0, -2.6] }], [vase(0.2, 0.42, 0.8), { at: [-2.2, 0, -2.75] }], [vase(0.055, 0.17), { at: [-1.55, 0.5, -1.2] }]]))),
    ],
    // the boardroom
    [
      solid(OAK, stage.mesh(ground(5.2, 3.3))),
      solid(BRASS, box(windows(LEFT, RIGHT, 1.04), 0.006)),
      solid(WALNUT, stage.mesh(merge([[oval([[0.001, 0.72], [0.97, 0.72], [1, 0.74], [1, 0.765], [0.985, 0.78], [0.001, 0.78]], 1.68, 0.56, 90), { at: [0, 0, -1.55] }]]))),
      solid(BRASS, stage.mesh(merge([-0.85, 0.85].map((x) => [oval([[1, 0], [1, 0.025], [0.3, 0.06], [0.24, 0.4], [0.4, 0.72]], 0.3, 0.26, 36), { at: [x, 0, -1.55] }])))),
      solid(GREEN, box(boardSeats.soft)),
      solid(BRASS, box(boardSeats.legs, 0.004)),
      solid(DARK, box([{ at: [1.56, 0.94, BACK + 0.06], size: [1.62, 1.28, 0.05] }], 0.012)),
      solid(LINEN, box([[-1.2, -1.86], [-0.42, -1.88], [0.42, -1.88], [1.25, -1.3], [-1.2, -1.24], [0, -1.18]].map(([x, z], i) => ({ at: [x, 0.78, z], size: [0.2, 0.012, 0.27], turn: i * 0.35 - 0.6 })), 0.003)),
      solid({ look: 'glass' }, stage.mesh(merge([[-0.98, -1.8], [-0.2, -1.92], [0.68, -1.86], [0.95, -1.2], [-0.72, -1.16]].map(([x, z]) => [oval([[0.001, 0.004], [0.85, 0], [1, 0.13], [0.94, 0.13], [0.8, 0.012]], 0.036, 0.036, 20), { at: [x, 0.78, z] }])))),
      solid(BRASS, stage.mesh(merge([[tube(Array.from({ length: 41 }, (_, i) => [Math.cos((i / 40) * TAU) * 1.15, 2.2, -1.55 + Math.sin((i / 40) * TAU) * 0.34]), 0.016)], ...[-0.8, 0.8].map((x) => [tube([[x, 2.2, -1.55], [x, 2.9, -1.55]], 0.005, 6)])]))),
    ],
    // the team
    [
      solid(OAK, stage.mesh(ground(5.2, 3.3))),
      solid(IVORY, box([...windows(LEFT, RIGHT, 0.866), ...desks.flatMap((x) => [{ at: [x - 0.56, 0, -1.55], size: [0.05, 0.72, 0.6] }, { at: [x + 0.56, 0, -1.55], size: [0.05, 0.72, 0.6] }])])),
      solid(WALNUT, box(desks.map((x) => ({ at: [x, 0.72, -1.55], size: [1.26, 0.04, 0.7] })))),
      solid(DARK, box(desks.flatMap((x) => [{ at: [x - 0.18, 0.86, -1.68], size: [0.56, 0.35, 0.02] }, { at: [x - 0.18, 0.76, -1.7], size: [0.05, 0.12, 0.03] }, { at: [x - 0.18, 0.76, -1.7], size: [0.2, 0.01, 0.14] }]), 0.006)),
      solid({ ...SAGE, base: [0.63, 0.42, 0.38] }, box(teamSeats.soft)),
      solid(BRASS, box(teamSeats.legs, 0.004)),
      solid({ look: 'glass' }, stage.mesh(merge(desks.map((x) => [vase(0.085, 0.2, 0.7), { at: [x + 0.37, 0.76, -1.5] }])))),
      solid(LINEN, stage.mesh(merge([[oval([[0.001, 0.52], [1, 0.52], [1.02, 0.5], [1.05, 0.25], [1.12, 0], [0.001, 0]], 0.42, 0.42, 48), { at: [-1.95, 0, -0.75] }]]))),
      solid({ base: [1, 0.93, 0.87], rough: 0.4 }, stage.mesh(merge([[oval([[0.001, 0], [1, 0], [1, 0.15], [0.96, 0.17], [0.7, 0.17], [0.7, 0.3], [0.67, 0.315], [0.001, 0.315]], 0.21, 0.21, 48), { at: [-1.95, 0.545, -0.75] }]]))),
      solid(BRASS, stage.mesh(merge([[oval([[0.4, 0], [0.4, 0.02], [1, 0.02], [1, 0.03], [0.001, 0.03]], 0.27, 0.27, 48), { at: [-1.95, 0.515, -0.75] }], [oval([[1.01, 0], [1.02, 0.012], [1.01, 0.022]], 0.21, 0.21, 48), { at: [-1.95, 0.55, -0.75] }], [oval([[1.01, 0], [1.02, 0.012], [1.01, 0.022]], 0.147, 0.147, 48), { at: [-1.95, 0.715, -0.75] }]]))),
    ],
    // the roof
    [
      solid({ ...MARBLE, grid: [0.65, 0.65, 0.006, 0], rough: 0.3 }, stage.mesh(ground(5.2, 3.3))),
      solid(IVORY, box([{ at: [0, 0, BACK + 0.2], size: [5.2, 0.46, 0.36], edge: 0.02 }])),
      solid(BRASS, stage.mesh(merge([
        [tube([...Array.from({ length: 6 }, (_, i) => [0.55 - 1.12, i * 0.25, -2.72]), ...Array.from({ length: 25 }, (_, i) => [0.55 - Math.cos((i / 24) * Math.PI) * 1.12, 1.25 + Math.sin((i / 24) * Math.PI) * 1.12, -2.72]), ...Array.from({ length: 6 }, (_, i) => [0.55 + 1.12, 1.25 - i * 0.25, -2.72])], 0.022)],
        ...[[LEFT + 0.08, -0.12], [RIGHT - 0.08, -0.12], [LEFT + 0.08, BACK + 0.12], [RIGHT - 0.08, BACK + 0.12]].map(([x, z]) => [tube([[x, 0, z], [x, 2.75, z]], 0.022)]),
      ]))),
      solid(LINEN, stage.mesh(merge([[-1.35, -1.25], [1.45, -1.15]].map(([x, z]) => [cloth(), { at: [x, 0, z] }])))),
      solid(BRASS, stage.mesh(merge([[-1.35, -1.25], [1.45, -1.15]].map(([x, z]) => [oval([[1, 0], [1, 0.012], [0.16, 0.03], [0.12, 0.3], [0.8, 0.36], [0.8, 0.38]], 0.12, 0.12, 32), { at: [x, 0.76, z] }])))),
      solid({ ...BRASS, rough: 0.24 }, box(chiavari([[-2.13, -1.2, 1.5], [-1.35, -2.02, 0], [-0.57, -1.2, -1.5], [0.67, -1.1, 1.5], [1.45, -1.92, 0], [2.2, -1.1, -1.5]]), 0.004)),
    ],
  ];
  await breath();

  const string = [];
  for (const [a, b] of [[[LEFT + 0.08, 2.72, -0.12], [RIGHT - 0.08, 2.72, BACK + 0.12]], [[RIGHT - 0.08, 2.72, -0.12], [LEFT + 0.08, 2.72, BACK + 0.12]], [[LEFT + 0.08, 2.72, -0.12], [RIGHT - 0.08, 2.72, -0.12]]]) {
    string.push(Array.from({ length: 23 }, (_, i) => [0, 1, 2].map((k) => lerp(a[k], b[k], i / 22) - (k === 1 ? Math.sin((i / 22) * Math.PI) * 0.36 : 0))));
  }
  const bulbs = string.flatMap((line) => line.filter((_, i) => i % 2));
  return {
    stage,
    shell,
    rooms,
    bunches: Object.fromEntries(Object.entries(bunches).map(([name, plan]) => [name, Array.isArray(plan) ? plan.map((each) => stage.bunch(each, 3, 3)) : stage.bunch(plan, name === 'lobby' ? 4 : 3, 3)])),
    big: stage.mesh(vase(0.17, 0.42, 0.72)),
    signs: stage.mesh(quad(1.5, 0.5)),
    digits: [stage.mesh(one), stage.mesh(nought)],
    ribbon: stage.mesh(curl({ length: 1.1, turns: 4, radius: 0.04, width: 0.024 })),
    string: stage.mesh(merge(string.map((line) => [tube(line, 0.006, 5)]))),
    bulbs: stage.mesh(merge(bulbs.map((at) => [sphere(0.034, 8), { at: [at[0], at[1] - 0.035, at[2]] }]))),
    glass: stage.mesh(cup.glass),
    wine: stage.mesh(cup.wine),
    lip: stage.mesh(cup.lip),
    balustrade: stage.mesh(boxes([{ at: [0, 0.02, -0.03], size: [5.1, 0.72, 0.014] }], 0.003)),
    handrail: stage.mesh(boxes([{ at: [0, 0.74, -0.03], size: [5.2, 0.03, 0.045] }], 0.008)),
    plaza: stage.mesh(ground(46, 44)),
    city: stage.mesh(boxes(skyline(), 0.01)),
    cabin: stage.mesh(boxes(cabin(), 0.006)),
    panes: stage.mesh(boxes([{ at: [-0.49, 0.06, 0], size: [0.012, 2.1, 1] }, { at: [0.49, 0.06, 0], size: [0.012, 2.1, 1] }, { at: [0, 0.06, 0.5], size: [0.96, 2.1, 0.012] }, { at: [0, 0.06, -0.5], size: [0.96, 2.1, 0.012] }], 0.002)),
    deck: stage.mesh(boxes([{ at: [0, 0, 0], size: [1, 0.06, 1] }, { at: [0, 2.16, 0], size: [1.04, 0.09, 1.04] }], 0.012)),
    trolley: stage.mesh(boxes([{ at: [0, 0.78, 0], size: [0.72, 0.025, 0.42] }, { at: [0, 0.3, 0], size: [0.72, 0.025, 0.42] }, ...[[-0.34, -0.19], [0.34, -0.19], [-0.34, 0.19], [0.34, 0.19]].map(([x, z]) => ({ at: [x, 0.08, z], size: [0.02, 0.8, 0.02] }))], 0.005)),
    parcels: stage.mesh(boxes([{ at: [-0.16, 0.385, 0], size: [0.26, 0.18, 0.26] }, { at: [0.16, 0.385, 0.03], size: [0.24, 0.24, 0.22], turn: 0.3 }], 0.008)),
    shaft: stage.mesh(boxes([[-0.57, -0.57], [0.57, -0.57], [-0.57, 0.57], [0.57, 0.57]].map(([x, z]) => ({ at: [LIFT + x, -0.3, -1.1 + z], size: [0.05, RISE * 3 + 3, 0.05] })), 0.006)),
    confetti: stage.loose(loosePlan(120, { seed: 6, wide: [0.03, 0.05], long: [0.045, 0.085], colours: [5, 1, 2, 3, 0] })),
    petals: stage.loose(loosePlan(60, { seed: 28, wide: [0.05, 0.08], long: [0.055, 0.09], colours: [2, 0, 3, 1] })),
    glow: stage.loose(loosePlan(30, { seed: 23 })),
  };
}

/** A picture to look at from the front; its middle is at 0. */
const quad = (w, h) => ({ data: new Float32Array([[-1, -1, 0, 1], [1, -1, 1, 1], [1, 1, 1, 0], [-1, 1, 0, 0]].flatMap(([x, y, u, v]) => [(x * w) / 2, (y * h) / 2, 0, 0, 0, 1, u, v])), faces: new Uint32Array([0, 1, 2, 0, 2, 3]) });

/** A round table with a cloth that falls in folds. */
function cloth() {
  const mesh = oval([[0.001, 0.76], [0.97, 0.76], [1, 0.745], [1.03, 0.6], [1.07, 0.3], [1.12, 0.02]], 0.52, 0.52, 120);
  const { data } = mesh;
  for (let i = 0; i < data.length; i += 8) {
    const [x, y, z] = [data[i], data[i + 1], data[i + 2]];
    const a = Math.atan2(z, x);
    const deep = clamp((0.72 - y) / 0.7);
    const fold = Math.sin(a * 13) * 0.036 * deep;
    data[i] += Math.cos(a) * fold;
    data[i + 2] += Math.sin(a) * fold;
    const lean = Math.cos(a * 13) * 0.62 * deep; // the folds catch the light
    data[i + 3] += Math.sin(a) * lean;
    data[i + 5] -= Math.cos(a) * lean;
  }
  return mesh;
}

/** Slim banquet chairs. */
const chiavari = (list) =>
  list.flatMap(([x, z, turn]) => {
    const [c, s] = [Math.cos(turn), Math.sin(turn)];
    const at = (dx, dy, dz) => [x + dx * c + dz * s, dy, z + dz * c - dx * s];
    const bar = (dx, dy, dz, size) => ({ at: at(dx, dy, dz), size, turn });
    return [
      bar(0, 0.43, 0, [0.4, 0.04, 0.38]),
      ...[-0.18, 0.18].flatMap((dx) => [bar(dx, 0, 0.17, [0.026, 0.43, 0.026]), bar(dx, 0, -0.18, [0.026, 0.94, 0.026])]),
      ...[-0.09, 0, 0.09].map((dx) => bar(dx, 0.47, -0.18, [0.015, 0.42, 0.015])),
      ...[0.62, 0.78, 0.92].map((dy) => bar(0, dy, -0.18, [0.38, 0.022, 0.022])),
    ];
  });

/** The brass frame of the lift. */
const cabin = () => [
  ...[[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]].map(([x, z]) => ({ at: [x, 0.03, z], size: [0.04, 2.16, 0.04] })),
  ...[0.06, 0.95, 2.12].flatMap((y) => [{ at: [0, y, 0.5], size: [1, 0.028, 0.03] }, { at: [0, y, -0.5], size: [1, 0.028, 0.03] }, { at: [-0.5, y, 0], size: [0.03, 0.028, 1] }, { at: [0.5, y, 0], size: [0.03, 0.028, 1] }]),
];

// ---------------- one moment of the story ----------------

/** Where the middle of the scene is on the stage: -1 … 1 across and up. */
const middleOf = (phone) => (phone ? [0, 0.3] : [0.34, 0]);

/** One room: once for its shadows and once for the picture. */
function drawRoom(things, floor, p, t, near) {
  const { stage, rooms, bunches } = things;
  const y = floor * RISE;
  const here = pose([0, y, 0]);
  const open = ease(p, PARTS[floor + 1] - 0.05, STOPS[floor + 1] + 0.01); // the flowers open as we arrive
  const at = (point, turn, size) => pose([point[0], y + point[1], point[2]], turn, size);

  if (!stage.casting) {
    stage.solid(things.shell.slab, here, IVORY);
    stage.solid(things.shell.trim, here, BRASS);
    if (floor < 3) {
      stage.solid(things.shell.wall, here, { ...IVORY, base: floor === 1 ? [0.83, 0.86, 0.78] : [1, 0.95, 0.87] });
      stage.solid(things.shell.rail, here, { ...IVORY, base: floor === 1 ? [0.83, 0.86, 0.78] : [1, 0.95, 0.87] });
    }
  }
  const glass = [];
  rooms[floor].forEach(({ mesh, ...material }, i) => {
    if (!mesh) {
      if (!stage.casting) stage.solid(things.signs, at([0.95, 2.32, BACK + 0.16]), material);
      return;
    }
    if (material.look === 'glass') {
      if (!stage.casting) glass.push(mesh);
      return;
    }
    if (stage.casting && i === 0) return;
    stage.solid(mesh, i ? here : at([0, 0.001, BACK / 2]), material);
  });

  const bud = 0.16;
  if (floor === 0) {
    stage.petals(bunches.lobby, here, { time: t, open: lerp(bud, 1, open) });
    stage.petals(bunches.plants, here, { time: t });
    if (!stage.casting) glass.push([things.big, at([0.95, 1.045, -1.75])]);
  } else if (floor === 1) {
    stage.petals(bunches.board, here, { time: t, open: lerp(bud, 1, open) });
    if (!stage.casting) stage.petals(bunches.chart, here, { time: t, open: lerp(0, 1, ease(p, PARTS[2] - 0.03, STOPS[2] + 0.05)) });
  } else if (floor === 2) {
    bunches.team.forEach((bunch, i) => stage.petals(bunch, here, { time: t, open: lerp(bud, 1, ease(p, PARTS[3] - 0.04 + i * 0.02, STOPS[3] - 0.04 + i * 0.025)) }));
    stage.petals(bunches.cake, at([-1.95, 0.9, -0.75]), { time: t, open: lerp(bud, 1, open) });
    things.digits.forEach((digit, i) => {
      const come = ease(p, PARTS[3] - 0.06 + i * 0.015, STOPS[3] - 0.04 + i * 0.015);
      const spot = [-1.98 + i * 0.62, 1.32 + Math.sin(t * 0.9 + i * 1.7) * 0.04 - (1 - come) * 1.1, -2.35];
      const turn = [Math.sin(t * 0.8 + i) * 0.05, Math.sin(t * 0.6 + i * 2) * 0.2 + (1 - come) * 2, Math.sin(t * 0.7 + i) * 0.04];
      stage.solid(digit, at(spot, turn, 0.92), GOLD);
      stage.solid(things.ribbon, at([spot[0], spot[1] + 0.03, spot[2]], [0, t * 0.3 + i, 0], 1), BRASS);
    });
  } else {
    stage.petals(bunches.roof, here, { time: t, open: lerp(bud, 1, open) });
    stage.petals(bunches.hedge, here, { time: t, open: lerp(bud, 1, open) });
    for (const [x, z] of [[-1.35, -1.25], [1.45, -1.15]]) {
      stage.petals(bunches.tables, at([x, 1.25, z]), { time: t + x, open: lerp(bud, 1, open) });
      if (stage.casting || !near) continue;
      for (const [dx, dz] of [[-0.32, 0.18], [0.3, 0.22], [0.02, 0.36]]) {
        const spot = at([x + dx, 0.76, z + dz], [0, 0, 0], 0.17);
        stage.solid(things.wine, spot, { look: 'wine' });
        glass.push([things.glass, spot]);
      }
    }
    if (!stage.casting) {
      stage.solid(things.string, here, { base: [0.25, 0.18, 0.1], rough: 0.7 });
      stage.solid(things.bulbs, here, { base: [3.4, 2.5, 1.4], rough: 0.4 });
      stage.solid(things.handrail, here, BRASS);
      glass.push([things.balustrade, here]);
    }
  }
  return glass.map((one) => (Array.isArray(one) ? one : [one, here]));
}

/** The lift with its trolley of flowers; `y` is its floor. */
function drawLift(things, y, t) {
  const { stage, bunches } = things;
  const model = pose([LIFT, y, -1.1]);
  stage.solid(things.deck, model, WALNUT);
  stage.solid(things.cabin, model, BRASS);
  stage.solid(things.trolley, model, BRASS);
  stage.solid(things.parcels, model, { base: [0.98, 0.9, 0.8], rough: 0.5 });
  stage.petals(bunches.trolley, model, { time: t });
}

/**
 * Draws the moment `p`.
 * @param {{x: number, y: number}} pointer  -1 … 1, the scene turns a little towards it
 */
export function paint(things, p, t, pointer = { x: 0, y: 0 }, phone = false, alone = false) {
  const { stage } = things;
  const aspect = stage.width / stage.height;
  const lift = liftAt(p);
  const enter = ease(p, 0.02, 0.17); // from the whole building into the lobby
  const share = phone ? 0.94 : alone ? 0.96 : 0.6;
  const [wide, high] = phone ? [6.3, 0] : [6.6, 3.7];
  const close = Math.max(high / 2 / HALF, wide / 2 / HALF / aspect / share);
  const far = Math.max((RISE * 4 + 1.6) / 2 / HALF / (phone ? 0.62 : 1), close);
  const distance = lerp(far, close, enter);
  const eyeY = lerp(RISE * 2 - 0.1, lift * RISE + 1.32, enter) + ease(p, 0.86, 1) * 0.12;
  const middle = lerp(-0.35, phone ? -0.55 : -0.45, enter);
  const shift = alone ? [0, 0] : middleOf(phone);
  const view = distance * HALF * (phone ? 1.6 : 1) + 1.4; // what can be seen above and below the middle

  const seen = Array.from({ length: FLOORS }, (_, i) => i).filter((i) => Math.abs(i * RISE + 1.4 - eyeY) < view + 1.4);
  stage.cast({ centre: [-0.4, eyeY, -1.4], half: [4.4, Math.max(2.6, distance * HALF * 1.02)], deep: 6 }, () => {
    for (const i of seen) drawRoom(things, i, p, t, false);
    drawLift(things, lift * RISE, t);
  });

  stage.begin({
    eye: [middle + pointer.x * 0.5 * enter + (1 - enter) * 2.4, eyeY + (0.28 - pointer.y * 0.18) * enter, distance],
    look: [middle, eyeY - 0.06, 0],
    fov: FOV,
    shift,
    shadows: true,
  });
  // from the front to the back: what is hidden costs nothing
  stage.solid(things.shaft, pose(), BRASS);
  const glass = seen.flatMap((i) => drawRoom(things, i, p, t, distance < 14));
  drawLift(things, lift * RISE, t);
  stage.solid(things.city, pose([0, 0.7, 0]), { base: [1.22, 1.12, 1], rough: 0.6, look: 'windows', office: true, grid: [0.5, 0.62, 0.1, 0.06], iris: 1, fade: [2, 0, 8, 35] });
  stage.solid(things.plaza, pose([0, -0.3, 0]), { ...MARBLE, rough: 0.5, grid: [1.4, 1.4, 0.012, 0], fade: [-0.4, -1, 9, 21] });
  for (const [mesh, model] of glass) stage.solid(mesh, model, { look: 'glass' });
  stage.solid(things.panes, pose([LIFT, lift * RISE, -1.1]), { look: 'glass', alpha: 0.7 });

  // confetti for the team, petals on the wind of the roof
  const cheer = ease(p, PARTS[3] - 0.02, STOPS[3] - 0.05) * (1 - ease(p, 0.78, 0.84));
  if (cheer > 0) stage.foil(things.confetti, { time: t + 5, centre: [0, RISE * 2 + 1.45, -1.3], spread: [5, 2.9, 2.6], amount: cheer });
  stage.foil(things.petals, { time: t + 20, centre: [0, eyeY + 0.2, 0.7], spread: [9, 4.6, 1.6], amount: 0.14 + 0.5 * ease(p, 0.84, 0.95) });
  stage.dots(things.glow, { time: t, size: 0.3, centre: [0, eyeY + 0.4, -1], spread: [9, 4, 2], base: [1, 0.85, 0.58], alpha: 0.1 + 0.4 * ease(p, 0.8, 0.95), crisp: 2 });
}
