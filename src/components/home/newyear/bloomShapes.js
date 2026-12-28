// =====================================================
// BLOOM SHAPES — the 3D models of the New Year homepage, made by calculation (no model files).
//
// Foil number balloons, a clock with its hands, champagne coupes, a small Toronto, and the plans that tell
// bloomStage.js where every petal, piece of confetti and spark belongs.
// A mesh is { data: Float32Array of x y z · nx ny nz · u v, faces: Uint32Array }.
// =====================================================

const TAU = Math.PI * 2;
const GOLDEN = 2.399963;

/** The same "random" numbers on every visit, so each scene can be composed once. */
export function seeded(seed) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/** Packs a mesh and turns every triangle so that its front is where its normals point. */
function pack(points, faces) {
  const data = new Float32Array(points.length * 8);
  points.forEach((p, i) => data.set(p, i * 8));
  for (let i = 0; i < faces.length; i += 3) {
    const [a, b, c] = [points[faces[i]], points[faces[i + 1]], points[faces[i + 2]]];
    const [ux, uy, uz, vx, vy, vz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2], c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const [nx, ny, nz] = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
    if (nx * (a[3] + b[3] + c[3]) + ny * (a[4] + b[4] + c[4]) + nz * (a[5] + b[5] + c[5]) < 0) {
      [faces[i + 1], faces[i + 2]] = [faces[i + 2], faces[i + 1]];
    }
  }
  return { data, faces: new Uint32Array(faces) };
}

// ---------------- foil number balloons ----------------

const arc = (cx, cy, rx, ry, from, to, steps = 22) =>
  Array.from({ length: steps + 1 }, (_, i) => {
    const a = ((from + ((to - from) * i) / steps) * Math.PI) / 180;
    return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry];
  });

// The line through the middle of each digit, in a box one unit high.
const DIGITS = {
  0: [arc(0, 0.5, 0.2, 0.345, 90, 450, 44)],
  1: [[[-0.13, 0.7], [0.04, 0.845], [0.04, 0.155]]],
  2: [[...arc(0, 0.645, 0.2, 0.2, 168, -28), [-0.2, 0.155], [0.22, 0.155]]],
  3: [[...arc(-0.01, 0.67, 0.18, 0.175, 150, -88), ...arc(-0.01, 0.34, 0.2, 0.185, 88, -150)]],
  4: [[[0.12, 0.155], [0.12, 0.845], [-0.21, 0.36], [0.24, 0.36]]],
  5: [[[0.19, 0.845], [-0.14, 0.845], [-0.17, 0.52], ...arc(-0.01, 0.36, 0.205, 0.205, 118, -150)]],
  6: [[[0.13, 0.845], [-0.12, 0.56], ...arc(0, 0.35, 0.2, 0.195, 160, 520, 40)]],
  7: [[[-0.21, 0.845], [0.22, 0.845], [-0.06, 0.155]]],
  8: [arc(0, 0.685, 0.165, 0.16, 90, 450, 34), arc(0, 0.34, 0.2, 0.185, 90, 450, 38)],
  9: [[...arc(0, 0.65, 0.2, 0.195, -20, 340, 40), [0.13, 0.42], [-0.1, 0.155]]],
};
const STROKE = 0.152; // half the width of the balloon
const CELL = 1 / 104;

