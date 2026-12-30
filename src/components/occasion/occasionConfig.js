import { HERO_IMAGES } from '../../data/heroSlides.js';
import { MEDIA } from '../../data/media.js';
import { getCategory } from '../../data/navigation.js';
import hydrangeaBouquetWebp from '../../assets/images/flower-gallery/hydrangeas/hydrangea-bouquet.webp';
import babysBreathVaseWebp from '../../assets/images/flower-gallery/babys-breath/babys-breath-vase.webp';
import whiteLotusWebp from '../../assets/images/flower-gallery/lotus/white-lotus.webp';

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

  romance: {
    key: 'romance',
    route: 'love-and-romance',
    sources: sourcesFor('love-and-romance'), // live Valentines + Anniversary products (navigation.js)
    title: 'Love & Romance Flowers',
    hero: {
      layout: 'split',
      images: [MEDIA.liliesRoses, MEDIA.blushBouquet],
      imageAlt: 'Deep rose and burgundy hand-tied bouquet',
      // the animated garden (LoveScene.jsx); without it the hero shows the two photographs above
      scene: 'A young couple on a white bench beneath an arch of roses: he gives her a bouquet of roses; she takes it in both hands and smiles at him, happy',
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
    sections: ['moments', 'proposal', 'favourites', 'popular', 'collection'],
    copy: {
      moments: { kicker: 'Love & Romance, Told In Flowers', title: 'Three Moments Worth Remembering' },
      favourites: { kicker: 'Most Romantic', title: 'Romantic Bouquets & Gifts', text: 'Premium rose bouquets and romantic arrangements, hand-finished with ribbon and a handwritten card.' },
      proposal: {
        kicker: 'A Moment To Remember',
        title: 'Every Love Story Deserves a Beautiful Beginning.',
        text: 'From the nervous first question to the happiest yes, make life’s most beautiful moments unforgettable with flowers that express everything words cannot.',
        line: 'Every Love Story Begins With a Beautiful Yes.',
        cta: 'Find the Perfect Proposal Bouquet',
        imageAlt: 'Animated scene: in a garden pavilion covered in roses, a man kneels and offers a bouquet of roses to the woman he loves; she takes it in both hands, smiles and says yes',
      },
      popular: { kicker: 'Customer Loved', title: 'Popular Romantic Bouquets', text: 'Our best-selling romantic bouquets, hand-tied every morning at 803 Danforth Ave.' },
      collection: { kicker: 'All Romantic Flowers', title: 'The Love & Romance Collection' },
    },
    // "Love in Every Colour" (ColourStory.jsx), below the hero
    colourStory: {
      imageAlt: 'Animated scene in a rose garden: a woman walks up with a rainbow bouquet and gives it to the woman she loves, a man walks up and gives one to the man he loves; both are taken with a smile, and an arch of roses in the colours of the rainbow blooms above the two couples',
      colours: [
        { name: 'Red', meaning: 'Life' },
        { name: 'Orange', meaning: 'Healing' },
        { name: 'Yellow', meaning: 'Sunlight' },
        { name: 'Green', meaning: 'Nature' },
        { name: 'Blue', meaning: 'Serenity' },
        { name: 'Violet', meaning: 'Spirit' },
      ],
      parts: [
        { kicker: 'For the LGBTQ+ Community', title: 'Love in Every Colour', text: 'Six roses, six meanings, and room for every love story.' },
        { kicker: 'One Bouquet', title: 'Every colour, tied together', text: 'Side by side, six colours become one hand-tied bouquet with a rainbow ribbon.' },
        { kicker: 'For Her, From Her', title: 'She brought every colour', text: 'A short walk, a full bouquet, and the smile she was hoping for.' },
        { kicker: 'For Him, From Him', title: 'He didn’t need a reason', text: 'Just an armful of roses, and the person he loves waiting for him.' },
        {
          title: 'Love is love',
          text: 'Every couple, every family and every love story is welcome here.',
          cta: 'Shop Romantic Flowers',
          secondary: { label: 'Ask for a Rainbow Bouquet', to: '/contact-us' },
        },
      ],
    },
    moments: [
      { step: 'I', title: 'Date Night', text: 'A single statement bouquet waiting on the table.', to: '/search?q=red', cta: 'Red Roses' },
      { step: 'II', title: 'The Anniversary', text: 'Mark the years with something as lasting as the memories.', to: '/anniversary', cta: 'Anniversary Flowers' },
      { step: 'III', title: 'Just Because', text: 'The most romantic flowers are the ones they never expected.', to: '/search?q=pink', cta: 'Blush & Pink' },
    ],
  },

  // Product-led wedding page. Not routed: /weddings shows the three wedding experiences
  // and the live wedding products (pages/WeddingsPage.jsx).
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

  // Sympathy, Funerals & Condolence page. The key and route stay `sympathy` / `sympathy-funerals` so existing links, the
  // feature flag and the BigCommerce sources keep working.
  sympathy: {
    key: 'sympathy',
    route: 'sympathy-funerals',
    sources: sourcesFor('sympathy-funerals'),
    title: 'Sympathy, Funerals & Condolence',
    hero: {
      layout: 'calm',
      image: MEDIA.bannerSympathyWhite,
      imageAlt: 'White lilies, roses and hydrangeas in a funeral spray on an easel beside a chapel window',
      eyebrow: 'IN LOVING MEMORY',
      heading: ['Sympathy, Funeral &', 'Condolence Flowers'],
      text: 'When words are hard to find, flowers can carry your love, respect and remembrance. Each tribute is arranged by hand and delivered with quiet care.',
      cta: 'View Floral Tributes',
      secondary: { label: 'Speak With A Florist', phone: true },
      seal: { ring: 'IN LOVING MEMORY · FOREVER IN OUR HEARTS · ' },
      // Animated 3D tribute in place of the photograph (TributeScene); the value is its text alternative.
      scene: 'Animated scene: a wreath of white lilies and roses on a gold easel beneath a sunlit arch, with an urn of white flowers, drifting petals and a white butterfly',
    },
    animation: null, // respectful: no balloons, confetti, fireworks or celebration effects
    heroFlorals: true, // white flowers, green leaves and plain candles along the foot of the hero (HeroMemorialFlorals)
    fallingPetals: true, // slow white and ivory petals and red leaves in the hero and behind the sections below it (FallingPetals)
    reveal: true, // sections fade in gently as they are reached
    // Animated garden below the hero (MemoryStory): one title per scene, the message closes the last one.
    story: {
      title: 'Love Lives in Every Memory',
      text: 'Express your love, share your memories and honour those who will always be remembered.',
      scenes: ['A Gentle Tribute', 'Memories Remain', 'A Message of Remembrance'],
      message: 'Though they may be gone from sight, they are forever in our hearts.',
      script: 'Let’s Talk Flowers',
    },
    intro: {
      kicker: 'With Sympathy',
      title: 'A gentle way to say you are there',
      text: [
        'Losing someone leaves a silence that is difficult to speak into. Sending flowers is one of the oldest ways to honour a life, and to let a grieving family know they are not alone.',
        'Whether you are arranging flowers for a service or sending comfort to a home, our florists will help you choose something fitting and take care of the details.',
      ],
    },
    sections: ['collection', 'remembrance', 'inspiration', 'guide', 'care', 'closing'],
    copy: {
      collection: { kicker: 'Floral Tributes', title: 'Sympathy & Funeral Flowers' },
      remembrance: {
        kicker: 'In Remembrance',
        lines: ['One by one, the leaves let go.', 'He plays the song they used to share,', 'beside the place he keeps for them.'],
        ending: 'The song fades.\nThe love remains.',
      },
      inspiration: { kicker: 'Comfort & Remembrance', title: 'In the Days That Follow', text: 'Grief continues long after the service. A quiet gesture, sent later, can mean a great deal.' },
      guide: { kicker: 'Choosing With Care', title: 'What the Flowers Say' },
      care: { kicker: 'How We Can Help', title: 'One Less Thing to Carry' },
      closing: {
        title: 'Those we love are never far from us',
        text: 'They stay in the stories we tell, the habits we keep and the quiet moments in between. If you are grieving, we are so sorry for your loss. We are here to help whenever you are ready.',
      },
    },
    // The live products, grouped by product name (see productGroups.js). Products that match no
    // pattern belong to the group without one, so everything in BigCommerce is always shown.
    groups: [
      {
        id: 'arrangements',
        title: 'Funeral Arrangements',
        text: 'Standing sprays and arrangements for the service, the chapel or the graveside, offered in honour of a life well loved.',
      },
      {
        id: 'bouquets',
        match: /bouquet|bunch|posy|hand[\s-]?tied/i,
        title: 'Sympathy Bouquets',
        text: 'Softer, smaller designs to send to the family home, with a handwritten card to carry your condolences.',
      },
      {
        id: 'wreaths',
        match: /wreath|heart|cross|garland/i,
        title: 'Memorial Wreaths & Tributes',
        text: 'A circle with no beginning and no end, the wreath has long stood for enduring love and eternal memory.',
      },
    ],
    inspiration: [
      { title: 'Comfort for the Home', text: 'A living orchid stays with the family for weeks, a calm presence in the days after.', to: '/search?q=orchid', cta: 'View Orchids', image: MEDIA.orchids },
      { title: 'A Simple Condolence', text: 'A few white stems and an honest note are often all that is needed.', to: '/contact-us', cta: 'Ask a Florist', image: { src: babysBreathVaseWebp } },
      { title: 'Dates of Remembrance', text: 'Flowers for a memorial, or a quiet date on the calendar when absence is felt most.', to: '/contact-us', cta: 'Plan a Remembrance', image: { src: whiteLotusWebp } },
    ],
    guide: [
      { title: 'White Lilies', text: 'Peace, and the innocence restored to the soul. The flower most closely tied to funerals.' },
      { title: 'White Roses', text: 'Reverence, respect and a love that does not fade.' },
      { title: 'Chrysanthemums', text: 'Honour and remembrance, given for generations to those who have passed.' },
    ],
    care: [
      { title: 'Funeral Home Delivery', text: 'Coordinated directly with Toronto & GTA funeral homes and places of worship.' },
      { title: 'Same-Day Where Possible', text: 'Order early in the day and we will do everything we can to deliver today.' },
      { title: 'A Personal Card', text: 'Your words, handwritten and placed with the arrangement.' },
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
      // the animated hero (WaltzScene.jsx): without this line the photograph above is shown
      scene: 'Two people walk towards each other, embrace and dance under a crystal chandelier, in a bright ballroom with ivory walls, tall arched windows on a garden, and urns of ivory and blush roses',
    },
    // "Every Turn, Another Year" (YearsStory.jsx), a scroll story; its place on the page is in `sections` below
    years: {
      imageAlt: 'A couple dancing in front of numbers made of roses: 1, 10, 25 and 50. With every number they have grown older together.',
      parts: [
        { kicker: 'Anniversary flowers', title: 'Every Turn, Another Year', text: 'Two people, one song, and all the years it plays.' },
        { kicker: 'The first year', title: 'It began with a dance.', text: 'New keys, two cups, and a song that is only yours. Blush roses, for the year everything began.' },
        { kicker: 'Ten years', title: 'You still know the steps.', text: 'Through late nights, moving boxes and burnt toast, the music never stopped. Red roses, for a love that has only grown.' },
        { kicker: 'Twenty-five years', title: 'Silver looks good on you.', text: 'A quarter of a century of the same hand in yours. White roses, for everything you have built together.' },
        { kicker: 'Fifty years', title: 'Still your favourite dance.', text: 'Golden roses, for two people who would do it all again.', cta: 'Shop Anniversary Flowers', secondary: { label: 'Talk To A Florist', to: '/contact-us' } },
      ],
    },
    // "Your Years, in Flowers" (YourYears.jsx)
    yourYears: {
      kicker: 'Make It Yours',
      title: 'Your Years, in Flowers',
      text: 'How long have you been dancing? Choose your number and watch it bloom.',
      start: 7,
      picks: [1, 5, 10, 25, 40, 50],
      flowers: {
        blush: { text: 'We suggest soft blush and pink roses: tender, romantic and full of beginnings.', to: '/search?q=pink', cta: 'See Blush & Pink' },
        red: { text: 'We suggest deep red roses, the classic for a love that knows itself well.', to: '/search?q=red', cta: 'See Red Roses' },
        silver: { text: 'We suggest white and ivory roses: elegant, generous and quietly grand.', to: '/search?q=white', cta: 'See White & Ivory' },
        gold: { text: 'We suggest our most generous designs, for a milestone that deserves a full table.', to: '/shop-all?sort=price-desc', cta: 'See Signature Designs' },
      },
      secondary: { label: 'Recreate Your Wedding Bouquet', to: '/contact-us' },
    },
    // "Every Year, in Every Colour" (GarlandStory.jsx), the LGBTQ+ section
    garlandStory: {
      imageAlt: 'Animated scene in a white garden colonnade: a garland of roses in the six Pride colours winds round two women dancing in long gowns, flows on to two men dancing in suits, and opens into an infinity sign with a couple in each half',
      parts: [
        { kicker: 'For the LGBTQ+ Community', title: 'Every Year, in Every Colour', text: 'One garland, six colours, and all the years you have chosen each other.' },
        { kicker: 'Ten years together', title: 'She still asks her to dance', text: 'Ten years of shared playlists and stolen blankets, and the answer is always yes.' },
        { kicker: 'Twenty-five years together', title: 'Every year counts', text: 'Even the ones before the law caught up with love. He was sure from the very first song.' },
        {
          title: 'Love without end',
          text: 'Wives, husbands, partners: your years are celebrated here.',
          cta: 'Shop Anniversary Flowers',
          secondary: { label: 'Ask for a Rainbow Bouquet', to: '/contact-us' },
        },
      ],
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
    // the order on the page; the collection always comes first, right after the hero (sectionOrder.js)
    sections: ['collection', 'garlandStory', 'favourites', 'years', 'moments', 'yourYears', 'popular', 'inspiration'],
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
      { title: 'Love & Romance', text: 'Red roses and romantic arrangements for date night and beyond.', to: '/love-and-romance', cta: 'Explore Love & Romance', image: MEDIA.pinkBouquet },
      { title: 'Recreate Your Wedding Bouquet', text: 'Share a photo and our florists will design it again, years later.', to: '/contact-us', cta: 'Talk To A Florist', image: MEDIA.bridalBouquet },
    ],
  },

  newBaby: {
    key: 'newBaby',
    route: 'new-baby',
    sources: sourcesFor('new-baby'),
    title: 'New Baby Flowers',
    hero: {
      layout: 'welcome', // animated hero (NewBabyHero.jsx); 'banner' brings back the photograph
      image: MEDIA.blushBouquet,
      imageAlt: 'Soft ivory orchids, peach roses and pastel blooms in a bright, calm room',
      eyebrow: 'A LITTLE MIRACLE, A LOT OF LOVE',
      heading: ['Welcome', 'Little One!'],
      text: 'Celebrate life’s sweetest new beginning with beautiful flowers and thoughtful gifts made to welcome the newest member of the family.',
      cta: 'Shop New Baby Flowers',
      secondary: { label: 'Send a Gift Card', to: '/gift-cards' },
      badges: ['Same-Day Toronto Delivery', 'Soft Pastel Designs', 'Free Gift Message'],
      moon: { top: 'Welcome', bottom: 'Little One' },
    },
    starField: true, // tap-to-burst stars over the whole page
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
    sections: ['reveal', 'favourites', 'styles', 'care', 'inspiration', 'collection'],
    copy: {
      reveal: {
        kicker: 'The Big Reveal',
        title: 'Pink or Blue, It’s Always Love.',
        text: 'Whether you already know or are waiting to find out, celebrate the moment with soft pastel flowers for the parents-to-be and their tiny surprise.',
        guess: 'What’s your guess?',
        cta: 'Shop New Baby Flowers',
        hello: 'Psst… hello! It’s me.',
        ask: 'Am I a boy… or a girl?',
        girl: 'It’s a Girl!',
        boy: 'It’s a Boy!',
        filmAlt: 'Animated film: a baby peeks out of the clouds, wonders “boy or girl?”, claps along to a countdown and pops a balloon that fills the sky with pink or blue confetti and flowers',
      },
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
  corporate: {
    key: 'corporate',
    route: 'corporate',
    sources: sourcesFor('corporate'),
    title: 'Corporate Flowers',
    hero: {
      layout: 'banner',
      image: MEDIA.aboutAtelierStudio,
      imageAlt: 'Our florists at work in the Danforth Avenue studio',
      eyebrow: 'CORPORATE FLOWERS · TORONTO',
      heading: ['Where Good', 'Business', 'Is in Bloom'],
      text: 'Flowers for the front desk, the client who said yes and the team that made it happen. Hand-tied at 803 Danforth Ave and delivered to offices across Toronto & the GTA.',
      cta: 'Shop Corporate Flowers',
      secondary: { label: 'Talk To A Florist', to: '/contact-us' },
      badges: ['Hand-Tied In Toronto', 'Same-Day Toronto Delivery', 'Free Gift Message'],
      note: 'Tap the tower and watch it dance',
      // the live 3D hero (TowerScene.jsx): without this line the photograph above is shown
      scene: 'An architect’s model of downtown Toronto in ivory and brass: in the middle a twisting tower builds itself, and roses open on every one of its terraces',
    },
    // scroll story under the hero (FloorsStory.jsx)
    floors: {
      imageAlt: 'A building in cross-section with a glass lift: roses on the front desk of the lobby, along the boardroom table, on the desks of a team with something to celebrate, and at a party on the roof',
      parts: [
        { kicker: 'One working day', title: 'Every Floor in Bloom', text: 'One building, one glass lift, and flowers waiting at every stop. Scroll, and ride along.' },
        { floor: 'L', kicker: '9:00 · The lobby', title: 'They meet your flowers first.', text: 'Before the handshake, before hello. Fresh roses on the front desk tell every visitor that they were expected.' },
        { floor: '8', kicker: '11:00 · The boardroom', title: 'The meeting that felt different.', text: 'Low, fragrant and all along the table, so people still see each other. Good news on the wall helps too.' },
        { floor: '21', kicker: '3:00 · The team', title: 'Somebody did something wonderful.', text: 'A first day, ten years, a deal signed at last. A bouquet on the right desk says it better than an email.' },
        { floor: 'R', kicker: '6:00 · The rooftop', title: 'And tonight, everyone is invited.', text: 'Launches, galas and holiday parties, with flowers on every table. Tell us the date, and we will plan them with you.', cta: 'Shop Corporate Flowers', secondary: { label: 'Plan An Event', to: '/events' } },
      ],
    },
    // "Say It With a Box of Roses" (RoseBox.jsx)
    roseBox: {
      kicker: 'Make It Yours',
      title: 'Say It With a Box of Roses',
      text: 'Choose the words and the flowers, and watch your next gift take shape.',
      messages: ['Thank You', 'Welcome', 'Congratulations', 'Ten Years Together'],
      flowers: {
        ivory: { name: 'Ivory', text: 'White and ivory roses: calm, polished and right in every room.', to: '/search?q=white', cta: 'See White & Ivory' },
        blush: { name: 'Blush', text: 'Soft pinks that feel personal: a welcome, a farewell, a warm thank-you.', to: '/search?q=pink', cta: 'See Blush & Pink' },
        champagne: { name: 'Champagne', text: 'Golden, generous tones for milestones and good news.', to: '/shop-all?sort=price-desc', cta: 'See Signature Designs' },
        burgundy: { name: 'Burgundy', text: 'Deep reds with presence, for the client you never want to lose.', to: '/search?q=red', cta: 'See Red Roses' },
      },
      secondary: { label: 'Ask For A Quote', to: '/contact-us' },
    },
    sections: ['moments', 'inspiration', 'consult', 'collection'],
    copy: {
      moments: { kicker: 'From Monday To Friday', title: 'Flowers That Work As Hard As You Do' },
      inspiration: { kicker: 'More Than A Bouquet', title: 'For Every Kind Of Business', text: 'Three easy ways to begin.' },
      consult: { kicker: 'Regular Orders & Events', title: 'Let’s Plan It Together', text: 'Tell us about your office, your event or the people you would like to thank. Our florists will suggest flowers that suit your space, your colours and your budget.' },
      collection: { kicker: 'Ready For Your Office', title: 'The Corporate Collection' },
    },
    moments: [
      { step: '01', title: 'The Front Desk', text: 'Fresh, elegant arrangements that greet everyone who walks in.', to: '/search?q=orchid', cta: 'See Orchids' },
      { step: '02', title: 'The Client', text: 'A generous bouquet and a handwritten card, after the signature or just because.', to: '/shop-all?sort=price-desc', cta: 'Signature Designs' },
      { step: '03', title: 'The Team', text: 'Birthdays, new babies, first days and work anniversaries, remembered in flowers.', to: '/birthday', cta: 'Birthday Flowers' },
    ],
    inspiration: [
      { title: 'Floral Gift Cards', text: 'Let clients and colleagues choose for themselves.', to: '/gift-cards', cta: 'Shop Gift Cards', image: MEDIA.blushBouquet },
      { title: 'Event Florals', text: 'Tables, stages and entrances for launches, galas and holiday parties.', to: '/events', cta: 'Explore Events', image: MEDIA.bridalBouquet },
      { title: 'Orchids For The Office', text: 'Quiet, sculptural and long-lasting, for desks and reception areas.', to: '/search?q=orchid', cta: 'See Orchids', image: MEDIA.orchids },
    ],
  },
};
