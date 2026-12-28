import { isWeddingPageEnabled } from '../../config/websiteConfig.js';
import { HERO_IMAGES } from '../../data/heroSlides.js';
import { MEDIA } from '../../data/media.js';
import { WEDDING_PHOTOS as PHOTO } from '../../data/weddingPhotos.js';

// =====================================================
// WEDDING EXPERIENCES — content of /weddings/vivaha, /nikah, /christian and /mehndi.
//
// Every page has its own on/off switch in `websiteConfig.weddings`; names, routes and menu links are
// in data/navigation.js. Palettes are the `.wed--<key>` classes in styles/weddings.css.
//  layout     : how the five sections are composed (alternate · arches · aisle · mosaic)
//  animation  : recipe for the shared OccasionAnimationLayer (hero only)
//  sections   : `position` / `zoom` choose the crop of the photograph
//  collection : "Coming Soon" cards. Not on sale yet: no price, stock or cart.
//               (Products that are on sale are the live collection on /weddings.)
// =====================================================

export const WEDDING_EXPERIENCES = {
  vivaha: {
    key: 'vivaha',
    name: 'Vivaha',
    tradition: 'Hindu Wedding',
    card: {
      image: PHOTO.vivahaMandap,
      position: '50% 40%',
      text: 'Marigold, rose and jasmine for the mandap, the garlands and every sacred ritual.',
    },
    hero: {
      image: PHOTO.vivahaMandap,
      imageAlt: 'Wedding mandap draped in marigold, rose and jasmine garlands, glowing with candlelight',
      eyebrow: 'Vivaha · Hindu Wedding',
      heading: 'A Beautiful Beginning, Wrapped in Flowers',
      text: 'Celebrate the sacred beauty of Vivaha with exquisite floral arrangements inspired by Indian traditions and timeless wedding rituals.',
    },
    animation: {
      petals: 12,
      petalColors: ['#D99A35', '#E8B65A', '#9E3D32', '#FFF8EF'],
      sparkles: 16,
      sparkleColor: '#E6C77F',
    },
    layout: 'alternate',
    intro: 'From the first garland to the seventh step, flowers carry the blessings of the day.',
    sections: [
      { id: 'hindu-wedding-florals', title: 'Hindu Wedding Florals', text: 'Marigold for auspicious beginnings, rose for devotion and jasmine for purity, composed in warm, generous layers for every part of the celebration.', image: PHOTO.vivahaMandap, position: '88% 78%', zoom: 1.6, alt: 'Marigold and rose arrangement at the foot of a mandap pillar' },
      { id: 'mandap-decorations', title: 'Mandap Decorations', text: 'The sacred canopy, dressed in fresh garlands, soft drapery and flowering pillars, and designed around your venue, your priest’s requirements and the holy fire.', image: PHOTO.vivahaMandap, position: '50% 50%', alt: 'A full wedding mandap with garlands, drapes and candlelight' },
      { id: 'wedding-garlands', title: 'Wedding Garlands', text: 'Varmala strung by hand, full and fragrant, for the moment you choose one another in front of everyone you love.', image: PHOTO.jasmineGarland, alt: 'Strings of fresh jasmine beside brass lamps' },
      { id: 'bridal-florals', title: 'Bridal Floral Experiences', text: 'Bouquets, hair flowers and keepsake blooms in vermilion, blush and gold, matched to the bride’s lehenga or saree.', image: PHOTO.bridalRoses, alt: 'Bride’s hennaed hands resting on deep red roses' },
      { id: 'ceremony-decorations', title: 'Traditional Ceremony Decorations', text: 'Torans at the doorway, petals along the aisle, and flowers for the haldi, sangeet and reception, all in one continuous story.', image: PHOTO.marigoldStrands, alt: 'Hanging marigold and tuberose strands' },
    ],
    collection: [
      { title: 'Traditional Wedding Garlands', text: 'Varmala in marigold, rose and jasmine', image: PHOTO.roseGarlands },
      { title: 'Mandap Floral Collection', text: 'Pillars, canopy and hanging strands', image: PHOTO.seasideMandap, position: '50% 20%' },
      { title: 'Bridal Floral Bouquets', text: 'Deep reds, berry and blush', image: PHOTO.berryBouquet },
      { title: 'Wedding Stage Florals', text: 'Backdrops for the couple’s seat', image: PHOTO.redGoldStage },
    ],
  },

  nikah: {
    key: 'nikah',
    name: 'Nikah',
    tradition: 'Muslim Wedding',
    card: {
      image: MEDIA.weddingMuslimNikah,
      position: '28% 45%',
      text: 'White roses, orchids and quiet greenery for a graceful, timeless promise.',
    },
    hero: {
      image: MEDIA.weddingMuslimNikah,
      imageAlt: 'Couple seated beneath a grand arch of white roses and greenery',
      eyebrow: 'Nikah · Muslim Wedding',
      heading: 'A Beautiful Promise, A Timeless Beginning',
      text: 'Celebrate the beauty of Nikah with graceful floral arrangements, elegant wedding decorations and thoughtful details for a memorable beginning.',
    },
    animation: {
      petals: 10,
      petalColors: ['#FFFFFF', '#FBF7EE', '#EFE6D6'],
      glow: 7,
      glowHues: ['255, 248, 230', '232, 214, 176'],
    },
    layout: 'arches',
    intro: 'Serene whites, soft greens and a little gold. Nothing more than the moment needs.',
    sections: [
      { id: 'nikah-florals', title: 'Nikah Wedding Florals', text: 'White and ivory blooms for the signing table, the aisle and the family seats.', image: PHOTO.candleCentrepiece, alt: 'White flower centrepiece with tall candles' },
      { id: 'stage-decorations', title: 'Wedding Stage Decorations', text: 'A refined setting for the couple, framed in roses, candlelight and calm symmetry.', image: PHOTO.nikahSeats, alt: 'Two ivory seats framed by white flowers and tall candles' },
      { id: 'bridal-bouquets', title: 'Bridal Bouquets', text: 'Garden roses, lilies and jasmine-inspired textures, tied with silk.', image: MEDIA.bridalBouquet, alt: 'Ivory bridal bouquet with trailing silk ribbon' },
      { id: 'floral-arches', title: 'Floral Arches', text: 'Full, sculptural arches for the entrance, the stage and the photographs you will keep.', image: PHOTO.archFlorals, position: '86% 50%', alt: 'Ivory and blush floral arch with gold lanterns' },
      { id: 'wedding-arrangements', title: 'Elegant Wedding Arrangements', text: 'Centrepieces and quiet details that carry the palette through to the Walima.', image: HERO_IMAGES.heroAtelierEditorial, position: '88% 50%', alt: 'Orchids and pale roses arranged on a stone table' },
    ],
    collection: [
      { title: 'Elegant Nikah Bouquets', text: 'Ivory roses with silk ribbon', image: PHOTO.whiteBouquet },
      { title: 'White Wedding Florals', text: 'Peonies and roses in full bloom', image: PHOTO.whitePeonies },
      { title: 'Floral Stage Collection', text: 'A serene setting for two', image: PHOTO.ivorySeats },
      { title: 'Wedding Floral Arches', text: 'Sculpted roses and greenery', image: PHOTO.whiteRoseArch },
    ],
  },

  christian: {
    key: 'christian',
    name: 'Christian Wedding',
    tradition: 'Church Wedding',
    card: {
      image: PHOTO.churchVows,
      position: '72% 50%',
      text: 'Altar flowers, aisle blooms and white bouquets for the walk you will always remember.',
    },
    hero: {
      image: PHOTO.churchVows,
      imageAlt: 'Couple at a church altar, seen past pews tied with hydrangeas and white ribbon',
      eyebrow: 'Christian Wedding · Church Ceremony',
      heading: 'Two Hearts, One Promise, In Full Bloom',
      text: 'From the first step down the aisle to the last dance, graceful white florals for a wedding blessed with faith, family and love.',
    },
    animation: {
      petals: 10,
      petalColors: ['#FFFFFF', '#F3D9D9', '#E9EEF4'],
      glow: 6,
      glowHues: ['255, 250, 240', '226, 234, 244'],
    },
    layout: 'aisle',
    intro: 'White roses at the altar, petals on the aisle, and every head turning at once.',
    sections: [
      { id: 'church-florals', title: 'Church Ceremony Florals', text: 'Arches, pillars and candlelit arrangements that frame your vows and honour the sacred space around them.', image: PHOTO.churchCouple, position: '50% 62%', alt: 'Bride and groom at a church altar with flowers and tulle on the pews' },
      { id: 'bridal-bouquets', title: 'Bridal Bouquets', text: 'Garden roses, lilies and trailing greenery, hand-tied with silk and made to be held close.', image: PHOTO.whiteBouquet, alt: 'Bride holding a white and green bouquet' },
      { id: 'altar-aisle', title: 'Altar & Aisle Flowers', text: 'Pew ribbons, petal-lined aisles and altar arrangements in white, ivory and the softest blush.', image: PHOTO.altarFlowers, position: '40% 35%', zoom: 1.2, alt: 'Blush and ivory arrangement beside an altar' },
      { id: 'bridal-party', title: 'Bridal Party Flowers', text: 'Bridesmaids’ posies, boutonnières, corsages and a flower crown for the smallest guest of honour.', image: PHOTO.boutonniere, alt: 'Peach rose boutonnière on a grey suit' },
      { id: 'reception-florals', title: 'Reception Centrepieces', text: 'Airy table flowers and cake blooms that keep the tables bright and the conversation flowing.', image: PHOTO.receptionTable, alt: 'Tall white and green centrepieces in a bright reception room' },
    ],
    collection: [
      { title: 'White Bridal Bouquets', text: 'Hand-tied with satin ribbon', image: PHOTO.tulipBouquet },
      { title: 'Church Altar Florals', text: 'Tall arrangements in white', image: PHOTO.altarFlowers, position: '40% 35%', zoom: 1.3 },
      { title: 'Ceremony Arches', text: 'Roses, blossom and greenery', image: PHOTO.gardenArch },
      { title: 'Flower Crowns & Hoops', text: 'For bridesmaids and flower girls', image: PHOTO.flowerHoop },
    ],
  },

  mehndi: {
    key: 'mehndi',
    name: 'Mehndi',
    tradition: 'Pre-Wedding Celebration',
    card: {
      image: PHOTO.hennaHands,
      text: 'Floral jewellery, marigold backdrops and colour for an evening of henna and song.',
    },
    hero: {
      image: PHOTO.hennaMarigold,
      imageAlt: 'Hennaed hands wearing fresh marigold bracelets',
      eyebrow: 'Mehndi · Pre-Wedding Celebration',
      heading: 'A Celebration Painted in Flowers',
      text: 'Bring your Mehndi celebration to life with beautiful floral details, vibrant decorations and unforgettable pre-wedding experiences.',
    },
    animation: {
      petals: 13,
      petalColors: ['#D98C78', '#E8C66A', '#F3D9D5', '#EBB09C'],
      sparkles: 8,
      sparkleColor: '#E8C66A',
    },
    layout: 'mosaic',
    intro: 'Henna on her hands, marigolds overhead, and everyone she loves in one room.',
    sections: [
      { id: 'mehndi-florals', title: 'Mehndi Floral Decorations', text: 'Fresh marigold strands, flower-filled urlis and low arrangements for an evening spent close together.', image: PHOTO.marigoldToran, alt: 'Marigold garlands and bright hanging ornaments' },
      { id: 'floral-jewellery', title: 'Floral Jewellery', text: 'Necklaces, earrings and maang tikka strung from real blossoms, light enough to dance in.', image: PHOTO.marigoldJewellery, alt: 'Marigold necklace, earrings and tikka worn with a yellow saree' },
      { id: 'stage-decorations', title: 'Mehndi Stage Decorations', text: 'A layered floral backdrop for the bride’s seat, made for music, laughter and photographs.', image: PHOTO.mehndiSwing, alt: 'Yellow draped stage with flowers on either side' },
      { id: 'bridal-accessories', title: 'Bridal Floral Accessories', text: 'Gajra for the hair, wrist flowers and petal details to finish the look.', image: PHOTO.floralWristlets, alt: 'Jasmine and flower wristlets on a bride in gold' },
      { id: 'celebration-florals', title: 'Celebration Florals', text: 'Colour for the tables, the swing and the dance floor, lively but never loud.', image: PHOTO.colourCanopy, alt: 'Pink, orange and green canopy with flowers' },
    ],
    collection: [
      { title: 'Mehndi Floral Jewellery', text: 'Necklace, earrings and tikka', image: PHOTO.flowerNecklace },
      { title: 'Marigold Collection', text: 'Fresh strands and full blooms', image: PHOTO.marigolds },
      { title: 'Mehndi Stage Florals', text: 'Backdrops for the bride’s seat', image: PHOTO.floralStage },
      { title: 'Bridal Floral Accessories', text: 'Gajra, wrist and hair flowers', image: PHOTO.flowerBangles },
    ],
  },
};