/** One digit as an inflated foil balloon, one unit high, its middle at x = 0, with creases along the seam. */
export function balloonDigit(digit) {
  const lines = DIGITS[digit] || DIGITS[0];
  const segments = [];
  let along = 0;
  for (const line of lines) {
    for (let i = 1; i < line.length; i += 1) {
      const [a, b] = [line[i - 1], line[i]];
      const size = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (size < 1e-5) continue;
      segments.push([a[0], a[1], (b[0] - a[0]) / size, (b[1] - a[1]) / size, size, along]);
      along += size;
    }
  }
  /** Distance to the middle line, and how far along that line. */
  const nearest = (x, y) => {
    let best = 9;
    let where = 0;
    for (const [ax, ay, dx, dy, size, start] of segments) {
      const s = Math.min(size, Math.max(0, (x - ax) * dx + (y - ay) * dy));
      const [ox, oy] = [x - ax - dx * s, y - ay - dy * s];
      const d = Math.sqrt(ox * ox + oy * oy);
      if (d < best) {
        best = d;
        where = start + s;
      }
    }
    return [best, where];
  };

  const columns = Math.ceil(0.84 / CELL);
  const rows = Math.ceil(1.04 / CELL);
  const across = columns + 1;
  const total = across * (rows + 1);
  const inside = new Float32Array(total); // > 0 inside the balloon
  let rise = new Float32Array(total); // its height, squared
  const path = new Float32Array(total);
  const xOf = (c) => -0.42 + c * CELL;
  const yOf = (r) => -0.02 + r * CELL;
  for (let r = 0; r <= rows; r += 1) {
    for (let c = 0; c <= columns; c += 1) {
      const i = r * across + c;
      const [d, where] = nearest(xOf(c), yOf(r));
      inside[i] = STROKE - d;
      rise[i] = STROKE * STROKE - d * d;
      path[i] = where;
    }
  }
  // air pressure rounds the inner corners
  for (let n = 0; n < 26; n += 1) {
    const next = rise.slice();
    for (let i = across + 1; i < total - across - 1; i += 1) {
      if (inside[i] > CELL * 2) next[i] = (rise[i] * 2 + rise[i - 1] + rise[i + 1] + rise[i - across] + rise[i + across]) / 6;
    }
    rise = next;
  }

  const points = [];
  const faces = [];
  const slope = (field, i) => [(field[i + 1] - field[i - 1]) / (2 * CELL), (field[i + across] - field[i - across]) / (2 * CELL)];
  for (const side of [1, -1]) {
    const known = new Map();
    const node = (i) => {
      if (known.has(i)) return known.get(i);
      const c = i % across;
      const r = (i - c) / across;
      const high = Math.sqrt(Math.max(0, rise[i]));
      const [gx, gy] = slope(rise, i);
      const [ex, ey] = slope(inside, i);
      const edge = Math.exp(-Math.max(0, inside[i]) / 0.03);
      const s = path[i];
      const crease = (Math.sin(s * 88 + Math.sin(s * 17) * 3.2) * 0.62 + Math.sin(s * 143 + 1.3) * 0.38) * edge * 0.075;
      const n = [-gx / 2 - ey * crease, -gy / 2 + ex * crease, high * 1.12];
      const size = Math.hypot(...n) || 1;
      points.push([xOf(c), yOf(r), side * high * 0.86, n[0] / size, n[1] / size, (side * n[2]) / size, 0, 0]);
      known.set(i, points.length - 1);
      return points.length - 1;
    };
    const cut = (i, j) => {
      const key = total + Math.min(i, j) * 2 + (Math.abs(i - j) === 1 ? 0 : 1);
      if (known.has(key)) return known.get(key);
      const k = inside[i] / (inside[i] - inside[j]);
      const [ci, cj] = [i % across, j % across];
      const [ri, rj] = [(i - ci) / across, (j - cj) / across];
      const [ax, ay] = slope(inside, i);
      const size = Math.hypot(ax, ay) || 1;
      points.push([xOf(ci + (cj - ci) * k), yOf(ri + (rj - ri) * k), 0, -ax / size, -ay / size, side * 0.08, 0, 0]);
      known.set(key, points.length - 1);
      return points.length - 1;
    };
    for (let r = 1; r < rows - 1; r += 1) {
      for (let c = 1; c < columns - 1; c += 1) {
        const i = r * across + c;
        const corners = [i, i + 1, i + across + 1, i + across];
        const shape = [];
        corners.forEach((corner, k) => {
          const next = corners[(k + 1) % 4];
          if (inside[corner] > 0) shape.push(node(corner));
          if (inside[corner] > 0 !== inside[next] > 0) shape.push(inside[corner] > 0 ? cut(corner, next) : cut(next, corner));
        });
        for (let k = 2; k < shape.length; k += 1) faces.push(shape[0], shape[k - 1], shape[k]);
      }
    }
  }
  return pack(points, faces);
}

// ---------------- turned and flat parts ----------------

