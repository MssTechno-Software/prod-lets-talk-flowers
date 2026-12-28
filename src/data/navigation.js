// Navigation labels, page copy and delivery areas.
// Products, prices, category contents and category images always come from BigCommerce.
import { isWeddingEnabled, isWeddingPageEnabled } from '../config/websiteConfig.js';

// ---------------------------------------------------------------------------
// Delivery areas: header location picker, delivery page, contact page, home FAQ and structured data.
// Taken from the shipping zones that are switched ON in BigCommerce (Settings > Shipping, 28 December 2026);
// `zoneLabel` is the name of the zone there. Change this list when zones are switched on or off, together with
// public/llms.txt and '/delivery-areas' in src/seo/core.js. `postalCode` is only a sample from the area.
// Delivery fees are calculated by BigCommerce at checkout.

export const DELIVERY_LOCATIONS = [
  { city: 'Toronto (Downtown & Financial District)', province: 'ON', postalCode: 'M5H 2N2', zoneLabel: 'Toronto - Downtown Core / Financial District' },
  { city: 'Toronto (Midtown)', province: 'ON', postalCode: 'M4P 1E4', zoneLabel: 'Toronto - East York & Midtown' },
  { city: 'Toronto (West End & High Park)', province: 'ON', postalCode: 'M6R 2Z3', zoneLabel: 'Toronto - West End / York / High Park' },
  { city: 'East York', province: 'ON', postalCode: 'M4C 5R1', zoneLabel: 'Toronto - East York & Midtown' },
  { city: 'York', province: 'ON', postalCode: 'M6M 1V1', zoneLabel: 'Toronto - West End / York / High Park' },
  { city: 'North York', province: 'ON', postalCode: 'M2N 5N7', zoneLabel: 'Toronto - North York / Willowdale / Downsview' },
  { city: 'Scarborough', province: 'ON', postalCode: 'M1P 4P5', zoneLabel: 'Toronto - Scarborough' },
  { city: 'Etobicoke', province: 'ON', postalCode: 'M9A 1A1', zoneLabel: 'Toronto - Etobicoke' },
  { city: 'Mississauga', province: 'ON', postalCode: 'L5B 3C2', zoneLabel: 'Peel - Mississauga' },
  { city: 'Markham', province: 'ON', postalCode: 'L3R 9W3', zoneLabel: 'Markham Postal Codes' },
  { city: 'Vaughan', province: 'ON', postalCode: 'L4K 5Z5', zoneLabel: 'Vaughan Postal Codes' },
  { city: 'Pickering', province: 'ON', postalCode: 'L1V 6K7', zoneLabel: 'Pickering Postal Codes' },
  { city: 'Ajax', province: 'ON', postalCode: 'L1S 2H9', zoneLabel: 'Ajax Postal Codes' },
];

/** City names only (used by the delivery-areas page). */
export const CITIES = DELIVERY_LOCATIONS.map((l) => l.city);

export const SEARCH_PLACEHOLDER = "Search 'Holly', 'Girl Pinks', 'Blossom', 'Christmas'...";

// ---------------------------------------------------------------------------
// Category pages. key = URL path in this app = the category's BigCommerce URL.
// Only the page title/intro text lives here; the products shown are the live BigCommerce category
// contents. If BigCommerce doesn't return the category, the page says so — no product lists here.