// Wedding services: /weddings/arches, /bridesmaids-bouquets and /ceremony-florals. Each page shows three
// design directions, then the live products of its BigCommerce category (sources: data/navigation.js).
export const WEDDING_SERVICES = {
  arches: {
    key: 'arches',
    name: 'Wedding Arches',
    tradition: 'Ceremony & Reception',
    card: { image: PHOTO.whiteRoseArch, text: 'Sculptural flowers to stand beneath as you say yes.' },
    hero: {
      image: PHOTO.ceremonyChuppah,
      imageAlt: 'Ceremony beneath a square arch of white roses, with flowers along a white aisle',
      accent: { image: PHOTO.drapedRoses, alt: 'Pink and peach roses tied to a draped arch', position: '20% 50%' },
      heading: 'An Arch to Say Yes Beneath',
      text: 'Roses, blossom and trailing greenery, shaped by hand around your venue, your palette and the view behind you.',
    },
    stylesTitle: 'Three Ways to Frame the Moment',
    styles: [
      { title: 'Rose & Blossom', text: 'Full, romantic and generous, with blooms from the ground to the crown.', image: PHOTO.whiteRoseArch, alt: 'Arch densely covered in white roses' },
      { title: 'Garden Greenery', text: 'Loose foliage and white roses with an effortless, just-picked feel.', image: PHOTO.gardenArch, alt: 'Arches with greenery and white roses' },
      { title: 'Floral Canopy', text: 'A flowering pavilion for mandaps, outdoor vows and grand entrances.', image: PHOTO.canopyAisle, alt: 'Flowering canopy at the end of a white aisle' },
    ],
  },
  'bridesmaids-bouquets': {
    key: 'bridesmaids-bouquets',
    name: 'Bridesmaids Bouquets',
    tradition: 'The Bridal Party',
    card: { image: PHOTO.peonyPosies, text: 'Posies that belong together, and to each of them.' },
    hero: {
      image: PHOTO.peonyPosies,
      imageAlt: 'Bridal party holding pink peony bouquets side by side',
      accent: { image: PHOTO.lilacPosies, alt: 'Lilac and white meadow bouquets' },
      heading: 'Bouquets for the Ones Beside You',
      text: 'Hand-tied posies that echo the bride’s flowers, flatter every dress and look beautiful together in every photograph.',
    },
    stylesTitle: 'Choose a Mood',
    styles: [
      { title: 'Soft Blush', text: 'Garden roses and ivory blooms for a quiet, timeless palette.', image: PHOTO.blushPosies, alt: 'Bridesmaids in pale dresses holding blush posies' },
      { title: 'Lilac Meadow', text: 'Airy stems in mauve, white and silver green.', image: PHOTO.lilacPosies, alt: 'Lilac and white meadow bouquets' },
      { title: 'Garden Brights', text: 'Poppies, ranunculus and peach roses for a joyful summer day.', image: PHOTO.poppyBouquet, alt: 'Bouquet of orange poppies, ranunculus and peach roses' },
    ],
  },
  'ceremony-florals': {
    key: 'ceremony-florals',
    name: 'Ceremony Florals',
    tradition: 'Aisle to Altar',
    card: { image: PHOTO.roseAisle, text: 'Flowers for every step between the door and the vows.' },
    hero: {
      image: PHOTO.roseAisle,
      position: '30% 50%',
      imageAlt: 'Rose arrangements lining an aisle towards a white draped arch',
      accent: { image: PHOTO.altarFlowers, position: '40% 35%', zoom: 1.3, alt: 'Blush and ivory altar arrangement' },
      heading: 'Flowers for Every Step of the Aisle',
      text: 'Pew ribbons, altar arrangements and signing table blooms, designed as one story from the doorway to the vows.',
    },
    stylesTitle: 'From the Doorway to the Vows',
    styles: [
      { title: 'Aisle & Pews', text: 'Small clusters and ribbon that lead every eye forward.', image: PHOTO.churchVows, position: '12% 50%', alt: 'Hydrangeas and white ribbon tied to church pews' },
      { title: 'Altar Arrangements', text: 'Composed, balanced designs that honour the space.', image: PHOTO.altarFlowers, position: '40% 35%', zoom: 1.3, alt: 'Blush and ivory arrangement beside an altar' },
      { title: 'Signing Table', text: 'A bed of blooms for the most important signature of the day.', image: PHOTO.signingTable, alt: 'Wooden table surrounded by white and blue flowers' },
    ],
  },
};

/** The pages of a group that are switched on, without the page `except` (for "see the others" cards). */
export const enabledPages = (pages, except) => Object.values(pages).filter((p) => p.key !== except && isWeddingPageEnabled(p.key));

export const WEDDING_LANDING = {
  image: PHOTO.archFlorals,
  eyebrow: 'Weddings',
  heading: ['Celebrate', 'Your Wedding'],
  text: 'Beautiful floral experiences for every tradition, every ceremony and every unforgettable moment.',
  animation: { petals: 9, petalColors: ['#FFFFFF', '#FBF3E6', '#F3C6CF'], sparkles: 14, sparkleColor: '#E0B45C' },
};