/** A profile of [radius, height] points turned round the y axis (or the z axis: `flat`). */
export function lathe(profile, { around = 72, flat = false } = {}) {
  const points = [];
  const faces = [];
  profile.forEach(([r, h], i) => {
    const a = profile[Math.max(0, i - 1)];
    const b = profile[Math.min(profile.length - 1, i + 1)];
    const size = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const [out, up] = [(b[1] - a[1]) / size, -(b[0] - a[0]) / size];
    for (let k = 0; k <= around; k += 1) {
      const [c, s] = [Math.cos((k / around) * TAU), Math.sin((k / around) * TAU)];
      points.push(flat ? [r * c, r * s, h, out * c, out * s, up, 0, 0] : [r * c, h, r * s, out * c, up, out * s, 0, 0]);
    }
  });
  const row = around + 1;
  for (let i = 0; i < profile.length - 1; i += 1) {
    for (let k = 0; k < around; k += 1) {
      const a = i * row + k;
      faces.push(a, a + 1, a + row, a + 1, a + row + 1, a + row);
    }
  }
  return pack(points, faces);
}

export const ring = (radius, thick, around = 96) =>
  lathe(Array.from({ length: 13 }, (_, i) => [radius + Math.cos((-i / 12) * TAU) * thick, Math.sin((-i / 12) * TAU) * thick]), { around, flat: true });

/** A round plate that shows a picture. */
export function plate(radius, around = 96) {
  const points = [[0, 0, 0, 0, 0, 1, 0.5, 0.5]];
  const faces = [];
  for (let k = 0; k <= around; k += 1) {
    const [c, s] = [Math.cos((k / around) * TAU), Math.sin((k / around) * TAU)];
    points.push([c * radius, s * radius, 0, 0, 0, 1, 0.5 + c / 2, 0.5 - s / 2]);
    if (k) faces.push(0, k, k + 1);
  }
  return pack(points, faces);
}

/** A flat rectangle, its middle at 0. */
export const board = (width, height) =>
  pack([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => [(x * width) / 2, (y * height) / 2, 0, 0, 0, 1, x / 2 + 0.5, 0.5 - y / 2]), [0, 1, 2, 0, 2, 3]);

/** A clock hand: half its outline from the tail to the tip as [half width, y], with a soft ridge. */
export function hand(outline, ridge = 0.022) {
  const points = [];
  const faces = [];
  outline.forEach(([w, y], i) => {
    for (const side of [-1, 1]) points.push([side * w, y, 0, side * 0.75, 0, 0.66, 0, 0], [0, y, ridge, side * 0.5, 0, 0.86, 0, 0]);
    if (i) for (const k of [0, 2]) faces.push(i * 4 - 4 + k, i * 4 - 3 + k, i * 4 + k, i * 4 - 3 + k, i * 4 + 1 + k, i * 4 + k);
  });
  return pack(points, faces);
}

/** The curled ribbon that hangs from a balloon. */
export function curl({ length = 1.2, turns = 5, radius = 0.05, width = 0.03 } = {}) {
  const points = [];
  const faces = [];
  const steps = 110;
  for (let i = 0; i <= steps; i += 1) {
    const k = i / steps;
    const a = k * k * turns * TAU;
    const r = radius * Math.min(1, k * 2.2);
    const [c, s] = [Math.cos(a), Math.sin(a)];
    const x = c * r - r;
    for (const side of [0, 1]) points.push([x, -k * length - side * width, s * r, c, 0.12, s, 0, 0]);
    if (i) faces.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2 - 1, i * 2 + 1, i * 2);
  }
  return pack(points, faces);
}

/** A champagne coupe, its foot at y = 0: the glass, and the champagne in it. */
export function coupe() {
  const bowl = Array.from({ length: 15 }, (_, i) => {
    const k = i / 14;
    return [0.03 + 0.5 * Math.sin(k * 1.42) ** 0.82, 1.02 + 0.42 * k ** 1.7];
  });
  const glass = [[0.001, 0.035], [0.12, 0.034], [0.27, 0.018], [0.33, 0.004], [0.335, 0.018], [0.27, 0.036], [0.12, 0.06], [0.045, 0.1], [0.026, 0.2], [0.021, 0.55], [0.024, 0.9], ...bowl];
  const fill = bowl.slice(2, 12).map(([r, y]) => [r - 0.022, y + 0.016]);
  const [top, level] = fill[fill.length - 1];
  return {
    glass: lathe(glass, { around: 56 }),
    lip: lathe(Array.from({ length: 9 }, (_, i) => [bowl[14][0] + Math.cos((-i / 8) * TAU) * 0.011, bowl[14][1] + Math.sin((-i / 8) * TAU) * 0.011]), { around: 64 }),
    wine: lathe([...fill, [top * 0.96, level + 0.006], [top * 0.5, level + 0.008], [0.001, level + 0.008]], { around: 48 }),
    level,
    top,
  };
}