/** The designed wedding pages, each with its own switch in `websiteConfig.weddings`. */
const WEDDING_PAGES = {
  // Wedding services: designed pages that also list the live BigCommerce subcategory.
  'weddings/arches': {
    name: 'Wedding Arches',
    description: 'Floral wedding arches in Toronto: rose and blossom arches, garden greenery and flowering canopies for ceremonies and receptions.',
  },
  'weddings/bridesmaids-bouquets': {
    name: 'Bridesmaids Bouquets',
    description: 'Bridesmaids bouquets in Toronto: hand-tied posies in blush, lilac and garden brights, designed to match the bride and the dresses.',
  },
  'weddings/ceremony-florals': {
    name: 'Ceremony Florals',
    description: 'Wedding ceremony florals in Toronto: aisle and pew flowers, altar arrangements and signing table designs.',
    sources: [{ path: 'weddings/cermony-florals', name: 'Ceremony Florals' }], // the category's URL in BigCommerce
  },
  // Wedding experiences (pages/WeddingsPage.jsx): editorial pages, no product listing of their own.
  'weddings/vivaha': {
    name: 'Vivaha',
    description: 'Hindu wedding florals: mandap decorations, marigold and jasmine garlands, bridal flowers and traditional ceremony decor.',
    sources: [],
  },
  'weddings/nikah': {
    name: 'Nikah',
    description: 'Muslim wedding florals: Nikah stage decorations, white bridal bouquets, floral arches and elegant arrangements.',
    sources: [],
  },
  'weddings/christian': {
    name: 'Christian Wedding',
    description: 'Christian wedding florals: church and altar flowers, aisle decor, bridal bouquets, bridal party flowers and reception centrepieces.',
    sources: [],
  },
  'weddings/mehndi': {
    name: 'Mehndi',
    description: 'Mehndi florals: floral jewellery, marigold decorations, stage backdrops and bridal accessories for the pre-wedding celebration.',
    sources: [],
  },
};
const ENABLED_WEDDING_PAGES = Object.fromEntries(
  Object.entries(WEDDING_PAGES).filter(([path]) => isWeddingPageEnabled(path.replace('weddings/', ''))),
);
/** `path` while that wedding page is on, else the page that offers the same service. */
const weddingLink = (path, otherwise) => (ENABLED_WEDDING_PAGES[path] ? `/${path}` : otherwise);

export const CATEGORIES = {
  'christmas-holidays': {
    name: 'Christmas Holidays',
    description:
      'Evergreen centerpieces, ruby amaryllis and festive arrangements, handcrafted and delivered across Toronto & the GTA.',
  },
  'our-summer-collection': { name: 'Our Summer Collection', description: 'Bright garden blooms and sunny bouquets.' },
  'shop-all': { name: 'Shop All', description: 'Every arrangement in the shop.', allProducts: true },
  birthday: { name: 'Birthday', description: 'Cheerful bouquets to make their day.' },
  anniversary: { name: 'Anniversary', description: 'Romantic arrangements to celebrate the years together.' },
  // No BigCommerce category of its own: shows the live Valentines and Anniversary products.
  'love-and-romance': {
    name: 'Love & Romance',
    description: 'Roses and romantic arrangements for the one you love.',
    sources: [{ path: 'valentines', name: 'Valentines' }, { path: 'anniversary', name: 'Anniversary' }],
  },
  'new-baby': { name: 'New Baby', description: 'Soft, sweet blooms to welcome the little one.' },
  corporate: { name: 'Corporate', description: 'Arrangements for offices, events and clients.' },

  thanksgiving: { name: 'Thanksgiving', description: 'Warm autumn tones for the harvest table.' },
  easter: { name: 'Easter', description: 'Fresh spring flowers for Easter.' },
  'diwali-flowers': { name: 'Diwali Flowers', description: 'Vibrant flowers for the festival of lights.' },
  'eid-flowers': { name: 'Eid Flowers', description: 'Elegant arrangements to celebrate Eid.' },
  weddings: { name: 'Weddings', description: 'Bridal bouquets, ceremony and reception florals designed with you.' },
  ...ENABLED_WEDDING_PAGES,
  sympathy: { name: 'Sympathy', description: 'Gentle arrangements to honour a life and comfort those close to it.' },
  funerals: { name: 'Funerals', description: 'Wreaths, sprays and tributes for the service.' },
};

/**
 * Old addresses and the page that replaced each one. The app redirects them (App.jsx, WeddingsPage),
 * the server answers 301 (server/seoPage.js) and the sitemap leaves them out.
 */
export const MOVED_PATHS = {
  '/valentines': '/love-and-romance',
  '/romance': '/love-and-romance',
  '/congratulations': '/occasions',
  '/thank-you': '/thanksgiving',
  // The category's URL in BigCommerce is misspelled.
  ...(isWeddingPageEnabled('ceremony-florals') && { '/weddings/cermony-florals': '/weddings/ceremony-florals' }),
};

const item = (path) => ({ label: CATEGORIES[path].name, href: `/${path}` });

