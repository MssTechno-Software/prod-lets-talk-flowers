import { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, Gift, Phone, Sparkles } from 'lucide-react';
import { getHomeProducts } from '../api/bigcommerce.js';
import {
  getAllProducts,
  getCategoryProducts,
  getChristmasCollection,
  getStoreCategories,
  listProducts,
} from '../api/catalog.js';
import { isHomeSectionEnabled } from '../config/websiteConfig.js';
import { PageTitle } from '../components/Common.jsx';
import { Seo } from '../seo/Seo.jsx';
import { HOME_H1, homeMeta } from '../seo/core.js';
import { ChristmasBackdrop } from '../components/common/ChristmasBackdrop.jsx';
import { DeliveryPartners, SocialConnect } from '../components/contact/DeliveryShowcase.jsx';
import { SafeImage } from '../components/common/SafeImage.jsx';
import { ProductGridSkeleton } from '../components/common/SkeletonLoader.jsx';
import { EmptyState, ErrorState } from '../components/common/StateFeedback.jsx';
import { NewsletterSection } from '../components/forms/NewsletterSection.jsx';
import { QuoteForm } from '../components/forms/QuoteForm.jsx';
import ChristmasWorkshop from '../components/home/ChristmasWorkshop.jsx';
import { HeroCarousel } from '../components/home/HeroCarousel.jsx';
import { HomeFaq } from '../components/home/HomeFaq.jsx';
import { LoveReviewsSection } from '../components/home/LoveReviewsSection.jsx';
import { DefaultBackdrop, ShopAllFlowersSection } from '../components/home/default/DefaultHome.jsx';
import { Burst, NewYearBackdrop, NewYearIntro, NewYearSeal } from '../components/home/newyear/NewYearBackdrop.jsx';
import NewYearStudio from '../components/home/newyear/NewYearStudio.jsx';
import { AmbientBalloons } from '../components/home/newyear/AmbientBalloons.jsx';
import { CategoryCard } from '../components/shop/CategoryCard.jsx';
import { HorizontalProductCarousel } from '../components/shop/HorizontalProductCarousel.jsx';
import { ProductCard } from '../components/shop/ProductCard.jsx';
import { isWeddingEnabled } from '../config/websiteConfig.js';
import { MEDIA } from '../data/media.js';
import { BUSINESS_INFO } from '../data/site.js';
import { HomeThemeProvider, useHomeTheme } from '../theme/HomeThemeProvider.jsx';
import { useAsync } from '../utils/useAsync.js';

// New Year 3D sections: downloaded only while the New Year theme is active
const MidnightDoors = lazy(() => import('../components/home/newyear/MidnightDoors.jsx'));
const FirstMinute = lazy(() => import('../components/home/newyear/FirstMinute.jsx'));
const WishForTheYear = lazy(() => import('../components/home/newyear/WishForTheYear.jsx'));

// The flower studio: weddings, large events, brand activations and appointments (every theme)
const FlowerStudio = lazy(() => import('../components/home/FlowerStudio.jsx'));

const SHOW_WEDDINGS_CARD = isWeddingEnabled('homeCard');
// The store has no Thank You category of its own: its flowers are on the Thanksgiving page.
const THANK_YOU_CARD = { id: 'thank-you', name: 'Thank You', image: MEDIA.orchids.src, to: '/thanksgiving' };

// Homepage occasion cards are navigation cards. They use the existing rectangular
// CategoryCard design and remain visible independently of the BigCommerce category tree.
const HOME_OCCASIONS = [
  {
    id: 'birthday',
    name: 'Birthday',
    image: MEDIA.pinkBouquet.src,
    to: '/birthday',
  },
  {
    id: 'anniversary',
    name: 'Anniversary',
    image: MEDIA.liliesRoses.src,
    to: '/anniversary',
  },
  {
    id: 'christmas-holidays',
    name: 'Christmas Holidays',
    image: MEDIA.amaryllis.src,
    badge: 'PRE-ORDER',
    to: '/christmas-holidays',
  },
  {
    id: 'romance',
    name: 'Love & Romance',
    image: MEDIA.blushBouquet.src,
    to: '/love-and-romance',
  },
  // The Weddings card (websiteConfig.weddings.homeCard) takes this slot, and Thank You follows Sympathy.
  SHOW_WEDDINGS_CARD
    ? { id: 'weddings', name: 'Weddings', image: MEDIA.weddingHinduMandap.src, to: '/weddings' }
    : THANK_YOU_CARD,
  {
    id: 'new-baby',
    name: 'New Baby',
    image: MEDIA.pinkBouquet.src,
    to: '/new-baby',
  },
  {
    id: 'corporate',
    name: 'Corporate',
    image: MEDIA.bridalBouquet.src,
    to: '/corporate',
  },
  {
    id: 'sympathy-funerals',
    name: 'Sympathy, Funerals & Condolence',
    image: MEDIA.bannerSympathyWhite.src,
    to: '/sympathy-funerals',
  },
  ...(SHOW_WEDDINGS_CARD ? [THANK_YOU_CARD] : []),
  {
    id: 'thanksgiving',
    name: 'Thanksgiving',
    image: MEDIA.amaryllis.src,
    to: '/thanksgiving',
  },
  {
    id: 'easter',
    name: 'Easter',
    image: MEDIA.blushBouquet.src,
    to: '/easter',
  },
  {
    id: 'eid-flowers',
    name: 'Eid Flowers',
    image: MEDIA.bridalBouquet.src,
    to: '/eid-flowers',
  },
];

