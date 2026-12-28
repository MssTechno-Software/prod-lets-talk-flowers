// =====================================================
// ROSE NUMBER — a number made of roses that come flying together, one by one (YearsStory, YourYears).
//
// Each digit is one 3D render per colour (public/anniversary/<colour>-<digit>.webp). `roses.json` says
// where every rose of a digit is, so the roses can be cut out of that picture and moved on their own.
// When all of them are in place the whole picture, with its leaves, takes over.
// =====================================================

export const COLOURS = ['blush', 'red', 'silver', 'gold'];
/** The colours follow the years: blush, then red from 10, silver from 25, gold from 50. */
export const colourOf = (years) => COLOURS[years >= 50 ? 3 : years >= 25 ? 2 : years >= 10 ? 1 : 0];

const clamp = (v) => Math.min(1, Math.max(0, v));
const smooth = (k) => k * k * (3 - 2 * k);
const PICTURE = { width: 640, height: 832, digit: 1 / 1.22 }; // `digit`: its height as a share of the picture's
const REACH = 1; // how far a cut-out reaches, in measured radii: just past the petals
const GAP = 0.03; // between two digits, in digit heights

/** Where the digits of a number stand: x of each picture's middle and the whole width, in digit heights. */
export function layoutOf(text, widths, gap = GAP) {
  const steps = [...text].map((d) => widths[d] - 0.1); // the measured widths have a small margin
  const width = steps.reduce((sum, w) => sum + w, 0) + gap * (steps.length - 1);
  let at = -width / 2;
  return {
    width,
    middles: steps.map((w) => {
      at += w + gap;
      return at - gap - w / 2;
    }),
  };
}

const picture = (src) =>
  new Promise((done, fail) => {
    const img = new Image();
    img.onload = () => done(img);
    img.onerror = () => fail(new Error(src));
    img.src = src;
  });

/** All roses of one digit, each cut out with a soft edge, on one sheet. */
function cut(img, roses) {
  const { width: w, height: h } = PICTURE;
  const cells = roses.map(([x, y, r]) => ({ x: x * w, y: y * h, r: Math.ceil(r * h * REACH) }));
  const size = Math.max(...cells.map((c) => c.r)) * 2;
  const columns = Math.ceil(Math.sqrt(cells.length));
  const sheet = document.createElement('canvas');
  sheet.width = columns * size;
  sheet.height = Math.ceil(cells.length / columns) * size;
  const pen = sheet.getContext('2d');
  const one = document.createElement('canvas');
  one.width = size;
  one.height = size;
  const knife = one.getContext('2d');
  cells.forEach((c, i) => {
    const m = size / 2;
    knife.globalCompositeOperation = 'source-over';
    knife.clearRect(0, 0, size, size);
    knife.drawImage(img, m - c.x, m - c.y);
    knife.globalCompositeOperation = 'destination-in';
    const edge = knife.createRadialGradient(m, m, c.r * 0.82, m, m, c.r * 0.97);
    edge.addColorStop(0, '#000');
    edge.addColorStop(1, 'transparent');
    knife.fillStyle = edge;
    knife.fillRect(0, 0, size, size);
    pen.drawImage(one, (i % columns) * size, Math.floor(i / columns) * size);
  });
  return { sheet, size, columns, cells };
}

/** Loads digits when they are asked for and keeps them. */
export class RoseNumbers {
  constructor(art) {
    this.art = art;
    this.kept = new Map();
  }

  places() {
    this.map ??= fetch(`${this.art}roses.json`).then((answer) => {
      if (!answer.ok) throw new Error(`roses.json: ${answer.status}`);
      return answer.json();
    });
    return this.map;
  }

  digit(colour, d) {
    const key = `${colour}-${d}`;
    if (!this.kept.has(key)) {
      const made = Promise.all([picture(`${this.art}${key}.webp`), this.places()]).then(([img, map]) => ({ img, ...cut(img, map[d].roses) }));
      made.catch(() => this.kept.delete(key)); // may be asked for again
      this.kept.set(key, made);
    }
    return this.kept.get(key);
  }

  /** The number, ready to be drawn. */
  async number(value, colour = colourOf(value), gap = GAP) {
    const text = String(value);
    const [map, digits] = await Promise.all([this.places(), Promise.all([...text].map((d) => this.digit(colour, d)))]);
    const widths = Object.fromEntries(Object.entries(map).map(([d, one]) => [d, one.w]));
    return { value, digits, ...layoutOf(text, widths, gap) };
  }
}

const GOLDEN = 2.39996;

/**
 * Draws a number whose digits are `h` pixels high, its middle at x and its foot at y.
 * `come` 0 … 1: the roses fly in and find their places · `go` 0 … 1: they let go and fall.
 */
export function drawNumber(pen, number, { x, y, h, come, go = 0 }) {
  if (!number || come <= 0 || go >= 1) return;
  const px = (h / PICTURE.digit) / PICTURE.height; // screen pixels for one pixel of the picture
  const whole = smooth(clamp((come - 0.86) / 0.14)) * (1 - smooth(clamp(go / 0.16)));
  number.digits.forEach((digit, n) => {
    const left = x + number.middles[n] * h - (PICTURE.width / 2) * px;
    const top = y - h / 2 - (PICTURE.height / 2) * px;
    if (whole < 1) {
      digit.cells.forEach((c, i) => {
        const turn = i * GOLDEN + n * 1.7;
        const late = ((i * 0.618 + n * 0.31) % 1) * 0.45;
        const k = smooth(clamp((come - late) / 0.52));
        const f = clamp((go - late * 0.7) / 0.62);
        if (k <= 0 || f >= 1) return;
        const away = (1 - k) ** 1.5;
        const near = i % 3 === 0; // every third one comes from beside the viewer, the others from far behind
        const angle = turn + away * 2.6;
        const grow = near ? 1 + away * 1.9 : 1 - away * 0.86;
        const cx = left + c.x * px + Math.cos(angle) * away * h * (near ? 1.25 : 0.85) + Math.sin(turn + f * 5) * f * h * 0.09;
        const cy = top + c.y * px + Math.sin(angle) * away * h * (near ? 0.8 : 0.5) + f * f * h * 0.95;
        const s = digit.size * px * grow * (1 - f * 0.35);
        pen.globalAlpha = clamp(k * 5) * clamp((1 - f) * 2.4);
        pen.save();
        pen.translate(cx, cy);
        pen.rotate(away * (i % 2 ? 2.4 : -2.4) + f * (i % 2 ? 1.8 : -1.8));
        pen.drawImage(digit.sheet, (i % digit.columns) * digit.size, Math.floor(i / digit.columns) * digit.size, digit.size, digit.size, -s / 2, -s / 2, s, s);
        pen.restore();
      });
    }
    if (whole > 0) {
      pen.globalAlpha = whole;
      pen.drawImage(digit.img, left, top, PICTURE.width * px, PICTURE.height * px);
    }
    pen.globalAlpha = 1;
  });
}
