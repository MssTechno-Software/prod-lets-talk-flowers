// =====================================================
// BLOOM STAGE — a small WebGL renderer for the 3D scenes of the New Year homepage (HeroScene, FirstMinute)
// and of the Corporate page (occasion/TowerScene, FloorsStory, RoseBox). No library: only what they need.
//
//  solid()   polished gold, foil, porcelain, glass, champagne and a panelled wall, lit by a bright room
//            with tall windows that is calculated in the shader (no picture to download)
//  petals()  roses that open from bud to full bloom, and fireworks made of petals
//  foil()    confetti that tumbles and catches the light
//  dots()    glitter, sparks, rocket trails and bubbles
//  cast()    everything drawn inside it throws a soft shadow in the picture that follows
//
// The canvas is transparent: the page's own background is the backdrop.
// All scenes of the page share one WebGL context (Desk): the browser needs a second or two to prepare its
// programs, so that happens once and in the background. Each scene shows its pictures on its own canvas.
// =====================================================

const TAU = Math.PI * 2;
const SUN = [-0.4615, 0.6374, 0.6171]; // where the light comes from (the same in ROOM below)

// ---------------- matrices (column by column, as WebGL wants them) ----------------

export function multiply(a, b) {
  const out = new Float32Array(16);
  for (let c = 0; c < 4; c += 1) {
    for (let r = 0; r < 4; r += 1) {
      out[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
    }
  }
  return out;
}

/** Moves, turns (x, then y, then z; radians) and scales. */
export function pose([x, y, z] = [0, 0, 0], [rx, ry, rz] = [0, 0, 0], s = 1) {
  const [cx, sx, cy, sy, cz, sz] = [Math.cos(rx), Math.sin(rx), Math.cos(ry), Math.sin(ry), Math.cos(rz), Math.sin(rz)];
  return new Float32Array([
    cz * cy * s, sz * cy * s, -sy * s, 0,
    (cz * sy * sx - sz * cx) * s, (sz * sy * sx + cz * cx) * s, cy * sx * s, 0,
    (cz * sy * cx + sz * sx) * s, (sz * sy * cx - cz * sx) * s, cy * cx * s, 0,
    x, y, z, 1,
  ]);
}

/** Where a point of the scene is seen: x and y in pixels from the top left, and its distance. */
export function project(view, [x, y, z], width, height) {
  const w = view[3] * x + view[7] * y + view[11] * z + view[15];
  return [
    (((view[0] * x + view[4] * y + view[8] * z + view[12]) / w) * 0.5 + 0.5) * width,
    (0.5 - ((view[1] * x + view[5] * y + view[9] * z + view[13]) / w) * 0.5) * height,
    w,
  ];
}

// ---------------- shaders ----------------

const HEAD = `#version 300 es
precision highp float;
`;

// The bright room: ivory walls, a warm floor and two tall windows.
const ROOM = `
uniform vec3 eye;
float band(float x, float a, float b, float s) { return smoothstep(a - s, a + s, x) * (1. - smoothstep(b - s, b + s, x)); }
float pane(vec3 d, vec3 to, vec2 size, float s) {
  float z = dot(d, to);
  if (z < .03) return 0.;
  vec3 r = normalize(cross(vec3(0., 1., 0.), to));
  vec2 q = vec2(dot(d, r), dot(d, cross(to, r))) / z;
  float bars = 1. - .8 * (1. - smoothstep(0., .045, abs(q.x))) * (1. - min(1., s * 6.));
  bars *= 1. - .7 * (1. - smoothstep(0., .045, abs(q.y - size.y * .3))) * (1. - min(1., s * 6.));
  return band(q.x, -size.x, size.x, s) * band(q.y, -size.y, size.y, s) * bars * smoothstep(.03, .3, z);
}
vec3 room(vec3 d, float rough) {
  float s = .025 + rough * .8;
  vec3 c = mix(vec3(.62, .46, .3), vec3(.5, .34, .2), smoothstep(-1., -.2, d.y));
  c = mix(c, vec3(.95, .89, .81), smoothstep(-.1 - s, .2 + s, d.y));
  c *= 1. - .62 * band(d.y, -.3, .02, .07 + s * .5) * (1. - rough * .6);
  c += vec3(1., .96, .88) * 3.1 * pane(d, normalize(vec3(-.72, .42, .62)), vec2(.42, .7), s);
  c += vec3(1., .9, .83) * 2. * pane(d, normalize(vec3(.88, .22, .5)), vec2(.3, .62), s);
  c += vec3(1., .95, .87) * 1.1 * smoothstep(.72 - s * .4, .98 + s * .2, d.y);
  return c;
}
uniform highp sampler2DShadow shade;
uniform mat4 lamp;
uniform float shaded, soft;
const vec3 SUN = vec3(-.4615, .6374, .6171);
const vec2 DISK[12] = vec2[12](vec2(.0, .29), vec2(-.37, -.34), vec2(.05, -.6), vec2(.43, .55), vec2(-.76, .12), vec2(.65, -.42), vec2(-.2, .83), vec2(-.55, -.74), vec2(.95, .17), vec2(-.86, .47), vec2(.29, -.95), vec2(.27, -.12));
/** How much of the light reaches this point: 0 in shadow … 1 */
float sunAt(vec3 at, vec3 n) {
  if (shaded < .5) return 1.;
  vec3 q = (lamp * vec4(at + n * .018, 1.)).xyz * .5 + .5;
  if (min(q.x, q.y) < .01 || max(q.x, q.y) > .99 || q.z > 1.) return 1.;
  float a = 6.2832 * fract(52.9829 * fract(dot(gl_FragCoord.xy, vec2(.06711, .00584)))); // another turn for every pixel: no stripes
  mat2 turn = mat2(cos(a), sin(a), -sin(a), cos(a));
  float sum = 0.;
  for (int i = 0; i < 12; i += 1) sum += textureLod(shade, vec3(q.xy + turn * DISK[i] * soft, q.z), 0.);
  return sum / 12.;
}
vec3 daylight(vec3 n, float sun) {
  vec3 c = mix(vec3(.5, .35, .28), vec3(.7, .64, .58), n.y * .5 + .5) * (.72 + .28 * sun);
  return c + vec3(1.16, 1.03, .86) * sun * max(0., (dot(n, SUN) + .14) / 1.14);
}
vec3 tone(vec3 c) {
  c *= .74;
  c = (c * (2.51 * c + .03)) / (c * (2.43 * c + .59) + .14);
  return pow(clamp(c, 0., 1.), vec3(1. / 2.2));
}
`;

const SOLID = [
  `${HEAD}
layout(location = 0) in vec3 p;
layout(location = 1) in vec3 n;
layout(location = 2) in vec2 uv;
uniform mat4 view, model;
out vec3 at, normal;
out vec2 spot;
void main() {
  vec4 w = model * vec4(p, 1.);
  at = w.xyz;
  normal = mat3(model) * n;
  spot = uv;
  gl_Position = view * w;
}`,
  `${HEAD}${ROOM}
in vec3 at, normal;
in vec2 spot;
uniform vec3 base;
uniform float metal, rough, alpha, iris;
uniform int look; // 0 plain · 1 with a picture · 2 glass · 3 the wall · 4 champagne · 5 only the shadow that falls here · 6 windows · 7 wood · 8 marble
uniform sampler2D picture;
out vec4 ink;

#ifdef OFFICE
uniform vec4 grid; // windows, planks or slabs: how wide and high one is, the frame between them, and the share of lit windows
uniform vec4 fade; // melts into the light around: the middle (x, z), where that begins and where it ends (0: nowhere)
float chance(vec2 p) { return fract(sin(dot(floor(p), vec2(127.1, 311.7))) * 43758.5453); }
float cloud(vec2 p) {
  vec2 f = fract(p);
  f *= f * (3. - 2. * f);
  return mix(mix(chance(p), chance(p + vec2(1., 0.)), f.x), mix(chance(p + vec2(0., 1.)), chance(p + 1.), f.x), f.y);
}
/** 1 inside a cell of the grid, 0 on the frame between two; a soft middle tone where cells are too small to see. */
float cell(vec2 q, vec2 frame) {
  vec2 f = fract(q), w = fwidth(q) * .8 + 1e-4;
  vec2 e = smoothstep(frame - w, frame + w, f) * (1. - smoothstep(1. - frame - w, 1. - frame + w, f));
  return mix((1. - 2. * frame.x) * (1. - 2. * frame.y), e.x * e.y, clamp(1.5 - max(w.x, w.y) * 2.2, 0., 1.));
}
#endif

#ifdef SPECIAL
// A classic panelled wall: how its surface tilts at this point (xy), and how deep the groove is (z).
vec3 panel(vec2 p, vec2 centre, vec2 half_) {
  vec2 q = abs(p - centre) - half_;
  float d = max(q.x, q.y);
  vec2 away = q.x > q.y ? vec2(sign(p.x - centre.x), 0.) : vec2(0., sign(p.y - centre.y));
  float outer = 1. - smoothstep(.05, .062, abs(d));
  float inner = 1. - smoothstep(.016, .024, abs(d + .17));
  float tilt = outer * sin(d * 62.) * .95 + inner * -sin((d + .17) * 150.) * .8;
  return vec3(away * tilt, outer * (1. - abs(cos(d * 62.))) + inner * .6);
}
vec4 wall(vec3 at, vec3 v) {
  if (length(at.xy) < .995) discard; // the clock hangs in this opening
  vec2 p = at.xy;
  vec3 a = panel(p, vec2(0., -.02), vec2(2.42, 2.02));
  p.x = abs(p.x);
  a += panel(p, vec2(4.86, -.02), vec2(2.02, 2.02)) + panel(p, vec2(9.3, -.02), vec2(2.02, 2.02));
  if (iris < .5) { // the chair rail and the panels below it, unless words stand there
    a += panel(p, vec2(0., -4.3), vec2(2.42, 1.3)) + panel(p, vec2(4.86, -4.3), vec2(2.02, 1.3));
    float rail = at.y + 2.56;
    a.y += (1. - smoothstep(.1, .115, abs(rail))) * sin(rail * 34.) * .9;
  }
  vec3 n = normalize(vec3(a.xy, 1.));
  float sun = sunAt(at, vec3(0., 0., 1.));
  float lampLight = .8 + .42 * exp(-dot(at.xy - vec2(-.5, .7), at.xy - vec2(-.5, .7)) * .05);
  float close = 1. - .3 * exp(-max(0., length(at.xy) - 1.25) * 2.4);           // the wreath keeps light from the wall behind it
  vec3 c = base * daylight(n, sun) * lampLight * close * (1. - .16 * a.z);
  c += vec3(1., .93, .8) * .05 * pow(max(dot(reflect(-v, n), SUN), 0.), 18.);
  return vec4(tone(c), 1.);
}
#endif

void main() {
  vec3 v = normalize(eye - at);
#ifdef SPECIAL
  if (look == 3) {
    ink = wall(at, v);
    return;
  }
#endif
  if (look == 5) {
    float a = (1. - sunAt(at, vec3(0., 0., 1.))) * alpha;
    ink = vec4(base * a, a);
    return;
  }
  vec3 n = normalize(normal);
  if (!gl_FrontFacing) n = -n;
  float facing = max(dot(n, v), 0.);
  vec3 r = reflect(-v, n);
#ifdef SPECIAL
  if (look == 2) {
    float edge = .05 + .95 * pow(1. - facing, 2.4);
    vec3 c = room(r, .02);
    float a = clamp(.05 + edge * .62 + max(0., c.g - 1.5) * .2, 0., .95) * alpha;
    float dark = .34 * pow(1. - facing, 3.5) * alpha; // thick glass at the edges
    ink = vec4(tone(c * vec3(1., .97, .9)) * a + vec3(.3, .22, .13) * dark * (1. - a), a + dark * (1. - a));
    return;
  }
  if (look == 4) {
    vec3 c = mix(vec3(.6, .17, .002), vec3(1.1, .46, .045), pow(facing, .8)) * 1.2 + room(r, .03) * (.02 + .4 * pow(1. - facing, 4.));
    float a = mix(.9, .6, facing) * alpha;
    ink = vec4(tone(c) * a, a);
    return;
  }
#endif
  float sun = sunAt(at, n);
  vec3 b = base;
  if (look == 1) {
    if (length(spot - .5) * 2. < iris) discard;
    b = texture(picture, spot).rgb;
    b *= b;
  }
  float a = alpha;
#ifdef OFFICE
  vec3 pane = vec3(0.);
  float glass = 0.;
  if (look == 6 && abs(n.y) < .5) {
    vec2 q = spot / grid.xy;
    glass = cell(q, grid.zz / grid.xy);
    float own = chance(q);
    pane = base * vec3(.6, .6, .58) + step(own, grid.w) * vec3(.24, .16, .07);
    if (iris < 1.) pane = mix(room(normalize(r + (own - .5) * .1), .05) * vec3(.34, .4, .41) + vec3(.07, .1, .11) + step(own, grid.w) * vec3(.62, .4, .17), pane, iris); // a model's windows are only hinted at
  } else if (look == 7) {
    float board = chance(spot / grid.xy);
    vec2 g = spot + board * 7.;
    float grain = cloud(g * vec2(1.6, 30.)) * .55 + cloud(g * vec2(5., 110.)) * .45;
    grain += .35 * sin(g.y * 46. + cloud(g * vec2(1.1, 4.)) * 11.);
    b *= (.8 + .24 * grain) * (.9 + .2 * board) * mix(.55, 1., cell(spot / grid.xy, grid.zz / grid.xy));
  } else if (look == 8) {
    vec2 g = spot * .8 + floor(spot / grid.xy) * 3.1;
    float v = cloud(g * 1.7) + .5 * cloud(g * 3.9) + .25 * cloud(g * 9.);
    b *= 1. - .17 * pow(1. - abs(sin((g.x + g.y * .6) * 1.5 + v * 3.6)), 9.) - .05 * v;
    b *= mix(.8, 1., cell(spot / grid.xy, grid.zz / grid.xy));
  }
  if (fade.w > 0.) a *= 1. - smoothstep(fade.z, fade.w, length(at.xz - fade.xy));
  if (a < .003) discard;
#endif
  vec3 f = mix(vec3(.045), b, metal);
  f += (1. - f) * pow(1. - facing, 5.) * (1. - rough) * .8;
  vec3 c = b * (1. - metal) * daylight(n, sun) + room(r, rough) * f * (.62 + .38 * sun);
#ifdef OFFICE
  c = mix(c, pane, glass);
#endif
  ink = vec4(tone(c) * a, a);
}`,
];

const PETALS = [
  `${HEAD}
layout(location = 0) in vec2 g;      // across -1 … 1, along 0 … 1
layout(location = 1) in vec4 place;  // where the rose is, and its size (fireworks: direction and shell)
layout(location = 2) in vec4 turn;   // which way it looks
layout(location = 3) in vec4 part;   // 0 petal, 1 leaf, 2 firework petal · angle · 0 heart … 1 outside · chance
layout(location = 4) in vec2 tint;   // colour, and how late it opens
uniform mat4 view, model;
uniform float time, open, burst, reach;
uniform vec3 tips[8], hearts[8];
uniform int dye; // fireworks: their colour
out vec3 at, normal, colour;
out float dusk, thin;
out vec3 spot;

vec3 swing(vec4 q, vec3 p) { return p + 2. * cross(q.xyz, cross(q.xyz, p) + q.w * p); }

vec3 rose(float u, float v, float o) {
  float t = part.z, w = abs(u);
  float along = v * (1. - .1 * u * u - .16 * u * u * u * u) + .035 * (1. - w) * (1. - w) * v * t;
  // a cup that rises from the heart; its lip rolls outwards, more and more towards the outside
  float cup = mix(mix(.05, .27, t), mix(.05, .74, pow(t, .85)), o);
  float tall = mix(mix(.86, .62, t), mix(.66, .2, t), o);
  float lip = mix(mix(.015, .1, t), mix(.05, .5, t), o);
  float roll = max(0., (along - .56) / .44);
  float r = cup * sin(min(along / .6, 1.) * 1.5708) + lip * roll * roll;
  float z = tall * pow(along, 1.5) - lip * mix(.1, .62, t * o) * roll * roll * roll;
  z -= .3 * o * t * lip * w * w * w * roll;                    // the corners roll back
  z += .05 * o * t * roll * sin(u * 4.2 + part.w * 40.);       // no two edges are alike
  r *= 1. + .13 * u * (1. - .5 * t);                           // one edge lies over the next petal
  float half_ = mix(1.75, .8, sqrt(t)) * mix(.75, 1., sin(min(along * 1.7, 1.5708)));
  float a = part.y + u * half_;
  return vec3(cos(a) * r, sin(a) * r, z);
}
vec3 leaf(float u, float v, float o) {
  float size = (.95 + .5 * part.w) * part.z * smoothstep(0., .5, o);
  float wide = .27 * part.z * sin(3.1416 * pow(v, .78)) * smoothstep(0., .5, o);
  vec2 d = vec2(cos(part.y), sin(part.y));
  vec2 p = d * (.62 + size * v) + vec2(-d.y, d.x) * u * wide;
  return vec3(p, -.18 - .34 * v * v + .32 * abs(u) * wide + .08 * sin(v * 5. + part.w * 9.));
}
// one ray of a chrysanthemum, the flower that gave the round firework its name
vec3 spark(float u, float v) {
  vec3 d = place.xyz;
  float go = 1. - pow(1. - burst, 3.);
  float far = reach * place.w * go;
  vec3 s = normalize(cross(d, vec3(.31, .87, .38)));
  vec3 q = cross(s, d);
  float c = cos(part.w * 6.28), z = sin(part.w * 6.28);
  vec3 across = s * c + q * z, up = q * c - s * z;
  float wide = reach * (.034 + .034 * place.w) * go * pow(v, .4) * sqrt(max(0., 1. - pow(v, 7.)));
  vec3 p = d * far * (.1 + .9 * v) + across * u * wide;
  p += up * far * (.2 * v * v - .1 * v) + up * wide * .75 * u * u;                   // bent like a spoon
  p.y -= reach * burst * burst * place.w * place.w * v * v * .2;                       // and heavy at the tips
  return p + .02 * reach * sin(time * 1.1 + part.w * 30.) * v * v * across;
}
vec3 shape(float u, float v, float o) { return part.x < .5 ? rose(u, v, o) : part.x < 1.5 ? leaf(u, v, o) : spark(u, v); }

void main() {
  float o = smoothstep(0., 1., clamp(open * 1.55 - tint.y * .55, 0., 1.));
  float u = g.x, v = g.y, h = .02;
  vec3 p = shape(u, v, o);
#ifdef CAST
  vec3 du = vec3(1., 0., 0.), dv = vec3(0., 1., 0.);
#else
  vec3 du = shape(u + h, v, o) - p, dv = shape(u, v + h, o) - p;
#endif
  vec3 n = cross(du, dv);
  n = dot(n, n) > 1e-14 ? normalize(n) : vec3(0., 0., 1.);
  bool sparkle = part.x > 1.5;
  if (!sparkle) {
    float sway = .05 * sin(time * .8 + part.y * .02 + place.x * 3.);
    p.xy += p.z * vec2(sway, .6 * sway);
    p = place.xyz + swing(turn, p) * place.w;
    n = swing(turn, n);
  }
  vec4 w = model * vec4(p, 1.);
  at = w.xyz;
  normal = mat3(model) * n;
  int c = sparkle ? dye : int(tint.x + .5);
  float t = part.z;
  float mixing = sparkle ? smoothstep(.12, .95, v) * mix(.6, 1., place.w) : part.x > .5 ? .35 + .65 * v : smoothstep(.25, 1., v * .75 + t * .3);
  colour = mix(hearts[c], tips[c], mixing);
  dusk = sparkle ? mix(.34, 1., smoothstep(0., .7, v * place.w)) : part.x > .5 ? .92 : mix(.2, 1., pow(smoothstep(.25, 1., v), 1.25)) * mix(.86, 1.04, t) * (1. - .3 * u * u) + .16 * smoothstep(.9, 1., v);
  thin = sparkle ? .9 : part.x > .5 ? .25 : .55;
  spot = vec3(g, part.x);
  gl_Position = view * w;
}`,
  `${HEAD}${ROOM}
in vec3 at, normal, colour, spot;
in float dusk, thin;
uniform float alpha;
out vec4 ink;
void main() {
  vec3 v = normalize(eye - at);
  vec3 n = normalize(normal);
  if (dot(n, v) < 0.) n = -n;
  float sun = sunAt(at, n);
  vec3 c = colour * daylight(n, sun) * dusk;
  c += colour * colour * thin * .55 * sun * max(0., dot(-n, SUN));               // light through the petal
  c += vec3(1., .95, .9) * .15 * pow(1. - max(dot(n, v), 0.), 3.) * dusk;        // velvet
  if (spot.z > .5 && spot.z < 1.5) {
    float u = abs(spot.x);
    c *= 1. + .24 * (1. - smoothstep(.0, .09, u)) - .1 * smoothstep(.3, .9, abs(fract(spot.y * 7. - u * 1.6) - .5) * 2.) * (1. - u); // ribs of the leaf
    c += vec3(1., .97, .88) * .2 * sun * pow(max(dot(n, normalize(SUN + v)), 0.), 26.);
  } else c *= 1. - .055 * smoothstep(.2, 1., spot.y) * (.5 + .5 * sin(spot.x * 24. + sin(spot.y * 9.) * 1.4));                     // fine veins
  ink = vec4(tone(c) * alpha, alpha);
}`,
];

const FOIL = [
  `${HEAD}
layout(location = 0) in vec2 g;
layout(location = 1) in vec4 from;
layout(location = 2) in vec4 own; // width, height, colour, phase
uniform mat4 view;
uniform int thrown;               // 0 drifting down through a box · 1 thrown from its middle · 2 whirling in a ball (age: how far it has sunk, weight: how far round)
uniform float time, age, weight, amount;
uniform vec3 centre, spread;
uniform vec3 tips[8];
out vec3 at, normal, colour;
void main() {
  float s = from.w;
  vec3 p;
  float size;
  if (thrown == 1) {
    float a = age * (.8 + .5 * s);
    p = centre + from.xyz * spread * (1. - exp(-3.4 * a)) + vec3(sin(time * 1.1 + own.w), 0., cos(time * .9 + own.w)) * .12 * a;
    p.y += spread.y * .42 * (1. - exp(-3.4 * a)) - weight * a * a;
    size = smoothstep(0., .04, age) * (1. - smoothstep(.72, 1., age * (.82 + .3 * s)));
  } else if (thrown == 2) {
    float high = 1. - 2. * fract(from.y + age * (.6 + .8 * s));
    float round_ = own.w + weight * (.5 + s);
    p = centre + vec3(cos(round_), 0., sin(round_)) * spread * sqrt(from.x * (1. - high * high)) + vec3(0., high * spread.y, 0.);
    size = smoothstep(-.8, -.5, high) * (1. - smoothstep(.86, .98, high)) * step(from.z, amount);
  } else {
    float fall = fract(from.y - time * (.022 + .03 * s));
    p = centre + (vec3(from.x, fall, from.z) - .5) * spread;
    p.x += sin(time * .6 + own.w) * .16;
    size = smoothstep(0., .1, fall) * (1. - smoothstep(.9, 1., fall)) * step(s, amount);
  }
  vec3 axis = normalize(vec3(sin(own.w * 7.), cos(own.w * 3.), sin(own.w * 5. + 1.)));
  float a = own.w + time * (.8 + 2.2 * s) + (thrown == 2 ? weight : age * 14.) * s;
  float c = cos(a), z = sin(a);
  vec3 q = vec3(g * own.xy * size, 0.);
  vec3 u_ = vec3(0., 1., 0.); // each piece is a little curled
  q = q * c + cross(axis, q) * z + axis * dot(axis, q) * (1. - c);
  normal = vec3(0., 0., 1.) * c + cross(axis, vec3(0., 0., 1.)) * z + axis * axis.z * (1. - c);
  normal = normalize(normal + (u_ * c + cross(axis, u_) * z + axis * dot(axis, u_) * (1. - c)) * g.y * 1.1);
  at = p + q;
  colour = tips[int(own.z + .5)];
  gl_Position = view * vec4(at, 1.);
}`,
  `${HEAD}${ROOM}
in vec3 at, normal, colour;
out vec4 ink;
void main() {
  vec3 v = normalize(eye - at);
  vec3 n = normalize(normal);
  if (dot(n, v) < 0.) n = -n;
  ink = vec4(tone(colour * (room(reflect(-v, n), .1) * .95 + .12)), 1.);
}`,
];

const DOTS = [
  `${HEAD}
layout(location = 1) in vec4 from;
layout(location = 2) in vec4 own;
uniform mat4 view;
uniform int way; // 0 floating up through a box · 1 thrown · 2 a rocket's trail · 3 bubbles in a round glass
uniform float time, age, size, pixels, amount;
uniform vec3 centre, spread;
out float light;
void main() {
  float s = from.w;
  vec3 p;
  light = .55 + .45 * sin(time * (1.5 + 2. * s) + own.w);
  if (way == 1) {
    float go = 1. - exp(-4. * age);
    p = centre + from.xyz * spread * go;
    p.y -= spread.y * .55 * age * age;
    light *= smoothstep(0., .04, age) * (1. - smoothstep(.45, 1., age));
  } else if (way == 2) {
    float k = 1. - (1. - age) * (1. - age);
    float back = from.x * .5;
    float at_ = max(0., k - back);
    p = centre - vec3(spread.x * sin(at_ * 3.) * .06, spread.y * (1. - at_), 0.) + (from.yzw - .5) * .1 * back * 3.;
    light *= (1. - from.x) * smoothstep(0., .1, age) * (1. - smoothstep(.86, 1., age)) * step(back, k);
  } else if (way == 3) {
    float up = fract(from.y + time * (.16 + .3 * s));
    float a = own.w;
    p = centre + vec3(cos(a) * from.x * spread.x * (.25 + .75 * up), up * spread.y, sin(a) * from.x * spread.z * (.25 + .75 * up));
    light = smoothstep(0., .15, up) * (1. - smoothstep(.93, 1., up));
  } else {
    float up = fract(from.y + time * (.008 + .016 * s));
    p = centre + (vec3(from.x, up, from.z) - .5) * spread;
    p.x += sin(time * .4 + own.w) * .2;
    light *= smoothstep(0., .12, up) * (1. - smoothstep(.86, 1., up)) * step(s, amount);
  }
  gl_Position = view * vec4(p, 1.);
  gl_PointSize = min(96., size * (.5 + s) * pixels / gl_Position.w);
}`,
  `${HEAD}
in float light;
uniform vec3 base;
uniform float alpha, crisp;
out vec4 ink;
void main() {
  vec2 q = gl_PointCoord * 2. - 1.;
  float d = length(q);
  if (d > 1.) discard;
  float soft = pow(1. - d, 1.4);
  float star = max(0., 1. - 9. * abs(q.x * q.y) - d) + pow(1. - d, 4.);
  float disc = (1. - smoothstep(.86, 1., d)) * (.42 + .58 * smoothstep(.3, .95, d));
  float a = clamp(crisp > 1.5 ? disc : mix(soft, star, crisp), 0., 1.) * light * alpha;
  ink = vec4(base * a, a);
}`,
];

/** Colours of petals, leaves and foil, as they look on screen: [edge, heart]. */
export const DYES = {
  ivory: ['#fff4e2', '#f0bf80'],
  champagne: ['#ffd2a8', '#d98345'],
  blush: ['#ffbdbf', '#e0637a'],
  rose: ['#ea6488', '#a01c46'],
  wine: ['#b01f45', '#560a20'],
  gold: ['#eca94a', '#a55c1c'],
  leaf: ['#7f9a66', '#42592f'],
  goldLeaf: ['#d9b56a', '#9a7430'],
};
const ORDER = Object.keys(DYES);
export const dye = (name) => ORDER.indexOf(name);
const linear = (hex) => [1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2);
const TIPS = new Float32Array(ORDER.flatMap((name) => linear(DYES[name][0])));
const HEARTS = new Float32Array(ORDER.flatMap((name) => linear(DYES[name][1])));

const NOTHING = `${HEAD}
void main() {}`;
/** What a program needs to throw a shadow: only where things are. */
const casting = ([vertex]) => [vertex.replace(HEAD, `${HEAD}#define CAST\n`), NOTHING];
/** Materials with a program of their own, prepared only for the scenes that need them: [its place in the list, its name] */
const EXTRA = { special: [6, 'SPECIAL'], office: [7, 'OFFICE'] }; // glass, the wall and champagne · windows, wood, marble and mist
const MAP = 1024; // the size of the shadow picture

export const GOLD = { base: [1, 0.7, 0.3], metal: 1, rough: 0.09 };

const later = (ms) => new Promise((done) => setTimeout(done, ms));
/** Lets the page breathe between two pieces of work. */
export const breath = () => later(0);

let line = Promise.resolve();
/** Makes scenes one after the other, with a pause between them so what is already playing keeps running smoothly. */
export function inTurn(make) {
  const mine = line.then(make);
  line = mine.then((made) => (made ? later(1200) : null), () => {}); // no pause after a scene nobody waits for any more
  return mine;
}

let desk = null;

/** What all scenes share: the WebGL context with its programs, the shadow picture and the flat sheets of the petals. */
class Desk {
  constructor() {
    this.canvas = document.createElement('canvas');
    const gl = this.canvas.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true });
    if (!gl) throw new Error('WebGL 2 is not available');
    this.gl = gl;
    this.stages = new Set();
    this.lost = false;
    this.shadowOf = null; // the scene whose shadows are on the shadow picture
    this.canvas.addEventListener('webglcontextlost', () => {
      this.lost = true;
      if (desk === this) desk = null;
      for (const stage of this.stages) stage.onLost?.();
    });
    this.sheets = new Map();
    this.square = this.buffer(new Float32Array([-0.5, -0.5, 0.5, -0.5, -0.5, 0.5, 0.5, 0.5]));

    this.shade = gl.createTexture();
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, this.shade);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, MAP, MAP);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
    gl.activeTexture(gl.TEXTURE0);
    this.dark = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.dark);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, this.shade, 0);
    gl.drawBuffers([gl.NONE]);
    gl.readBuffer(gl.NONE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    this.programs = [];
    this.extra = {};
    this.ready = this.finish(this.begin([SOLID, PETALS, FOIL, DOTS, casting(SOLID), casting(PETALS)])).then((made) => {
      made.forEach((program, i) => {
        this.programs[i] = program;
      });
    });
  }

  /** Resolves when the materials of EXTRA called `kind` can be used. */
  need(kind) {
    const [place, name] = EXTRA[kind];
    this.extra[kind] ??= this.finish(this.begin([[SOLID[0], SOLID[1].replace(HEAD, `${HEAD}#define ${name}\n`)]])).then(([program]) => {
      this.programs[place] = program;
    });
    return this.extra[kind];
  }

  begin(sources) {
    const { gl } = this;
    return sources.map(([vertex, fragment]) => {
      const id = gl.createProgram();
      for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
        const shader = gl.createShader(type);
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        gl.attachShader(id, shader);
        gl.deleteShader(shader);
      }
      gl.linkProgram(id);
      return id;
    });
  }

  async finish(started) {
    const { gl } = this;
    const made = [];
    const parallel = gl.getExtension('KHR_parallel_shader_compile');
    if (parallel) while (!this.lost && started.some((id) => !gl.getProgramParameter(id, parallel.COMPLETION_STATUS_KHR))) await later(20);
    for (const id of started) {
      if (!gl.getProgramParameter(id, gl.LINK_STATUS)) throw new Error(`New Year scene: ${gl.getProgramInfoLog(id) || gl.getAttachedShaders(id).map((one) => gl.getShaderInfoLog(one)).join('\n')}`);
      const at = {};
      for (let i = 0; i < gl.getProgramParameter(id, gl.ACTIVE_UNIFORMS); i += 1) {
        const name = gl.getActiveUniform(id, i).name.replace('[0]', '');
        at[name] = gl.getUniformLocation(id, name);
      }
      made.push({ id, at });
      if (parallel) await breath();
    }
    return made;
  }

  buffer(data, faces = false) {
    const { gl } = this;
    const id = gl.createBuffer();
    const kind = faces ? gl.ELEMENT_ARRAY_BUFFER : gl.ARRAY_BUFFER;
    gl.bindVertexArray(null);
    gl.bindBuffer(kind, id);
    gl.bufferData(kind, data, gl.STATIC_DRAW);
    return id;
  }

  /** The flat sheet petals are bent from: more squares for large flowers, fewer for small ones. */
  sheet(across, along) {
    const key = `${across}x${along}`;
    if (!this.sheets.has(key)) {
      const points = [];
      const faces = [];
      const row = across + 1;
      for (let j = 0; j <= along; j += 1) for (let i = 0; i <= across; i += 1) points.push((i / across) * 2 - 1, j / along);
      for (let j = 0; j < along; j += 1) {
        for (let i = 0; i < across; i += 1) {
          const a = j * row + i;
          faces.push(a, a + 1, a + row, a + 1, a + row + 1, a + row);
        }
      }
      this.sheets.set(key, { points: this.buffer(new Float32Array(points)), faces: this.buffer(new Uint16Array(faces), true), count: faces.length });
    }
    return this.sheets.get(key);
  }

  /** The canvas everything is drawn on is as large as the scenes being drawn now. */
  fit(stage) {
    const now = performance.now();
    stage.drawn = now;
    let [w, h] = [1, 1];
    for (const { drawn, canvas } of this.stages) {
      if (now - drawn > 800) continue;
      w = Math.max(w, canvas.width);
      h = Math.max(h, canvas.height);
    }
    if (w === this.canvas.width && h === this.canvas.height) return;
    this.canvas.width = w;
    this.canvas.height = h;
  }

  leave(stage) {
    this.stages.delete(stage);
    setTimeout(() => {
      if (this.stages.size || desk !== this) return; // another scene has come in the meantime
      desk = null;
      this.gl.getExtension('WEBGL_lose_context')?.loseContext();
    }, 2500);
  }
}

