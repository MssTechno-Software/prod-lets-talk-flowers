// =====================================================
// GARLAND SHAPE — where every rose of the garland is, at every point of GarlandStory.
//
// Metres: x to the right, y away from the viewer, z up; the floor is z = 0. The garland is one line that
// changes its shape: a wave through the garden, a spiral round the first couple, a spiral round the
// second one, and an infinity sign round both. The roses sit all around that line and slowly travel
// along it.
// =====================================================

const TAU = Math.PI * 2;
export const CAMERA = { away: 7.6, eye: 1.3 }; // the camera all pictures were rendered with
export const PLACE = 1.32; // how far from the middle each couple dances
export const ROSES = 660;
export const LEAVES = 330;
const CORES = 130; // the dark green heart of the garland, seen between the roses
const THICK = 0.06; // from the line to the middle of a rose, more or less
const TURNS = 2.5;
const RISE = 0.8; // how much higher the spiral is after each turn
const SPEED = 0.0075; // share of the garland a rose travels in a second

const clamp = (v) => Math.min(1, Math.max(0, v));
const smooth = (v) => {
  const k = clamp(v);
  return k * k * (3 - 2 * k);
};
const lerp = (a, b, k) => a + (b - a) * k;
const mix = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];

/** A point as the camera sees it: x and z in metres where the couples stand, k = its size there. */
export function seen([x, y, z]) {
  const k = CAMERA.away / (CAMERA.away + y);
  return { x: x * k, z: CAMERA.eye + (z - CAMERA.eye) * k, k };
}

/** The wave of the opening. */
export const wave = (u) => [lerp(-5.1, 5.1, u), 0.5 * Math.sin(u * TAU * 1.5 + 0.6), 0.62 + 0.27 * Math.sin(u * TAU * 1.75 + 0.4)];

/**
 * The spiral round a couple. `k` 0 … 1: how far it has closed in on them. `side`: -1 left, 1 right (mirrored).
 * It passes in front of them at their knees, at their waists and just above their heads, never across a face.
 */
export function coil(u, side, k = 1) {
  const open = 1 - k;
  const angle = -2.985 + u * TURNS * TAU - open * 1.7;
  const radius = 0.84 - 0.08 * u + open * open * 2.3;
  return [side * (PLACE - radius * Math.cos(angle)), radius * Math.sin(angle), 0.1 + u * TURNS * RISE + open * 0.25];
}

/** Infinity, lying round both couples: low in front of them, above their heads behind them. */
export function endless(u) {
  const t = u * TAU;
  const d = 1 + Math.sin(t) ** 2;
  const y = (2.3 * Math.sin(t) * Math.cos(t)) / d;
  return [(2.42 * Math.cos(t)) / d, y, 1.17 + y * 1.1 + 0.07 * Math.sin(t)];
}

/** The same line, but every step along it equally long, so that the roses never crowd. */
function even(shape, closed) {
  const N = 480;
  const points = Array.from({ length: N + 1 }, (_, i) => shape(i / N));
  const way = [0];
  for (let i = 1; i <= N; i += 1) way.push(way[i - 1] + Math.hypot(...points[i].map((v, j) => v - points[i - 1][j])));
  const steps = [];
  let at = 0;
  for (let i = 0; i <= N; i += 1) {
    const goal = (way[N] * i) / N;
    while (at < N - 1 && way[at + 1] < goal) at += 1;
    steps.push((at + (goal - way[at]) / (way[at + 1] - way[at])) / N);
  }
  return (u) => {
    const v = (closed ? ((u % 1) + 1) % 1 : clamp(u)) * N;
    const i = Math.min(N - 1, Math.floor(v));
    return shape(lerp(steps[i], steps[i + 1], v - i));
  };
}
const evenWave = even(wave, false);
export const evenEndless = even(endless, true);

// the story, 0 … 1: when the garland changes from one shape to the next
export const MOVES = { her: [0.11, 0.34], him: [0.46, 0.64], both: [0.76, 0.93] };
const LAG = 0.55; // the far end follows later

/** Where the garland's line is at `u` (0 … 1 along it). `m`: the three moves, 0 … 1 each. */
export function line(u, m) {
  const late = (k) => clamp(k * (1 + LAG) - (1 - u) * LAG);
  const [a, b, c] = [late(m.her), late(m.him), m.both];
  if (c >= 1) return evenEndless(u);
  let at;
  if (b <= 0) at = mix(evenWave(u), coil(u, -1, smooth(a)), smooth(a / 0.6));
  else at = mix(coil(u, -1, 1 - smooth(b)), coil(u, 1, smooth(b)), smooth((b - 0.2) / 0.6));
  if (c <= 0) return at;
  // it rises over their heads, opens there and comes down as infinity
  at = mix(coil(u, 1, 1 - 0.4 * smooth(c)), evenEndless(u), smooth((c - 0.25) / 0.67));
  at[2] += 1.4 * Math.sin(Math.PI * c) ** 1.5;
  return at;
}