// Best-seller filter tabs (original labels). Each tab's products and round thumbnail are live BigCommerce data.
const BESTSELLER_TABS = [
  { id: 'all', label: 'All Best Sellers' },
  { id: 'summer', label: 'Summer Collection', category: 'our-summer-collection' },
  { id: 'christmas', label: 'Christmas', christmas: true },
  { id: 'premium', label: 'Signature Reserve' },
  { id: 'anniversary', label: 'Anniversary', category: 'anniversary' },
];

/** Loads the products of every best-seller tab once. */
function useBestSellerTabs() {
  return useAsync(async () => {
    const [home, all] = await Promise.all([getHomeProducts(8), getAllProducts()]);
    const byTab = {};
    await Promise.all(
      BESTSELLER_TABS.map(async (tab) => {
        if (tab.id === 'all') {
          byTab.all = { available: true, products: (home.bestSelling.length ? home.bestSelling : all).slice(0, 8) };
        } else if (tab.id === 'premium') {
          // "Signature Reserve" = the store's premium-priced arrangements (live prices, highest first).
          const premium = all.filter((p) => p.price >= 85).sort((a, b) => b.price - a.price);
          byTab.premium = { available: true, products: premium.slice(0, 8) };
        } else if (tab.christmas) {
          // The store's real Christmas category (best sellers first); empty if BigCommerce has none.
          const { category, products } = await getChristmasCollection();
          byTab[tab.id] = { available: Boolean(category), products: products.slice(0, 8) };
        } else if (tab.search) {
          const r = await listProducts({ searchTerm: tab.search });
          byTab[tab.id] = { available: true, products: r.products.slice(0, 8) };
        } else {
          const r = await getCategoryProducts(tab.category);
          byTab[tab.id] = { available: r.available, products: r.products.slice(0, 8) };
        }
      }),
    );
    return byTab;
  }, []);
}

const SYMPATHY_CSS = `
    /* HANGING CHRISTMAS LIGHTS */

    @keyframes sympathy-bulb-sway {
      0%, 100% { transform: translateX(-50%) rotate(-4deg); }
      50% { transform: translateX(-50%) rotate(4deg); }
    }

    @keyframes sympathy-bulb-blink {
      0%, 36%, 100% { opacity: 1; }
      48%, 86% { opacity: .32; }
    }

    @keyframes sympathy-bulb-glow {
      0%, 36%, 100% {
        opacity: .95;
        transform: translateX(-50%) scale(1);
      }
      48%, 86% {
        opacity: 0;
        transform: translateX(-50%) scale(.55);
      }
    }

    .sympathy-bulb-wrap {
      position: absolute;
      width: 12px;
      display: flex;
      flex-direction: column;
      align-items: center;
      transform: translateX(-50%);
      transform-origin: 50% 0;
      animation: sympathy-bulb-sway 5s ease-in-out infinite;
    }

    .sympathy-bulb-cap {
      width: 6px;
      height: 6px;
      border-radius: 1.5px;
      background: linear-gradient(#7A7F74, #4E5349);
    }

    .sympathy-bulb-glass {
      width: 11px;
      height: 16px;
      border-radius: 50% 50% 50% 50% / 38% 38% 62% 62%;
      animation: sympathy-bulb-blink 2.2s ease-in-out infinite;
    }

    .sympathy-bulb-glow {
      position: absolute;
      top: 2px;
      left: 50%;
      width: 44px;
      height: 44px;
      border-radius: 50%;
      pointer-events: none;
      animation: sympathy-bulb-glow 2.2s ease-in-out infinite;
    }

    /* FALLING STAR SNOW */

    .sympathy-star-snow {
      position: absolute;
      inset: 0;
      z-index: 15;
      overflow: hidden;
      pointer-events: none;
    }

    .sympathy-falling-star {
      position: absolute;
      top: -35px;
      display: block;
      color: #FFFFFF;
      line-height: 1;
      text-shadow:
        0 0 5px rgba(255,255,255,1),
        0 0 12px rgba(255,255,255,.95),
        0 0 20px rgba(255,218,160,.8);
      will-change: transform;
      animation-name: sympathy-star-fall;
      animation-timing-function: linear;
      animation-iteration-count: infinite;
    }

    @keyframes sympathy-star-fall {
      0% {
        transform: translate3d(0,-30px,0) rotate(0deg);
      }
      25% {
        transform: translate3d(18px,25vh,0) rotate(90deg);
      }
      50% {
        transform: translate3d(-12px,50vh,0) rotate(180deg);
      }
      75% {
        transform: translate3d(20px,75vh,0) rotate(270deg);
      }
      100% {
        transform: translate3d(-8px,110vh,0) rotate(360deg);
      }
    }

    @media (prefers-reduced-motion: reduce) {
      .sympathy-bulb-wrap,
      .sympathy-bulb-glass,
      .sympathy-bulb-glow,
      .sympathy-falling-star {
        animation: none !important;
      }

      .sympathy-falling-star {
        display: none;
      }
    }
  `;