// Category groups (a page made of several categories) and single-category listings.
// `group` = page combining its `items`; `category` = one BigCommerce category; `page` = info page.
export const CATEGORY_TABS = [
  { label: 'Christmas Holidays', href: '/christmas-holidays', category: 'christmas-holidays', variant: 'highlight' },
  { label: 'Summer Collection', href: '/our-summer-collection', category: 'our-summer-collection' },
  {
    label: 'Occasions',
    href: '/occasions',
    group: true,
    description: 'The right flowers for birthdays, anniversaries and everything in between.',
    items: [
      'birthday',
      'anniversary',
      'love-and-romance',
      'new-baby',
      'corporate',
    ].map(item),
  },
  {
    label: 'Holidays',
    href: '/holidays',
    group: true,
    description: 'Flowers for every celebration through the year.',
    items: ['thanksgiving', 'easter', 'diwali-flowers', 'eid-flowers'].map(item),
  },
  ...Object.keys(CATEGORIES)
    .filter((path) => /^weddings(\/|$)/.test(path))
    .map((path) => ({ ...item(path), category: path })),
  {
    label: 'Sympathy, Funerals & Condolence',
    href: '/sympathy-funerals',
    group: true,
    description: 'Funeral flowers, condolence bouquets and memorial wreaths to honour a life and comfort those who grieve.',
    items: ['sympathy', 'funerals'].map(item),
  },
  { label: 'Shop All', href: '/shop-all', category: 'shop-all' },
];

const WEDDING_LINKS = CATEGORY_TABS.filter((t) => t.href.startsWith('/weddings/'));
// The original /weddings listing shows BigCommerce's own subcategories (see CategoryPage), not the new pages.
const WEDDINGS_PAGE_LINKS = isWeddingEnabled('mainPage') ? WEDDING_LINKS : [];

const toSources = (path) =>
  CATEGORIES[path].sources ?? [{ path, name: CATEGORIES[path].name, allProducts: Boolean(CATEGORIES[path].allProducts) }];

/**
 * Describes the listing page at `path` ('birthday', 'occasions', …), or undefined if the app
 * doesn't know it (it may still be a BigCommerce category — CategoryPage checks).
 * `sources` = the categories whose products are shown (several for a group page).
 */
export const getCategory = (path) => {
  const group = CATEGORY_TABS.find((t) => t.group && t.href === `/${path}`);
  if (group) {
    const children = group.items.map((i) => ({ label: i.label, path: i.href.slice(1) }));
    return {
      label: group.label,
      path,
      description: group.description,
      parent: null,
      children,
      sources: children.flatMap((c) => toSources(c.path)),
    };
  }
  const cat = CATEGORIES[path];
  if (!cat) return undefined;
  const parentTab = path.startsWith('weddings/')
    ? { ...item('weddings'), items: WEDDING_LINKS }
    : CATEGORY_TABS.find((t) => t.group && t.items.some((i) => i.href === `/${path}`));
  const siblings = path === 'weddings' ? WEDDINGS_PAGE_LINKS : (parentTab?.items ?? []);
  return {
    label: cat.name,
    path,
    description: cat.description,
    parent: parentTab ? { label: parentTab.label, path: parentTab.href.slice(1) } : null,
    children: siblings.map((i) => ({ label: i.label, path: i.href.slice(1) })),
    sources: toSources(path),
  };
};

// ---------------------------------------------------------------------------
// Header navigation + mega menus (design from the original site, links mapped to this store).
//
// A column's `live` entry fills it with products from that BigCommerce category (name + live price),
// `offset`/`limit` pick which ones. `featuredCard.liveImage` uses the first product photo of that
// category; `featuredCard.image` is a static brand photo.

// The Weddings menu follows `websiteConfig.weddings.megaMenu`. Off: the original menu, whichever wedding
// pages are on. On: the new menu, which lists only the pages that are on.
const NEW_WEDDING_MENU = isWeddingEnabled('megaMenu');
const menuLink = (path, otherwise) => (NEW_WEDDING_MENU ? weddingLink(path, otherwise) : otherwise);

