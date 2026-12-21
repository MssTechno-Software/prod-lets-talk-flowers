import { useEffect, useRef, useState } from 'react';

// =====================================================
// REMEMBRANCE SCENE — Sympathy page only (`remembrance` section in occasionConfig).
//
// Dusk: under a tree losing its red leaves, a man plays guitar beside an empty place kept with white
// flowers and a candle. Blossoms and notes rise from the strings while a short verse appears. One inline SVG, CSS motion only, and it runs only while the
// section is on screen. With reduced motion the finished scene is shown still.
// =====================================================

// The tree is grown once from a fixed seed, so it is the same drawing on every visit.
const TREE = (() => {
  let seed = 11;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  const levels = [];
  const tips = [];
  const f = (n) => n.toFixed(1);
  const grow = (x, y, angle, length, depth) => {
    const x2 = x + Math.cos(angle) * length;
    const y2 = y + Math.sin(angle) * length;
    const bend = (rnd() - 0.5) * length * 0.3;
    const mx = (x + x2) / 2 - Math.sin(angle) * bend;
    const my = (y + y2) / 2 + Math.cos(angle) * bend;
    (levels[depth] ??= []).push(`M${f(x)} ${f(y)}Q${f(mx)} ${f(my)} ${f(x2)} ${f(y2)}`);
    if (depth === 7) {
      tips.push([x2, y2]);
      return;
    }
    const spread = 0.34 + rnd() * 0.2;
    grow(x2, y2, angle - spread, length * (0.74 + rnd() * 0.12), depth + 1);
    grow(x2, y2, angle + spread * (0.7 + rnd() * 0.5), length * (0.7 + rnd() * 0.14), depth + 1);
  };
  grow(1160, 566, -Math.PI / 2 - 0.07, 128, 0);
  return { levels: levels.map((l) => l.join('')), tips };
})();
const WIDTHS = [24, 15, 10, 6.5, 4.2, 2.7, 1.7, 1];
const REDS = ['#a8443a', '#8f3330', '#bb5f47', '#7d2c2c'];
const LEAF = 'M0-9C5-7 8-2 6 3C4 7 2 8 0 9C-3 8-6 5-6.5 1C-7-4-4-8 0-9Z';

const CLINGING = TREE.tips.filter((_, i) => i % 4 === 0);
const FALLING = TREE.tips
  .filter((_, i) => i % 11 === 5)
  .map(([x, y], i) => ({
    x,
    y,
    style: {
      '--drop': `${Math.round(596 - y)}px`,
      '--wind': `${-40 - ((i * 53) % 170)}px`,
      '--fall': `${13 + ((i * 5) % 9)}s`,
      '--delay': `${-((i * 4.7) % 19)}s`,
      '--sway': `${3.6 + (i % 3) * 0.8}s`,
    },
  }));
const RESTING = Array.from({ length: 22 }, (_, i) => ({
  x: 850 + ((i * 97) % 540),
  y: 590 + ((i * 23) % 34),
  r: (i * 67) % 180,
}));

// Quiet glimmer: faint stars, and small golden lights rising from around the candle.
const STARS = Array.from({ length: 30 }, (_, i) => ({
  x: (i * 389 + 60) % 1430,
  y: 24 + ((i * 131) % 270),
  r: 0.9 + (i % 3) * 0.5,
  style: { '--twinkle': `${4 + (i % 5)}s`, '--delay': `${-((i * 1.7) % 8)}s` },
}));
const LIGHTS = Array.from({ length: 14 }, (_, i) => ({
  x: 870 + ((i * 83) % 300),
  y: 500 + ((i * 29) % 70),
  r: 1.6 + (i % 3) * 0.7,
  style: {
    '--rise': `${-(240 + ((i * 61) % 200))}px`,
    '--wind': `${(i % 2 ? 1 : -1) * (14 + ((i * 19) % 50))}px`,
    '--fall': `${12 + ((i * 5) % 8)}s`,
    '--delay': `${-((i * 3.1) % 18)}s`,
  },
}));

