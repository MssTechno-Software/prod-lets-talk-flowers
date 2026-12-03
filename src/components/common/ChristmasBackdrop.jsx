import { useEffect } from 'react';

// =====================================================
// OPTION A — "Realistic Pine Garland"
// Layered pine garland (dark back needles + light front needles),
// ruby / gold baubles, berries, twinkling warm bulbs, soft snowfall.
// Page-colour gradient on both ends => no visible band anywhere.
//
// USAGE (the section IS the backdrop, no inner <section> with a background):
//   <ChristmasBackdrop>
//     <div className="max-w-[1400px] mx-auto px-4 sm:px-6"> ... </div>
//   </ChristmasBackdrop>
// =====================================================

const STYLE_ID = 'xmas-bd-garland';

const CSS = `
  @keyframes xbgFall {
    0%   { top: -4%;  opacity: 0; }
    8%   { opacity: var(--o); }
    92%  { opacity: var(--o); }
    100% { top: 104%; opacity: 0; }
  }
  @keyframes xbgSway {
    from { transform: translateX(0); }
    to   { transform: translateX(var(--dx)); }
  }
  @keyframes xbgTwinkle {
    0%, 100% { opacity: 0.2; }
    50%      { opacity: 1; }
  }
  .xbg-flake {
    position: absolute;
    top: -4%;
    border-radius: 9999px;
    background: #fff;
    box-shadow: 0 0 3px rgba(110,135,165,0.6);
    animation: xbgFall linear infinite, xbgSway ease-in-out infinite alternate;
    pointer-events: none;
  }
  .xbg-glow-a { animation: xbgTwinkle 3.2s ease-in-out infinite; }
  .xbg-glow-b { animation: xbgTwinkle 3.2s ease-in-out infinite; animation-delay: -1.6s; }
  @media (prefers-reduced-motion: reduce) {
    .xbg-flake { display: none; }
    .xbg-glow-a, .xbg-glow-b { animation: none; opacity: 0.8; }
  }
`;

function useStyles() {
  useEffect(() => {
    if (typeof document === 'undefined') return;
    if (document.getElementById(STYLE_ID)) return;
    const el = document.createElement('style');
    el.id = STYLE_ID;
    el.textContent = CSS;
    document.head.appendChild(el);
  }, []);
}

// ---------- garland geometry ----------
const W = 400;
const H = 112;
const P0 = [0, 6];
const C = [200, 72];
const P2 = [400, 6];

const bez = (t) => {
  const u = 1 - t;
  return [
    u * u * P0[0] + 2 * u * t * C[0] + t * t * P2[0],
    u * u * P0[1] + 2 * u * t * C[1] + t * t * P2[1],
  ];
};
const tan = (t) => {
  const u = 1 - t;
  return [
    2 * u * (C[0] - P0[0]) + 2 * t * (P2[0] - C[0]),
    2 * u * (C[1] - P0[1]) + 2 * t * (P2[1] - C[1]),
  ];
};
const r1 = (n) => Math.round(n * 10) / 10;
const rnd = (n) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
const toUrl = (svg) => `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;

function needleLayer(steps, palette, width, lenBase, lenVar, seed) {
  let out = '';
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const [x, y] = bez(t);
    const [tx, ty] = tan(t);
    const a = Math.atan2(ty, tx);
    for (let k = 0; k < 6; k++) {
      const side = k % 2 === 0 ? -1 : 1;
      const ang = a + side * (0.35 + rnd(seed + i * 11 + k) * 1.25);
      const len = lenBase + rnd(seed + i * 5 + k * 3) * lenVar;
      const x2 = x + Math.cos(ang) * len;
      const y2 = y + Math.sin(ang) * len;
      const col = palette[(i + k) % palette.length];
      [-W, 0, W].forEach((sh) => {
        const ax = x + sh;
        const bx = x2 + sh;
        if (Math.max(ax, bx) < -4 || Math.min(ax, bx) > W + 4) return;
        out += `<line x1='${r1(ax)}' y1='${r1(y)}' x2='${r1(bx)}' y2='${r1(y2)}' stroke='${col}' stroke-width='${width}' stroke-linecap='round'/>`;
      });
    }
  }
  return out;
}

const BULBS = [0.06, 0.26, 0.4, 0.6, 0.74, 0.94];

function buildGarland() {
  const back = needleLayer(48, ['#1F3318', '#26401D', '#2B4A21'], 3.4, 20, 10, 1);
  const front = needleLayer(64, ['#3D5E2B', '#4C7036', '#5A8040', '#446634'], 2.2, 13, 13, 50);
  const rope = `<path d='M0 6 Q200 72 400 6' stroke='#4A3820' stroke-width='3' fill='none'/>`;

  const berry = (t) => {
    const [x, y] = bez(t);
    return [[-4, 6], [3, 8], [-0.5, 13]]
      .map(
        ([dx, dy]) =>
          `<circle cx='${r1(x + dx)}' cy='${r1(y + dy)}' r='3.1' fill='#A81F2A'/><circle cx='${r1(x + dx - 1)}' cy='${r1(y + dy - 1)}' r='0.9' fill='#EE8D95'/>`
      )
      .join('');
  };

  const bulb = (t) => {
    const [x, y] = bez(t);
    return `<circle cx='${r1(x)}' cy='${r1(y + 7)}' r='2.4' fill='#E9D9A8'/>`;
  };

  const hang = (t, r, grad, drop) => {
    const [x, y] = bez(t);
    const cy = y + drop + r;
    return `<line x1='${r1(x)}' y1='${r1(y)}' x2='${r1(x)}' y2='${r1(y + drop)}' stroke='#B8964E' stroke-width='1'/>
      <rect x='${r1(x - r * 0.36)}' y='${r1(y + drop - 3)}' width='${r1(r * 0.72)}' height='4.5' rx='1' fill='#D9AE4B'/>
      <circle cx='${r1(x)}' cy='${r1(cy)}' r='${r}' fill='url(#${grad})'/>
      <ellipse cx='${r1(x - r * 0.35)}' cy='${r1(cy - r * 0.4)}' rx='${r1(r * 0.22)}' ry='${r1(r * 0.32)}' fill='#fff' opacity='0.55'/>`;
  };

  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='${W}' height='${H}' viewBox='0 0 ${W} ${H}'>
    <defs>
      <radialGradient id='rg' cx='35%' cy='30%' r='75%'>
        <stop offset='0' stop-color='#E9626C'/><stop offset='0.55' stop-color='#B3202A'/><stop offset='1' stop-color='#7A1018'/>
      </radialGradient>
      <radialGradient id='gg' cx='35%' cy='30%' r='75%'>
        <stop offset='0' stop-color='#FFF0B8'/><stop offset='0.55' stop-color='#D9AE4B'/><stop offset='1' stop-color='#98701F'/>
      </radialGradient>
    </defs>
    ${back}${rope}${front}
    ${berry(0.33)}${berry(0.67)}
    ${BULBS.map(bulb).join('')}
    ${hang(0.5, 9, 'rg', 16)}
    ${hang(0.2, 6, 'gg', 12)}
    ${hang(0.8, 6, 'gg', 12)}
  </svg>`;
  return toUrl(svg);
}

