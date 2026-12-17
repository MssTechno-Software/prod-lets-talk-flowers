import { HERO_IMAGES } from '../../data/heroSlides.js';
import { MEDIA } from '../../data/media.js';
import { getCategory } from '../../data/navigation.js';
import hydrangeaBouquetWebp from '../../assets/images/flower-gallery/hydrangeas/hydrangea-bouquet.webp';
import babysBreathVaseWebp from '../../assets/images/flower-gallery/babys-breath/babys-breath-vase.webp';

// =====================================================
// REDESIGNED OCCASION PAGES — per-occasion configuration.
//
// Rendered only when `websiteConfig.occasions[<key>]` is true (see OccasionLandingPage).
// Each occasion owns its imagery, copy, palette (CSS variables on `.ocx--<key>`), animation
// recipe, data sources and section order, so no two pages share one template.
//
// Products always come from the live BigCommerce categories through the existing
// `listProducts` service. `sources` re-uses the category definitions in navigation.js (the same
// ones the legacy CategoryPage lists), so routes and categories are never invented.
// Links point only at routes that already exist in the app / navigation.
// =====================================================

const sourcesFor = (path) => getCategory(path)?.sources ?? [{ path }];

export const OCCASION_PAGES = {
  birthday: {
    key: 'birthday',
    route: 'birthday',
    sources: sourcesFor('birthday'),
    title: 'Birthday Flowers',
    hero: {
      layout: 'banner',
      image: HERO_IMAGES.heroBirthdayEditorial,
      imageAlt: 'Pink birthday bouquet with gift boxes and a birthday cupcake',
      eyebrow: 'MAKE THEIR DAY EXTRAORDINARY',
      heading: ['Make Every', 'Birthday', 'Bloom'],
      text: 'Celebrate another beautiful year with thoughtful flowers, unforgettable surprises and gifts made to make them smile.',
      cta: 'Shop Birthday Flowers',
      secondary: { label: 'Send a Gift Card', to: '/gift-cards' },
      badges: ['Same-Day Toronto Delivery', 'Hand-Tied Fresh Daily', 'Free Gift Message'],
      stamp: { top: 'Happy', bottom: 'Birthday' },
    },
    animation: {
      balloons: 7,
      balloonColors: [
        ['#F9D2DC', '#E58CA5'],
        ['#FBE6C2', '#D9A955'],
        ['#FFF4EC', '#E7C9B5'],
        ['#F6C4CF', '#C9607E'],
        ['#F2DDB0', '#B98A3B'],
      ],
      balloonText: ['Happy', 'Birthday'], // lettering on every hero balloon
      confetti: true,
      sparkles: 22,
      petals: 6,
      petalColors: ['#F7C6D2', '#FBE3E8', '#F3D6A4'],
      bursts: true,
      // soft celebratory light in the birthday palette (blush · champagne)
      glow: 5,
      glowHues: ['255, 205, 214', '250, 224, 180'],
      interactive: 'balloons', // tap a balloon to pop it
    },
    sections: ['favourites', 'popular', 'styles', 'inspiration', 'collection'],
    copy: {
      favourites: { kicker: 'Most Gifted This Month', title: 'Shop Birthday Favourites', text: 'The arrangements Toronto sends most for birthdays — bright, generous and ready today.' },
      popular: { kicker: 'Customer Loved', title: 'Popular Birthday Bouquets', text: 'Our best-selling birthday bouquets, hand-tied every morning at 803 Danforth Ave.' },
      styles: { kicker: 'Find Their Style', title: 'Birthday Flowers by Style' },
      inspiration: { kicker: 'Gift Inspiration', title: 'Make Their Day Special', text: 'Little extras that turn a bouquet into a birthday they will remember.' },
      collection: { kicker: 'Every Birthday Arrangement', title: 'The Complete Birthday Collection' },
    },
    styles: [
      { label: 'Pink & Blush', to: '/search?q=pink', note: 'Soft, sweet and joyful' },
      { label: 'Hand-Tied Bouquets', to: '/search?q=bouquet', note: 'Wrapped and ready to gift' },
      { label: 'Pastel Mix', to: '/search?q=pastel', note: 'Light, airy colour' },
      { label: 'Signature Reserve', to: '/shop-all?sort=price-desc', note: 'For milestone birthdays' },
    ],
    inspiration: [
      { title: 'Add a Floral Gift Card', text: 'Let them choose their favourite stems — delivered instantly.', to: '/gift-cards', cta: 'Shop Gift Cards', image: MEDIA.blushBouquet },
      { title: 'Plan a Birthday Party', text: 'Centrepieces, cake-table florals and photo walls by our event team.', to: '/events', cta: 'Explore Event Florals', image: HERO_IMAGES.heroAtelierEditorial },
      { title: 'Something Truly Custom', text: 'Tell us their favourite colours and our florists will design it.', to: '/contact-us', cta: 'Talk To A Florist', image: MEDIA.pinkBouquet },
    ],
  },

  love: {
    key: 'love',
    route: 'valentines',
    sources: sourcesFor('valentines'),
    title: 'Love Flowers',
    hero: {
      layout: 'banner',
      image: HERO_IMAGES.heroValentines,
      imageAlt: 'Red and pink roses with a glowing heart and love note',
      eyebrow: 'SAY IT BEAUTIFULLY',
      heading: ['Love Is', 'Always', 'in Bloom'],
      text: 'Red roses, blush peonies and heartfelt arrangements, thoughtfully designed for the people who mean everything.',
      cta: 'Explore Love Flowers',
      secondary: { label: 'Romantic Red Roses', to: '/search?q=red' },
      badges: ['Hand-Selected Roses', 'Same-Day Delivery', 'Personal Love Note'],
    },
    animation: {
      petals: 16,
      petalColors: ['#E2475E', '#F08BA0', '#F7C4CF', '#C42F48'],
      hearts: 9,
      sparkles: 16,
      interactive: 'hearts', // tap a floating heart for a tiny heart burst
    },
    sections: ['favourites', 'roses', 'collection'],
    copy: {
      favourites: { kicker: 'Sent With Love', title: 'Flowers For The One You Love', text: 'Romantic arrangements, ready to be delivered with your note across Toronto & the GTA.' },
      roses: { kicker: 'The Language of Roses', title: 'Every Colour Says Something' },
      collection: { kicker: 'All Love & Romance', title: 'The Complete Love Collection' },
    },
    roses: [
      { label: 'Red Roses', meaning: 'Passion, devotion & deep love', to: '/search?q=red', tone: '#B8243A' },
      { label: 'Pink & Blush', meaning: 'Admiration, gratitude & joy', to: '/search?q=pink', tone: '#E58CA5' },
      { label: 'White & Ivory', meaning: 'Pure, timeless & new beginnings', to: '/search?q=white', tone: '#E9DCCB' },
    ],
  },

  romance: {
    key: 'romance',
    route: 'romance',
    // No separate BigCommerce romance category: Romance draws on the live romantic collections
    // (Love & Romance + Anniversary), the same categories the navigation links to.
    sources: [...sourcesFor('valentines'), ...sourcesFor('anniversary')],
    title: 'Romance Flowers',
    hero: {
      layout: 'split',
      images: [MEDIA.liliesRoses, MEDIA.blushBouquet],
      imageAlt: 'Deep rose and burgundy hand-tied bouquet',
      eyebrow: 'FOR YOUR LOVE STORY',
      heading: ['Make Every', 'Moment', 'Romantic'],
      text: 'Deep rose, burgundy and ivory blooms for date nights, anniversaries and every quiet "I love you" in between.',
      cta: 'Shop Romantic Flowers',
      secondary: { label: 'Anniversary Flowers', to: '/anniversary' },
      quote: '“Where flowers bloom, so does love.”',
    },
    animation: {
      petals: 12,
      petalColors: ['#7E1D33', '#A8324D', '#D9788D', '#F3D3D8'],
      glow: 22,
      sparkles: 14,
      // a few quiet rose-gold hearts; taps give a soft shimmer (calmer than Love)
      hearts: 4,
      heartColors: ['#E6B98A', '#F2A9B8', '#D9788D'],
      interactive: 'glow',
    },
    sections: ['moments', 'favourites', 'collection'],
    copy: {
      moments: { kicker: 'Romance, Told In Flowers', title: 'Three Moments Worth Remembering' },
      favourites: { kicker: 'Most Romantic', title: 'Romantic Bouquets & Gifts', text: 'Premium rose bouquets and romantic arrangements, hand-finished with ribbon and a handwritten card.' },
      collection: { kicker: 'All Romantic Flowers', title: 'The Romance Collection' },
    },
    moments: [
      { step: 'I', title: 'Date Night', text: 'A single statement bouquet waiting on the table.', to: '/search?q=red', cta: 'Red Roses' },
      { step: 'II', title: 'The Anniversary', text: 'Mark the years with something as lasting as the memories.', to: '/anniversary', cta: 'Anniversary Flowers' },
      { step: 'III', title: 'Just Because', text: 'The most romantic flowers are the ones they never expected.', to: '/valentines', cta: 'Love & Romance' },
    ],
  },

  wedding: {
    key: 'wedding',
    route: 'weddings',
    sources: sourcesFor('weddings'),
    title: 'Wedding Flowers',
    hero: {
      layout: 'banner',
      image: HERO_IMAGES.heroWeddingEditorial,
      imageAlt: 'Ivory rose and orchid wedding floral arch',
      eyebrow: 'A BEAUTIFUL BEGINNING',
      heading: ['Beautiful Flowers', 'for Your', 'Forever'],
      text: 'Bridal bouquets, ceremony arches and reception florals in ivory, champagne and soft blush — designed around your day.',
      cta: 'Explore Wedding Flowers',
      secondary: { label: 'Book a Consultation', to: '/contact-us' },
      badges: ['Bridal & Ceremony', 'Toronto & GTA Venues', 'Personal Consultation'],
    },
    animation: {
      petals: 12,
      petalColors: ['#FFFFFF', '#FBF3E6', '#F3E2C6', '#F6DCE0'],
      sparkles: 18,
      sparkleColor: '#D9B56A',
      // soft champagne candle-light
      glow: 8,
      glowHues: ['255, 240, 214', '246, 226, 190'],
      interactive: 'toss', // tap the photo for a gentle petal toss
    },
    sections: ['services', 'favourites', 'collection', 'consult'],
    copy: {
      services: { kicker: 'Wedding Floral Design', title: 'Every Moment Of Your Day, In Bloom' },
      favourites: { kicker: 'Bridal Favourites', title: 'Wedding Flowers To Order', text: 'Bouquets and arrangements from our wedding collection, available to order online.' },
      collection: { kicker: 'Every Wedding Arrangement', title: 'The Wedding Collection' },
      consult: { kicker: 'Planning A Wedding?', title: 'Let’s Design Your Day Together', text: 'Share your date, venue and palette — our florists will create a proposal for your bridal party, ceremony and reception.' },
    },
    services: [
      { title: 'Bridal Bouquets', text: 'Hand-tied ivory roses, orchids and garden blooms.', image: MEDIA.bridalBouquet, to: '/contact-us' },
      { title: 'Ceremony Florals', text: 'Arches, aisle markers and mandap florals.', image: MEDIA.weddingHinduMandap, to: '/events' },
      { title: 'Reception & Nikah', text: 'Centrepieces, stage florals and head tables.', image: MEDIA.weddingMuslimNikah, to: '/events' },
      { title: 'Orchid Arrangements', text: 'Timeless orchids for tables and gifting.', image: MEDIA.orchids, to: '/search?q=orchid' },
    ],
  },

  sympathy: {
    key: 'sympathy',
    route: 'sympathy-funerals',
    sources: sourcesFor('sympathy-funerals'),
    title: 'Sympathy Flowers',
    hero: {
      layout: 'calm',
      image: MEDIA.bannerSympathyWhite,
      imageAlt: 'White lily and rose sympathy tribute on an easel',
      eyebrow: 'WITH CARE AND COMFORT',
      heading: ['Flowers That Speak', 'From the Heart'],
      text: 'Gentle white lilies, roses and peaceful arrangements to honour a life and comfort those who loved them. Delivered with care to homes, funeral homes and places of worship.',
      cta: 'Explore Sympathy Flowers',
      secondary: { label: 'Speak With A Florist', phone: true },
      seal: { ring: 'IN LOVING MEMORY · FOREVER IN OUR HEARTS · ' },
    },
    animation: null, // respectful: no balloons, confetti, fireworks or celebration effects
    sections: ['care', 'favourites', 'guide', 'collection'],
    copy: {
      care: { kicker: 'How We Can Help', title: 'Thoughtful Support, When It Matters' },
      favourites: { kicker: 'Sympathy & Funeral Tributes', title: 'Peaceful Arrangements', text: 'Wreaths, sprays, standing tributes and home arrangements, each prepared with quiet care.' },
      guide: { kicker: 'Choosing Sympathy Flowers', title: 'A Gentle Guide' },
      collection: { kicker: 'All Sympathy & Funeral Flowers', title: 'The Complete Collection' },
    },
    care: [
      { title: 'Funeral Home Delivery', text: 'Coordinated directly with Toronto & GTA funeral homes and places of worship.' },
      { title: 'Same-Day Where Possible', text: 'Order early in the day and we will do everything we can to deliver today.' },
      { title: 'A Personal Card', text: 'Your words, handwritten and placed with the arrangement.' },
    ],
    guide: [
      { title: 'For The Service', text: 'Standing sprays, wreaths and casket arrangements are sent to the funeral home.' },
      { title: 'For The Family', text: 'Vase arrangements and plants bring comfort to the home in the days after.' },
      { title: 'White & Soft Tones', text: 'White lilies and roses are traditional; soft pastels feel gentle and warm.' },
    ],
  },

  anniversary: {
    key: 'anniversary',
    route: 'anniversary',
    sources: sourcesFor('anniversary'),
    title: 'Anniversary Flowers',
    hero: {
      layout: 'banner',
      image: HERO_IMAGES.heroJustBecause,
      imageAlt: 'Blush pink rose bouquet with a satin ribbon, a gift box, a love note and a candle',
      eyebrow: 'CELEBRATE YOUR LOVE STORY',
      heading: ['Celebrating', 'Love', 'Through the Years'],
      text: 'Timeless roses in blush, champagne and ivory — thoughtful anniversary flowers to honour every chapter you have written together.',
      cta: 'Shop Anniversary Flowers',
      secondary: { label: 'Romantic Red Roses', to: '/search?q=red' },
      badges: ['Hand-Selected Roses', 'Same-Day Toronto Delivery', 'Free Gift Message'],
      keepsake: { top: 'Happy', bottom: 'Anniversary' },
    },
    animation: {
      // drifting rose petals in blush · rose · champagne, with soft candle-light and gold glints
      petals: 16,
      petalColors: ['#F4C5CF', '#E8A0B1', '#F9DCE2', '#EBCB9C', '#D97C93'],
      sparkles: 14,
      sparkleColor: '#E8CD95',
      glow: 6,
      glowHues: ['250, 214, 222', '245, 225, 190'],
      interactive: 'toss', // tap the photo for a shower of rose petals
    },
    sections: ['favourites', 'moments', 'popular', 'inspiration', 'collection'],
    copy: {
      favourites: { kicker: 'Most Loved For Anniversaries', title: 'Anniversary Favourites', text: 'Romantic arrangements Toronto sends most to say “I would choose you all over again”.' },
      moments: { kicker: 'A Bouquet For Every Chapter', title: 'Milestones Worth Celebrating' },
      popular: { kicker: 'Customer Loved', title: 'Best-Selling Anniversary Bouquets', text: 'Hand-tied every morning at 803 Danforth Ave and delivered with your personal note.' },
      inspiration: { kicker: 'Make It Unforgettable', title: 'More Ways To Celebrate', text: 'Little extras that turn an anniversary bouquet into a memory.' },
      collection: { kicker: 'Every Anniversary Arrangement', title: 'The Complete Anniversary Collection' },
    },
    moments: [
      { step: '1st', title: 'The First Year', text: 'Soft blush roses for the year everything began.', to: '/search?q=pink', cta: 'Blush & Pink' },
      { step: '10th', title: 'A Decade Together', text: 'Deep red roses that say the love has only grown.', to: '/search?q=red', cta: 'Red Roses' },
      { step: '25th+', title: 'Silver & Golden Years', text: 'Our most generous designs for the milestones that matter most.', to: '/shop-all?sort=price-desc', cta: 'Signature Reserve' },
    ],
    inspiration: [
      { title: 'Add a Floral Gift Card', text: 'Let them choose their favourite stems — delivered instantly.', to: '/gift-cards', cta: 'Shop Gift Cards', image: MEDIA.blushBouquet },
      { title: 'Love & Romance', text: 'Red roses and romantic arrangements for date night and beyond.', to: '/valentines', cta: 'Explore Love Flowers', image: MEDIA.pinkBouquet },
      { title: 'Recreate Your Wedding Bouquet', text: 'Share a photo and our florists will design it again, years later.', to: '/contact-us', cta: 'Talk To A Florist', image: MEDIA.bridalBouquet },
    ],
  },

  newBaby: {
    key: 'newBaby',
    route: 'new-baby',
    sources: sourcesFor('new-baby'),
    title: 'New Baby Flowers',
    hero: {
      layout: 'banner',
      image: HERO_IMAGES.heroAtelierEditorial,
      imageAlt: 'Soft ivory orchids, peach roses and pastel blooms in a bright, calm room',
      eyebrow: 'WELCOME TO THE WORLD',
      heading: ['Welcome', 'Little', 'One'],
      text: 'Soft pastel blooms and sweet gifts to celebrate the newest arrival — and to tell the proud new parents how happy you are for them.',
      cta: 'Shop New Baby Flowers',
      secondary: { label: 'Send a Gift Card', to: '/gift-cards' },
      badges: ['Same-Day Toronto Delivery', 'Soft Pastel Designs', 'Free Gift Message'],
      moon: { top: 'Welcome', bottom: 'Little One' },
    },
    animation: {
      // softly rising pastel stars, dreamy bubbles of light and a few twinkles
      stars: 12,
      starColors: ['#F7C9D4', '#BFD8F2', '#FBE7B8', '#FFFFFF', '#D9E8F7'],
      glow: 7,
      glowHues: ['247, 205, 216', '196, 220, 244', '252, 236, 200'],
      sparkles: 12,
      sparkleColor: '#FFF7E6',
      interactive: 'stars', // tap a floating star for a tiny twinkle of stars
    },
    sections: ['favourites', 'styles', 'care', 'inspiration', 'collection'],
    copy: {
      favourites: { kicker: 'Sweetest Welcome', title: 'New Baby Favourites', text: 'Gentle, cheerful arrangements to welcome the little one home.' },
      styles: { kicker: 'Pink, Blue Or Both', title: 'New Baby Flowers by Colour' },
      care: { kicker: 'Thoughtfully Delivered', title: 'A Gentle Welcome, Beautifully Sent' },
      inspiration: { kicker: 'Gift Inspiration', title: 'Celebrate The New Arrival', text: 'Ideas for welcoming the baby and spoiling the new parents.' },
      collection: { kicker: 'Every New Baby Arrangement', title: 'The Complete New Baby Collection' },
    },
    styles: [
      { label: 'Pretty in Pink', to: '/search?q=pink', note: 'For a sweet baby girl' },
      { label: 'Soft Baby Blue', to: '/search?q=blue', note: 'For a little baby boy' },
      { label: 'Pastel Mix', to: '/search?q=pastel', note: 'Gentle colour for any baby' },
      { label: 'Pure White', to: '/search?q=white', note: 'Calm, fresh and timeless' },
    ],
    care: [
      { title: 'Delivered To Their Door', text: 'Same-day delivery across Toronto & the GTA when you order early in the day.' },
      { title: 'Soft, Gentle Designs', text: 'Pastel blooms hand-tied by our florists to suit a calm, cosy new home.' },
      { title: 'A Note For The Family', text: 'Your congratulations, handwritten and tucked in with the flowers.' },
    ],
    inspiration: [
      { title: 'Something Small & Sweet', text: 'A floral gift card lets the new parents choose when they are ready.', to: '/gift-cards', cta: 'Shop Gift Cards', image: { src: babysBreathVaseWebp } },
      { title: 'A Custom Welcome', text: 'Tell us the baby’s name and colours — our florists will design it.', to: '/contact-us', cta: 'Talk To A Florist', image: { src: hydrangeaBouquetWebp } },
      { title: 'Plan a Baby Shower', text: 'Centrepieces, dessert-table florals and photo walls by our event team.', to: '/events', cta: 'Explore Event Florals', image: MEDIA.orchids },
    ],
  },
};