// ---------------- Toronto in a globe ----------------

/** The CN Tower, one unit high, its foot at y = 0: three legs, the main pod, the small one above it, the mast. */
export function cnTower() {
  const line = [[0, 0.105], [0.05, 0.082], [0.14, 0.062], [0.28, 0.048], [0.45, 0.037], [0.6, 0.031], [0.612, 0.05], [0.622, 0.082], [0.632, 0.09], [0.642, 0.09], [0.65, 0.082], [0.662, 0.08], [0.672, 0.055], [0.684, 0.028], [0.79, 0.022], [0.798, 0.04], [0.814, 0.04], [0.824, 0.017], [0.9, 0.012], [1, 0.002]];
  const around = 48;
  const at = (i, k) => {
    const [y, r] = line[Math.min(line.length - 1, Math.max(0, i))];
    const a = (k / around) * TAU;
    const legs = y < 0.61 ? 1 + 0.42 * Math.cos(3 * a) * (1 - y) : 1;
    return [Math.cos(a) * r * legs, y, Math.sin(a) * r * legs];
  };
  const points = [];
  const faces = [];
  for (let i = 0; i < line.length; i += 1) {
    for (let k = 0; k <= around; k += 1) {
      const [p, u, d, l, r] = [at(i, k), at(i + 1, k), at(i - 1, k), at(i, k - 1), at(i, k + 1)];
      const [ux, uy, uz, vx, vy, vz] = [u[0] - d[0], u[1] - d[1], u[2] - d[2], r[0] - l[0], r[1] - l[1], r[2] - l[2]];
      const n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
      const size = Math.hypot(...n) || 1;
      points.push([...p, n[0] / size, n[1] / size, n[2] / size, 0, 0]);
    }
  }
  const row = around + 1;
  for (let i = 0; i < line.length - 1; i += 1) for (let k = 0; k < around; k += 1) faces.push(i * row + k, i * row + k + 1, i * row + k + row, i * row + k + 1, i * row + k + row + 1, i * row + k + row);
  return pack(points, faces);
}

/** Houses as plain blocks: [x, z, width, depth, height, turn]; they stand at y = 0. */
export function blocks(list) {
  const points = [];
  const faces = [];
  for (const [x, z, w, d, h, turn = 0] of list) {
    const [c, s] = [Math.cos(turn), Math.sin(turn)];
    for (const [n, u, v] of [[[1, 0, 0], [0, 0, 1], [0, 1, 0]], [[-1, 0, 0], [0, 0, 1], [0, 1, 0]], [[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [1, 0, 0], [0, 1, 0]], [[0, 1, 0], [1, 0, 0], [0, 0, 1]]]) {
      const first = points.length;
      for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        const [px, py, pz] = [0, 1, 2].map((k) => n[k] + u[k] * i + v[k] * j);
        const [bx, bz] = [(px * w) / 2, (pz * d) / 2];
        points.push([x + bx * c + bz * s, ((py + 1) * h) / 2, z - bx * s + bz * c, n[0] * c + n[2] * s, n[1], n[2] * c - n[0] * s, 0, 0]);
      }
      faces.push(first, first + 1, first + 2, first, first + 2, first + 3);
    }
  }
  return pack(points, faces);
}

/** A plate that bends round the front of a cone, between two [radius, y]; it shows a picture. */
export function bentPlate([low, bottom], [high, top], half) {
  const points = [];
  const faces = [];
  const steps = 28;
  const lift = (low - high) / Math.hypot(low - high, top - bottom);
  const out = Math.sqrt(1 - lift * lift);
  for (let i = 0; i <= steps; i += 1) {
    const a = (i / steps) * 2 * half - half;
    const [s, c] = [Math.sin(a), Math.cos(a)];
    points.push([s * low, bottom, c * low, s * out, lift, c * out, i / steps, 1], [s * high, top, c * high, s * out, lift, c * out, i / steps, 0]);
    if (i) faces.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2 - 1, i * 2 + 1, i * 2);
  }
  return pack(points, faces);
}

