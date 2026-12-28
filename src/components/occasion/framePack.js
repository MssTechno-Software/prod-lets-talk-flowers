// =====================================================
// FRAME PACK — a short 3D movement as a row of transparent pictures that scrolling can wind forwards
// and back (ColourStory).
//
// All frames travel in one file: [number of frames][size of each][WebP files…], little-endian 32-bit
// numbers. Frames are decoded shortly before they are needed and only a few are kept, so a phone
// never holds the whole movement in memory.
// =====================================================

const KEEP = 12; // decoded frames held at a time
const AHEAD = 4;

/** Splits a pack into its WebP files. */
export function splitPack(buffer) {
  const view = new DataView(buffer);
  const count = view.getUint32(0, true);
  let at = 4 + count * 4;
  return Array.from({ length: count }, (_, i) => {
    const size = view.getUint32(4 + i * 4, true);
    at += size;
    return new Uint8Array(buffer, at - size, size);
  });
}

export class FramePack {
  constructor(canvas, onReady) {
    this.canvas = canvas;
    this.onReady = onReady;
    this.files = [];
    this.pictures = new Map(); // frame number → decoded picture
    this.waiting = new Set();
    this.want = 0;
    this.drawn = -1;
    this.step = 1;
    this.closed = false;
  }

  async load(url, signal) {
    const answer = await fetch(url, { signal });
    if (!answer.ok) throw new Error(`${url}: ${answer.status}`);
    this.files = splitPack(await answer.arrayBuffer());
    if (!this.closed) this.show(this.want);
  }

  /** Shows a frame, or its nearest decoded neighbour until it is ready. */
  show(frame) {
    const next = Math.max(0, Math.min(this.files.length - 1, Math.round(frame)));
    if (next !== this.want) this.step = next > this.want ? 1 : -1;
    this.want = this.files.length ? next : Math.max(0, Math.round(frame));
    if (!this.files.length) return;
    for (let i = 0; i <= AHEAD; i += 1) this.decode(this.want + i * this.step);
    this.paint();
  }

  async decode(i) {
    if (!this.files[i] || this.pictures.has(i) || this.waiting.has(i)) return;
    this.waiting.add(i);
    try {
      const picture = await createImageBitmap(new Blob([this.files[i]], { type: 'image/webp' }));
      if (this.closed) picture.close();
      else this.pictures.set(i, picture);
    } catch {
      // an unreadable frame is skipped: its neighbour stays on screen
    }
    this.waiting.delete(i);
    this.tidy();
    if (!this.closed) this.paint();
  }

  tidy() {
    if (this.pictures.size <= KEEP) return;
    const far = [...this.pictures.keys()].sort((a, b) => Math.abs(b - this.want) - Math.abs(a - this.want));
    for (const i of far.slice(0, this.pictures.size - KEEP)) {
      this.pictures.get(i).close();
      this.pictures.delete(i);
    }
  }

  paint() {
    let best = -1;
    for (const i of this.pictures.keys()) if (best < 0 || Math.abs(i - this.want) < Math.abs(best - this.want)) best = i;
    if (best < 0 || best === this.drawn) return;
    const picture = this.pictures.get(best);
    const { canvas } = this;
    if (canvas.width !== picture.width) {
      canvas.width = picture.width;
      canvas.height = picture.height;
    }
    const pen = canvas.getContext('2d');
    pen.clearRect(0, 0, canvas.width, canvas.height);
    pen.drawImage(picture, 0, 0);
    const first = this.drawn < 0;
    this.drawn = best;
    if (first) this.onReady?.();
  }

  close() {
    this.closed = true;
    for (const picture of this.pictures.values()) picture.close();
    this.pictures.clear();
    this.files = [];
  }
}