function buildGlow(group) {
  let c = '';
  BULBS.forEach((t, i) => {
    if (i % 2 !== group) return;
    const [x, y] = bez(t);
    c += `<circle cx='${r1(x)}' cy='${r1(y + 7)}' r='15' fill='url(#g)'/><circle cx='${r1(x)}' cy='${r1(y + 7)}' r='2.6' fill='#FFF7DA'/>`;
  });
  return toUrl(`<svg xmlns='http://www.w3.org/2000/svg' width='${W}' height='${H}' viewBox='0 0 ${W} ${H}'>
    <defs><radialGradient id='g'>
      <stop offset='0' stop-color='#FFE3A1' stop-opacity='0.95'/>
      <stop offset='0.4' stop-color='#FFD27A' stop-opacity='0.35'/>
      <stop offset='1' stop-color='#FFD27A' stop-opacity='0'/>
    </radialGradient></defs>${c}</svg>`);
}

const GARLAND = buildGarland();
const GLOW_A = buildGlow(0);
const GLOW_B = buildGlow(1);

const FLAKES = Array.from({ length: 36 }, (_, i) => ({
  id: i,
  left: (i * 37 + 11) % 100,
  size: 2 + ((i * 7) % 5),
  dur: 12 + (i % 6) * 3,
  delay: -((i * 2.7) % 20),
  dx: (i % 2 ? 1 : -1) * (8 + (i % 5) * 8),
  o: 0.5 + (i % 4) * 0.15,
}));

const tileLayer = (image, extra = {}) => ({
  height: H,
  backgroundImage: image,
  backgroundRepeat: 'repeat-x',
  backgroundSize: `${W}px ${H}px`,
  ...extra,
});

export function ChristmasBackdrop({ children, className = '', as: Tag = 'section' }) {
  useStyles();

  return (
    <Tag
      className={`ltf xbg-section ${className}`}
      style={{
        background: `
          radial-gradient(circle at 8% 45%, rgba(196,70,70,0.06), transparent 32%),
          radial-gradient(circle at 92% 60%, rgba(201,162,77,0.10), transparent 34%),
          linear-gradient(180deg, #FAF7F0 0%, #F7F0E5 40%, #F7F0E5 75%, #FAF7F0 100%)
        `,
      }}
    >
      {/* snowfall (behind content) */}
      <div aria-hidden="true" className="xbg-snowlayer">
        {FLAKES.map((s) => (
          <span
            key={s.id}
            className="xbg-flake"
            style={{
              left: `${s.left}%`,
              width: s.size,
              height: s.size,
              filter: s.size >= 5 ? 'blur(0.7px)' : undefined,
              animationDuration: `${s.dur}s, ${4 + (s.id % 3)}s`,
              animationDelay: `${s.delay}s, 0s`,
              '--dx': `${s.dx}px`,
              '--o': s.o,
            }}
          />
        ))}
      </div>

      {/* garland + twinkling bulbs */}
      <div
        aria-hidden="true"
        className="xbg-layer"
        style={tileLayer(GARLAND, { filter: 'drop-shadow(0 4px 4px rgba(50,35,20,0.22))' })}
      />
      <div aria-hidden="true" className="xbg-glow-a xbg-layer" style={tileLayer(GLOW_A)} />
      <div aria-hidden="true" className="xbg-glow-b xbg-layer" style={tileLayer(GLOW_B)} />

      {/* thin gold line */}
      <div
        aria-hidden="true"
        className="xbg-goldline"
        style={{
          background: 'linear-gradient(90deg, transparent 0%, #D9B25A 20%, #F3D98B 50%, #D9B25A 80%, transparent 100%)',
          opacity: 0.75,
        }}
      />

      {/* content: top padding clears the garland */}
      <div className="xbg-content">{children}</div>
    </Tag>
  );
}