/** One scene: its own canvas on the page and the things it draws. */
export class Stage {
  /** Resolves when the scene can be drawn; `needs`: names from EXTRA. Rejects when the browser has no WebGL 2, so the page can show its still version. */
  static async open(host, { needs = [], ...options } = {}) {
    desk ??= new Desk();
    const own = desk;
    await Promise.all([own.ready, ...needs.map((kind) => own.need(kind))]);
    return new Stage(own, host, options);
  }

  /** `sharpest`: pixels of the picture for one of the page, `most`: millions of them in the whole picture */
  constructor(own, host, { sharpest = 1.5, most = Infinity } = {}) {
    this.desk = own;
    this.gl = own.gl;
    this.canvas = document.createElement('canvas');
    this.pen = this.canvas.getContext('2d');
    this.host = host;
    this.sharpest = sharpest;
    this.most = most * 1e6;
    this.quality = 1; // goes down on slow devices, see pace()
    this.slow = 0;
    this.kept = []; // what has to be thrown away in the end
    this.casts = 0;
    this.lamp = null;
    host.append(this.canvas);
    own.stages.add(this);
    this.measure();
  }

  get lost() {
    return this.desk.lost;
  }

  buffer(data, faces) {
    const id = this.desk.buffer(data, faces);
    this.kept.push(() => this.gl.deleteBuffer(id));
    return id;
  }