// A small five-petal blossom and a quaver, both centred on 0,0.
const BLOSSOM = Array.from({ length: 5 }, (_, i) => {
  const at = (angle, r) => {
    const a = ((i * 72 + angle - 90) * Math.PI) / 180;
    return `${(Math.cos(a) * r).toFixed(1)} ${(Math.sin(a) * r).toFixed(1)}`;
  };
  return `M0 0C${at(-42, 5)} ${at(-28, 9)} ${at(0, 8.5)}C${at(28, 9)} ${at(42, 5)} 0 0Z`;
}).join('');
const NOTE = 'M2-9C4-5 8-5 7 0C6-3 4-3 3.2-4V5C3.2 8-1 9.5-3 8C-5 6-2 3 1.5 4V-9Z';
const MUSIC = Array.from({ length: 8 }, (_, i) => ({
  style: {
    '--wind': `${-(50 + ((i * 47) % 190))}px`,
    '--rise': `${-(150 + ((i * 59) % 130))}px`,
    '--delay': `${-(i * 1.5).toFixed(1)}s`,
  },
}));
const WILDFLOWERS = Array.from({ length: 11 }, (_, i) => ({
  x: 792 + ((i * 173) % 610),
  y: 606 + ((i * 11) % 22),
  s: 0.75 + (i % 3) * 0.18,
  style: { '--sway': `${4.5 + (i % 4)}s` },
}));

