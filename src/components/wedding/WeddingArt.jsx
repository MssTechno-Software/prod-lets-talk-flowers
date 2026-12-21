// Drawn decorations of the wedding heroes: the marigold toran (Vivaha) and henna mandala (Mehndi).
// Colours come from the page palette (--a1, --a2, --a3 in weddings.css).

const f = (n) => Number(n.toFixed(1));
/** Scalloped ring: `n` round petals reaching radius `r`. */
const ring = (n, r, turn = 0) => {
  const at = (i, rad) => {
    const a = ((i / n) * 360 + turn) * (Math.PI / 180);
    return `${f(Math.cos(a) * rad)} ${f(Math.sin(a) * rad)}`;
  };
  let d = `M${at(0, r * 0.72)}`;
  for (let i = 0; i < n; i += 1) d += `Q${at(i + 0.12, r * 1.16)} ${at(i + 0.5, r)}Q${at(i + 0.88, r * 1.16)} ${at(i + 1, r * 0.72)}`;
  return `${d}Z`;
};
const MARIGOLD = [ring(13, 10), ring(11, 7.4, 12), ring(8, 4.6, 5)];
const BLOSSOM = ring(5, 9);

/** Shared flower shapes; render once per page, before any artwork. */
export function WeddingDefs() {
  return (
    <svg width="0" height="0" className="wed-defs" aria-hidden="true">
      <defs>
        <g id="wed-marigold">
          <path d={MARIGOLD[0]} fill="var(--p)" />
          <path d={MARIGOLD[0]} fill="#000" opacity="0.1" />
          <path d={MARIGOLD[1]} fill="var(--p)" />
          <path d={MARIGOLD[2]} fill="#000" opacity="0.12" />
          <path d={MARIGOLD[2]} fill="var(--p)" transform="scale(0.8)" />
        </g>
        <g id="wed-blossom">
          <path d={BLOSSOM} fill="var(--p)" />
          <circle r="2.2" fill="var(--a1)" />
        </g>
      </defs>
    </svg>
  );
}

// [shape, x, y, scale, colour 1-3, rotation]
function Flowers({ items }) {
  return items.map(([shape, x, y, s, c = 1, r = 0], i) => (
    <use key={i} href={`#wed-${shape}`} transform={`translate(${f(x)} ${f(y)}) rotate(${r}) scale(${f(s * 10) / 10})`} style={{ '--p': `var(--a${c})` }} />
  ));
}

const range = (n, fn) => Array.from({ length: n }, (_, i) => fn(i, n === 1 ? 0 : i / (n - 1)));
const swag = (x1, x2, y, depth, n, shape, scale) =>
  range(n, (i, t) => [shape, x1 + (x2 - x1) * t, y + depth * 4 * t * (1 - t), scale, (i % 2) + 1, i * 40]);
const strand = (x, y, n, gap, shape, scale) => range(n, (i) => [shape, x, y + i * gap, scale, (i % 3) + 1, i * 30]);

/** Marigold door garland (toran) across the top of the Vivaha hero; each strand sways slowly. */
export function Toran() {
  return (
    <svg className="wed-toran" viewBox="0 0 1440 190" preserveAspectRatio="xMidYMin slice" aria-hidden="true">
      {range(8, (i) => (
        <g key={`s${i}`}>
          <Flowers items={swag(i * 180, (i + 1) * 180, 4, 52, 17, 'marigold', 1.1)} />
        </g>
      ))}
      {range(9, (i) => (
        <g key={`d${i}`} className="wed-toran-drop" style={{ '--i': i % 4, transformOrigin: `${i * 180}px 0px` }}>
          <Flowers items={[...strand(i * 180, 14, i % 2 ? 6 : 9, 15, 'marigold', 0.95), ['blossom', i * 180, i % 2 ? 104 : 149, 1.2, 3]]} />
        </g>
      ))}
    </svg>
  );
}

// Strings of warm lights hung from the top of the landing hero: [left %, length px].
const LIGHT_STRINGS = [[17, 74], [22, 128], [27, 58], [32, 92], [37, 50], [42, 78], [47, 100], [52, 148], [57, 96]];

export function FairyLights() {
  return (
    <div className="wed-lights" aria-hidden="true">
      {LIGHT_STRINGS.map(([left, length], i) => (
        <span key={left} className="wed-light-string" style={{ left: `${left}%`, '--len': length, '--i': i }}>
          {range(Math.floor(length / 24), (n) => (
            <i key={n} style={{ top: `${((n + 1) / (Math.floor(length / 24) + 1)) * 100}%`, '--n': (n * 3 + i * 2) % 7 }} />
          ))}
          <b />
        </span>
      ))}
    </div>
  );
}

/** Gold leaf sprig under the landing heading. */
export function Flourish() {
  const half = 'M8 0C40-12 74 10 118 0M34-5C36-14 44-18 52-17C50-9 43-4 34-5ZM58 1C60 10 68 14 76 12C74 5 67 0 58 1ZM82 3C84-6 92-10 100-9C98-1 91 4 82 3Z';
  return (
    <svg className="wed-flourish" viewBox="-122 -22 244 44" aria-hidden="true">
      <path d={half} />
      <path d={half} transform="scale(-1 1)" />
      <path d="M0-7L5 0L0 7L-5 0Z" className="is-gem" />
    </svg>
  );
}

const PETAL = 'M0-40C14-58 14-82 0-100C-14-82-14-58 0-40Z';
const spin = (n, fn) => range(n, (i) => <g key={i} transform={`rotate(${(i * 360) / n})`}>{fn(i)}</g>);

/** Henna-style mandala that turns very slowly behind the Mehndi hero photograph. */
export function Mandala() {
  return (
    <svg className="wed-mandala" viewBox="-250 -250 500 500" aria-hidden="true">
      <g fill="none" stroke="currentColor" strokeWidth="1.4">
        <circle r="158" />
        <circle r="168" strokeDasharray="1 7" strokeWidth="3" strokeLinecap="round" />
        {spin(16, () => (
          <>
            <path d={PETAL} transform="translate(0 -104) scale(1.05)" />
            <path d="M0-160C8-172 8-186 0-196C-8-186-8-172 0-160Z" />
          </>
        ))}
        {spin(32, (i) => (
          <>
            <circle cy={i % 2 ? -224 : -232} r={i % 2 ? 2.5 : 5} fill="currentColor" stroke="none" />
            <path d="M-16-208Q0-230 16-208" transform={i % 2 ? '' : 'scale(1.02)'} />
          </>
        ))}
        <circle r="243" strokeDasharray="10 8" />
      </g>
    </svg>
  );
}
