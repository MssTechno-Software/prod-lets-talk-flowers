
// Home hero slides — text and images exactly as on the original site.
// Product names + prices in a slide's footer line are taken live from BigCommerce
// (`liveFooter` = category whose first products are listed).
// If that category is unavailable, `footerNote` is shown.

import heroChristmasFlorals from '../assets/images/hero/hero_christmas_florals.png';
import heroChristmasFloralsWebp from '../assets/images/hero/hero_christmas_florals.webp';

import heroChristmasHandheld from '../assets/images/hero/hero_christmas_handheld.png';
import heroChristmasHandheldWebp from '../assets/images/hero/hero_christmas_handheld.webp';

import heroChristmasGiftSanta from '../assets/images/hero/hero_christmas_gift_santa.png';
import heroChristmasGiftSantaWebp from '../assets/images/hero/hero_christmas_gift_santa.webp';

import heroNewYearBouquet from '../assets/images/hero/hero_new_year_bouquet.png';
import heroNewYearBouquetWebp from '../assets/images/hero/hero_new_year_bouquet.webp';

import heroNewYearCleanBanner from '../assets/images/hero/hero_new_year_clean_banner.png';
import heroNewYearCleanBannerWebp from '../assets/images/hero/hero_new_year_clean_banner.webp';

import heroBirthday from '../assets/images/hero/hero_birthday.png';
import heroBirthdayWebp from '../assets/images/hero/hero_birthday.webp';

import heroWeddingFlorals from '../assets/images/hero/hero_wedding_florals.png';
import heroWeddingFloralsWebp from '../assets/images/hero/hero_wedding_florals.webp';

import heroAtelierEditorial from '../assets/images/hero/hero_atelier_editorial.jpg';
import heroAtelierEditorialWebp from '../assets/images/hero/hero_atelier_editorial.webp';

// New romantic hero images
import heroValentines from '../assets/images/hero/hero_valentines.png';
import heroJustBecause from '../assets/images/hero/hero_just_because.png';


// =====================================================
// HERO IMAGE REGISTRY
// =====================================================

export const HERO_IMAGES = {
  heroChristmasFlorals: {
    src: heroChristmasFlorals,
    webp: heroChristmasFloralsWebp,
  },

  heroChristmasHandheld: {
    src: heroChristmasHandheld,
    webp: heroChristmasHandheldWebp,
  },

  heroChristmasGiftSanta: {
    src: heroChristmasGiftSanta,
    webp: heroChristmasGiftSantaWebp,
  },

  heroNewYearBouquet: {
    src: heroNewYearBouquet,
    webp: heroNewYearBouquetWebp,
  },

  heroNewYearCleanBanner: {
    src: heroNewYearCleanBanner,
    webp: heroNewYearCleanBannerWebp,
  },

  heroBirthdayEditorial: {
    src: heroBirthday,
    webp: heroBirthdayWebp,
  },

  heroWeddingEditorial: {
    src: heroWeddingFlorals,
    webp: heroWeddingFloralsWebp,
  },

  heroAtelierEditorial: {
    src: heroAtelierEditorial,
    webp: heroAtelierEditorialWebp,
  },

  heroValentines: {
    src: heroValentines,
  },

  heroJustBecause: {
    src: heroJustBecause,
  },
};


// =====================================================
// THEME OFF — ORIGINAL HERO SLIDES
// Christmas is skipped when Christmas theme is OFF.
// =====================================================

