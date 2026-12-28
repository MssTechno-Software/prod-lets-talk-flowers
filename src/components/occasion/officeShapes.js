import { lathe, pack } from '../home/newyear/bloomShapes.js';

// =====================================================
// OFFICE SHAPES — the 3D models of the Corporate page, made by calculation (no model files): boxes with softly
// broken edges, oval floors, and furniture put together from them. A mesh is described in bloomShapes.js;
// u and v are metres along each face, for windows, planks and marble (see the office materials in bloomStage.js).
// =====================================================

const TAU = Math.PI * 2;

/** Many boxes as one mesh: { at: the middle of its foot, size: [w, h, d], turn, lean }. */
export function boxes(list, bevel = 0.012) {
  const points = [];
  const faces = [];
  for (const { at: [x, y, z], size, turn = 0, lean = 0, edge = bevel } of list) {
    const half = size.map((v) => v / 2);
    const b = Math.min(edge, ...half.map((v) => v * 0.6));
    const [c, s, cl, sl] = [Math.cos(turn), Math.sin(turn), Math.cos(lean), Math.sin(lean)];
    const place = ([px, py, pz], lift) => {
      const [qy, qz] = [(py + lift) * cl - pz * sl, (py + lift) * sl + pz * cl]; // leans about its foot, then turns
      return [px * c + qz * s, qy, qz * c - px * s];
    };
    const first = points.length;
    const id = (i, j, k, axis) => first + (i * 4 + j * 2 + k) * 3 + axis;
    for (let n = 0; n < 8; n += 1) {
      const sign = [n & 4 ? 1 : -1, n & 2 ? 1 : -1, n & 1 ? 1 : -1];
      for (let axis = 0; axis < 3; axis += 1) {
        const p = sign.map((v, i) => v * (half[i] - (i === axis ? 0 : b)));
        const normal = place([0, 1, 2].map((i) => (i === axis ? sign[i] : 0)), 0);
        const [px, py, pz] = place(p, half[1]);
        const uv = axis === 0 ? [p[2] + z, p[1] + half[1] + y] : axis === 1 ? [p[0] + x, p[2] + z] : [p[0] + x, p[1] + half[1] + y];
        points.push([px + x, py + y, pz + z, ...normal, ...uv]);
      }
    }
    const quad = (a, d, e, f) => faces.push(a, d, e, d, f, e);
    for (const v of [0, 1]) {
      quad(id(v, 0, 0, 0), id(v, 1, 0, 0), id(v, 0, 1, 0), id(v, 1, 1, 0));
      quad(id(0, v, 0, 1), id(1, v, 0, 1), id(0, v, 1, 1), id(1, v, 1, 1));
      quad(id(0, 0, v, 2), id(1, 0, v, 2), id(0, 1, v, 2), id(1, 1, v, 2));
      for (const w of [0, 1]) {
        quad(id(v, w, 0, 0), id(v, w, 1, 0), id(v, w, 0, 1), id(v, w, 1, 1));
        quad(id(v, 0, w, 0), id(v, 1, w, 0), id(v, 0, w, 2), id(v, 1, w, 2));
        quad(id(0, v, w, 1), id(1, v, w, 1), id(0, v, w, 2), id(1, v, w, 2));
        for (const u of [0, 1]) faces.push(id(u, v, w, 0), id(u, v, w, 1), id(u, v, w, 2));
      }
    }
  }
  return pack(points, faces);
}

/** A profile of [share of the radius, height] points turned into an oval, a wide and b deep (half of each). */
export function oval(profile, a, b, around = 72) {
  const { data, faces } = lathe(profile, { around });
  const round = Math.PI * (a + b);
  const row = around + 1;
  for (let i = 0; i < data.length; i += 8) {
    data[i] *= a;
    data[i + 2] *= b;
    const n = [data[i + 3] / a, data[i + 4], data[i + 5] / b];
    const size = Math.hypot(...n) || 1;
    for (let k = 0; k < 3; k += 1) data[i + 3 + k] = n[k] / size;
    data[i + 6] = (((i / 8) % row) / around) * round;
    data[i + 7] = data[i + 1];
  }
  return { data, faces };
}

/** Several meshes as one: [mesh, { at, turn, size }]. */
export function merge(parts) {
  const data = new Float32Array(parts.reduce((sum, [mesh]) => sum + mesh.data.length, 0));
  const faces = new Uint32Array(parts.reduce((sum, [mesh]) => sum + mesh.faces.length, 0));
  let [d, f] = [0, 0];
  for (const [mesh, { at = [0, 0, 0], turn = 0, size = 1 } = {}] of parts) {
    const [c, s] = [Math.cos(turn), Math.sin(turn)];
    const start = d / 8;
    for (let i = 0; i < mesh.data.length; i += 8, d += 8) {
      const [x, y, z, nx, ny, nz, u, v] = mesh.data.subarray(i, i + 8);
      data.set([(x * c + z * s) * size + at[0], y * size + at[1], (z * c - x * s) * size + at[2], nx * c + nz * s, ny, nz * c - nx * s, u, v], d);
    }
    for (const face of mesh.faces) {
      faces[f] = face + start;
      f += 1;
    }
  }
  return { data, faces };
}

/** A ball, its middle at 0. */
export const sphere = (radius, around = 24) => {
  const rows = Math.ceil(around / 2);
  return lathe(Array.from({ length: rows + 1 }, (_, i) => [Math.cos((i / rows - 0.5) * Math.PI) * radius + 0.0004, Math.sin((i / rows - 0.5) * Math.PI) * radius]), { around });
};

/** A floor lying at y = 0; u and v are metres. */
export function ground(width, depth) {
  return pack(
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, z]) => [(x * width) / 2, 0, (z * depth) / 2, 0, 1, 0, (x * width) / 2, (z * depth) / 2]),
    [0, 1, 2, 0, 2, 3],
  );
}

/** A thin bent tube through [x, y, z] points, for lamp cords, arches and rails. */
export function tube(line, thick, around = 8) {
  const points = [];
  const faces = [];
  const row = around + 1;
  line.forEach((p, i) => {
    const a = line[Math.max(0, i - 1)];
    const b = line[Math.min(line.length - 1, i + 1)];
    const t = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const size = Math.hypot(...t) || 1;
    const w = t.map((v) => v / size);
    const side = Math.abs(w[1]) > 0.95 ? [1, 0, 0] : [0, 1, 0];
    const u = [w[1] * side[2] - w[2] * side[1], w[2] * side[0] - w[0] * side[2], w[0] * side[1] - w[1] * side[0]];
    const ul = Math.hypot(...u);
    const e = u.map((v) => v / ul);
    const f = [w[1] * e[2] - w[2] * e[1], w[2] * e[0] - w[0] * e[2], w[0] * e[1] - w[1] * e[0]];
    for (let k = 0; k <= around; k += 1) {
      const [c, s] = [Math.cos((k / around) * TAU), Math.sin((k / around) * TAU)];
      const n = [0, 1, 2].map((j) => e[j] * c + f[j] * s);
      points.push([...p.map((v, j) => v + n[j] * thick), ...n, 0, 0]);
    }
    if (i) for (let k = 0; k < around; k += 1) faces.push((i - 1) * row + k, (i - 1) * row + k + 1, i * row + k, (i - 1) * row + k + 1, i * row + k + 1, i * row + k);
  });
  return pack(points, faces);
}
