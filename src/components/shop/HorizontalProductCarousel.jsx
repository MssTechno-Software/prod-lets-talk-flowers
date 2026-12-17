import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ChevronLeft,
  ChevronRight,
  Sparkles,
  Snowflake,
  TreePine,
  Star,
} from 'lucide-react';
import { ProductCard } from './ProductCard.jsx';
import { ProductCardSkeleton } from '../common/SkeletonLoader.jsx';
import { Fireworks } from '../home/newyear/Fireworks.jsx';

const BULB_COLORS = ['#E5484D', '#F5C451', '#3FA66B', '#FFE9B0'];
const BULB_COUNT = 25; // 5 swags x 5 bulbs

/* ------------------------------------------------------------------ */
/* Heading: nicer fonts + Santa hat on the first letter                 */
/*  Fonts: Playfair Display (serif) + Great Vibes (script)              */
/* ------------------------------------------------------------------ */
const HEADING_CSS = `
  @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@600;700&family=Great+Vibes&display=swap');

  .xh-title {
    font-size: clamp(26px, 5.2vw, 58px);
    line-height: 1.1;
    text-align: center;
    white-space: nowrap; /* always a single line */
    margin: 0;
    padding-top: 0.42em; /* room for the hat */
  }
  .xh-first {
    font-family: 'Playfair Display', Georgia, serif;
    font-weight: 700;
    letter-spacing: -0.02em;
    color: #2F4A24;
    text-shadow: 0 2px 0 rgba(255,255,255,0.7), 0 6px 14px rgba(47,74,36,0.14);
  }
  .xh-cap { position: relative; display: inline-block; }
  .xh-hat {
    position: absolute;
    left: -0.14em;
    top: -0.5em;
    width: 0.9em;
    height: auto;
    transform: rotate(-16deg);
    transform-origin: 60% 90%;
    filter: drop-shadow(0 3px 3px rgba(60,20,20,0.25));
    pointer-events: none;
    animation: xhSway 4.5s ease-in-out infinite alternate;
  }
  .xh-second {
    font-family: 'Great Vibes', 'Playfair Display', cursive;
    font-weight: 400;
    font-size: 1.18em;
    margin-left: 0.1em;
    vertical-align: baseline;
    background: linear-gradient(100deg, #A91F29 0%, #C9433D 40%, #C9A24D 100%);
    -webkit-background-clip: text;
    background-clip: text;
    color: transparent;
    -webkit-text-fill-color: transparent;
    padding: 0 0.08em;
  }
  @keyframes xhSway {
    from { transform: rotate(-18deg); }
    to   { transform: rotate(-13deg); }
  }
  @media (prefers-reduced-motion: reduce) { .xh-hat { animation: none; } }
`;

function SantaHat({ className = '' }) {
  return (
    <svg className={className} viewBox="0 0 110 80" aria-hidden="true">
      <defs>
        <linearGradient id="xhRed" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#E0434D" />
          <stop offset="0.6" stopColor="#B3202A" />
          <stop offset="1" stopColor="#7E1219" />
        </linearGradient>
        <linearGradient id="xhFur" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFFFFF" />
          <stop offset="1" stopColor="#E9E1D2" />
        </linearGradient>
      </defs>
      <path d="M12 58 C8 32 30 10 58 12 C78 13 94 26 100 46 C102 54 100 60 96 62 L16 62 Z" fill="url(#xhRed)" />
      <path d="M26 50 C28 32 42 20 60 19" stroke="rgba(255,255,255,0.28)" strokeWidth="3" strokeLinecap="round" fill="none" />
      <path d="M70 24 C84 30 92 42 94 56" stroke="rgba(0,0,0,0.16)" strokeWidth="2.4" strokeLinecap="round" fill="none" />
      <rect x="4" y="52" width="100" height="20" rx="10" fill="url(#xhFur)" stroke="#E2D9C8" strokeWidth="0.8" />
      {[14, 28, 42, 56, 70, 84, 96].map((x, i) => (
        <circle key={x} cx={x} cy={62 + (i % 2 ? 2 : -1)} r="6" fill="#FFFFFF" stroke="#E9E1D2" strokeWidth="0.6" />
      ))}
      <circle cx="101" cy="46" r="10" fill="url(#xhFur)" stroke="#E2D9C8" strokeWidth="0.8" />
      {[[97, 42], [105, 43], [100, 51], [106, 50], [96, 49]].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="3.4" fill="#FFFFFF" />
      ))}
    </svg>
  );
}