// Seasonal decoration + copy for the sympathy and quote sections.
// Christmas values are the original content; New Year swaps lights, snow and wording only.
const SYMPATHY_CHRISTMAS = {
  wire: '#55644F',
  bulbs: ['#E5484D', '#F5C451', '#3FA66B', '#FFE9B0'],
  falling: ['✦', '✧', '❄', '✦', '✧', '❅'],
  decoC: '❄',
  noteIcon: '❄',
  imageAlt: 'Elegant Christmas white and red floral arrangement',
  pill: 'Christmas Floral Collection',
  text:
    'This Christmas season, let every thoughtful gesture bring comfort. Express heartfelt sympathy with graceful white lilies, elegant roses and beautifully handcrafted floral tributes, coordinated with Toronto & GTA funeral homes and places of worship.',
  kicker: 'A Season Of Thoughtfulness',
  h2Sub: 'Floral Tributes',
  capKicker: 'Season of Love & Remembrance',
  capTitle: ['Flowers That Speak', 'From The Heart'],
  quoteLabel: 'Christmas Floral Experiences',
  quoteLead: 'Make Christmas',
  quoteText:
    'From festive celebrations to unforgettable holiday gatherings, let our florists bring your Christmas vision to life with beautifully handcrafted floral arrangements.',
};
const SYMPATHY_NEW_YEAR = {
  wire: '#C9A45A',
  bulbs: ['#F6D47E', '#FFF3CF', '#E6BC62', '#FBE5B0'],
  falling: ['✦', '✧', '·', '✦', '✧', '✦'],
  decoC: '✧',
  noteIcon: '✦',
  imageAlt: 'Elegant white floral sympathy arrangement',
  pill: 'Sympathy Floral Collection',
  text:
    'As the new year begins, we carry our loved ones forward with us. Honour every memory with graceful white lilies, ivory roses and softly glowing floral tributes, handcrafted with care and coordinated with Toronto & GTA funeral homes and places of worship.',
  kicker: 'A New Year Of Thoughtfulness',
  h2Sub: 'Tributes of Light',
  capKicker: 'Remembrance Into The New Year',
  capTitle: ['Flowers That Carry', 'Love Forward'],
  quoteLabel: 'New Year Floral Experiences',
  quoteLead: 'Make the New Year',
  quoteText:
    'From intimate midnight dinners to grand New Year celebrations, let our florists bring your vision to life with beautifully handcrafted floral arrangements.',
};

const SYMPATHY_DEFAULT = {
  decoC: '✿',
  noteIcon: '✿',
  imageAlt: 'Elegant white floral sympathy arrangement',
  pill: 'Sympathy Floral Collection',
  text:
    'Express heartfelt sympathy with graceful white lilies, elegant roses and beautifully handcrafted floral tributes, coordinated with Toronto & GTA funeral homes and places of worship.',
  kicker: 'With Comfort & Care',
  h2Sub: 'Floral Tributes',
  capKicker: 'In Loving Memory',
  capTitle: ['Flowers That Speak', 'From The Heart'],
  quoteLabel: 'Bespoke Floral Experiences',
  quoteLead: 'Make Every Moment',
  quoteText:
    'From intimate dinners and birthdays to weddings and corporate events, let our florists bring your vision to life with beautifully handcrafted floral arrangements.',
};

const SYMPATHY_WIRE = (() => {
  const swagY = (x) => 5 + 13 * Math.sin(Math.PI * ((x % 20) / 20));
  let path = `M0,${swagY(0)}`;
  for (let x = 0.5; x <= 100; x += 0.5) {
    const y = x % 20 === 0 ? 5 : swagY(x);
    path += ` L${x},${y}`;
  }
  return path;
})();

// ---------- Quote section pine branch (from the original homepage) ----------
const P0 = [30, 300];
const P1 = [55, 150];
const P2 = [150, 18];
const bez = (t) => [
  (1 - t) * (1 - t) * P0[0] + 2 * (1 - t) * t * P1[0] + t * t * P2[0],
  (1 - t) * (1 - t) * P0[1] + 2 * (1 - t) * t * P1[1] + t * t * P2[1],
];
const tan = (t) => {
  const dx = 2 * (1 - t) * (P1[0] - P0[0]) + 2 * t * (P2[0] - P1[0]);
  const dy = 2 * (1 - t) * (P1[1] - P0[1]) + 2 * t * (P2[1] - P1[1]);
  return Math.atan2(dy, dx);
};
const NEEDLES = (() => {
  const needles = [];
  const STEPS = 26;
  for (let i = 0; i < STEPS; i++) {
    const t = 0.08 + (i / (STEPS - 1)) * 0.92;
    const [x, y] = bez(t);
    const a = tan(t);
    const len = 44 * (1 - t * 0.55);
    [1, -1].forEach((side) => {
      const a1 = a + side * 0.95;
      needles.push({ x1: x, y1: y, x2: x + Math.cos(a1) * len, y2: y + Math.sin(a1) * len, c: i % 2 ? '#2E5E43' : '#3D6F4F', w: 2.4 });
      const a2 = a + side * 0.55;
      needles.push({ x1: x, y1: y, x2: x + Math.cos(a2) * len * 0.62, y2: y + Math.sin(a2) * len * 0.62, c: '#5B8A63', w: 1.8 });
    });
  }
  return needles;
})();

