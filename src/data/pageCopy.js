// Text of the information pages that is needed twice: by the page itself (src/pages) and by the HTML
// the page is first served with, for crawlers that don't run JavaScript (server/pageText.js).
// Plain data only: no images, icons or JSX.

/** About Us and Contact: the three cards under the hero (icons in InfoPages.jsx, same order). */
export const ABOUT_CARDS = [
  {
    title: 'Fresh Morning Blooms',
    body: 'Every rose, lily, amaryllis, and orchid is hand-selected at dawn for maximum vase longevity and fragrance.',
  },
  {
    title: 'Artisan Danforth Florists',
    body: 'Designed by hand in our studio — never shipped in cardboard boxes, always delivered chilled in water.',
  },
  {
    title: 'Toronto & GTA Same-Day',
    body: 'Reliable white-glove hand delivery across Toronto, North York, Scarborough, Mississauga, Markham & Vaughan.',
  },
];

/** About Us: the studio's story. `strong` is the emphasised part of each paragraph. */
export const ABOUT_STORY = {
  title: 'Where Every Stem Tells a Personal Story',
  paragraphs: [
    {
      before: 'At ',
      strong: 'Let’s Talk Flowers',
      after:
        ', we believe flowers carry emotion long after they arrive. Whether it’s a blushing pastel birthday bouquet, a candlelit Christmas centerpiece for family dinner, a vibrant Hindu Mandap, or a peaceful white sympathy spray, our florists design every stem with genuine care.',
    },
    {
      before: 'Step inside our sunlit corner studio at ',
      strong: '803 Danforth Ave',
      after:
        ' to smell fresh eucalyptus and Ecuadorian roses, pick your custom ribbon, or chat directly with our designers about your next celebration.',
    },
  ],
};

/** Weddings & Events: the service cards (images in EventsPage.jsx, by slug). */
export const WEDDING_SERVICES = [
  {
    slug: 'bridesmaids-bouquets',
    name: 'Bridal & Bridesmaid Bouquets',
    subtitle: 'Hand-tied garden roses, peonies, orchids & silk ribbon tailored to your gown.',
  },
  {
    slug: 'hindu-wedding-decorations',
    name: 'Hindu Wedding Decorations',
    subtitle: 'Lush marigold, crimson rose & cascading white jasmine floral Mandaps & varmalas.',
  },
  {
    slug: 'muslim-wedding-decorations',
    name: 'Muslim Wedding Decorations',
    subtitle: 'Opulent white orchid, blush rose & candlelit gold lantern Nikah & Walima stages.',
  },
  {
    slug: 'ceremony-and-reception',
    name: 'Ceremony Arches & Reception',
    subtitle: 'Statement floral arches, aisle meadows & head table runners across Toronto.',
  },
];

/** Delivery Areas: the line under the heading. */
export const DELIVERY_INTRO =
  'Order before 2:00 PM for hand delivery the same day. The delivery fee for your address is calculated at checkout.';