function ChristmasHeading({ first = 'Christmas', second = 'Best Sellers' }) {
  return (
    <>
      <style>{HEADING_CSS}</style>
      <h2 className="xh-title">
        <span className="xh-first">
          <span className="xh-cap">
            <SantaHat className="xh-hat" />
            {first.charAt(0)}
          </span>
          {first.slice(1)}
        </span>{' '}
        <span className="xh-second">{second}</span>
      </h2>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* New Year heading: Playfair + Great Vibes in champagne gold           */
/* (uses the fonts loaded by HEADING_CSS)                               */
/* ------------------------------------------------------------------ */
function NewYearHeading({ first = 'New Year', second = 'Best Sellers' }) {
  return (
    <>
      <style>{HEADING_CSS}</style>
      <h2 className="xh-title nyh-title">
        <span className="xh-first nyh-first">{first}</span>{' '}
        <span className="xh-second nyh-second">{second}</span>
      </h2>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Garland wire shape: 5 drooping swags                                */
/* ------------------------------------------------------------------ */
const swagY = (x) => 5 + 13 * Math.sin(Math.PI * ((x % 20) / 20));

const WIRE_PATH = (() => {
  let d = `M0,${swagY(0)}`;
  for (let x = 0.5; x <= 100; x += 0.5) {
    const y = x % 20 === 0 ? 5 : swagY(x);
    d += ` L${x},${y}`;
  }
  return d;
})();

/* ------------------------------------------------------------------ */
/* Snow (canvas): smooth, visible on cream                              */
/* ------------------------------------------------------------------ */
function SnowCanvas({ paused }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || paused) return undefined;

    const ctx = canvas.getContext('2d');
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    let w = 0;
    let h = 0;
    let flakes = [];
    let raf = 0;
    let last = 0;
    let visible = true;

    const make = (randomY) => {
      const big = Math.random();
      const r = 1.4 + Math.pow(big, 2) * 4.2;
      return {
        x: Math.random() * w,
        y: randomY ? Math.random() * h : -12 - Math.random() * 60,
        r,
        vy: 22 + r * 9 + Math.random() * 18,
        vx: (Math.random() - 0.5) * 10,
        sway: 8 + Math.random() * 16,
        freq: 0.6 + Math.random() * 1.1,
        phase: Math.random() * Math.PI * 2,
        rot: Math.random() * Math.PI,
        spin: (Math.random() - 0.5) * 1.2,
        crystal: r > 3.4,
        alpha: 0.75 + Math.random() * 0.25,
      };
    };

    const resize = () => {
      const rect = canvas.parentElement.getBoundingClientRect();
      w = rect.width;
      h = rect.height;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const target = Math.min(110, Math.max(36, Math.round((w * h) / 9500)));
      while (flakes.length < target) flakes.push(make(true));
      if (flakes.length > target) flakes.length = target;
    };

    const drawDot = (f) => {
      const g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r);
      g.addColorStop(0, `rgba(255,255,255,${f.alpha})`);
      g.addColorStop(0.65, `rgba(255,255,255,${f.alpha * 0.92})`);
      g.addColorStop(1, 'rgba(184,205,220,0.55)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(150,178,196,0.35)';
      ctx.lineWidth = 0.7;
      ctx.stroke();
    };

    const drawCrystal = (f) => {
      const len = f.r * 1.9;
      ctx.save();
      ctx.translate(f.x, f.y);
      ctx.rotate(f.rot);
      ctx.strokeStyle = `rgba(140,172,194,${f.alpha})`;
      ctx.lineWidth = 1.1;
      ctx.lineCap = 'round';
      for (let i = 0; i < 3; i += 1) {
        ctx.rotate(Math.PI / 3);
        ctx.beginPath();
        ctx.moveTo(-len, 0);
        ctx.lineTo(len, 0);
        // little branches
        [-1, 1].forEach((s) => {
          ctx.moveTo(s * len * 0.55, 0);
          ctx.lineTo(s * len * 0.78, -len * 0.22);
          ctx.moveTo(s * len * 0.55, 0);
          ctx.lineTo(s * len * 0.78, len * 0.22);
        });
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(255,255,255,0.95)';
      ctx.beginPath();
      ctx.arc(0, 0, f.r * 0.32, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    const loop = (ts) => {
      raf = requestAnimationFrame(loop);
      if (!visible) {
        last = ts;
        return;
      }
      const dt = Math.min(0.05, (ts - last) / 1000 || 0.016);
      last = ts;

      ctx.clearRect(0, 0, w, h);

      for (let i = 0; i < flakes.length; i += 1) {
        const f = flakes[i];
        f.phase += dt * f.freq;
        f.y += f.vy * dt;
        f.x += (Math.sin(f.phase) * f.sway + f.vx) * dt;
        f.rot += f.spin * dt;

        if (f.y > h + 14) {
          flakes[i] = make(false);
          continue;
        }
        if (f.x < -10) f.x = w + 10;
        if (f.x > w + 10) f.x = -10;

        if (f.crystal) drawCrystal(f);
        else drawDot(f);
      }
    };

    resize();
    raf = requestAnimationFrame(loop);

    const ro = new ResizeObserver(resize);
    ro.observe(canvas.parentElement);

    const io = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
      },
      { threshold: 0 }
    );
    io.observe(canvas);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
    };
  }, [paused]);

  return <canvas ref={canvasRef} className="hpc-snowcanvas" aria-hidden="true" />;
}

/* ------------------------------------------------------------------ */
/* Poinsettia flower                                                    */
/* ------------------------------------------------------------------ */
function Poinsettia({ className = '' }) {
  const outer = [0, 45, 90, 135, 180, 225, 270, 315];
  const inner = [22.5, 67.5, 112.5, 157.5, 202.5, 247.5, 292.5, 337.5];
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="xm-pet-a" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#D8444A" />
          <stop offset="1" stopColor="#8E1F27" />
        </linearGradient>
        <linearGradient id="xm-pet-b" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#F0636A" />
          <stop offset="1" stopColor="#B52B33" />
        </linearGradient>
        <radialGradient id="xm-pet-c" cx="0.4" cy="0.35" r="0.8">
          <stop offset="0" stopColor="#FFE9A8" />
          <stop offset="1" stopColor="#C9A24B" />
        </radialGradient>
      </defs>
      {[0, 90, 180, 270].map((a) => (
        <ellipse
          key={`l${a}`}
          cx="50"
          cy="22"
          rx="6"
          ry="16"
          fill="#3C7A55"
          transform={`rotate(${a + 45} 50 50)`}
        />
      ))}
      {outer.map((a) => (
        <ellipse key={`o${a}`} cx="50" cy="27" rx="9" ry="22" fill="url(#xm-pet-a)" transform={`rotate(${a} 50 50)`} />
      ))}
      {inner.map((a) => (
        <ellipse key={`i${a}`} cx="50" cy="32" rx="7.5" ry="17" fill="url(#xm-pet-b)" transform={`rotate(${a} 50 50)`} />
      ))}
      <circle cx="50" cy="50" r="7" fill="url(#xm-pet-c)" />
      {[[46, 48], [54, 47], [50, 54], [47, 53], [53, 52]].map(([cx, cy], i) => (
        <circle key={i} cx={cx} cy={cy} r="1.5" fill="#8A6A20" />
      ))}
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* Santa sleigh (detailed illustration)                                 */
/* ------------------------------------------------------------------ */
function Reindeer({ x, y, s = 1, dark = false, lead = false, delay = 0 }) {
  const fur = dark ? 'url(#xm-fur-d)' : 'url(#xm-fur)';
  const legFar = dark ? '#4B2E1A' : '#5E3B22';
  const legNear = dark ? '#6A4228' : '#8A5733';

  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {/* far legs */}
      <g className="xmas-leg xmas-leg-b" style={{ animationDelay: `${delay}s` }}>
        <path d="M30 48 L22 64 L28 78" stroke={legFar} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      </g>
      <g className="xmas-leg xmas-leg-a" style={{ animationDelay: `${delay}s` }}>
        <path d="M66 48 L78 62 L76 76" stroke={legFar} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      </g>

      {/* tail */}
      <ellipse cx="14" cy="36" rx="5" ry="3.5" fill="#F7EBD0" />

      {/* body */}
      <ellipse cx="46" cy="40" rx="32" ry="14.5" fill={fur} />
      <ellipse cx="46" cy="47" rx="23" ry="6.5" fill="#F1E1C6" opacity="0.9" />

      {/* neck + head */}
      <path d="M62 30 Q76 28 82 12 L90 18 Q86 40 70 50 Z" fill={fur} />
      <path d="M80 14 Q92 4 106 13 Q110 19 103 23 Q92 26 84 24 Z" fill={fur} />
      <ellipse cx="86" cy="8" rx="2.6" ry="5.5" fill={dark ? '#6A4228' : '#8A5733'} transform="rotate(-25 86 8)" />
      <ellipse cx="102" cy="19" rx="5.5" ry="3.6" fill="#4A2F1E" />
      <circle cx="95" cy="13" r="1.5" fill="#1F1209" />

      {/* antlers */}
      <path
        d="M90 8 Q86 -6 95 -16 M91 -4 L82 -10 M93 -10 L101 -13 M95 -16 L93 -24"
        stroke="#6B4A31"
        strokeWidth="2.4"
        strokeLinecap="round"
        fill="none"
      />

      {/* nose */}
      {lead && <circle className="xmas-nose-glow" cx="106" cy="18" r="9" fill="url(#xm-nose)" />}
      <circle cx="106.5" cy="18.5" r="2.8" fill={lead ? '#FF4D55' : '#4A2F1E'} />

      {/* harness + bell */}
      <path d="M62 30 Q71 40 66 52" stroke="#9C3035" strokeWidth="2.2" fill="none" />
      <path d="M58 32 Q60 46 54 52" stroke="#C9A24B" strokeWidth="1.6" fill="none" />
      <circle cx="72" cy="40" r="2.8" fill="#E8C15A" />

      {/* near legs */}
      <g className="xmas-leg xmas-leg-b" style={{ animationDelay: `${delay}s` }}>
        <path d="M28 48 L18 66 L22 80" stroke={legNear} strokeWidth="5.4" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      </g>
      <g className="xmas-leg xmas-leg-a" style={{ animationDelay: `${delay}s` }}>
        <path d="M62 48 L74 66 L70 80" stroke={legNear} strokeWidth="5.4" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      </g>
    </g>
  );
}

function SantaSleigh() {
  return (
    <svg viewBox="0 0 450 160" className="hpc-santa-img" aria-hidden="true">
      <defs>
        <linearGradient id="xm-fur" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#B98258" />
          <stop offset="1" stopColor="#7C4F2F" />
        </linearGradient>
        <linearGradient id="xm-fur-d" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#8E5E3C" />
          <stop offset="1" stopColor="#5C3920" />
        </linearGradient>
        <linearGradient id="xm-coat" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#E0453E" />
          <stop offset="1" stopColor="#9A1E22" />
        </linearGradient>
        <linearGradient id="xm-sleigh" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#B22A30" />
          <stop offset="1" stopColor="#6A1318" />
        </linearGradient>
        <linearGradient id="xm-gold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#F7DC8A" />
          <stop offset="1" stopColor="#B98A2E" />
        </linearGradient>
        <linearGradient id="xm-skin" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#F8D3B3" />
          <stop offset="1" stopColor="#E3A985" />
        </linearGradient>
        <radialGradient id="xm-beard" cx="0.5" cy="0.3" r="0.8">
          <stop offset="0" stopColor="#FFFFFF" />
          <stop offset="1" stopColor="#DDE5EC" />
        </radialGradient>
        <radialGradient id="xm-nose" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#FF4D55" stopOpacity="0.95" />
          <stop offset="1" stopColor="#FF4D55" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="xm-dust" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#FFF1B8" />
          <stop offset="1" stopColor="#FFF1B8" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* magic dust trail */}
      {[[-6, 70, 6], [-26, 84, 4.5], [-44, 62, 5], [-62, 88, 3.5], [-80, 72, 4]].map(([cx, cy, r], i) => (
        <circle
          key={i}
          className="xmas-dust"
          cx={cx + 20}
          cy={cy}
          r={r * 2}
          fill="url(#xm-dust)"
          style={{ animationDelay: `${i * 0.35}s` }}
        />
      ))}

      {/* reins */}
      <path d="M182 62 Q222 54 256 70" stroke="#9C3035" strokeWidth="1.6" fill="none" />
      <path d="M256 70 Q300 60 352 62" stroke="#C9A24B" strokeWidth="1.4" fill="none" />

      {/* reindeer */}
      <Reindeer x={196} y={40} s={0.9} dark delay={0.15} />
      <Reindeer x={300} y={34} s={0.95} lead />

      {/* sleigh */}
      <g transform="translate(0 28)">
        {/* runner */}
        <path d="M-2 112 Q-14 120 4 122 L152 122 Q182 122 176 94" stroke="url(#xm-gold)" strokeWidth="5" fill="none" strokeLinecap="round" />
        <path d="M34 122 L34 100 M112 122 L112 100" stroke="url(#xm-gold)" strokeWidth="3" strokeLinecap="round" />

        {/* sack + gifts */}
        <path d="M112 68 Q100 26 134 20 Q166 28 156 68 Z" fill="#8B5E3C" />
        <path d="M116 34 Q134 40 154 34" stroke="#5F3F27" strokeWidth="2.2" fill="none" />
        <circle cx="134" cy="19" r="3.6" fill="#F7EBD0" />
        <g>
          <rect x="62" y="48" width="26" height="22" rx="2" fill="#2F6B4F" />
          <rect x="73" y="48" width="4" height="22" fill="#E8C15A" />
          <rect x="62" y="57" width="26" height="4" fill="#E8C15A" />
        </g>
        <g>
          <rect x="88" y="54" width="20" height="16" rx="2" fill="#F3E3B8" />
          <rect x="96" y="54" width="4" height="16" fill="#C0392B" />
        </g>

        {/* sleigh body */}
        <path d="M4 68 L176 60 Q178 98 150 102 L36 102 Q6 100 4 68 Z" fill="url(#xm-sleigh)" />
        <path d="M8 78 L174 70" stroke="url(#xm-gold)" strokeWidth="3.2" strokeLinecap="round" />
        <path d="M176 60 Q196 54 190 40" stroke="url(#xm-gold)" strokeWidth="4.5" fill="none" strokeLinecap="round" />
        <path d="M12 90 Q80 96 150 90" stroke="rgba(255,255,255,0.18)" strokeWidth="2" fill="none" />

        {/* Santa */}
        <g>
          <path d="M26 74 Q22 40 54 34 Q86 38 84 74 Z" fill="url(#xm-coat)" />
          <rect x="28" y="62" width="54" height="7" fill="#1F1710" />
          <rect x="48" y="61" width="12" height="9" rx="1.5" fill="url(#xm-gold)" />
          <path d="M26 74 Q22 40 54 34" stroke="#FFFFFF" strokeWidth="5" fill="none" strokeLinecap="round" opacity="0.9" />

          {/* waving arm */}
          <g className="xmas-wave">
            <path d="M78 52 Q98 40 106 22" stroke="url(#xm-coat)" strokeWidth="11" strokeLinecap="round" fill="none" />
            <circle cx="107" cy="18" r="6.5" fill="#FFFFFF" />
            <circle cx="107" cy="18" r="6.5" fill="none" stroke="#DDE5EC" strokeWidth="1" />
          </g>

          {/* head */}
          <circle cx="54" cy="26" r="13" fill="url(#xm-skin)" />
          <ellipse cx="47" cy="29" rx="3.2" ry="2.2" fill="#F08F86" opacity="0.7" />
          <ellipse cx="61" cy="29" rx="3.2" ry="2.2" fill="#F08F86" opacity="0.7" />
          <circle cx="50" cy="23" r="1.3" fill="#2B1B10" />
          <circle cx="58" cy="23" r="1.3" fill="#2B1B10" />
          <path d="M47 20 Q50 18 53 19.5 M55 19.5 Q58 18 61 20" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" fill="none" />
          <circle cx="54" cy="27" r="2.4" fill="#E58C84" />

          {/* beard + moustache */}
          <path d="M40 28 Q54 66 68 28 Q54 40 40 28 Z" fill="url(#xm-beard)" />
          <path d="M46 31 Q54 25 62 31 Q58 37 54 33 Q50 37 46 31 Z" fill="#FFFFFF" />

          {/* hat */}
          <path d="M40 20 Q50 -8 80 6 Q66 6 68 20 Z" fill="url(#xm-coat)" />
          <rect x="38" y="16" width="32" height="9" rx="4.5" fill="#FFFFFF" />
          <circle cx="81" cy="6" r="5.5" fill="#FFFFFF" />
        </g>
      </g>
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* Main component                                                       */
/* ------------------------------------------------------------------ */
export function HorizontalProductCarousel({
  title,
  subtitle,
  badgeText,
  viewAllLabel = 'View All',
  viewAllTo,
  products = [],
  isLoading = false,
  bgClass = 'hpc-bg-white',
  theme = 'default',
  santaSrc, // optional: transparent PNG/WebP of a realistic Santa sleigh
  respectReducedMotion = false, // set true to follow the OS "reduce motion" setting
  emptyContent = null, // shown instead of the track when there are no products (section stays visible)
}) {
  const scrollRef = useRef(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [totalSlides, setTotalSlides] = useState(1);
  const [calm, setCalm] = useState(false);

  const isChristmas = theme === 'christmas';
  // New Year reuses the festive track, slide and card layout of the Christmas carousel
  // (same card dimensions, spacing and behaviour) with its own decoration and heading.
  const isNewYear = theme === 'newyear';
  const isFestive = isChristmas || isNewYear;

  useEffect(() => {
    if (!respectReducedMotion || typeof window === 'undefined') return undefined;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setCalm(mq.matches);
    const onChange = (e) => setCalm(e.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, [respectReducedMotion]);

  const bulbs = useMemo(
    () =>
      Array.from({ length: BULB_COUNT }).map((_, i) => {
        const swag = Math.floor(i / 5);
        const j = i % 5;
        const x = swag * 20 + (j + 0.5) * 4;
        return {
          id: i,
          x,
          y: swagY(x),
          color: BULB_COLORS[i % BULB_COLORS.length],
          blinkDelay: (i % 4) * 0.55,
          swayDelay: (i % 6) * 0.4,
        };
      }),
    []
  );

  useEffect(() => {
    const element = scrollRef.current;
    if (!element) return undefined;

    let raf = 0;

    const updateProgress = () => {
      const maxScroll = element.scrollWidth - element.clientWidth;

      if (maxScroll <= 2) {
        setActiveIndex(0);
        setTotalSlides(1);
        return;
      }

      const card = element.querySelector('.product-slide');
      const cardWidth = card?.getBoundingClientRect().width || 250;
      const gap = parseFloat(getComputedStyle(element).columnGap) || 16;

      const slides = Math.max(1, Math.ceil(maxScroll / (cardWidth + gap)) + 1);
      const progress = element.scrollLeft / maxScroll;

      setTotalSlides(slides);
      setActiveIndex(Math.min(slides - 1, Math.round(progress * (slides - 1))));
    };

    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(updateProgress);
    };

    updateProgress();

    element.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);

    return () => {
      cancelAnimationFrame(raf);
      element.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [products.length]);

  const isEmpty = !isLoading && !products.length;
  if (isEmpty && !emptyContent) return null;

  const scrollTrack = (direction) => {
    const element = scrollRef.current;
    if (!element) return;

    const card = element.querySelector('.product-slide');
    const cardWidth = card?.getBoundingClientRect().width || 250;
    const gap = parseFloat(getComputedStyle(element).columnGap) || 16;
    const perPage = Math.max(1, Math.floor(element.clientWidth / (cardWidth + gap)));

    element.scrollBy({
      left: direction * perPage * (cardWidth + gap),
      behavior: 'smooth',
    });
  };

  const goToSlide = (index) => {
    const element = scrollRef.current;
    if (!element) return;

    const maxScroll = element.scrollWidth - element.clientWidth;

    element.scrollTo({
      left: (index / Math.max(1, totalSlides - 1)) * maxScroll,
      behavior: 'smooth',
    });
  };


  return (
    <section
      className={`ltf hpc-section ${
        isChristmas
          ? `is-xmas xmas-bg ${calm ? 'xmas-calm' : ''}`
          : isNewYear
            ? `is-xmas is-ny ${calm ? 'xmas-calm' : ''}`
            : `is-default ${bgClass}`
      }`}
    >
      <style>{`
        .xmas-bg {
          background:
            radial-gradient(900px 420px at 8% -10%, rgba(217,180,90,0.22), transparent 60%),
            radial-gradient(800px 460px at 100% 110%, rgba(184,56,62,0.12), transparent 60%),
            radial-gradient(700px 400px at 50% 50%, rgba(94,140,106,0.08), transparent 70%),
            linear-gradient(180deg, #FDF9EF 0%, #F8F0DE 55%, #FBF5E8 100%);
        }

        /* ---------------- keyframes ---------------- */
        @keyframes xmas-bulb-sway {
          0%, 100% { transform: translateX(-50%) rotate(-4deg); }
          50%      { transform: translateX(-50%) rotate(4deg); }
        }
        @keyframes xmas-glass-blink {
          0%, 36%   { opacity: 1; }
          48%, 86%  { opacity: 0.32; }
          100%      { opacity: 1; }
        }
        @keyframes xmas-glow-blink {
          0%, 36%   { opacity: 0.95; transform: translateX(-50%) scale(1); }
          48%, 86%  { opacity: 0;    transform: translateX(-50%) scale(0.55); }
          100%      { opacity: 0.95; transform: translateX(-50%) scale(1); }
        }
        @keyframes xmas-shimmer {
          0%   { background-position: 0% 50%; }
          100% { background-position: 200% 50%; }
        }
        @keyframes xmas-float {
          0%, 100% { transform: translate3d(0, 0, 0) rotate(0deg); }
          50%      { transform: translate3d(0, -12px, 0) rotate(4deg); }
        }
        @keyframes xmas-flower {
          0%, 100% { transform: translate3d(0, 0, 0) rotate(-6deg); }
          50%      { transform: translate3d(0, -10px, 0) rotate(6deg); }
        }
        @keyframes xmas-rise {
          0%   { opacity: 0; transform: translate3d(0, 26px, 0); }
          100% { opacity: 1; transform: translate3d(0, 0, 0); }
        }
        @keyframes xmas-pulse-ring {
          0%   { box-shadow: 0 0 0 0 rgba(156,48,53,0.25); }
          100% { box-shadow: 0 0 0 14px rgba(156,48,53,0); }
        }
        @keyframes xmas-spin-slow { to { transform: rotate(360deg); } }
        @keyframes xmas-sweep {
          0%   { transform: translate3d(-130%, 0, 0) skewX(-18deg); }
          100% { transform: translate3d(260%, 0, 0) skewX(-18deg); }
        }
        @keyframes xmas-line-grow {
          0%   { transform: scaleX(0); }
          100% { transform: scaleX(1); }
        }
        @keyframes xmas-santa-fly {
          0%   { transform: translate3d(-520px, 0, 0); }
          62%  { transform: translate3d(112vw, 0, 0); }
          100% { transform: translate3d(112vw, 0, 0); }
        }
        @keyframes xmas-santa-bob {
          0%, 100% { transform: translate3d(0, 0, 0) rotate(-1.5deg); }
          50%      { transform: translate3d(0, -14px, 0) rotate(1.5deg); }
        }
        @keyframes xmas-gallop {
          from { transform: rotate(-24deg); }
          to   { transform: rotate(24deg); }
        }
        @keyframes xmas-wave {
          0%, 100% { transform: rotate(-6deg); }
          50%      { transform: rotate(10deg); }
        }
        @keyframes xmas-dust {
          0%, 100% { opacity: 0.15; transform: scale(0.6); }
          50%      { opacity: 1;    transform: scale(1.1); }
        }
        @keyframes xmas-nose {
          0%, 100% { opacity: 0.55; }
          50%      { opacity: 1; }
        }

        /* ---------------- garland ---------------- */
        .xmas-bulb-wrap {
          position: absolute;
          width: 12px;
          display: flex;
          flex-direction: column;
          align-items: center;
          transform: translateX(-50%);
          transform-origin: 50% 0;
          animation: xmas-bulb-sway 5s ease-in-out infinite;
        }
        .xmas-bulb-cap {
          width: 6px; height: 6px;
          border-radius: 1.5px;
          background: linear-gradient(#7A7F74, #4E5349);
        }
        .xmas-bulb-glass {
          width: 11px; height: 16px;
          border-radius: 50% 50% 50% 50% / 38% 38% 62% 62%;
          animation: xmas-glass-blink 2.2s ease-in-out infinite;
        }
        .xmas-bulb-glow {
          position: absolute;
          top: 2px; left: 50%;
          width: 44px; height: 44px;
          border-radius: 50%;
          pointer-events: none;
          animation: xmas-glow-blink 2.2s ease-in-out infinite;
        }

        /* ---------------- decor ---------------- */
        .xmas-title {
          background: linear-gradient(90deg, #254B38, #9C3035, #C9A24B, #254B38, #9C3035);
          background-size: 250% auto;
          -webkit-background-clip: text;
          background-clip: text;
          color: transparent;
          animation: xmas-shimmer 9s linear infinite;
        }
        .xmas-float { animation: xmas-float 8s ease-in-out infinite; }
        .xmas-float-slow { animation: xmas-float 11s ease-in-out infinite reverse; }
        .xmas-flower { animation: xmas-flower 7s ease-in-out infinite; }
        .xmas-flower-slow { animation: xmas-flower 10s ease-in-out infinite reverse; }
        .xmas-spin { animation: xmas-spin-slow 24s linear infinite; }
        .xmas-badge { animation: xmas-pulse-ring 2.6s ease-out infinite; }
        .xmas-line { transform-origin: center; animation: xmas-line-grow 1.2s ease-out both; }

        .xmas-santa {
          position: absolute;
          top: 30px; left: 0;
          z-index: 15;
          pointer-events: none;
          animation: xmas-santa-fly 40s linear infinite;
          will-change: transform;
        }
        .xmas-santa-inner {
          animation: xmas-santa-bob 3.4s ease-in-out infinite;
          filter: drop-shadow(0 8px 8px rgba(70, 35, 20, 0.2));
          will-change: transform;
        }
        .xmas-leg {
          transform-box: fill-box;
          transform-origin: 50% 0%;
          animation: xmas-gallop 0.55s ease-in-out infinite alternate;
        }
        .xmas-leg-b { animation-direction: alternate-reverse; }
        .xmas-wave {
          transform-box: fill-box;
          transform-origin: 20% 90%;
          animation: xmas-wave 1.1s ease-in-out infinite;
        }
        .xmas-dust {
          transform-box: fill-box;
          transform-origin: center;
          animation: xmas-dust 1.6s ease-in-out infinite;
        }
        .xmas-nose-glow { animation: xmas-nose 1.2s ease-in-out infinite; }

        /* ---------------- track: full width, cards never clipped ---------------- */
        .xmas-track {
          --gap: 12px;
          --cols: 2;
          --pad: 12px;
          gap: var(--gap);
          padding: 26px var(--pad) 34px;
          scroll-padding-inline: var(--pad);
          scroll-snap-type: x mandatory;
          -webkit-overflow-scrolling: touch;
          overscroll-behavior-x: contain;
        }
        @media (min-width: 640px)  { .xmas-track { --gap: 16px; --cols: 3; --pad: 20px; } }
        @media (min-width: 1024px) { .xmas-track { --gap: 20px; --cols: 4; --pad: 28px; } }
        @media (min-width: 1440px) { .xmas-track { --gap: 24px; --cols: 5; --pad: 40px; } }

        .xmas-slide {
          flex: 0 0 calc((100% - var(--gap) * (var(--cols) - 1)) / var(--cols));
          min-width: 0;
          scroll-snap-align: start;
        }
        .xmas-enter { opacity: 0; animation: xmas-rise 0.8s cubic-bezier(.22,.8,.24,1) forwards; }

        .xmas-card {
          position: relative;
          height: 100%;
          overflow: hidden;
          transition: transform .45s cubic-bezier(.22,.8,.24,1), box-shadow .45s ease, border-color .45s ease;
        }
        .xmas-card:hover { transform: translate3d(0, -6px, 0); }
        .xmas-card::after {
          content: '';
          position: absolute;
          top: 0; left: 0;
          width: 40%; height: 100%;
          background: linear-gradient(90deg, transparent, rgba(255,255,255,0.7), transparent);
          transform: translate3d(-130%, 0, 0) skewX(-18deg);
          pointer-events: none;
        }
        .xmas-card:hover::after { animation: xmas-sweep 1s ease; }

        /* Only applied when respectReducedMotion is true AND the OS asks for it */
        .xmas-calm *, .xmas-calm *::after { animation: none !important; }
        .xmas-calm .xmas-enter { opacity: 1; }
        .xmas-calm .xmas-santa { display: none; }
      `}</style>
      {isChristmas && (
        <>
          {/* Background layer: glows, snow, flowers, icons */}
          <div className="hpc-bglayer">
            <div className="hpc-glow-a" />
            <div className="hpc-glow-b" />

            <TreePine className="xmas-float hpc-tree-a" />
            <TreePine className="xmas-float-slow hpc-tree-b" />

            <Poinsettia className="xmas-flower hpc-poin-a" />
            <Poinsettia className="xmas-flower-slow hpc-poin-b" />
            <Poinsettia className="xmas-flower hpc-poin-c" />

            <Snowflake className="xmas-spin hpc-flake" />
            <Star className="xmas-float hpc-star-a" />
            <Star className="xmas-float-slow hpc-star-b" />

            <SnowCanvas paused={calm} />
          </div>

          {/* Santa flying across */}
          <div className="xmas-santa">
            <div className="xmas-santa-inner">
              {santaSrc ? <img src={santaSrc} alt="" className="hpc-santa-img" draggable="false" /> : <SantaSleigh />}
            </div>
          </div>

          {/* Blinking garland */}
          <div className="hpc-garland">
            <svg className="hpc-garland-svg" viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true">
              <path d={WIRE_PATH} fill="none" stroke="#55644F" strokeWidth="1.6" vectorEffect="non-scaling-stroke" />
            </svg>

            {bulbs.map((b) => (
              <div
                key={b.id}
                className="xmas-bulb-wrap"
                style={{ left: `${b.x}%`, top: `${b.y}px`, animationDelay: `${b.swayDelay}s` }}
              >
                <span className="xmas-bulb-cap" />
                <span
                  className="xmas-bulb-glass"
                  style={{
                    background: `radial-gradient(circle at 35% 28%, #ffffff 0%, ${b.color} 42%, ${b.color} 100%)`,
                    boxShadow: `0 3px 8px ${b.color}77`,
                    animationDelay: `${b.blinkDelay}s`,
                  }}
                />
                <span
                  className="xmas-bulb-glow"
                  style={{
                    background: `radial-gradient(circle, ${b.color}cc 0%, ${b.color}00 68%)`,
                    animationDelay: `${b.blinkDelay}s`,
                  }}
                />
              </div>
            ))}
          </div>
        </>
      )}

      {isNewYear && (
        <div className="hpc-bglayer ny-hpc-bglayer" aria-hidden="true">
          <div className="ny-hpc-glow is-a" />
          <div className="ny-hpc-glow is-b" />
          <div className="ny-hpc-glow is-c" />
          {!calm && (
            <Fireworks
              className="ny-hpc-fireworks"
              palette="gilded"
              blend="source-over"
              density={0.75}
              glitter={40}
              startDelay={600}
              zone={{ x0: 0.04, x1: 0.96, y0: 0.06, y1: 0.24 }}
              mobileZone={{ x0: 0.08, x1: 0.92, y0: 0.04, y1: 0.14 }}
            />
          )}
          <span className="ny-hpc-spark is-a">✦</span>
          <span className="ny-hpc-spark is-b">✧</span>
          <span className="ny-hpc-spark is-c">✦</span>
          <span className="ny-hpc-spark is-d">✧</span>
        </div>
      )}

      <div className={isFestive ? 'hpc-inner is-xmas' : 'hpc-inner'}>
        {/* Section Heading */}
        <div className={isFestive ? 'hpc-head is-xmas' : 'hpc-head'}>
          <div className={isFestive ? 'hpc-head-text is-xmas' : 'hpc-head-text'}>
            {isNewYear ? (
              <>
                <div className="xmas-badge hpc-badge ny-hpc-badge">
                  <Sparkles size={14} color="#B98B38" />
                  <span className="hpc-badge-text ny-hpc-badge-text">{badgeText || 'The New Year Collection'}</span>
                  <Sparkles size={14} color="#B98B38" />
                </div>

                <NewYearHeading first="New Year" second="Best Sellers" />

                {subtitle && <p className="ny-hpc-subtitle">{subtitle}</p>}

                <div className="hpc-xdivider">
                  <span className="xmas-line hpc-xline is-left" />
                  <Sparkles size={16} color="#B98B38" className="ny-hpc-twinkle" />
                  <span className="xmas-line hpc-xline is-right" />
                </div>
              </>
            ) : isChristmas ? (
              <>
                <div className="xmas-badge hpc-badge">
                  <Sparkles size={14} color="#C9A24B" />
                  <span className="hpc-badge-text">{badgeText || 'The Christmas Collection'}</span>
                  <Sparkles size={14} color="#C9A24B" />
                </div>

                {/* Heading: Playfair + Great Vibes, Santa hat on the "C" */}
                <ChristmasHeading first="Christmas" second="Best Sellers" />

                <div className="hpc-xdivider">
                  <span className="xmas-line hpc-xline is-left" />
                  <Snowflake size={16} color="#9C3035" className="xmas-spin" />
                  <span className="xmas-line hpc-xline is-right" />
                </div>
              </>
            ) : (
              <>
                {badgeText && (
                  <span className="hpc-kicker">
                    <Sparkles size={14} />
                    {badgeText}
                  </span>
                )}
                <h2 className="hpc-title">{title}</h2>
                {subtitle && <p className="hpc-subtitle">{subtitle}</p>}
              </>
            )}
          </div>

          {viewAllTo && !isFestive && (
            <Link to={viewAllTo} className="hpc-viewall">
              {viewAllLabel}
              <ChevronRight size={16} />
            </Link>
          )}
        </div>

        {isEmpty && <div className="hpc-empty">{emptyContent}</div>}

        {/* Product Carousel */}
        <div className="hpc-trackwrap" hidden={isEmpty}>
          <div ref={scrollRef} className={`hpc-track no-scrollbar ${isFestive ? 'xmas-track' : 'is-default'}`}>
            {isLoading
              ? Array.from({ length: 8 }).map((_, index) => (
                  <div
                    key={`product-skeleton-${index}`}
                    style={isFestive ? { animationDelay: `${Math.min(index, 8) * 80}ms` } : undefined}
                    className={isFestive ? 'product-slide xmas-slide' : 'product-slide hpc-slide'}
                  >
                    <div className={isFestive ? 'hpc-xcard-skel' : ''}>
                      <ProductCardSkeleton />
                    </div>
                  </div>
                ))
              : products.map((product, index) => (
                  <div
                    key={product.id}
                    style={isFestive ? { animationDelay: `${Math.min(index, 8) * 80}ms` } : undefined}
                    className={isFestive ? 'product-slide xmas-slide xmas-enter' : 'product-slide hpc-slide'}
                  >
                    <div className={isFestive ? `xmas-card hpc-xcard${isNewYear ? ' is-ny' : ''}` : ''}>
                      <ProductCard
                        product={product}
                        loading={index < 4 ? 'eager' : 'lazy'}
                        fetchPriority={index < 2 ? 'high' : 'auto'}
                      />
                    </div>
                  </div>
                ))}
          </div>

          <button
            type="button"
            onClick={() => scrollTrack(-1)}
            aria-label={`Scroll ${title || 'products'} left`}
            className={`hpc-arrow is-left ${isFestive ? 'is-xmas' : ''}${isNewYear ? ' is-ny' : ''}`}
          >
            <ChevronLeft size={20} />
          </button>

          <button
            type="button"
            onClick={() => scrollTrack(1)}
            aria-label={`Scroll ${title || 'products'} right`}
            className={`hpc-arrow is-right ${isFestive ? 'is-xmas' : ''}${isNewYear ? ' is-ny' : ''}`}
          >
            <ChevronRight size={20} />
          </button>
        </div>

        {/* Slider Bars */}
        {totalSlides > 1 && (
          <div className="hpc-bars">
            {Array.from({ length: totalSlides }).map((_, index) => (
              <button
                key={index}
                type="button"
                onClick={() => goToSlide(index)}
                aria-label={`Go to slide ${index + 1}`}
                className="hpc-bar-btn"
              >
                <span
                  className={`hpc-bar${activeIndex === index ? ' is-active' : ''}${isFestive ? ' is-xmas' : ''}${isNewYear ? ' is-ny' : ''}`}
                />
              </button>
            ))}
          </div>
        )}

        {isChristmas && (
          <div className="hpc-foot">
            <span className="hpc-foot-line" />
            <Snowflake size={16} color="#9C3035" className="xmas-spin" />
            <span className="hpc-foot-text">Made for a magical Christmas</span>
            <Snowflake size={16} color="#9C3035" className="xmas-spin" />
            <span className="hpc-foot-line" />
          </div>
        )}

        {isNewYear && (
          <div className="hpc-foot ny-hpc-foot">
            <span className="hpc-foot-line" />
            {viewAllTo ? (
              <Link to={viewAllTo} className="ny-hpc-viewall">
                {viewAllLabel}
                <ChevronRight size={16} />
              </Link>
            ) : (
              <span className="hpc-foot-text">Here&rsquo;s to a beautiful year</span>
            )}
            <span className="hpc-foot-line" />
          </div>
        )}
      </div>
    </section>
  );
}