function PineDecoration({ id }) {
  return (
    <svg viewBox="0 0 220 320" width="220" height="320" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}-leaf`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#5F8F63" />
          <stop offset="1" stopColor="#264F38" />
        </linearGradient>
        <radialGradient id={`${id}-berry`} cx="35%" cy="30%" r="75%">
          <stop offset="0" stopColor="#E0505C" />
          <stop offset="0.55" stopColor="#B3202F" />
          <stop offset="1" stopColor="#7C1220" />
        </radialGradient>
        <radialGradient id={`${id}-gold`} cx="35%" cy="30%" r="75%">
          <stop offset="0" stopColor="#F4E2A8" />
          <stop offset="0.5" stopColor="#C9A55B" />
          <stop offset="1" stopColor="#8E6E2F" />
        </radialGradient>
      </defs>
      <path d={`M${P0[0]} ${P0[1]} Q${P1[0]} ${P1[1]} ${P2[0]} ${P2[1]}`} stroke="#5A4630" strokeWidth="3.5" strokeLinecap="round" />
      <g strokeLinecap="round">
        {NEEDLES.map((n, i) => (
          <line key={i} x1={n.x1} y1={n.y1} x2={n.x2} y2={n.y2} stroke={n.c} strokeWidth={n.w} />
        ))}
      </g>
      {[
        { x: 62, y: 205, r: -55, s: 1 },
        { x: 62, y: 205, r: 25, s: 0.95 },
        { x: 92, y: 140, r: -40, s: 0.85 },
      ].map((l, i) => (
        <g key={i} transform={`translate(${l.x} ${l.y}) rotate(${l.r}) scale(${l.s})`}>
          <path
            d="M0 0 C-4 -8 -14 -12 -13 -20 C-12 -26 -17 -30 -12 -37 C-9 -42 -12 -48 -6 -54 C-3 -58 -1 -62 0 -68 C1 -62 3 -58 6 -54 C12 -48 9 -42 12 -37 C17 -30 12 -26 13 -20 C14 -12 4 -8 0 0Z"
            fill={`url(#${id}-leaf)`}
          />
          <path d="M0 -2 L0 -62" stroke="#BFD8BC" strokeOpacity=".55" strokeWidth="1.2" strokeLinecap="round" />
        </g>
      ))}
      {[
        [58, 212, 7.5],
        [71, 220, 6.5],
        [50, 226, 6.5],
        [90, 148, 6.5],
        [101, 156, 5.5],
      ].map(([cx, cy, r], i) => (
        <g key={i}>
          <circle cx={cx} cy={cy} r={r} fill={`url(#${id}-berry)`} />
          <circle cx={cx - r * 0.3} cy={cy - r * 0.35} r={r * 0.25} fill="#fff" opacity=".7" />
        </g>
      ))}
      <g transform="translate(78 268)">
        <path d="M0 -26 L0 -18" stroke="#8E6E2F" strokeWidth="1.5" />
        <rect x="-4" y="-20" width="8" height="5" rx="1.5" fill="#8E6E2F" />
        <circle cx="0" cy="0" r="14" fill={`url(#${id}-gold)`} />
        <ellipse cx="-5" cy="-5" rx="3.5" ry="2.2" fill="#fff" opacity=".6" transform="rotate(-35 -5 -5)" />
      </g>
    </svg>
  );
}

const QUOTE_CSS = `
        @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,500;0,600;1,500&display=swap');

        .quote-heading { font-family: 'Playfair Display', Georgia, serif; }

        @keyframes quote-decoration-sway {
          0%, 100% { transform: rotate(-1.5deg); }
          50% { transform: rotate(1.5deg); }
        }
        .quote-side-decoration {
          animation: quote-decoration-sway 8s ease-in-out infinite;
          transform-origin: bottom center;
        }
        @media (prefers-reduced-motion: reduce) {
          .quote-side-decoration { animation: none; }
        }
      `;

// =====================================================================

function SectionUnavailable({ what }) {
  return (
    <EmptyState
      title={`${what} are not available right now`}
      description="Our online collections are being updated. Please browse all of our fresh arrangements in the meantime."
      actionLabel="Shop All Flowers"
      actionTo="/shop-all"
    />
  );
}

function HomeHeading({ title = HOME_H1 }) {
  return <h1 className="ltf-sr-only">{title}</h1>;
}

