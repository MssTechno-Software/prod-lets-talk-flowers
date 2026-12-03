import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { SafeImage } from '../common/SafeImage.jsx';

// =====================================================
// CHRISTMAS CARD THEME (from the original site)
// CategoryCard -> gift box design · OccasionCard -> hanging Christmas bauble
// `item` = a live BigCommerce category: { name, image, badge? }
// =====================================================

const STYLE_ID = 'xmas-card-styles';

const XMAS_CSS = `
  @keyframes xmasSway {
    0%, 100% { transform: rotate(-3.5deg); }
    50% { transform: rotate(3.5deg); }
  }

  @keyframes xmasTwinkle {
    0%, 100% {
      opacity: 0.2;
      transform: scale(0.7);
    }
    50% {
      opacity: 1;
      transform: scale(1.15);
    }
  }

  .xmas-bauble {
    transform-origin: 50% 0%;
  }

  .group:hover .xmas-bauble {
    animation: xmasSway 1.8s ease-in-out infinite;
  }

  .xmas-spark {
    opacity: 0;
    transition: opacity 0.3s ease;
  }

  .group:hover .xmas-spark {
    opacity: 1;
    animation: xmasTwinkle 1.4s ease-in-out infinite;
  }

  .xmas-candy {
    background: repeating-linear-gradient(
      -45deg,
      #C62832 0 4px,
      #FFFFFF 4px 8px
    );
  }

  @media (prefers-reduced-motion: reduce) {
    .group:hover .xmas-bauble,
    .group:hover .xmas-spark {
      animation: none !important;
    }
  }
`;

function useXmasStyles() {
  useEffect(() => {
    if (typeof document === 'undefined') return;
    if (document.getElementById(STYLE_ID)) return;
    const el = document.createElement('style');
    el.id = STYLE_ID;
    el.textContent = XMAS_CSS;
    document.head.appendChild(el);
  }, []);
}

function SnowCap() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 200 20"
      preserveAspectRatio="none"
      className="cc-snowcap"
      style={{ filter: 'drop-shadow(0 1px 1px rgba(90,110,140,0.35))' }}
    >
      <path
        d="M0 0 H200 V8 C190 8 188 16 178 14 C168 12 168 6 156 8 C146 10 142 18 130 15 C118 12 120 6 106 8 C94 10 92 17 80 14 C68 11 70 6 58 8 C46 10 44 16 32 14 C20 12 20 7 10 8 C4 9 2 12 0 12 Z"
        fill="#FFFFFF"
      />
    </svg>
  );
}

function Bow() {
  return (
    <svg aria-hidden="true" viewBox="0 0 40 32" className="cc-bow">
      <path d="M18 20 L11 31 L18 27.5 Z" fill="#A91F29" />
      <path d="M22 20 L29 31 L22 27.5 Z" fill="#A91F29" />
      <path d="M20 18 C8 3 0 10 4 18 C8 26 16 22 20 18 Z" fill="#C62832" />
      <path d="M20 18 C32 3 40 10 36 18 C32 26 24 22 20 18 Z" fill="#C62832" />
      <path d="M13 12 C9 12 7 15 8 18" stroke="#E4606A" strokeWidth="1.2" fill="none" strokeLinecap="round" />
      <path d="M27 12 C31 12 33 15 32 18" stroke="#E4606A" strokeWidth="1.2" fill="none" strokeLinecap="round" />
      <circle cx="20" cy="18" r="4" fill="#8F1822" />
      <circle cx="19" cy="17" r="1.2" fill="#E4606A" />
    </svg>
  );
}

function Sparkles() {
  return (
    <>
      <span aria-hidden="true" className="xmas-spark cc-spark cc-spark-1">✦</span>
      <span aria-hidden="true" className="xmas-spark cc-spark cc-spark-2" style={{ animationDelay: '0.45s' }}>✦</span>
      <span aria-hidden="true" className="xmas-spark cc-spark cc-spark-3" style={{ animationDelay: '0.9s' }}>✦</span>
    </>
  );
}

function TagBadge({ children }) {
  return (
    <span className="cc-tag">
      <span className="cc-tag-dot" />
      {children}
    </span>
  );
}

export function CategoryCard({ item, to }) {
  useXmasStyles();

  return (
    <Link to={to} className="ltf group cc-card">
      <div className="cc-box">
        <Bow />
        <div className="cc-box-inner">
          <SnowCap />
          {item.badge && <TagBadge>{item.badge}</TagBadge>}
          <SafeImage src={item.image} alt={item.imageAlt || item.name} wrapperClassName="cc-img-wrap" className="cc-img" />
          <Sparkles />
        </div>
      </div>

      <h3 className="cc-title">{item.name}</h3>
      <span aria-hidden="true" className="xmas-candy cc-candy" />
    </Link>
  );
}

export function OccasionCard({ item, to }) {
  useXmasStyles();

  return (
    <Link to={to} className="ltf group cc-card">
      <div className="xmas-bauble oc-bauble">
        <span aria-hidden="true" className="oc-string" />
        <span aria-hidden="true" className="oc-cap" />
        <div className="oc-photo">
          <SafeImage src={item.image} alt={item.imageAlt || item.name} wrapperClassName="cc-img-wrap" className="cc-img" />
          <span
            aria-hidden="true"
            className="oc-shine"
            style={{
              background:
                'radial-gradient(circle at 28% 22%, rgba(255,255,255,0.45) 0%, rgba(255,255,255,0.12) 22%, transparent 42%)',
            }}
          />
          <Sparkles />
        </div>
        {item.badge && <span className="oc-badge">{item.badge}</span>}
      </div>

      <h3 className={`cc-title${item.badge ? ' has-badge' : ''}`}>{item.name}</h3>
    </Link>
  );
}