const WEDDING_SERVICES_COLUMN = {
  heading: 'Wedding Services',
  links: [
    { label: 'All Wedding Florals', to: '/weddings' },
    { label: 'Arches', to: menuLink('weddings/arches', '/events#ceremony-and-reception') },
    { label: 'Bridesmaids Bouquets', to: menuLink('weddings/bridesmaids-bouquets', '/events#bridesmaids-bouquets') },
    { label: 'Ceremony Florals', to: menuLink('weddings/ceremony-florals', '/events#ceremony-and-reception') },
    { label: 'Events & Custom Quotes', to: '/events', badge: 'Enquire Now' },
  ],
};

// `cards` = photo links, one per wedding experience page (`image` = key in weddingPhotos.js).
const WEDDING_EXPERIENCES_COLUMN = {
  heading: 'Wedding Experiences',
  cards: [
    { label: 'Vivaha', note: 'Hindu Wedding', to: '/weddings/vivaha', image: 'garlandedCoupleSmall' },
    { label: 'Nikah', note: 'Muslim Wedding', to: '/weddings/nikah', image: 'nikahSeatsSmall' },
    { label: 'Christian', note: 'Church Wedding', to: '/weddings/christian', image: 'churchPewsSmall' },
    { label: 'Mehndi', note: 'Pre-Wedding', to: '/weddings/mehndi', image: 'hennaMarigoldSmall' },
  ].filter((card) => weddingLink(card.to.slice(1))),
};
const SHOW_EXPERIENCES = NEW_WEDDING_MENU && WEDDING_EXPERIENCES_COLUMN.cards.length > 0;

export const MAIN_NAV_ITEMS = [
  {
    id: 'christmas',
    label: 'Christmas Holidays',
    to: '/christmas-holidays',
    hasDropdown: false,
    isFeaturedHoliday: true,
  },
  {
    id: 'flowers',
    label: 'Flowers',
    to: '/shop-all',
    hasDropdown: true,
    featuredCard: {
      title: 'Fresh Daily Danforth Blooms',
      subtitle: 'Hand-tied bouquets, vase arrangements, roses, lilies, tulips & orchids in CAD.',
      cta: 'Shop All Flowers',
      to: '/shop-all',
      liveImage: 'shop-all',
    },
    // BigCommerce has no style / flower-type / colour categories: these links run a live store search.
    columns: [
      {
        heading: 'By Style',
        links: [
          { label: 'Shop All Flowers', to: '/shop-all' },
          { label: 'Hand-Tied Bouquets', to: '/search?q=bouquet' },
          { label: 'Signature Reserve', to: '/shop-all?sort=price-desc' },
        ],
      },
      {
        heading: 'By Flower Type',
        links: [
          { label: 'Orchids', to: '/search?q=orchid' },
          { label: 'Fresh Tulips', to: '/search?q=tulips' },
        ],
      },
      {
        heading: 'By Colour',
        links: [
          { label: 'Pink & Blush Flowers', to: '/search?q=pink' },
          { label: 'Crimson Red Flowers', to: '/search?q=red' },
          { label: 'White & Ivory Flowers', to: '/search?q=white' },
          { label: 'Pastel Mix', to: '/search?q=pastel' },
        ],
      },
    ],
  },
  {
    id: 'occasions',
    label: 'Occasions',
    to: '/occasions',
    hasDropdown: true,
    featuredCard: {
      title: 'Flowers For Every Moment',
      subtitle: 'Birthday surprises, romantic anniversaries, new baby & heartfelt thank-yous.',
      cta: 'Browse Occasions',
      to: '/occasions',
     image: 'pinkBouquet',  
      },
    columns: [
      {
        heading: 'Celebrations',
        links: [
          { label: 'Birthday', to: '/birthday' },
          { label: 'Anniversary', to: '/anniversary' },
          { label: 'Love & Romance', to: '/love-and-romance' },
          { label: 'New Baby', to: '/new-baby' },
        ],
      },
      {
        heading: 'Thoughtful Gestures',
        links: [
          { label: 'Corporate', to: '/corporate' },
          { label: 'Sympathy, Funerals & Condolence', to: '/sympathy-funerals' },
          { label: 'Floral Gift Cards', to: '/gift-cards' },
        ],
      },
      {
        heading: 'Holidays',
        links: [
          { label: 'Thanksgiving', to: '/thanksgiving' },
          { label: 'Easter', to: '/easter' },
          { label: 'Diwali Flowers', to: '/diwali-flowers' },
          { label: 'Eid Flowers', to: '/eid-flowers' },
        ],
      },
    ],
  },
  {
    id: 'weddings',
    label: 'Weddings',
    to: '/weddings',
    hasDropdown: true,
    featuredCard: NEW_WEDDING_MENU
      ? {
          title: 'Celebrate Your Wedding',
          subtitle: 'Beautiful floral experiences for every tradition, every ceremony and every unforgettable moment.',
          cta: 'Explore Weddings',
          to: '/weddings',
          image: 'weddingHinduMandap',
        }
      : {
          title: 'Bespoke Wedding Florals',
          subtitle: 'Bridal bouquets, Hindu Mandaps, Muslim Nikah stages & reception styling.',
          cta: 'Explore Events & Request a Quote',
          to: '/events',
          image: 'weddingHinduMandap',
        },
    stacked: true, // one column per row
    columns: [WEDDING_SERVICES_COLUMN, ...(SHOW_EXPERIENCES ? [WEDDING_EXPERIENCES_COLUMN] : [])],
  },
  { id: 'sympathy', label: 'Sympathy', to: '/sympathy-funerals', hasDropdown: false },
  // Blog posts are published in BigCommerce Admin (Storefront › Blog) and listed live on /blog.
  { id: 'blog', label: 'Blogs', to: '/blog', hasDropdown: false },
  { id: 'gallery', label: 'Flower Gallery', to: '/flower-gallery', hasDropdown: false },
  {
    id: 'about',
    label: 'About Us',
    to: '/about-us',
    hasDropdown: true,
    featuredCard: {
      title: '803 Danforth Ave, Toronto',
      subtitle: 'Family-owned Toronto florist crafting fresh floral art daily.',
      cta: 'Contact & Visit Us',
      to: '/contact-us',
      image: 'aboutAtelierStudio',
    },
    columns: [
      {
        heading: "Let's Talk Flowers",
        links: [
          { label: 'About Us & Our Story', to: '/about-us' },
          { label: 'Our Floral Artistry', to: '/about-us#artistry' },
          { label: 'Visit Our Studio', to: '/contact-us' },
          { label: 'Request a Custom Quote', to: '/events' },
        ],
      },
    ],
  },
];