export const ORIGINAL_HERO_SLIDES = [
  {
    id: 'christmas',
    eyebrow: 'CHRISTMAS HOLIDAYS · PRE-ORDER NOW',
    heading: 'Christmas Holidays, In Bloom',
    description:
      'Handcrafted Canadian evergreen centerpieces, ruby amaryllis, and festive poinsettia arrangements delivered fresh across Toronto & the GTA.',
    cta: 'Shop Christmas Holidays',
    to: '/christmas-holidays',
    liveFooter: 'christmas-holidays',
    footerNote: 'Holly · Yuletide · Warm Wishes · Santa Baby',
  },

  {
    id: 'summer',
    eyebrow: 'OUR SUMMER COLLECTION',
    heading: 'Signature Blush & Pink Blooms',
    description:
      'Discover our most-loved Toronto bouquets — Girl Pinks, Blossom, Bloom Theory, and Subliminal luxury roses wrapped fresh on Danforth Ave.',
    cta: 'Shop Summer Collection',
    to: '/our-summer-collection',
    footerNote: 'Same-Day Toronto & GTA Delivery',
  },

  {
    id: 'birthday',
    eyebrow: 'BIRTHDAY & CELEBRATION FLORALS',
    heading: 'Birthday, Beautifully Gifted',
    description:
      'Bright pastel roses, ruffled peonies, and fragrant lilies crafted to celebrate every milestone with effortless floral elegance.',
    cta: 'Shop Birthday Flowers',
    to: '/birthday',
    footerNote: 'Hand-Tied Daily at 803 Danforth Ave · Free Handwritten Card',
  },

  {
    id: 'weddings',
    eyebrow: 'TORONTO & GTA WEDDINGS',
    heading: 'Timeless Wedding Artistry',
    description:
      'Bespoke bridal bouquets, ceremony arches, Hindu Mandaps, and Muslim Nikah floral installations tailored to your celebration.',
    cta: 'Explore Weddings',
    to: '/weddings',
    footerNote: 'Complimentary Consultations · Call +1 (437) 247-2958',
  },

  {
    id: 'valentines',
    image: 'heroValentines',
    eyebrow: 'VALENTINE’S DAY · MADE WITH LOVE',
    heading: 'Let Love Bloom Beautifully',
    description:
      'Celebrate every kind of love with romantic red roses, delicate blush bouquets and thoughtfully handcrafted floral arrangements made to create unforgettable moments.',
    cta: 'Shop Valentine’s Day Flowers',
    to: '/love-and-romance',
    footerNote: 'Romantic Roses · Thoughtful Gifts · Same-Day Toronto Delivery',
  },

  {
    id: 'just-because',
    image: 'heroJustBecause',
    eyebrow: 'SAY IT WITH FLOWERS · MAKE IT ROMANTIC',
    heading: 'A Bouquet Full of Love',
    description:
      'Some feelings are too beautiful for words. Surprise the one you love with romantic roses, heartfelt floral gifts and a beautiful gesture that says “I Love You”. Make your proposal, anniversary or special moment unforgettable.',
    cta: 'Find the Perfect Bouquet',
    to: '/love-and-romance',
    footerNote: 'Romantic Roses · Love Proposals · Heartfelt Surprises',
  },
];


// =====================================================
// THEME ON — CHRISTMAS + NEW YEAR + ROMANTIC SLIDES
// =====================================================