  /** Attributes: [buffer, stride in numbers, [[location, size, offset], …], once per piece?] */
  layout(sets, faces) {
    const { gl } = this;
    const id = gl.createVertexArray();
    this.kept.push(() => gl.deleteVertexArray(id));
    gl.bindVertexArray(id);
    for (const [buffer, stride, parts, each] of sets) {
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      for (const [location, size, offset] of parts) {
        gl.enableVertexAttribArray(location);
        gl.vertexAttribPointer(location, size, gl.FLOAT, false, stride * 4, offset * 4);
        if (each) gl.vertexAttribDivisor(location, 1);
      }
    }
    if (faces) gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, faces);
    gl.bindVertexArray(null);
    return id;
  }

  // ---------------- things to draw ----------------

  mesh({ data, faces }) {
    const vao = this.layout([[this.buffer(data), 8, [[0, 3, 0], [1, 3, 3], [2, 2, 6]]]], this.buffer(faces, true));
    return { vao, count: faces.length };
  }

  bunch(plan, across = 6, along = 6) {
    const sheet = this.desk.sheet(across, along);
    const parts = [[1, 4, 0], [2, 4, 4], [3, 4, 8], [4, 2, 12]];
    const plans = this.buffer(plan);
    const laid = (one) => ({ vao: this.layout([[one.points, 2, [[0, 2, 0]]], [plans, 14, parts, true]], one.faces), faces: one.count });
    return { ...laid(sheet), count: plan.length / 14, dark: laid(this.desk.sheet(2, 3)) }; // `dark`: simpler petals, for the shadows
  }

  loose(plan) {
    const pieces = this.buffer(plan);
    const parts = [[1, 4, 0], [2, 4, 4]];
    return {
      vao: this.layout([[this.desk.square, 2, [[0, 2, 0]]], [pieces, 8, parts, true]]),
      dots: this.layout([[pieces, 8, parts]]),
      count: plan.length / 8,
    };
  }

  picture(source, again = null) {
    const { gl } = this;
    const id = again ?? gl.createTexture(); // `again`: a picture made before, drawn anew
    if (!again) this.kept.push(() => gl.deleteTexture(id));
    gl.bindTexture(gl.TEXTURE_2D, id);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    const sharp = gl.getExtension('EXT_texture_filter_anisotropic');
    if (sharp) gl.texParameterf(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, 4);
    return id;
  }

  // ---------------- each frame ----------------

  measure() {
    this.width = Math.max(1, this.host.clientWidth);
    this.height = Math.max(1, this.host.clientHeight);
    const ratio = Math.min(window.devicePixelRatio || 1, this.sharpest, Math.sqrt(this.most / (this.width * this.height))) * this.quality;
    this.canvas.width = Math.round(this.width * ratio);
    this.canvas.height = Math.round(this.height * ratio);
  }

  /** Keeps the movement smooth: draws fewer pixels when frames keep coming late. */
  pace(milliseconds) {
    this.slow = milliseconds > 30 ? this.slow + Math.min(4, milliseconds / 30) : Math.max(0, this.slow - 1);
    if (this.slow < 40 || this.quality < 0.7) return;
    this.quality *= 0.85;
    this.slow = 0;
    this.measure();
  }

  /** Draws the shadows that fall in a box round `centre`, `half` as wide and high, `deep` from front to back. */
  cast({ centre = [0, 0, 0], half = [2.4, 2.4], deep = 6 }, draw) {
    this.casts += 1;
    if (this.desk.shadowOf === this && this.casts % 2) return; // things move slowly: every other picture is enough
    this.desk.shadowOf = this;
    const { gl } = this;
    gl.disable(gl.SCISSOR_TEST);
    const l = SUN;
    const xl = Math.hypot(l[2], l[0]);
    const x = [l[2] / xl, 0, -l[0] / xl];
    const y = [l[1] * x[2], l[2] * x[0] - l[0] * x[2], -l[1] * x[0]];
    const dot = (a) => -(a[0] * centre[0] + a[1] * centre[1] + a[2] * centre[2]);
    const [w, h, d] = [1 / half[0], 1 / half[1], -1 / deep];
    this.lamp = new Float32Array([x[0] * w, y[0] * h, l[0] * d, 0, x[1] * w, y[1] * h, l[1] * d, 0, x[2] * w, y[2] * h, l[2] * d, 0, dot(x) * w, dot(y) * h, dot(l) * d, 1]);
    this.view = this.lamp;
    this.eye = centre;
    this.now = null;
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.desk.dark);
    gl.viewport(0, 0, MAP, MAP);
    gl.depthMask(true);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.POLYGON_OFFSET_FILL);
    gl.polygonOffset(1.5, 3);
    this.casting = true;
    draw();
    this.casting = false;
    gl.disable(gl.POLYGON_OFFSET_FILL);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  /** Clears the stage and sets the camera; `shift` moves the middle of the picture (-1 … 1 across and up). */
  begin({ eye, look = [eye[0], eye[1], eye[2] - 1], fov = 30, shift = [0, 0], shadows = false }) {
    this.shaded = shadows;
    const { gl } = this;
    const f = 1 / Math.tan((fov * Math.PI) / 360);
    const aspect = this.canvas.width / this.canvas.height;
    const [near, far] = [0.12, 60];
    const lens = new Float32Array([f / aspect, 0, 0, 0, 0, f, 0, 0, -shift[0], -shift[1], (far + near) / (near - far), -1, 0, 0, (2 * far * near) / (near - far), 0]);
    const z = [eye[0] - look[0], eye[1] - look[1], eye[2] - look[2]];
    const zl = Math.hypot(...z);
    z.forEach((v, i) => {
      z[i] = v / zl;
    });
    const xl = Math.hypot(z[2], z[0]);
    const x = [z[2] / xl, 0, -z[0] / xl];
    const y = [z[1] * x[2], z[2] * x[0] - z[0] * x[2], -z[1] * x[0]];
    const dot = (a) => -(a[0] * eye[0] + a[1] * eye[1] + a[2] * eye[2]);
    this.view = multiply(lens, new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, dot(x), dot(y), dot(z), 1]));
    this.eye = eye;
    this.pixels = (f * this.canvas.height) / 2;
    this.desk.fit(this);
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.enable(gl.SCISSOR_TEST);
    gl.scissor(0, 0, this.canvas.width, this.canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.depthMask(true);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    this.now = null;
  }

  use(index) {
    const { gl } = this;
    const program = this.desk.programs[this.casting ? (index === 1 ? 5 : 4) : index];
    if (this.now !== program) {
      this.now = program;
      gl.useProgram(program.id);
      gl.uniformMatrix4fv(program.at.view, false, this.view);
      if (program.at.eye) gl.uniform3fv(program.at.eye, this.eye);
      if (program.at.tips) gl.uniform3fv(program.at.tips, TIPS);
      if (program.at.hearts) gl.uniform3fv(program.at.hearts, HEARTS);
      if (program.at.shade) {
        gl.uniform1i(program.at.shade, 1);
        gl.uniform1f(program.at.shaded, this.shaded ? 1 : 0);
        gl.uniform1f(program.at.soft, 0.0035);
        if (this.shaded) gl.uniformMatrix4fv(program.at.lamp, false, this.lamp);
      }
    }
    return program.at;
  }

  /**
   * `look`: 'glass', 'wall', 'wine' or 'shadow', or with `office` 'windows', 'wood', 'marble' or ''; `soft`: how blurred
   * shadows on it are; `grid` and `fade`: see the shader.
   */
  solid(mesh, model, { base = [1, 1, 1], metal = 0, rough = 0.3, alpha = 1, picture = null, iris = 0, look = '', soft = 0.0035, office = false, grid = [1, 1, 0, 0], fade = [0, 0, 0, 0] } = {}) {
    if (alpha <= 0.002) return;
    const { gl } = this;
    const at = this.use(office ? 7 : look && look !== 'shadow' ? 6 : 0);
    const clear = look === 'glass' || look === 'shadow' || alpha < 0.98;
    gl.uniformMatrix4fv(at.model, false, model);
    gl.uniform3fv(at.base, base);
    gl.uniform1f(at.metal, metal);
    gl.uniform1f(at.rough, rough);
    gl.uniform1f(at.alpha, alpha);
    gl.uniform1f(at.iris, iris);
    gl.uniform1f(at.soft, soft);
    gl.uniform1i(at.look, picture ? 1 : { glass: 2, wall: 3, wine: 4, shadow: 5, windows: 6, wood: 7, marble: 8 }[look] || 0);
    if (office && !this.casting) {
      gl.uniform4fv(at.grid, grid);
      gl.uniform4fv(at.fade, fade);
    }
    if (picture && !this.casting) gl.bindTexture(gl.TEXTURE_2D, picture);
    gl.depthMask(!clear);
    gl.bindVertexArray(mesh.vao);
    gl.drawElements(gl.TRIANGLES, mesh.count, gl.UNSIGNED_INT, 0);
    gl.depthMask(true);
  }

  petals(bunch, model, { time = 0, open = 1, burst = 0, reach = 1, colour = 0, alpha = 1 } = {}) {
    const { gl } = this;
    const at = this.use(1);
    gl.uniformMatrix4fv(at.model, false, model);
    gl.uniform1f(at.time, time);
    gl.uniform1f(at.open, open);
    gl.uniform1f(at.burst, burst);
    gl.uniform1f(at.reach, reach);
    gl.uniform1i(at.dye, colour);
    gl.uniform1f(at.alpha, alpha);
    const { vao, faces } = this.casting ? bunch.dark : bunch;
    gl.bindVertexArray(vao);
    gl.drawElementsInstanced(gl.TRIANGLES, faces, gl.UNSIGNED_SHORT, 0, bunch.count);
  }

  /** `whirl`: how far the pieces have been carried round inside a ball; `age` then says how far they have sunk. */
  foil(loose, { time = 0, age = 0, thrown = false, whirl = null, centre = [0, 0, 0], spread = [1, 1, 1], weight = 1, amount = 1 } = {}) {
    if (thrown && (age <= 0 || age >= 1.2)) return;
    const { gl } = this;
    const at = this.use(2);
    gl.uniform1i(at.thrown, thrown ? 1 : whirl === null ? 0 : 2);
    gl.uniform1f(at.time, time);
    gl.uniform1f(at.age, age);
    gl.uniform1f(at.weight, whirl ?? weight);
    gl.uniform1f(at.amount, amount);
    gl.uniform3fv(at.centre, centre);
    gl.uniform3fv(at.spread, spread);
    gl.bindVertexArray(loose.vao);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, loose.count);
  }

  dots(loose, { way = 0, time = 0, age = 0, size = 0.05, centre = [0, 0, 0], spread = [1, 1, 1], base = [0.86, 0.62, 0.24], alpha = 1, crisp = 0, amount = 1, count = loose.count } = {}) {
    if (alpha <= 0.002 || ((way === 1 || way === 2) && (age <= 0 || age >= 1))) return;
    const { gl } = this;
    const at = this.use(3);
    gl.uniform1i(at.way, way);
    gl.uniform1f(at.time, time);
    gl.uniform1f(at.age, age);
    gl.uniform1f(at.size, size);
    gl.uniform1f(at.pixels, this.pixels);
    gl.uniform1f(at.amount, amount);
    gl.uniform3fv(at.centre, centre);
    gl.uniform3fv(at.spread, spread);
    gl.uniform3fv(at.base, base);
    gl.uniform1f(at.alpha, alpha);
    gl.uniform1f(at.crisp, crisp);
    gl.depthMask(false);
    gl.bindVertexArray(loose.dots);
    gl.drawArrays(gl.POINTS, 0, Math.min(count, loose.count));
    gl.depthMask(true);
  }

  /** The picture is finished: puts it on the scene's own canvas. */
  show() {
    const { width, height } = this.canvas;
    this.pen.globalCompositeOperation = 'copy';
    this.pen.drawImage(this.desk.canvas, 0, this.desk.canvas.height - height, width, height, 0, 0, width, height);
  }

  close() {
    this.onLost = null;
    if (!this.lost) for (const drop of this.kept) drop();
    this.kept = [];
    this.canvas.remove();
    this.desk.leave(this);
  }
}

// ---------------- timing helpers ----------------

export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, k) => a + (b - a) * k;
/** 0 before `a`, 1 after `b`, a soft way between. */
export const ease = (v, a = 0, b = 1) => {
  const k = clamp((v - a) / (b - a));
  return k * k * (3 - 2 * k);
};
/** Arrives a little too far and settles back. */
export const settle = (k) => {
  const x = clamp(k) - 1;
  return 1 + 2.2 * x * x * x + 1.2 * x * x;
};
export { TAU };
