import { bentPlate, board, loosePlan, rosePlan, seeded } from '../home/newyear/bloomShapes.js';
import { GOLD, Stage, TAU, breath, clamp, dye, ease, lerp, multiply, pose } from '../home/newyear/bloomStage.js';
import { ground, merge, oval, tube } from './officeShapes.js';

// =====================================================
// ROSE BOX MODEL — the scene of "Say It With a Box of Roses" (RoseBox.jsx): a round box of roses on a marble
// stand, with our name in gold on its label and the visitor's message on a card among the flowers.
// A new choice of flowers: the roses close, the box turns once, and the new ones open.
// =====================================================

const RADIUS = 0.62;
const HIGH = 0.74;
const TOP = HIGH + 0.02;
const STAND = 0.98; // the marble it stands on
const TURN = 1500; // milliseconds: how long a change takes
const CARD = [0.62, 0.42];

/** The box and the roses of every choice (`roseBox.flowers` in occasionConfig). */
export const CHOICES = {
  ivory: { roses: ['ivory', 'ivory', 'ivory', 'champagne', 'ivory'], box: [0.045, 0.15, 0.11] },
  blush: { roses: ['blush', 'ivory', 'blush', 'rose', 'blush'], box: [1.02, 0.93, 0.84] },
  champagne: { roses: ['champagne', 'ivory', 'champagne', 'blush', 'champagne'], box: [0.3, 0.17, 0.09] },
  burgundy: { roses: ['wine', 'wine', 'rose', 'wine', 'wine'], box: [1.02, 0.93, 0.84] },
};
export const fonts = ["600 120px 'Cormorant Garamond'", "400 120px 'Great Vibes'"];

/** A full dome of roses that spills a little over the edge of the box. */
function bouquet(names) {
  const next = seeded(47);
  const colours = names.map(dye);
  const count = 46;
  return Array.from({ length: count }, (_, i) => {
    const k = (i + 0.4) / count;
    const a = i * 2.399963;
    const r = Math.sqrt(k) * RADIUS * 1.03;
    const up = Math.sqrt(Math.max(0, 1 - (r / (RADIUS * 1.24)) ** 2));
    return {
      at: [Math.cos(a) * r, TOP - 0.1 + up * 0.36, Math.sin(a) * r],
      size: 0.155 + next() * 0.05,
      look: [Math.cos(a) * r * 1.7, up * 1.1, Math.sin(a) * r * 1.7 + 0.12],
      colour: colours[Math.floor(next() * colours.length)],
      petals: 24,
      leaves: k > 0.72 ? 5 : 1,
      late: clamp(k * 0.8 + next() * 0.2),
    };
  });
}

const paper = (w, h) => {
  const sheet = document.createElement('canvas');
  sheet.width = w;
  sheet.height = h;
  return sheet;
};
function gold(pen, w, h) {
  const metal = pen.createLinearGradient(0, 0, w, h);
  [[0, '#8f6219'], [0.3, '#c99a41'], [0.48, '#e2bd6c'], [0.62, '#b98831'], [1, '#875b14']].forEach(([at, colour]) => metal.addColorStop(at, colour));
  return metal;
}
/** The words on one line, or on two when that makes them larger. */
function lines(text) {
  const words = text.split(' ').filter(Boolean);
  if (words.length < 2 || text.length < 13) return [text];
  let best = [text];
  for (let i = 1; i < words.length; i += 1) {
    const pair = [words.slice(0, i).join(' '), words.slice(i).join(' ')];
    const longest = (list) => Math.max(...list.map((line) => line.length));
    if (longest(pair) < longest(best)) best = pair;
  }
  return best;
}
/** Writes in the middle of the sheet, as large as fits. */
function write(pen, rows, { font, most, wide, x, y, leading = 1 }) {
  let size = most;
  pen.font = font(size);
  const widest = Math.max(...rows.map((row) => pen.measureText(row).width));
  if (widest > wide) size *= wide / widest;
  pen.font = font(size);
  rows.forEach((row, i) => pen.fillText(row, x, y + (i - (rows.length - 1) / 2) * size * leading));
}

