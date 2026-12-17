// Navigation labels, page copy and delivery areas.
// Products, prices, category contents and category images always come from BigCommerce.

// ---------------------------------------------------------------------------
// Delivery areas (header location picker). Delivery fees are calculated by BigCommerce at checkout.

export const DELIVERY_LOCATIONS = [
  { city: 'Toronto (Danforth & Downtown)', province: 'ON', postalCode: 'M4J 1L2', zoneLabel: 'Same-Day Studio Delivery' },
  { city: 'North York', province: 'ON', postalCode: 'M2N 5N7', zoneLabel: 'Same-Day Toronto Delivery' },
  { city: 'Scarborough', province: 'ON', postalCode: 'M1P 4P5', zoneLabel: 'Same-Day Toronto Delivery' },
  { city: 'Etobicoke', province: 'ON', postalCode: 'M9A 1A1', zoneLabel: 'Same-Day Toronto Delivery' },
  { city: 'Mississauga', province: 'ON', postalCode: 'L5B 3C2', zoneLabel: 'GTA Express Delivery' },
  { city: 'Markham', province: 'ON', postalCode: 'L3R 9W3', zoneLabel: 'GTA Express Delivery' },
  { city: 'Vaughan', province: 'ON', postalCode: 'L4K 5Z5', zoneLabel: 'GTA Express Delivery' },
  { city: 'Richmond Hill', province: 'ON', postalCode: 'L4C 3B5', zoneLabel: 'GTA Express Delivery' },
  { city: 'Oakville', province: 'ON', postalCode: 'L6H 1A1', zoneLabel: 'GTA Express Delivery' },
  { city: 'Brampton', province: 'ON', postalCode: 'L6T 4E5', zoneLabel: 'GTA Express Delivery' },
];

/** City names only (used by the delivery-areas page). */
export const CITIES = DELIVERY_LOCATIONS.map((l) => l.city);

export const SEARCH_PLACEHOLDER = "Search 'Holly', 'Girl Pinks', 'Blossom', 'Christmas'...";

// ---------------------------------------------------------------------------
// Category pages. key = URL path in this app = the category's BigCommerce URL.
// Only the page title/intro text lives here; the products shown are the live BigCommerce category
// contents. If BigCommerce doesn't return the category, the page says so — no product lists here.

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
  congratulations: { name: 'Congratulations', description: 'Celebrate big news and new chapters.' },
  'new-baby': { name: 'New Baby', description: 'Soft, sweet blooms to welcome the little one.' },
  corporate: { name: 'Corporate', description: 'Arrangements for offices, events and clients.' },

  thanksgiving: { name: 'Thanksgiving', description: 'Warm autumn tones for the harvest table.' },
  valentines: { name: 'Valentines', description: 'Roses and romance for the one you love.' },
  easter: { name: 'Easter', description: 'Fresh spring flowers for Easter.' },
  'diwali-flowers': { name: 'Diwali Flowers', description: 'Vibrant flowers for the festival of lights.' },
  'eid-flowers': { name: 'Eid Flowers', description: 'Elegant arrangements to celebrate Eid.' },
  weddings: { name: 'Weddings', description: 'Bridal bouquets, ceremony and reception florals designed with you.' },
  sympathy: { name: 'Sympathy', description: 'Gentle arrangements to honour a life and comfort those close to it.' },
  funerals: { name: 'Funerals', description: 'Wreaths, sprays and tributes for the service.' },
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
      'congratulations',
      'new-baby',
      'corporate',
    ].map(item),
  },
  {
    label: 'Holidays',
    href: '/holidays',
    group: true,
    description: 'Flowers for every celebration through the year.',
    items: ['thanksgiving', 'valentines', 'easter', 'diwali-flowers', 'eid-flowers'].map(item),
  },
  { label: 'Weddings', href: '/weddings', category: 'weddings' },
  {
    label: 'Sympathy & Funerals',
    href: '/sympathy-funerals',
    group: true,
    description: 'Gentle arrangements to honour a life and comfort those close to it.',
    items: ['sympathy', 'funerals'].map(item),
  },
  { label: 'Shop All', href: '/shop-all', category: 'shop-all' },
];

const toSource = (path) => ({ path, name: CATEGORIES[path].name, allProducts: Boolean(CATEGORIES[path].allProducts) });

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
      sources: children.map((c) => toSource(c.path)),
    };
  }
  const cat = CATEGORIES[path];
  if (!cat) return undefined;
  const parentTab = CATEGORY_TABS.find((t) => t.group && t.items.some((i) => i.href === `/${path}`));
  return {
    label: cat.name,
    path,
    description: cat.description,
    parent: parentTab ? { label: parentTab.label, path: parentTab.href.slice(1) } : null,
    children: parentTab ? parentTab.items.map((i) => ({ label: i.label, path: i.href.slice(1) })) : [],
    sources: [toSource(path)],
  };
};

// ---------------------------------------------------------------------------
// Header navigation + mega menus (design from the original site, links mapped to this store).
//
// A column's `live` entry fills it with products from that BigCommerce category (name + live price),
// `offset`/`limit` pick which ones. `featuredCard.liveImage` uses the first product photo of that
// category; `featuredCard.image` is a static brand photo.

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
          { label: 'Romance', to: '/romance' },
          { label: 'Congratulations', to: '/congratulations' },
          { label: 'New Baby', to: '/new-baby' },
        ],
      },
      {
        heading: 'Thoughtful Gestures',
        links: [
          { label: 'Corporate', to: '/corporate' },
          { label: 'Sympathy & Condolence', to: '/sympathy-funerals' },
          { label: 'Floral Gift Cards', to: '/gift-cards' },
        ],
      },
      {
        heading: 'Holidays',
        links: [
          { label: 'Thanksgiving', to: '/thanksgiving' },
         { label: 'Love & Romance', to: '/valentines' },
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

  featuredCard: {
    title: 'Bespoke Wedding Florals',
    subtitle:
      'Bridal bouquets, Hindu Mandaps, Muslim Nikah stages & reception styling.',
    cta: 'Explore Events & Request a Quote',
    to: '/events',
    image: 'weddingHinduMandap',
  },

  columns: [
    {
      heading: 'Wedding Services',
      links: [
        {
          label: 'All Wedding Florals',
          to: '/weddings',
        },
        {
          label: 'Arches',
          to: '/events#ceremony-and-reception',
        },
        {
          label: 'Bridesmaids Bouquets',
          to: '/events#bridesmaids-bouquets',
        },
        {
          label: 'Ceremony Florals',
          to: '/events#ceremony-and-reception',
        },
        {
          label: 'Events & Custom Quotes',
          to: '/events',
          badge: 'Enquire Now',
        },
      ],
    },
  ],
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
      // Hindu & Muslim wedding florals are services on the Events page (no BigCommerce category exists for them).
      { label: 'Hindu Wedding Florals', to: '/events' },
      { label: 'Muslim Wedding Florals', to: '/events' },
      { label: 'Sympathy & Funerals', to: '/sympathy-funerals' },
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