function HomePageContent() {
  const { isChristmasTheme, isNewYearTheme } = useHomeTheme();
  const [bestSellerTab, setBestSellerTab] = useState('all');
  const [tabSwitching, setTabSwitching] = useState(false);

  const categories = useAsync(() => getStoreCategories(), []);
  // The store's real Christmas category (never other products as a stand-in).
  // Fetched only in Christmas mode (the only theme that shows it).
  const christmas = useAsync(async () => {
    if (!isChristmasTheme) return null;
    const { category, products } = await getChristmasCollection();
    return { category, products: products.slice(0, 8) };
  }, [isChristmasTheme]);
  const bestsellers = useBestSellerTabs();

  // New Year Best Sellers: the live "Shop All Flowers" collection (the same source as /shop-all),
  // first eight, matching the Christmas Best Sellers carousel. Fetched only in New Year mode.
  const newYearBest = useAsync(async () => {
    if (!isNewYearTheme) return null;
    const { products, available } = await getCategoryProducts('shop-all');
    return { available, products: products.slice(0, 8) };
  }, [isNewYearTheme]);

  const visibleTabs = isChristmasTheme ? BESTSELLER_TABS : BESTSELLER_TABS.filter((t) => t.id !== 'christmas');

  useEffect(() => {
    if (!isChristmasTheme && bestSellerTab === 'christmas') setBestSellerTab('all');
  }, [isChristmasTheme, bestSellerTab]);

  const handleSelectTab = (tabId) => {
    if (tabId === bestSellerTab) return;
    setBestSellerTab(tabId);
    setTabSwitching(true);
    setTimeout(() => setTabSwitching(false), 260);
  };

  const sympathyServices = useMemo(() => {
    const all = categories.data ?? [];
    const parents = all.filter((c) => c.path === 'sympathy' || c.path === 'funerals');
    return parents.flatMap((p) => p.children).slice(0, 3);
  }, [categories.data]);

  const activeTab = bestsellers.data?.[bestSellerTab];
  // Slot 3 carousel: Christmas Best Sellers · New Year Best Sellers. The Default theme shows the
  // Shop All Flowers grid there instead (its best sellers already appear once, in section 4).
  const carouselProducts = isNewYearTheme ? (newYearBest.data?.products ?? []) : (christmas.data?.products ?? []);
  const carouselLoading = isNewYearTheme
    ? newYearBest.loading && !newYearBest.data
    : christmas.loading && !christmas.data;
  const carouselSource = isNewYearTheme ? newYearBest : christmas;
  const isDefaultTheme = !isChristmasTheme && !isNewYearTheme;

  // Seasonal wrappers: the New Year theme swaps decorations only; section content is shared.
  const SeasonBackdrop = isNewYearTheme ? NewYearBackdrop : isChristmasTheme ? ChristmasBackdrop : DefaultBackdrop;
  // The Christmas Holidays card is seasonal; after Christmas the next existing occasion takes its slot.
  const occasionCards = (
    isChristmasTheme ? HOME_OCCASIONS : HOME_OCCASIONS.filter((o) => o.id !== 'christmas-holidays')
  ).slice(0, 8);
  const sym = isChristmasTheme ? SYMPATHY_CHRISTMAS : isNewYearTheme ? SYMPATHY_NEW_YEAR : SYMPATHY_DEFAULT;

  return (
    <div
      className={`ltf home-root${isNewYearTheme ? ' is-newyear' : ''}${isDefaultTheme ? ' is-default' : ''}`}
      style={{
        background: isNewYearTheme
          ? `
      radial-gradient(circle at 10% 10%, rgba(226, 186, 104, 0.14), transparent 30%),
      radial-gradient(circle at 90% 40%, rgba(232, 180, 166, 0.08), transparent 32%),
      linear-gradient(180deg, #FCF8EF 0%, #F8F1E4 50%, #FCF8EF 100%)
    `
          : `
      radial-gradient(
        circle at 8% 12%,
        rgba(214, 183, 121, 0.10),
        transparent 28%
      ),
      radial-gradient(
        circle at 92% 35%,
        rgba(64, 85, 47, 0.045),
        transparent 30%
      ),
      linear-gradient(
        180deg,
        #FAF7F0 0%,
        #F8F5EF 50%,
        #FAF7F0 100%
      )
    `,
      }}
    >
      <Seo meta={homeMeta()} />
      <PageTitle
        title={
          isChristmasTheme
            ? "Let's Talk Flowers | Christmas Flowers in Toronto, Canada"
            : isNewYearTheme
              ? "Let's Talk Flowers | New Year Flowers in Toronto, Canada"
              : homeMeta().title
        }
      />
      {/* The page's single h1 for search engines and screen readers (visually hidden; the hero slides use h2). */}
      <HomeHeading
        title={isChristmasTheme ? 'Christmas Flowers in Toronto' : isNewYearTheme ? 'New Year Flowers in Toronto' : HOME_H1}
      />
      {/* 1. HERO */}
      <HeroCarousel />
      {/* New Year only: a rare balloon drifting through the page once the hero is out of view */}
      {isNewYearTheme && <AmbientBalloons />}

      {/* New Year only: the countdown, on doors that open when the year begins */}
      {isNewYearTheme && (
        <Suspense fallback={<div style={{ minHeight: '88vh' }} />}>
          <MidnightDoors />
        </Suspense>
      )}

      {/* New Year only: midnight as a 3D story that runs with the scrolling */}
      {isNewYearTheme && (
        <Suspense fallback={<div style={{ minHeight: '100vh' }} />}>
          <FirstMinute />
        </Suspense>
      )}

      {/* CHRISTMAS SANTA FLOWER WORKSHOP */}
      {isChristmasTheme && <ChristmasWorkshop />}

      {/* 2. SHOP BY OCCASION — RECTANGULAR CATEGORY CARD GRID */}
      <SeasonBackdrop>
        <div className="home-container">
          <div className="home-head">
            <div>
              <p className="home-kicker is-olive-deep">Every Meaningful Moment</p>
              <h2 className="home-h2 is-dark">Shop By Occasion</h2>
            </div>
            <Link to="/occasions" className="home-link is-category">
              <span>All Occasions</span>
              <ChevronRight size={16} />
            </Link>
          </div>

          <style>{`
            .ltf .home-occasion-grid {
              display: grid;
              grid-template-columns: repeat(4, minmax(0, 1fr));
              gap: 30px 22px;
              align-items: start;
            }

            @media (max-width: 900px) {
              .ltf .home-occasion-grid {
                grid-template-columns: repeat(2, minmax(0, 1fr));
                gap: 24px 16px;
              }
            }
          `}</style>

          <div className="home-cat-grid home-occasion-grid">
            {occasionCards.map((occasion) => (
              <CategoryCard
                key={occasion.id}
                item={occasion}
                to={occasion.to}
                festive={isNewYearTheme ? 'newyear' : isChristmasTheme ? undefined : 'plain'}
              />
            ))}
          </div>
        </div>
      </SeasonBackdrop>

      {/* 3. FEATURED PRODUCTS: Christmas carousel · New Year Best Sellers · Default: Shop All Flowers grid */}
      {isNewYearTheme ? (
        <HorizontalProductCarousel
          theme="newyear"
          title="New Year Best Sellers"
          subtitle="Customer favourites from our Shop All Flowers collection, hand-tied fresh for the first celebrations of the year."
          badgeText="NEW YEAR CELEBRATION · LETSTALKFLOWERS.CA"
          viewAllLabel="Shop All Flowers"
          viewAllTo="/shop-all"
          products={carouselProducts}
          isLoading={carouselLoading}
          respectReducedMotion
          emptyContent={
            carouselSource.error ? (
              <ErrorState onRetry={carouselSource.retry} />
            ) : (
              <SectionUnavailable what="New Year arrangements" />
            )
          }
        />
      ) : isChristmasTheme ? (
        <HorizontalProductCarousel
          theme="christmas"
          title="Christmas Best Sellers"
          subtitle="Festive Canadian evergreens, ruby amaryllis, and poinsettias."
          badgeText="HOLIDAY PRE-ORDER · LETSTALKFLOWERS.CA"
          viewAllLabel="Shop All Christmas"
          viewAllTo="/christmas-holidays"
          products={carouselProducts}
          isLoading={carouselLoading}
          bgClass="hpc-bg-alabaster"
          emptyContent={
            christmas.error ? (
              <ErrorState onRetry={christmas.retry} />
            ) : (
              <SectionUnavailable what="Christmas arrangements" />
            )
          }
        />
      ) : (
        <ShopAllFlowersSection />
      )}

      {/* New Year only: The Midnight Bloom Atelier, right after the best sellers */}
      {isNewYearTheme && <NewYearStudio />}

      {/* New Year only: choose a wish, and the year blooms in its colour */}
      {isNewYearTheme && (
        <Suspense fallback={<div style={{ minHeight: '80vh' }} />}>
          <WishForTheYear />
        </Suspense>
      )}

      {/* 4. BEST SELLERS & COLLECTION FILTERS */}
      <SeasonBackdrop>
        <div className="home-container">
          {isNewYearTheme && <NewYearIntro text="A toast to the blooms Toronto loves" />}
          <div className="home-head is-stack">
            <div>
              <p className="home-kicker is-inline">
                <Sparkles size={14} className="is-olive" />
                <span>Most Loved in Toronto</span>
              </p>
              <h2 className="home-h2">Best Sellers &amp; Summer Collection</h2>
              <p className="home-sub">Hand-tied fresh daily at 803 Danforth Ave.</p>
            </div>
            <Link to="/our-summer-collection" className="home-link">
              <span>Shop Summer Collection</span>
              <ChevronRight size={16} />
            </Link>
          </div>

          <div className="home-tabs no-scrollbar" role="tablist" aria-label="Best seller collections">
            {visibleTabs.map((tab) => {
              const active = bestSellerTab === tab.id;
              const thumb = bestsellers.data?.[tab.id]?.products.find((p) => p.image)?.image;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => handleSelectTab(tab.id)}
                  className={`home-tab${active ? ' is-active' : ''}`}
                >
                  {thumb ? (
                    <img src={thumb} alt="" className="home-tab-thumb" />
                  ) : (
                    <span className={`home-tab-thumb${bestsellers.loading ? ' skeleton-shimmer' : ' is-blank'}`} />
                  )}
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {tabSwitching || (bestsellers.loading && !bestsellers.data) ? (
            <ProductGridSkeleton count={8} />
          ) : bestsellers.error ? (
            <ErrorState onRetry={bestsellers.retry} />
          ) : !activeTab?.available ? (
            <SectionUnavailable what="These arrangements" />
          ) : activeTab.products.length === 0 ? (
            <EmptyState title="No arrangements here yet" description="New pieces are added often — browse all our flowers in the meantime." actionTo="/shop-all" />
          ) : (
            <div className="home-grid">
              {activeTab.products.map((product, index) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  loading={index < 4 ? 'eager' : 'lazy'}
                  fetchPriority={index < 2 ? 'high' : 'auto'}
                />
              ))}
            </div>
          )}

          <div className="home-center">
            <Link to="/shop-all" className="home-outline-btn">
              <span>Browse All Fresh Flowers</span>
              <ChevronRight size={16} />
            </Link>
          </div>
        </div>
      </SeasonBackdrop>

      {/* 6. SYMPATHY & FUNERAL FLOWERS — CHRISTMAS LIGHTS + FALLING STARS */}
      <section className={`home-sym${isNewYearTheme ? ' is-ny' : ''}`}>
        <style>{SYMPATHY_CSS}</style>

        {isNewYearTheme ? (
          <div className="nyb-glitter" aria-hidden="true">
            {Array.from({ length: 18 }, (_, i) => (
              <span
                key={i}
                className="nyb-glint"
                style={{
                  left: `${(i * 37 + 5) % 100}%`,
                  width: 2 + (i % 3),
                  height: 2 + (i % 3),
                  animationDuration: `${16 + (i % 6) * 2.5}s`,
                  animationDelay: `${-((i * 3.3) % 26)}s`,
                  '--dx': `${(i % 2 ? 1 : -1) * (6 + (i % 4) * 6)}px`,
                }}
              />
            ))}
          </div>
        ) : isChristmasTheme ? (
        <>
        <div className="home-sym-lights">
          <svg className="home-sym-wire" viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true">
            <path d={SYMPATHY_WIRE} fill="none" stroke={sym.wire} strokeWidth="1.6" vectorEffect="non-scaling-stroke" />
          </svg>

          {Array.from({ length: 25 }, (_, i) => {
            const swag = Math.floor(i / 5);
            const j = i % 5;
            const x = swag * 20 + (j + 0.5) * 4;
            const y = 5 + 13 * Math.sin(Math.PI * ((x % 20) / 20));
            const colors = sym.bulbs;
            const color = colors[i % colors.length];
            const delay = (i % 4) * 0.55;
            return (
              <div key={i} className="sympathy-bulb-wrap" style={{ left: `${x}%`, top: `${y}px`, animationDelay: `${(i % 6) * 0.4}s` }}>
                <span className="sympathy-bulb-cap" />
                <span
                  className="sympathy-bulb-glass"
                  style={{
                    background: `radial-gradient(circle at 35% 28%, #fff 0%, ${color} 42%, ${color} 100%)`,
                    boxShadow: `0 3px 8px ${color}77`,
                    animationDelay: `${delay}s`,
                  }}
                />
                <span
                  className="sympathy-bulb-glow"
                  style={{ background: `radial-gradient(circle, ${color}cc 0%, ${color}00 68%)`, animationDelay: `${delay}s` }}
                />
              </div>
            );
          })}
        </div>

        <div className="sympathy-star-snow" aria-hidden="true">
          {Array.from({ length: 65 }, (_, i) => {
            const symbols = sym.falling;
            const left = (i * 37.7) % 100;
            const duration = 7 + ((i * 13) % 10);
            const delay = -((i * 7) % 18);
            const size = 9 + ((i * 11) % 13);
            return (
              <span
                key={i}
                className="sympathy-falling-star"
                style={{
                  left: `${left}%`,
                  fontSize: `${size}px`,
                  animationDuration: `${duration}s`,
                  animationDelay: `${delay}s`,
                  opacity: 0.55 + ((i * 3) % 5) * 0.09,
                }}
              >
                {symbols[i % symbols.length]}
              </span>
            );
          })}
        </div>
        </>
        ) : null}

        <div className="home-sym-bg">
          <div className="home-sym-glow-a" />
          <div className="home-sym-glow-b" />
          <span className="home-sym-deco is-a">✳</span>
          <span className="home-sym-deco is-b">✧</span>
          <span className="home-sym-deco is-c">{sym.decoC}</span>
        </div>

        <div className="home-sym-grid">
          {/* LEFT IMAGE */}
          <div className="home-sym-left">
            <div className="group home-sym-photo">
              <SafeImage
                src={MEDIA.bannerSympathyWhite.src}
                webp={MEDIA.bannerSympathyWhite.webp}
                alt={sym.imageAlt}
                wrapperClassName="home-sym-img"
                className="home-sym-img-el"
              />
              <div className="home-sym-shade" />
              {isNewYearTheme && <div className="ny-sym-light" aria-hidden="true" />}
              {isNewYearTheme && <NewYearSeal />}
              <div className="home-sym-pill-wrap">
                <span className="home-sym-pill">
                  <span className="home-gold">✦</span>
                  {sym.pill}
                </span>
              </div>
              <div className="home-sym-caption">
                <p className="home-sym-cap-kicker">{sym.capKicker}</p>
                <h3 className="home-sym-cap-title">
                  {sym.capTitle[0]}
                  <br />
                  {sym.capTitle[1]}
                </h3>
                <p className="home-sym-cap-text">Thoughtfully arranged floral tributes, delivered with care and compassion.</p>
              </div>
              <div className="home-sym-star">
                <span>✦</span>
              </div>
            </div>
            <div className="home-sym-under">
              <span className="home-sym-under-line" />
              <p>Made With Love, Delivered With Care</p>
              <span className="home-sym-under-line" />
            </div>
          </div>

          {/* RIGHT CONTENT */}
          <div className="home-sym-right">
            <div>
              <div className="home-sym-kicker">
                <span className="home-red">✳</span>
                <p>{sym.kicker}</p>
                <span className="home-gold">✧</span>
              </div>
              <h2 className="home-sym-h2">
                Sympathy, Funerals &amp; Condolence
                <span className="home-sym-h2-sub">{sym.h2Sub}</span>
              </h2>
              <p className="home-sym-text">{sym.text}</p>
            </div>

            <div className="home-sym-divider">
              <div className="home-sym-divider-line is-left" />
              <span className="home-red">✦</span>
              <div className="home-sym-divider-line is-right" />
            </div>

            {categories.loading && !categories.data ? (
              <div className="home-sym-cards">
                {[0, 1, 2].map((i) => (
                  <div key={i} className="skeleton-shimmer home-sym-card-skel" />
                ))}
              </div>
            ) : sympathyServices.length === 0 ? (
              <p className="home-sym-unavailable">
                Our sympathy collections are being updated online — call us for same-day funeral arrangements.
              </p>
            ) : (
              <div className="home-sym-cards">
                {sympathyServices.map((item) => (
                  <Link key={item.id} to={`/${item.path}`} className="group home-sym-card">
                    <div className="home-sym-card-media">
                      <SafeImage src={item.image} alt={item.name} wrapperClassName="home-sym-card-img" className="home-sym-card-img-el" />
                      <div className="home-sym-card-star">
                        <span>✦</span>
                      </div>
                    </div>
                    <div className="home-sym-card-body">
                      <h3 className="home-sym-card-title">{item.name}</h3>
                      <div className="home-sym-card-cta">
                        Explore Collection
                        <ChevronRight size={12} className="home-sym-card-arrow" />
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            )}

            <div className="home-sym-ctas">
              <Link to="/sympathy-funerals" className="home-sym-btn">
                <span>View All Sympathy Tributes</span>
                <ChevronRight size={16} />
              </Link>
              <a href={BUSINESS_INFO.phoneHref} className="home-sym-btn is-ghost">
                <Phone size={16} className="home-red" />
                <span>Direct Assistance: {BUSINESS_INFO.phone}</span>
              </a>
            </div>

            <div className="home-sym-note">
              <span className="home-red home-sym-note-icon">{sym.noteIcon}</span>
              <p>
                <span className="home-sym-note-strong">With care in every arrangement.</span> Priority funeral home
                delivery and compassionate assistance for every special request.
              </p>
            </div>
          </div>
        </div>
      </section>
      {/* 7. THE FLOWER STUDIO, above the form that asks for a design */}
      {isHomeSectionEnabled('flowerStudio') && (
        <Suspense fallback={<div style={{ minHeight: '100vh' }} />}>
          <FlowerStudio />
        </Suspense>
      )}

      {/* 8. CHRISTMAS PERSONALIZED FLORAL QUOTE SECTION */}
      <section className="home-quote">
        <style>{QUOTE_CSS}</style>
        <div className="home-quote-glows">
          <div className="home-quote-glow-a" />
          <div className="home-quote-glow-b" />
        </div>
        {isNewYearTheme ? (
          <>
            <div className="home-quote-deco is-left ny-quote-deco" aria-hidden="true">
              <Burst className="is-quote-a" />
              <Burst className="is-quote-b" />
            </div>
            <div className="home-quote-deco is-right ny-quote-deco" aria-hidden="true">
              <Burst className="is-quote-a" />
              <Burst className="is-quote-b" />
            </div>
          </>
        ) : isChristmasTheme ? (
          <>
            <div className="home-quote-deco is-left quote-side-decoration">
              <div style={{ transform: 'scaleX(-1)' }}>
                <PineDecoration id="dl" />
              </div>
            </div>
            <div className="home-quote-deco is-right quote-side-decoration">
              <PineDecoration id="dr" />
            </div>
          </>
        ) : null}

        <div className="home-quote-inner">
          <div className="home-quote-head">
            <div className="home-quote-label">
              <span className="home-red-soft">✦</span>
              <span className="home-quote-label-text">{sym.quoteLabel}</span>
              <span className="home-gold">✧</span>
            </div>
            <h2 className="quote-heading home-quote-h2">
              {sym.quoteLead} <span className="home-quote-h2-em">Beautifully Personal</span>
            </h2>
            <p className="home-quote-text">{sym.quoteText}</p>
            <div className="home-quote-divider">
              <span className="home-quote-divider-line is-left" />
              <span className="home-red-soft">✦</span>
              <span className="home-quote-divider-line is-right" />
            </div>
          </div>

          <div className="home-quote-card-wrap">
            <div className="home-quote-card">
              <div className="home-quote-card-accent" />
              <QuoteForm compact />
            </div>
          </div>

          <div className="home-quote-foot">
            <span className="home-red-soft">✧</span>
            <p>Thoughtfully Designed · Beautifully Handcrafted · Made With Love</p>
            <span className="home-green">✦</span>
          </div>
        </div>
      </section>

      {/* 9. FLORAL GIFT CARDS BANNER */}
      <section className="home-gift">
        <div className="home-container">
          <div className="home-gift-card">
            <div className="home-gift-text">
              <span className="home-gift-pill">
                <Gift size={14} />
                <span>Instant Digital Delivery</span>
              </span>
              <h2 className="home-gift-h2">Give the Gift of Fresh Blooms</h2>
              <p className="home-gift-p">
                Unsure of their favourite stem? Send a Let&rsquo;s Talk Flowers floral gift card, redeemable at 803
                Danforth Ave.
              </p>
            </div>
            <Link to="/gift-cards" className="home-gift-btn">
              <span>Shop Floral Gift Cards</span>
              <ChevronRight size={16} />
            </Link>
          </div>
        </div>
      </section>

      {/* QUESTIONS & ANSWERS (the visible version of the home page's FAQ structured data) */}
      <HomeFaq />

      {/* 10. DELIVERY PARTNERS ANIMATION + SOCIAL — the same shared components as the Contact Us page.
          `.contact-page` supplies their design tokens and reduced-motion handling. */}
      <div className="contact-page home-connect">
        {/* Decorative layer: soft glows + drifting petals (homepage theme, see ltf-home.css). */}
        <div className="home-connect-deco" aria-hidden="true">
          <span className="home-connect-glow is-a" />
          <span className="home-connect-glow is-b" />
          <span className="home-connect-glow is-c" />
          {Array.from({ length: 8 }, (_, i) => (
            <span key={i} className={`home-connect-petal is-${i + 1}`} />
          ))}
        </div>
        <div className="contact-page-wrap home-connect-inner">
          <DeliveryPartners />
          <SocialConnect
            eyebrow="LET'S STAY CONNECTED"
            title="Follow the Flowers"
            text="Fresh blooms, thoughtful gifts, and little moments of joy."
            withYouTube
          />
        </div>
      </div>

      {/* NEWSLETTER */}
      <NewsletterSection />

      {/* LOVE & REVIEWS — last section, just above the footer: invitation to review us on Google
          (follows the active homepage theme) */}
      <LoveReviewsSection />
    </div>
  );
}

// The seasonal theme is scoped to the homepage (as on the original site).
export default function HomePage() {
  return (
    <HomeThemeProvider>
      <HomePageContent />
    </HomeThemeProvider>
  );
}