export function RemembranceScene({ copy }) {
  const ref = useRef(null);
  const [active, setActive] = useState(false);
  const [seen, setSeen] = useState(false);

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') {
      setSeen(true);
      return undefined;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        setActive(entry.isIntersecting);
        if (entry.isIntersecting) setSeen(true);
      },
      { threshold: 0.2 },
    );
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);

  return (
    <section
      ref={ref}
      className={`ocx-section is-remembrance${active ? ' is-active' : ''}${seen ? ' is-seen' : ''}`}
      aria-labelledby="ocx-remembrance-title"
    >
      <svg className="ocx-scene" viewBox="0 0 1440 640" preserveAspectRatio="xMaxYMax slice" aria-hidden="true">
        <defs>
          <radialGradient id="ocx-scene-dusk">
            <stop offset="0" stopColor="#e9dfc9" stopOpacity="0.5" />
            <stop offset="0.4" stopColor="#b9bfa6" stopOpacity="0.2" />
            <stop offset="1" stopColor="#8fa287" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="ocx-scene-flame">
            <stop offset="0" stopColor="#f7d9a0" stopOpacity="0.6" />
            <stop offset="1" stopColor="#f7d9a0" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="ocx-scene-mist" x1="0" x2="1">
            <stop offset="0" stopColor="#c3d0b6" stopOpacity="0" />
            <stop offset="0.5" stopColor="#c3d0b6" stopOpacity="0.2" />
            <stop offset="1" stopColor="#c3d0b6" stopOpacity="0" />
          </linearGradient>
        </defs>

        <circle cx="1090" cy="300" r="380" fill="url(#ocx-scene-dusk)" />
        {STARS.map((s) => (
          <circle key={s.x} className="ocx-scene-star" cx={s.x} cy={s.y} r={s.r} fill="#f3e7cb" style={s.style} />
        ))}
        <path d="M0 560C260 500 520 540 760 512C1020 482 1240 520 1440 492V640H0Z" fill="#2b3a2b" opacity="0.75" />
        <ellipse className="ocx-scene-mist" cx="900" cy="520" rx="640" ry="46" fill="url(#ocx-scene-mist)" />

        <g className="ocx-scene-tree">
          {TREE.levels.map((d, i) => (
            <path key={WIDTHS[i]} d={d} fill="none" stroke="#151d15" strokeWidth={WIDTHS[i]} strokeLinecap="round" />
          ))}
          {CLINGING.map(([x, y], i) => (
            <path key={`${x}-${y}`} d={LEAF} fill={REDS[i % 4]} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${(i * 71) % 360}) scale(0.8)`} />
          ))}
        </g>

        <path d="M0 606C300 574 640 598 900 580C1120 566 1300 576 1440 568V640H0Z" fill="#1a241b" />

        {WILDFLOWERS.map((f) => (
          <g key={f.x} transform={`translate(${f.x} ${f.y}) scale(${f.s})`}>
            <g className="ocx-scene-wild" style={f.style}>
              <path d="M0 0C-2-10 2-18 0-28" fill="none" stroke="#5d7358" strokeWidth="1.6" />
              <path d={BLOSSOM} transform="translate(0 -30)" fill="#f1ede2" />
              <circle cy="-30" r="1.8" fill="#d8b46a" />
            </g>
          </g>
        ))}

        {/* bench: the near side is kept empty, with flowers and a candle */}
        <g fill="none" stroke="#111811" strokeLinecap="round">
          <path d="M872 534H1094M874 486H1092M874 504H1092" strokeWidth="8" />
          <path d="M884 482V590M1082 482V590" strokeWidth="6" />
        </g>
        <circle className="ocx-scene-glow" cx="966" cy="504" r="84" fill="url(#ocx-scene-flame)" />
        <rect x="960" y="510" width="12" height="20" rx="2" fill="#efe6d4" />
        <path className="ocx-scene-flame" d="M966 491C970 498 971 502 969 506C968 509 964 509 963 506C961 502 962 498 966 491Z" fill="#f9dfab" />
        <g transform="translate(916 526)">
          <path d="M34 6L-8-12L-10 4Z" fill="#8d9a80" />
          <path d="M36 2L12-4L14 5Z" fill="#8f3330" />
          <path d="M-8-4C-20-16-24-18-30-16M-10 0C-22-2-26 2-32 2" fill="none" stroke="#5d7358" strokeWidth="2" />
          {[[-12, -12, 1.25], [-20, -3, 1.2], [-4, -17, 1.05], [-8, -2, 1.3], [-25, -13, 0.95]].map(([x, y, s]) => (
            <g key={`${x}${y}`} transform={`translate(${x} ${y}) scale(${s})`}>
              <path d={BLOSSOM} fill="#f5f2ea" />
              <circle r="1.9" fill="#d8b46a" />
            </g>
          ))}
        </g>

        {/* the guitarist, head bowed */}
        <g transform="translate(1032 590)">
          <g fill="none" stroke="#1b231e" strokeWidth="18" strokeLinecap="round" strokeLinejoin="round">
            <path d="M-11-56L-20-46L-21-8M12-56L22-46L24-8" />
          </g>
          <path d="M-30-1C-32-9-24-13-13-11L-12-1ZM15-1L16-11C27-13 35-9 34-1Z" fill="#0f1511" />
          <g className="ocx-man-breath">
            <path d="M-27-52C-31-88-36-114-32-130C-27-143-12-146 0-147C12-146 27-143 32-130C36-114 31-88 28-52C10-46-10-46-27-52Z" fill="#33443a" />
            <path d="M28-128C42-114 52-104 54-92" fill="none" stroke="#2c3b32" strokeWidth="14" strokeLinecap="round" />
            <g className="ocx-man-head">
              <path d="M-6-140H7V-154H-6Z" fill="#b58e74" />
              <path d="M-15-167C-15-181 13-181 13-167C13-156 7-146-2-146C-10-146-15-156-15-167Z" fill="#c9a389" />
              <path d="M-17-161C-21-181-10-190 1-189C14-188 20-176 15-160C13-167 10-171 5-172C-3-168-11-168-15-170C-16-167-16-164-17-161Z" fill="#1d1a18" />
              <path d="M-10-161Q-7-159-4-161M2-161Q5-159 8-161" fill="none" stroke="#4a3328" strokeWidth="1.5" strokeLinecap="round" />
              <path d="M-5-151.5Q-2-153.5 2-151.5" fill="none" stroke="#7a5343" strokeWidth="1.3" strokeLinecap="round" />
            </g>
            <path d="M-16-143C-8-136 8-136 16-143C18-137 16-133 10-131C0-128-10-129-15-133C-18-136-18-140-16-143Z" fill="#8f3330" />
            <path d="M8-133C13-124 13-114 11-106L3-107C5-116 4-124 1-131Z" fill="#7d2c2c" />

            <g transform="translate(-8 -82) rotate(-18)">
              <path d="M-38 0C-38-15-26-22-14-20C-5-19-2-13 4-14C16-17 27-11 27 0C27 11 16 17 4 14C-2 13-5 19-14 20C-26 22-38 15-38 0Z" fill="#9a6438" stroke="#5d3a20" strokeWidth="2" />
              <circle cx="5" r="6" fill="#2a1a10" />
              <path d="M-22-6V6" stroke="#3c2515" strokeWidth="3.5" />
              <path d="M24-3H80V3H24Z" fill="#4a2f1c" />
              <path d="M79-5L95-6V6L79 5Z" fill="#3c2515" />
              <path className="ocx-man-strings" d="M-22-1.8H82M-22 0H82M-22 1.8H82" stroke="#f0e2c4" strokeWidth="0.7" />
            </g>
            <path d="M54-92L42-97" fill="none" stroke="#2c3b32" strokeWidth="12" strokeLinecap="round" />
            <circle cx="39" cy="-98" r="6" fill="#c9a389" />
            <path d="M-28-128C-40-116-46-106-46-95" fill="none" stroke="#2c3b32" strokeWidth="14" strokeLinecap="round" />
            <g className="ocx-man-strum">
              <path d="M-46-95L-18-87" fill="none" stroke="#3a4c41" strokeWidth="12" strokeLinecap="round" />
              <circle cx="-10" cy="-84" r="6" fill="#c9a389" />
            </g>
          </g>
        </g>
        {MUSIC.map((m, i) => (
          <g key={m.style['--delay']} transform="translate(1030 500)">
            <g className="ocx-scene-music" style={m.style}>
              {i % 2 ? (
                <path d={NOTE} fill="#e6cdb9" />
              ) : (
                <path d={BLOSSOM} fill="#f5f2ea" />
              )}
            </g>
          </g>
        ))}

        {LIGHTS.map((l) => (
          <g key={l.x} className="ocx-scene-light" style={l.style}>
            <circle cx={l.x} cy={l.y} r={l.r * 5} fill="url(#ocx-scene-flame)" />
            <circle cx={l.x} cy={l.y} r={l.r} fill="#fbe6b8" />
          </g>
        ))}
        {RESTING.map((leaf, i) => (
          <path key={leaf.x} d={LEAF} fill={REDS[i % 4]} opacity="0.8" transform={`translate(${leaf.x} ${leaf.y}) rotate(${leaf.r}) scale(0.9 0.55)`} />
        ))}
        {FALLING.map((leaf, i) => (
          <g key={`${leaf.x}-${leaf.y}`} transform={`translate(${leaf.x.toFixed(1)} ${leaf.y.toFixed(1)})`}>
            <g className="ocx-scene-fall" style={leaf.style}>
              <path className="ocx-scene-leaf" d={LEAF} fill={REDS[i % 4]} />
            </g>
          </g>
        ))}
      </svg>

      <div className="ocx-wrap">
        <div className="ocx-verse">
          <h2 id="ocx-remembrance-title" className="ocx-eyebrow">{copy.kicker}</h2>
          {copy.lines.map((line, i) => (
            <p key={line} className="ocx-verse-line" style={{ '--at': `${0.6 + i * 1.8}s` }}>
              {line}
            </p>
          ))}
          <p className="ocx-verse-line is-script" style={{ '--at': `${1.2 + copy.lines.length * 1.8}s` }}>
            {copy.ending}
          </p>
        </div>
      </div>
    </section>
  );
}

export default RemembranceScene;
