// The home page's "Shop By Occasion" cards. Needed twice: by the page itself (src/pages/HomePage.jsx)
// and by the HTML it is first served with, for crawlers that don't run JavaScript (src/seo/core.js).
// Plain data only (no image imports), so Node can read it too: `photo` is a key of MEDIA (./media.js)
// and of OCCASION_PHOTOS below.
import { isWeddingEnabled } from '../config/websiteConfig.js';

/** The card photos: file in src/assets/images/brand, real pixel size, and what the photo shows. */
export const OCCASION_PHOTOS = {
  pinkBouquet: {
    file: 'editorial-pink-bouquet.webp',
    width: 896,
    height: 1200,
    alt: 'Red roses, pink peonies, carnations and white lilies in a glass vase with a burgundy ribbon',
  },
  liliesRoses: {
    file: 'editorial-lilies-roses.webp',
    width: 896,
    height: 1200,
    alt: 'Hand-tied bouquet of pink garden roses, white lilies and burgundy hydrangea with a blush ribbon',
  },
  amaryllis: {
    file: 'editorial-amaryllis.webp',
    width: 1254,
    height: 1254,
    alt: 'Red amaryllis, poinsettia, berries and evergreens in a ruby glass vase',
  },
  blushBouquet: {
    file: 'editorial-blush-bouquet.webp',
    width: 896,
    height: 1200,
    alt: 'Blush roses, peach ranunculus and orange spray roses wrapped in pink paper with a silk ribbon',
  },
  weddingHinduMandap: {
    file: 'wedding-hindu-mandap.webp',
    width: 1376,
    height: 768,
    alt: 'Hindu wedding mandap with marigold garlands, red roses and white hanging flowers',
  },
  orchids: {
    file: 'editorial-orchids.webp',
    width: 1200,
    height: 896,
    alt: 'White and pale pink phalaenopsis orchids in a beige ceramic pot',
  },
  bridalBouquet: {
    file: 'editorial-bridal-bouquet.webp',
    width: 1200,
    height: 896,
    alt: 'White garden roses and blush ranunculus with trailing eucalyptus, tied with a silk ribbon',
  },
  bannerSympathyWhite: {
    file: 'banner-sympathy-white.webp',
    width: 1376,
    height: 768,
    alt: 'Standing sympathy spray of white lilies, roses and hydrangea on a wooden easel',
  },
};

const SHOW_WEDDINGS_CARD = isWeddingEnabled('homeCard');
// The store has no Thank You category of its own: its flowers are on the Thanksgiving page.
const THANK_YOU_CARD = { id: 'thank-you', name: 'Thank You', photo: 'orchids', to: '/thanksgiving' };

// Navigation cards: they remain visible independently of the BigCommerce category tree.
const HOME_OCCASIONS = [
  { id: 'birthday', name: 'Birthday', photo: 'pinkBouquet', to: '/birthday' },
  { id: 'anniversary', name: 'Anniversary', photo: 'liliesRoses', to: '/anniversary' },
  { id: 'christmas-holidays', name: 'Christmas Holidays', photo: 'amaryllis', badge: 'PRE-ORDER', to: '/christmas-holidays' },
  { id: 'romance', name: 'Love & Romance', photo: 'blushBouquet', to: '/love-and-romance' },
  // The Weddings card (websiteConfig.weddings.homeCard) takes this slot, and Thank You follows Sympathy.
  SHOW_WEDDINGS_CARD ? { id: 'weddings', name: 'Weddings', photo: 'weddingHinduMandap', to: '/weddings' } : THANK_YOU_CARD,
  { id: 'new-baby', name: 'New Baby', photo: 'pinkBouquet', to: '/new-baby' },
  { id: 'corporate', name: 'Corporate', photo: 'bridalBouquet', to: '/corporate' },
  { id: 'sympathy-funerals', name: 'Sympathy, Funerals & Condolence', photo: 'bannerSympathyWhite', to: '/sympathy-funerals' },
  ...(SHOW_WEDDINGS_CARD ? [THANK_YOU_CARD] : []),
  { id: 'thanksgiving', name: 'Thanksgiving', photo: 'amaryllis', to: '/thanksgiving' },
  { id: 'easter', name: 'Easter', photo: 'blushBouquet', to: '/easter' },
  { id: 'eid-flowers', name: 'Eid Flowers', photo: 'bridalBouquet', to: '/eid-flowers' },
];

/**
 * The eight cards on the page. The Christmas Holidays card is seasonal; outside the Christmas theme
 * the next existing occasion takes its slot.
 */
export const homeOccasionCards = (isChristmasTheme) =>
  (isChristmasTheme ? HOME_OCCASIONS : HOME_OCCASIONS.filter((o) => o.id !== 'christmas-holidays')).slice(0, 8);