function drawLabel(sheet) {
  const pen = sheet.getContext('2d');
  const [w, h] = [sheet.width, sheet.height];
  pen.fillStyle = '#fffaf0';
  pen.fillRect(0, 0, w, h);
  pen.fillStyle = gold(pen, w, h);
  pen.strokeStyle = pen.fillStyle;
  pen.lineWidth = 9;
  pen.strokeRect(20, 20, w - 40, h - 40);
  pen.lineWidth = 3;
  pen.strokeRect(36, 36, w - 72, h - 72);
  pen.textAlign = 'center';
  pen.textBaseline = 'middle';
  write(pen, ['Let’s Talk', 'Flowers'], { font: (size) => `600 ${size}px 'Cormorant Garamond', Georgia, serif`, most: 150, wide: w - 170, x: w / 2, y: h * 0.42, leading: 0.9 });
  pen.fillRect(w / 2 - 70, h * 0.735, 140, 3);
  pen.fillStyle = '#5b5138';
  pen.font = "600 34px 'Cormorant Garamond', Georgia, serif";
  pen.letterSpacing = '5px';
  pen.fillText('HAND-TIED IN TORONTO', w / 2, h * 0.82);
}
function drawCard(sheet, message) {
  const pen = sheet.getContext('2d');
  const [w, h] = [sheet.width, sheet.height];
  pen.fillStyle = '#fffdf8';
  pen.fillRect(0, 0, w, h);
  pen.strokeStyle = gold(pen, w, h);
  pen.lineWidth = 7;
  pen.strokeRect(18, 18, w - 36, h - 36);
  pen.fillStyle = '#17322a';
  pen.textAlign = 'center';
  pen.textBaseline = 'middle';
  const rows = lines(message);
  write(pen, rows, { font: (size) => `400 ${size}px 'Great Vibes', cursive`, most: rows.length > 1 ? 108 : 132, wide: w - 110, x: w / 2, y: h * 0.51, leading: 0.98 });
}

/** Everything the scene is made of. */
export async function build(host, first) {
  const opening = Stage.open(host, { sharpest: 1.6, needs: ['office'] });
  opening.catch(() => {}); // reported by the await below
  const plans = {};
  for (const [name, { roses }] of Object.entries(CHOICES)) {
    plans[name] = rosePlan(bouquet(roses), 19);
    await breath();
  }
  const stage = await opening;
  await breath();
  const label = paper(1024, 512);
  drawLabel(label);
  const things = {
    stage,
    bunches: Object.fromEntries(Object.entries(plans).map(([name, plan]) => [name, stage.bunch(plan, 5, 5)])),
    wall: stage.mesh(oval([[0.001, 0], [0.985, 0], [1, 0.015], [1, HIGH - 0.02], [0.985, HIGH], [0.93, HIGH], [0.93, HIGH - 0.12], [0.001, HIGH - 0.12]], RADIUS, RADIUS, 110)),
    rims: stage.mesh(merge([0.012, HIGH - 0.012].map((y) => [tube(Array.from({ length: 97 }, (_, i) => [Math.cos((i / 96) * TAU) * RADIUS, y, Math.sin((i / 96) * TAU) * RADIUS]), 0.013)]))),
    label: stage.mesh(bentPlate([RADIUS + 0.004, 0.11], [RADIUS + 0.004, 0.63], 0.86)),
    card: stage.mesh(board(...CARD)),
    back: stage.mesh(board(CARD[0] + 0.006, CARD[1] + 0.006)),
    pick: stage.mesh(tube([[0, -0.42, -0.012], [0, 0.02, -0.012]], 0.009)),
    moss: stage.mesh(oval([[1, 0], [0.8, 0.045], [0.001, 0.07]], RADIUS * 0.94, RADIUS * 0.94, 64)),
    stand: stage.mesh(oval([[0.001, 0], [1, 0], [1.012, -0.016], [1.012, -0.1], [1, -0.115], [0.9, -0.115]], STAND, STAND, 120)),
    band: stage.mesh(oval([[1.016, -0.045], [1.021, -0.052], [1.021, -0.066], [1.016, -0.073]], STAND, STAND, 120)),
    floor: stage.mesh(ground(9, 7)),
    fallen: stage.loose(loosePlan(54, { seed: 31, wide: [0.05, 0.075], long: [0.055, 0.085], colours: [0, 2, 1, 0] })),
    glow: stage.loose(loosePlan(34, { seed: 9 })),
    paper: paper(620, 420),
    shown: first,
    next: null,
    from: 0,
    cardFrom: -9,
    message: '',
  };
  things.label.picture = stage.picture(label);
  things.card.picture = stage.picture(things.paper);
  return things;
}

