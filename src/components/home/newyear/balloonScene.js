import { balloonDigit, board, curl, loosePlan, rosePlan, seeded } from './bloomShapes.js';
import { GOLD, Stage, TAU, breath, clamp, dye, ease, pose, project, settle } from './bloomStage.js';

// =====================================================
// BALLOON SCENE — opening slide of the New Year hero (played by HeroScene.jsx): the year rises as golden
// foil balloons while roses open below them. Tapping a balloon makes it twirl and throw confetti.
// =====================================================

export const label = (year) => `The year ${year} in golden balloons above a bank of fresh roses`;

const FOV = 26;
const FAR = 9; // from the camera to the balloons
const HIGH = 2 * FAR * Math.tan((FOV * Math.PI) / 360); // height of the picture at the balloons
const STEP = 0.8; // from one digit to the next, in digit heights

/** A bank of roses along the lower edge, larger towards the viewer. */
function roseBank() {
  const next = seeded(21);
  const colours = ['ivory', 'champagne', 'blush', 'rose', 'ivory', 'champagne', 'wine', 'blush'].map(dye);
  const roses = [];
  for (let row = 0; row < 3; row += 1) {
    const count = [11, 10, 8][row];
    for (let i = 0; i < count; i += 1) {
      const x = ((i + 0.5) / count - 0.5) * 7.6 + (next() - 0.5) * 0.3;
      const size = [0.27, 0.34, 0.43][row] * (0.82 + next() * 0.4);
      const y = [0.42, 0.1, -0.3][row] + (next() - 0.5) * 0.16 + Math.abs(x) * 0.05;
      roses.push({ at: [x, y, [-0.5, 0.1, 0.8][row]], size, look: [x * 0.05 + (next() - 0.5) * 0.6, 0.55 + next() * 0.3, 1], colour: colours[(i * 3 + row * 2) % colours.length], leaves: 3, petals: 22 });
    }
  }
  return rosePlan(roses, 9);
}

/** Everything the scene is made of. */
export async function build(host, year) {
  const opening = Stage.open(host, { sharpest: 1.5 });
  opening.catch(() => {}); // reported by the await below
  const shapes = {};
  for (const d of String(year)) {
    shapes[d] ??= balloonDigit(d);
    await breath();
  }
  const stage = await opening;
  const models = {};
  for (const d of Object.keys(shapes)) models[d] = stage.mesh(shapes[d]);
  const roses = roseBank();
  await breath();
  return {
    stage,
    digits: [...String(year)].map((d, i) => ({ mesh: models[d], lean: [0.07, -0.05, 0.05, -0.08][i % 4], up: [0.05, 0.17, -0.02, 0.12][i % 4], at: [0, 0, 0], tapped: -9 })),
    ribbon: stage.mesh(curl({ length: 0.95, turns: 4.5, radius: 0.05, width: 0.028 })),
    bank: stage.bunch(roses, 5, 5),
    wall: stage.mesh(board(16, 6)),
    drift: stage.loose(loosePlan(80, { seed: 11 })),
    pop: stage.loose(loosePlan(90, { seed: 4, ball: true, wide: [0.03, 0.055], long: [0.05, 0.11] })),
    glow: stage.loose(loosePlan(34, { seed: 17 })),
  };
}

/** Draws the scene `s` seconds after it began. */
export function paint({ stage, digits, ribbon, bank, wall, drift, pop, glow }, s, pointer) {
  const aspect = stage.width / stage.height;
  const wide = HIGH * aspect;
  const phone = stage.width < 600;
  const count = digits.length;
  const size = phone ? Math.min(0.96, (wide * 0.8) / (count * STEP)) : Math.min(1.98, (wide * 0.49) / (count * STEP));
  const middle = phone ? -0.82 : 0.3; // on phones below the words and the button
  const shift = phone ? 0 : 0.45;
  const bankSize = phone ? 0.62 : Math.max(0.8, size / 1.98);
  const below = -HIGH / 2 - (phone ? 0.16 : 0.02);

  // where every balloon is now
  digits.forEach((digit, i) => {
    const come = (s - i * 0.09) / 0.8;
    const twirl = ease(s - digit.tapped, 0, 1.5) * TAU;
    const hop = Math.sin(clamp((s - digit.tapped) / 1.2) * Math.PI) * 0.24;
    const y = middle + digit.up * size * 0.5 + Math.sin(s * 0.95 + i * 1.4) * 0.05 + hop - (1 - settle(come)) * 3.6;
    const x = (i - (count - 1) / 2) * STEP * size;
    digit.at = [x, y, 0];
    digit.size = size;
    digit.here = come > 0;
    digit.turn = [
      Math.sin(s * 0.8 + i) * 0.05 + pointer.y * 0.12,
      Math.sin(s * 0.62 + i * 1.7) * 0.24 + pointer.x * 0.34 + (1 - clamp(come)) * 2.4 + twirl,
      digit.lean + Math.sin(s * 0.7 + i * 2.1) * 0.035,
    ];
    digit.foot = [x + (Math.sin(digit.turn[2]) * size) / 2, y - (Math.cos(digit.turn[2]) * size) / 2, 0];
  });
  const things = () => {
    digits.forEach((digit, i) => {
      if (!digit.here) return;
      stage.solid(digit.mesh, pose(digit.foot, digit.turn, size), GOLD);
      if (!phone) stage.solid(ribbon, pose([digit.foot[0], digit.foot[1] + 0.05, 0.02], [0, s * 0.25 + i, Math.sin(s * 0.8 + i) * 0.06], 1), { ...GOLD, rough: 0.22 });
    });
    stage.petals(bank, pose([0, below - (1 - ease(s, 0, 0.6)) * 0.5, 0.4], [0, 0, 0], bankSize), { time: s, open: 0.3 + 0.7 * ease(s, 0.1, 1.5) });
  };
  stage.cast({ half: [phone ? 2.4 : 4.1, 2.6], deep: 5 }, things);

  stage.begin({ eye: [pointer.x * 0.5, pointer.y * -0.25, FAR], look: [pointer.x * 0.12, 0, 0], fov: FOV, shift: [shift, 0], shadows: true });
  stage.dots(glow, { time: s, size: 0.42, centre: [0, 0, -2.5], spread: [8, 4.6, 1], base: [0.95, 0.78, 0.5], alpha: 0.4 * ease(s, 0, 0.7), crisp: 2 });
  stage.solid(wall, pose([0, 0, -0.85]), { look: 'shadow', base: [0.5, 0.27, 0.16], alpha: 0.2, soft: 0.034 }); // on the wall of the picture behind
  things();
  stage.foil(drift, { time: s + 9, centre: [0, 0.2, 0.6], spread: [phone ? 5 : 9, 5.4, 3], amount: 0.62 * ease(s, 0.1, 1) });
  for (const digit of digits) {
    stage.foil(pop, { time: s, age: (s - digit.tapped - 0.05) / 2.1, thrown: true, centre: digit.at, spread: [1.5 * size, 1.4 * size, 1.2], weight: 3.4 });
  }
}

/** The slide has just come round: everything arrives anew. */
export function restart({ digits }) {
  for (const digit of digits) digit.tapped = -9;
}

/** x, y in pixels from the top left of the scene. */
export function tap({ stage, digits }, x, y, s) {
  const digit = digits.find((one) => {
    const [cx, cy] = project(stage.view, one.at, stage.width, stage.height);
    const reach = (stage.height / HIGH) * one.size * 0.55;
    return Math.abs(x - cx) < reach * 0.8 && Math.abs(y - cy) < reach && s - one.tapped > 1.4;
  });
  if (digit) digit.tapped = s;
}