export const SEASONAL_HERO_SLIDES = [
  {
    id: 'christmas',
    image: 'heroChristmasFlorals',
    eyebrow: 'CHRISTMAS HOLIDAYS · PRE-ORDER NOW',
    heading: 'Christmas Holidays, In Bloom',
    description:
      'Handcrafted Canadian evergreen centerpieces, ruby amaryllis, and festive poinsettia arrangements delivered fresh across Toronto & the GTA.',
    cta: 'Shop Christmas Holidays',
    to: '/christmas-holidays',
    liveFooter: 'christmas-holidays',
    footerNote: 'Holly · Yuletide · Warm Wishes · Santa Baby',
  },

  {
    id: 'christmas-celebration',
    image: 'heroChristmasHandheld',
    eyebrow: 'CELEBRATE THE MAGIC OF CHRISTMAS',
    heading: 'Festive Blooms & Beautiful Moments',
    description:
      'Bring home the magic of Christmas with elegant festive bouquets, seasonal flowers and handcrafted floral arrangements.',
    cta: 'Explore Christmas Flowers',
    to: '/christmas-holidays',
    footerNote: 'Beautifully Handcrafted · Fresh Seasonal Florals',
  },

  {
    id: 'christmas-gifting',
    image: 'heroChristmasGiftSanta',
    eyebrow: 'CHRISTMAS FLOWER GIFTS',
    heading: 'Make Christmas Bloom With Love',
    description:
      'Share the joy of the season with thoughtful floral gifts, festive centerpieces and beautiful Christmas arrangements.',
    cta: 'Shop Christmas Gifts',
    to: '/christmas-holidays',
    footerNote: 'Thoughtful Gifts · Beautiful Festive Arrangements',
  },

  {
    id: 'new-year',
    image: 'heroNewYearBouquet',
    eyebrow: 'WELCOME THE NEW YEAR',
    heading: 'A Beautiful New Beginning',
    description:
      'Celebrate fresh beginnings with elegant flowers and beautiful floral arrangements for the year ahead.',
    cta: 'Explore New Year Flowers',
    to: '/shop-all',
    footerNote: 'Fresh Beginnings · Elegant Floral Collections',
  },

  {
    id: 'new-year-celebration',
    image: 'heroNewYearCleanBanner',
    eyebrow: 'NEW YEAR FLORAL CELEBRATIONS',
    heading: 'Let Every New Beginning Bloom',
    description:
      'Welcome the year ahead with timeless flowers, thoughtful floral gifts and a touch of celebration.',
    cta: 'Shop New Year Collection',
    to: '/shop-all',
    footerNote: 'Celebrate New Beginnings · Toronto & GTA Delivery',
  },

  // Valentine's — blush pink and romantic floral collection
  {
    id: 'valentines',
    image: 'heroValentines',
    eyebrow: 'VALENTINE’S DAY · MADE WITH LOVE',
    heading: 'Let Love Bloom Beautifully',
    description:
      'Celebrate every kind of love with romantic red roses, delicate blush bouquets and thoughtfully handcrafted floral arrangements made to create unforgettable moments.',
    cta: 'Shop Valentine’s Day Flowers',
    to: '/love-and-romance',
    footerNote: 'Romantic Roses · Thoughtful Gifts · Same-Day Toronto Delivery',
  },

  // Just Because — romantic gestures and proposals
  {
    id: 'just-because',
    image: 'heroJustBecause',
    eyebrow: 'SAY IT WITH FLOWERS · MAKE IT ROMANTIC',
    heading: 'A Bouquet Full of Love',
    description:
      'Some feelings are too beautiful for words. Surprise the one you love with romantic roses, heartfelt floral gifts and a beautiful gesture that says “I Love You”. Make your proposal, anniversary or special moment unforgettable.',
    cta: 'Find the Perfect Bouquet',
    to: '/love-and-romance',
    footerNote: 'Romantic Roses · Love Proposals · Heartfelt Surprises',
  },
];

// =====================================================
// NEW YEAR THEME — fireworks celebration hero
// Same layout and CTA destinations as the New Year slides above; celebration copy.
// =====================================================

export const NEW_YEAR_HERO_SLIDES = [
  {
    id: 'new-year',
    image: 'heroNewYearBouquet',
    eyebrow: 'NEW YEAR’S EVE · CELEBRATE IN BLOOM',
    heading: 'Ring In The New Year, Beautifully',
    description:
      'Champagne-toned roses, luminous lilies and celebration-ready centrepieces, hand-crafted at 803 Danforth Ave and delivered across Toronto & the GTA.',
    cta: 'Explore New Year Flowers',
    to: '/shop-all',
    footerNote: 'Midnight-Ready Centrepieces · Same-Day Toronto & GTA Delivery',
  },

  {
    id: 'new-year-celebration',
    image: 'heroNewYearCleanBanner',
    eyebrow: 'A TOAST TO FRESH BEGINNINGS',
    heading: 'Let Every New Beginning Bloom',
    description:
      'Raise a glass to the year ahead with timeless flowers, thoughtful floral gifts and a sparkle of celebration for everyone you love.',
    cta: 'Shop New Year Collection',
    to: '/shop-all',
    footerNote: 'Champagne Golds · Ivory Blooms · Hand-Tied Daily',
  },

  // The existing romantic slides, unchanged (same objects as the seasonal carousel).
  ...SEASONAL_HERO_SLIDES.filter((slide) => slide.id === 'valentines' || slide.id === 'just-because'),
];


// =====================================================
// THEME-OFF IMAGE MAPPING
// Used by HeroCarousel when Christmas theme is OFF.
// =====================================================

export const DEFAULT_HERO_IMAGES = {
  summer: 'heroAtelierEditorial',
  birthday: 'heroBirthdayEditorial',
  weddings: 'heroWeddingEditorial',
  anniversary: 'heroAtelierEditorial',

  valentines: 'heroValentines',
  'just-because': 'heroJustBecause',
};