/** Writes the visitor's message on the card. */
export function say(things, message, s) {
  if (things.message === message) return;
  drawCard(things.paper, message);
  things.stage.picture(things.paper, things.card.picture);
  if (things.message) things.cardFrom = s;
  things.message = message;
}

/** Asks for other flowers; they come at once without movement. */
export function choose(things, flowers, s, still) {
  if (still) things.shown = flowers;
  else if (flowers !== (things.next ?? things.shown)) {
    if (!things.next) things.from = s;
    things.next = flowers;
  }
}

/** Draws one moment. */
export function paint(things, { s, pointer }, still) {
  const { stage, bunches } = things;
  const aspect = stage.width / stage.height;
  // a change: the old roses close and let go, the box turns, the new ones open
  let k = 0;
  if (things.next) {
    k = clamp(((s - things.from) * 1000) / TURN);
    if (k > 0.42 && things.shown !== things.next) things.shown = things.next;
    if (k === 1) things.next = null;
  }
  const changing = Boolean(things.next);
  const begin = still ? 1 : ease(s, 0.1, 1.7);
  const open = (changing ? (k < 0.42 ? 1 - ease(k, 0, 0.4) : ease(k, 0.44, 1)) : 1) * begin;
  const spin = changing ? ease(k, 0.04, 0.96) * TAU : 0;
  const sway = still ? -0.12 : Math.sin(s * 0.42) * 0.16 + pointer.x * 0.34;
  const jump = changing ? Math.sin(clamp(k) * Math.PI) * 0.07 : 0;
  const model = pose([0, jump, 0], [0, sway + spin, 0]);
  const flip = clamp((s - things.cardFrom) / 0.8);
  const card = multiply(model, pose([0.2, TOP + 0.56 + Math.sin(s * 1.1) * 0.006, 0.36], [-0.1, -0.1 + (1 - ease(flip)) * TAU * (flip < 1 ? 1 : 0), -0.09]));
  const { box } = CHOICES[things.shown];

  const draw = () => {
    stage.solid(things.wall, model, { base: box, rough: 0.5 });
    stage.solid(things.rims, model, GOLD);
    stage.solid(things.moss, multiply(model, pose([0, HIGH - 0.07, 0])), { base: [0.16, 0.24, 0.1], rough: 0.95 });
    stage.petals(bunches[things.shown], model, { time: still ? 6 : s, open: lerp(0.28, 1, open) });
    stage.solid(things.back, multiply(card, pose([0, 0, -0.005])), { base: [1, 0.95, 0.86], rough: 0.6 });
    stage.solid(things.pick, card, GOLD);
    stage.solid(things.stand, pose(), { base: [1.04, 1, 0.94], rough: 0.14, look: 'marble', office: true, grid: [30, 30, 0, 0] });
  };
  stage.cast({ centre: [0, 0.6, 0], half: [1.7, 1.7], deep: 5 }, draw);

  const distance = Math.max(5.7, 5.2 / Math.min(aspect, 1.2));
  stage.begin({ eye: [pointer.x * 0.12, 1.75 - pointer.y * 0.2, distance], look: [0, 0.6, 0], fov: 25, shadows: true });
  stage.solid(things.floor, pose([0, -0.115, 0]), { base: [1.02, 0.96, 0.87], rough: 0.7, office: true, fade: [0, 0, 0.92, 1.36] });
  draw();
  stage.solid(things.band, pose(), GOLD);
  stage.solid(things.label, model, { picture: things.label.picture, rough: 0.55 });
  stage.solid(things.card, card, { picture: things.card.picture, rough: 0.6 });
  if (changing) stage.foil(things.fallen, { time: s, age: k * 1.15, thrown: true, centre: [0, TOP + 0.2, 0.1], spread: [1.5, 1.3, 1.2], weight: 0.9 });
  if (!still) stage.foil(things.fallen, { time: s, centre: [0, 1.1, 0.3], spread: [3.6, 3, 2], amount: 0.3 });
  stage.dots(things.glow, { time: still ? 6 : s, size: 0.16, centre: [0, 1.2, -0.8], spread: [4.4, 3, 1.6], base: [1, 0.84, 0.56], alpha: 0.26, crisp: 2 });
}