const GOLDEN = 2.39996;
const noise = (i) => ((i * 0.7548776662) % 1);

/** What never changes about each flower: its place in the garland, its colour and its size. */
export const PARTS = [
  ...Array.from({ length: CORES }, (_, i) => ({ core: true, u: (i + 0.5) / CORES, turn: 0, size: 1, kind: 0 })),
  ...Array.from({ length: LEAVES }, (_, i) => ({ leaf: true, u: (i + 0.5) / LEAVES, turn: i * GOLDEN + 0.7, size: 0.72 + noise(i) * 0.4, kind: i % 7 })),
  ...Array.from({ length: ROSES }, (_, i) => {
    const u = (i + 0.5) / ROSES;
    return { u, turn: i * GOLDEN, size: 0.8 + noise(i + 3) * 0.4, out: THICK * (0.72 + noise(i * 3 + 1) * 0.6), half: i % 5 === 3, kind: Math.floor(u * 6 + (noise(i) - 0.5) * 0.55 + 6) % 6 };
  }),
];

const STEPS = 240; // the line is worked out at so many places for each picture; the flowers sit in between
const track = new Float32Array((STEPS + 1) * 3);

/**
 * All flowers at one moment, those far away first. `m`: the three moves · `t`: seconds.
 * Each: x, z, k (as in `seen`), y, `lean` = how far it is turned away from us, `angle` = to which side,
 * `grow` = 0 at the two loose ends of the garland.
 */
export function flowers(m, t, out = []) {
  const closed = smooth((m.both - 0.6) / 0.4);
  for (let i = 0; i <= STEPS; i += 1) track.set(line(i / STEPS, m), i * 3);
  let n = 0;
  for (const part of PARTS) {
    const u = (part.u + t * SPEED) % 1;
    const grow = lerp(smooth(Math.min(u, 1 - u) / 0.035), 1, closed);
    if (grow <= 0.15) continue;
    // between two places of the line, and its direction there, which turns evenly from place to place
    const i = Math.min(STEPS - 1, Math.floor(u * STEPS));
    const w = u * STEPS - i;
    const a = i * 3;
    const b = a + 3;
    const before = i ? a - 3 : closed ? (STEPS - 1) * 3 : a;
    const after = i < STEPS - 1 ? b + 3 : closed ? 3 : b;
    const px = lerp(track[a], track[b], w);
    const py = lerp(track[a + 1], track[b + 1], w);
    const pz = lerp(track[a + 2], track[b + 2], w);
    let tx = lerp(track[b] - track[before], track[after] - track[a], w);
    let ty = lerp(track[b + 1] - track[before + 1], track[after + 1] - track[a + 1], w);
    let tz = lerp(track[b + 2] - track[before + 2], track[after + 2] - track[a + 2], w);
    const long = Math.hypot(tx, ty, tz) || 1;
    tx /= long;
    ty /= long;
    tz /= long;
    // two directions square to the line, and the way out from it for this flower
    const flat = Math.hypot(tx, ty) || 1e-6;
    const [sx, sy] = [-ty / flat, tx / flat];
    const [ux, uy, uz] = [-tz * sy, tz * sx, tx * sy - ty * sx];
    const c = Math.cos(part.turn);
    const s = Math.sin(part.turn);
    const nx = sx * c + ux * s;
    const ny = sy * c + uy * s;
    const nz = uz * s;
    if (part.leaf ? Math.abs(ny) > 0.72 : ny > 0.42) continue; // hidden by roses, or pointing straight at us
    const far = part.core ? 0 : part.leaf ? THICK * 0.7 : part.out;
    const y = py + ny * far;
    const k = CAMERA.away / (CAMERA.away + y);
    const one = (out[n] ??= {});
    one.part = part;
    one.x = (px + nx * far) * k;
    one.z = CAMERA.eye + (pz + nz * far - CAMERA.eye) * k;
    one.height = pz;
    one.floor = CAMERA.eye - CAMERA.eye * k;
    one.y = y + (part.core ? 0.08 : part.leaf ? 0.05 : 0); // the leaves grow from under the roses
    one.k = k;
    one.lean = Math.acos(Math.max(-1, Math.min(1, -ny)));
    one.angle = Math.atan2(nx, nz);
    one.grow = grow;
    n += 1;
  }
  out.length = n;
  return out.sort((a, b) => b.y - a.y);
}