// Footer link columns (original design; links mapped to this store's pages).
export const FOOTER_COLUMNS = [
  {
    heading: 'Shop Flowers',
    links: [
      { label: 'Christmas Holidays', to: '/christmas-holidays' },
      { label: 'Our Summer Collection', to: '/our-summer-collection' },
      { label: 'All Flowers', to: '/shop-all' },
      { label: 'Luxury Roses', to: '/search?q=roses' },
      { label: 'Orchids', to: '/search?q=orchid' },
    ],
  },
  {
    heading: 'Events & Sympathy',
    links: [
      { label: 'Weddings & Events', to: '/weddings' },
      // While its wedding page is off, each of these florals is a service on the Events page.
      { label: 'Hindu Wedding Florals', to: weddingLink('weddings/vivaha', '/events') },
      { label: 'Muslim Wedding Florals', to: weddingLink('weddings/nikah', '/events') },
      ...(isWeddingPageEnabled('christian') ? [{ label: 'Christian Wedding Florals', to: '/weddings/christian' }] : []),
      { label: 'Sympathy, Funerals & Condolence', to: '/sympathy-funerals' },
      { label: 'Personalized Quote', to: '/events' },
    ],
  },
  {
    heading: 'Our Boutique',
    links: [
      { label: 'About Us & Story', to: '/about-us' },
      { label: 'Flower Gallery', to: '/flower-gallery' },
      { label: 'Floral Gift Cards', to: '/gift-cards' },
      { label: 'Contact & Visit Us', to: '/contact-us' },
    ],
  },
  {
    heading: 'Customer Care',
    links: [
      { label: 'Delivery Price & Time', to: '/delivery-areas' },
      { label: 'Delivery & Return Policy', to: '/policies/returns-policy' },
      { label: 'Privacy Policy', to: '/policies/privacy-policy' },
      { label: 'FAQs', to: '/policies/faqs' },
    ],
  },
];