// ---------------- plans ----------------

/** The turn that points a flower (which looks along z) towards a direction. */
function facing(x, y, z) {
  const size = Math.hypot(x, y, z) || 1;
  const w = 1 + z / size;
  const q = [-y / size, x / size, 0, w];
  const n = Math.hypot(...q) || 1;
  return q.map((v) => v / n);
}

/**
 * Every petal and leaf of a group of roses, 14 numbers each (see the petal program in bloomStage.js).
 * @param {Array<{at:number[], size:number, look:number[], colour:number, petals?:number, leaves?:number, late?:number}>} roses
 */
export function rosePlan(roses, seed = 7) {
  const next = seeded(seed);
  const out = [];
  for (const { at, size, look, colour, petals = 26, leaves = 0, late = next() } of roses) {
    const q = facing(...look);
    const turn = next() * TAU;
    for (let i = 0; i < petals; i += 1) {
      out.push(...at, size, ...q, 0, turn + i * GOLDEN, i / (petals - 1), next(), colour, late);
    }
    for (let i = 0; i < leaves; i += 1) {
      out.push(...at, size, ...q, 1, turn + (i / leaves) * TAU + next() * 0.8, 0.75 + next() * 0.45, next(), next() < 0.72 ? 6 : 7, late);
    }
  }
  return new Float32Array(out);
}

/** Leaves along a ring, two or three from each point, some of them golden. */
export function garlandPlan(points, radius, { size = 0.3, seed = 41 } = {}) {
  const next = seeded(seed);
  const out = [];
  for (let i = 0; i < points; i += 1) {
    const a = (i / points) * TAU + (next() - 0.5) * 0.1;
    const r = radius + (next() - 0.5) * 0.16;
    const q = facing(Math.cos(a) * 0.45, Math.sin(a) * 0.45, 1);
    for (const side of i % 2 ? [-1, 1, 2.6] : [-1, 1]) {
      const way = a + Math.PI / 2 + side * (0.5 + next() * 0.55); // along the ring, to either side
      const grow = size * (0.75 + next() * 0.5);
      out.push(Math.cos(a) * r - Math.cos(way) * grow * 0.6, Math.sin(a) * r - Math.sin(way) * grow * 0.6, next() * 0.1 - 0.02, grow, ...q, 1, way, 0.8 + next() * 0.4, next(), next() < 0.84 ? 6 : 7, 0);
    }
  }
  return new Float32Array(out);
}

/** A firework in the shape of a chrysanthemum: long rays in every direction, short ones at its heart. */
export function burstPlan(rays, heart, seed = 3) {
  const next = seeded(seed);
  const out = [];
  const ball = (count, from, to) => {
    for (let i = 0; i < count; i += 1) {
      const y = 1 - (2 * (i + 0.5)) / count;
      const r = Math.sqrt(1 - y * y);
      const far = from + (to - from) * next();
      out.push(Math.cos(i * GOLDEN) * r, y, Math.sin(i * GOLDEN) * r, far, 0, 0, 0, 1, 2, 0, far, next(), 0, 0);
    }
  };
  ball(rays, 0.86, 1);
  ball(Math.round(rays * 0.6), 0.6, 0.78);
  ball(heart, 0.24, 0.46);
  return new Float32Array(out);
}

/** Loose pieces: a place in a box (or a direction when `ball`), then width, height, colour (see DYES) and phase. */
export function loosePlan(count, { seed = 5, ball = false, wide = [0.03, 0.06], long = [0.05, 0.1], colours = [5, 1, 0, 2] } = {}) {
  const next = seeded(seed);
  const out = [];
  for (let i = 0; i < count; i += 1) {
    if (ball) {
      const y = 1 - 2 * next();
      const r = Math.sqrt(1 - y * y);
      const a = next() * TAU;
      const far = 0.35 + 0.65 * next();
      out.push(Math.cos(a) * r * far, y * far, Math.sin(a) * r * far, next());
    } else out.push(next(), next(), next(), next());
    out.push(wide[0] + next() * (wide[1] - wide[0]), long[0] + next() * (long[1] - long[0]), colours[Math.floor(next() * colours.length)], next() * TAU);
  }
  return new Float32Array(out);
}
