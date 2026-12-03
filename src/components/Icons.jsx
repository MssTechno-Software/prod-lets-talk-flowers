// Small inline SVG icons so the app needs no icon library.
const base = {
  width: 22,
  height: 22,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.8,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
};

export const SearchIcon = (p) => (
  <svg {...base} {...p}><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
);
export const HeartIcon = (p) => (
  <svg {...base} {...p}><path d="M12 20s-7-4.5-9.2-9A5 5 0 0 1 12 6a5 5 0 0 1 9.2 5C19 15.5 12 20 12 20Z" /></svg>
);
export const BagIcon = (p) => (
  <svg {...base} {...p}><path d="M5 8h14l-1 12H6L5 8Z" /><path d="M9 8V6a3 3 0 0 1 6 0v2" /><path d="M9 12a3 3 0 0 0 6 0" /></svg>
);
export const UserIcon = (p) => (
  <svg {...base} {...p}><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></svg>
);
export const GiftIcon = (p) => (
  <svg {...base} {...p}><rect x="3" y="8" width="18" height="13" rx="2" /><path d="M12 8v13M3 13h18" /><path d="M12 8S10 3 7.5 4.5 9 8 12 8Zm0 0s2-5 4.5-3.5S15 8 12 8Z" /></svg>
);
export const ChevronDown = (p) => (
  <svg {...base} width={16} height={16} strokeWidth={2.2} {...p}><path d="m6 9 6 6 6-6" /></svg>
);
export const ChevronLeft = (p) => (
  <svg {...base} strokeWidth={2.4} {...p}><path d="m15 18-6-6 6-6" /></svg>
);
export const ChevronRight = (p) => (
  <svg {...base} strokeWidth={2.4} {...p}><path d="m9 18 6-6-6-6" /></svg>
);
export const SparkleIcon = (p) => (
  <svg {...base} width={18} height={18} {...p}>
    <path d="M12 3v6M12 15v6M3 12h6M15 12h6" />
    <path d="m6 6 3 3M15 15l3 3M18 6l-3 3M9 15l-3 3" />
  </svg>
);

export const CanadaFlag = () => (
  <svg width="26" height="18" viewBox="0 0 26 18" aria-hidden="true">
    <rect width="26" height="18" rx="3" fill="#fff" />
    <rect width="6.5" height="18" rx="2" fill="#d52b1e" />
    <rect x="19.5" width="6.5" height="18" rx="2" fill="#d52b1e" />
    <path
      d="M13 4l1 2 1.6-.5-.6 2.6 1.6-1-.3 1.6 1.2.2-2 1.7.4 1.1-2.4-.4V14h-1v-1.6l-2.4.4.4-1.1-2-1.7 1.2-.2-.3-1.6 1.6 1-.6-2.6L12 6z"
      fill="#d52b1e"
    />
  </svg>
);

// Lily-style flower mark used in the logo. Replace with your real logo image if you have one.
export const LogoFlower = () => (
  <svg width="74" height="74" viewBox="0 0 80 80" aria-hidden="true">
    <path d="M10 62c14-4 26-14 32-26" stroke="#5f6b1f" strokeWidth="2.5" fill="none" />
    <ellipse cx="18" cy="56" rx="12" ry="5" fill="#7d8f2a" transform="rotate(-35 18 56)" />
    <ellipse cx="60" cy="58" rx="13" ry="5" fill="#8a9c30" transform="rotate(25 60 58)" />
    {[0, 72, 144, 216, 288].map((r) => (
      <ellipse
        key={r}
        cx="40"
        cy="22"
        rx="8"
        ry="17"
        fill="#f39ab9"
        stroke="#e06b95"
        strokeWidth="1"
        transform={`rotate(${r} 40 36)`}
      />
    ))}
    <circle cx="40" cy="36" r="6" fill="#fbd3e1" />
    {[0, 60, 120, 180, 240, 300].map((r) => (
      <circle key={r} cx="40" cy="27" r="1.6" fill="#b5472f" transform={`rotate(${r} 40 36)`} />
    ))}
  </svg>
);

export const TrashIcon = (p) => (
  <svg {...base} width={18} height={18} {...p}><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" /></svg>
);
export const PlusIcon = (p) => (
  <svg {...base} width={16} height={16} strokeWidth={2.2} {...p}><path d="M12 5v14M5 12h14" /></svg>
);
export const MinusIcon = (p) => (
  <svg {...base} width={16} height={16} strokeWidth={2.2} {...p}><path d="M5 12h14" /></svg>
);
export const CloseIcon = (p) => (
  <svg {...base} width={18} height={18} strokeWidth={2.2} {...p}><path d="M6 6l12 12M18 6 6 18" /></svg>
);
export const CheckIcon = (p) => (
  <svg {...base} strokeWidth={2.4} {...p}><path d="m5 12 5 5 9-10" /></svg>
);
export const StarIcon = ({ filled = true, ...p }) => (
  <svg {...base} width={16} height={16} fill={filled ? 'currentColor' : 'none'} strokeWidth={1.5} {...p}>
    <path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z" />
  </svg>
);
export const TruckIcon = (p) => (
  <svg {...base} {...p}><path d="M3 6h11v10H3zM14 10h4l3 3v3h-7" /><circle cx="7" cy="18" r="2" /><circle cx="17" cy="18" r="2" /></svg>
);
export const LeafIcon = (p) => (
  <svg {...base} {...p}><path d="M5 19c0-9 6-14 15-14 0 9-5 15-14 15" /><path d="M5 19 13 11" /></svg>
);
export const ClockIcon = (p) => (
  <svg {...base} {...p}><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>
);
