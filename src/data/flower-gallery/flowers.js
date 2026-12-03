// Flower Gallery content, taken from the original Let's Talk Flowers flower gallery
// (letstalkflowers.ca/flower-gallery — the uploaded 7-page PDF), in the same order and wording.
// Presentation lives in src/components/flower-gallery/; images are keys into ./assets.js.
//
// Each flower's `content` is an ordered list of blocks, rendered in sequence:
//   { type: 'meaning', text }                         "Meaning:" callout
//   { type: 'p', text }                               paragraph
//   { type: 'colors', title, items: [{ name, text }] } colour meanings (swatch from the name)
//   { type: 'cards', title, items: [{ title, latin?, text }] }  types / forms / symbolism
//   { type: 'callout', title, text }                  highlighted note
//   { type: 'stat', value, label, text }              figure + explanation
// `media` lists the supporting photographs and variety charts shown under the profile.
// `varieties` repeats the names printed on a variety chart as text (search, screen readers).

export const FLOWERS = [
  {
    slug: 'orchid',
    name: 'Orchid',
    botanical: 'Phalaenopsis · Orchidaceae',
    kicker: 'Flower Meaning',
    image: 'orchids/purple-phalaenopsis-orchid',
    imageAlt: 'Purple phalaenopsis orchid in a dark pot beside lucky bamboo',
    content: [
      {
        type: 'meaning',
        text: 'Beauty, fertility and creativity. Different orchid colors are said to represent different forms of good luck.',
      },
    ],
    media: [{ image: 'orchids/orchid-varieties', alt: 'Chart of thirteen phalaenopsis orchid varieties with their names', caption: 'Orchid varieties', chart: true }],
    varieties: {
      title: 'Varieties shown',
      names: ['Anastasia 7', 'Anastasia 10', 'Coco 9', 'Coco 5', 'Elif 23', 'Piper 10', 'Cute Holly 23', 'Piper 3', 'Steffi 4', 'Rosie 1', 'Vega 8', 'Vega 9'],
    },
  },
  {
    slug: 'babys-breath',
    name: 'Baby’s Breath',
    botanical: 'Gypsophila paniculata · Caryophyllaceae',
    kicker: 'Flower Meaning',
    image: 'babys-breath/babys-breath-vase',
    imageAlt: 'Baby’s breath in a small glass vase on a blush cloth',
    content: [
      {
        type: 'meaning',
        text: 'Everlasting love. It is a delicate filler flower that works beautifully between larger blooms and is often recommended for anniversaries.',
      },
    ],
    media: [],
  },
  {
    slug: 'geranium',
    name: 'Geranium',
    botanical: 'Pelargonium · Geraniaceae',
    kicker: 'Flower Meaning',
    image: 'geranium/pink-geranium',
    imageAlt: 'Pink geranium blooms with deep pink centres',
    content: [
      {
        type: 'p',
        text: 'Who couldn’t use some extra comfort in their life? That’s what the Geranium stands for. Slip it into an arrangement for a touch of familiarity and coziness.',
      },
      { type: 'meaning', text: 'Comfort, familiarity and coziness.' },
    ],
    media: [],
  },
  {
    slug: 'rose',
    name: 'Rose',
    botanical: 'Rosa · Rosaceae',
    kicker: 'Flower Meaning',
    image: 'roses/red-roses-vase',
    imageAlt: 'Red roses with baby’s breath and lavender in a glass vase',
    content: [
      {
        type: 'meaning',
        text: 'For red roses specifically: love and desire. Red roses are a romantic choice for Valentine’s Day or an anniversary.',
      },
      {
        type: 'p',
        text: 'Roses are red… and pink, white, purple, orange, green, and blue, too! With each carrying a different meaning.',
      },
      {
        type: 'colors',
        title: 'Rose Color Meanings',
        items: [
          { name: 'Red', text: 'Romantic love, passion, and deep devotion.' },
          { name: 'White', text: 'Purity, innocence, and new beginnings.' },
          { name: 'Pink', text: 'Gratitude, grace, and admiration.' },
          { name: 'Yellow', text: 'Friendship, joy, and warmth.' },
          { name: 'Orange', text: 'Energy, fascination, and excitement.' },
          { name: 'Peach', text: 'Sincerity and modest gratitude.' },
          { name: 'Lavender', text: 'Enchantment and love at first sight.' },
          { name: 'Blue', text: 'Mystery and the unattainable.' },
          { name: 'Black', text: 'New eras, courage, or farewell.' },
        ],
      },
    ],
    media: [
      { image: 'roses/mixed-rose-bouquet', alt: 'Hand-tied bouquet of red, pink, orange, peach and lavender roses in kraft paper', caption: 'Roses in every colour' },
      { image: 'roses/rose-varieties', alt: 'Chart of twenty-one garden rose varieties with their names', caption: 'Garden rose varieties', chart: true },
    ],
    varieties: {
      title: 'Garden roses shown include',
      names: [
        'Emily Brontë', 'Wollerton Old Hall', 'Eustacia Vye', 'Jubilee Celebration', 'William Morris', 'Scepter’d Isle',
        'The Wedgwood Rose', 'Emma Bridgewater', 'Mary Rose', 'Princess Alexandra of Kent', 'The Alnwick Rose', 'Boscobel',
        'A Shropshire Lad', 'Jude the Obscure', 'Lichfield Angel', 'Bathsheba', 'Crown Princess Margareta', 'Carolyn Knight',
      ],
    },
  },
  {
    slug: 'zinnia',
    name: 'Zinnia',
    botanical: 'Zinnia elegans · Asteraceae',
    kicker: 'Flower Meaning',
    image: 'zinnia/zinnia-bouquet',
    imageAlt: 'Bright bouquet of pink, magenta, orange and coral zinnias',
    content: [{ type: 'meaning', text: 'Lasting affection, especially in reference to absent friends.' }],
    media: [],
  },
  {
    slug: 'lotus',
    name: 'Lotus',
    botanical: 'Nelumbo nucifera · Nelumbo lutea',
    kicker: 'Flower Meaning',
    image: 'lotus/white-lotus',
    imageAlt: 'White water flower resting on dark water among green pads',
    content: [
      { type: 'meaning', text: 'Rebirth, self-regeneration, purity and enlightenment in many Eastern cultures.' },
      {
        type: 'p',
        text: 'The lotus flower (Nelumbo nucifera or Nelumbo lutea) is a famous aquatic perennial plant known for its large, elegant pink, white, or yellow blooms that rise high above the water’s surface. It holds deep cultural and spiritual meaning worldwide.',
      },
      {
        type: 'callout',
        title: 'The Significance of the Lotus',
        text: 'Purity, resilience, and spiritual awakening. It grows up through dark, muddy water to bloom clean and bright in the sun, representing how people can rise above hard times to find peace and wisdom, significant in Buddhism and Hinduism.',
      },
    ],
    media: [],
  },
  {
    slug: 'peony',
    name: 'Peony',
    botanical: 'Paeonia · Paeoniaceae',
    kicker: 'Flower Meaning',
    image: 'peonies/red-peony',
    imageAlt: 'Deep red double peony surrounded by round buds',
    content: [
      {
        type: 'p',
        text: 'Peonies are loved for their generous flower heads, abundant petals, and beautifully rounded shape. Their lush appearance allows even a simple peony-focused design to feel full, expressive, and thoughtfully chosen.',
      },
      {
        type: 'p',
        text: 'Peony flowers come in several forms. Single peonies have a more open centre and fewer rows of petals, semi-double varieties offer added fullness, and double peonies feature densely layered petals that create their famously abundant appearance.',
      },
      {
        type: 'p',
        text: 'Peonies are commonly available in white, cream, blush, pink, coral, red, and yellow, with some varieties displaying deeper or blended shades.',
      },
      {
        type: 'p',
        text: 'Peonies generally symbolize romance, prosperity, wealth, good fortune, and a happy marriage. These lush blooms are frequent favorites for weddings and represent deep affection and honor across many different cultures.',
      },
      {
        type: 'cards',
        title: 'General Symbolism',
        items: [
          { title: 'Love and Romance', text: 'Deeply tied to happy relationships, affection, and bridal bouquets.' },
          { title: 'Wealth and Prosperity', text: 'Often linked to abundance and financial or personal success.' },
          { title: 'Honor and Nobility', text: 'Recognized as a sign of respect and high social standing.' },
          { title: 'Bashfulness', text: 'Derived from a Western Victorian tradition linking them to shyness.' },
        ],
      },
    ],
    media: [{ image: 'peonies/peony-varieties', alt: 'Chart of twenty peony varieties with names and bloom season', caption: 'Peony varieties and bloom season', chart: true }],
    varieties: {
      title: 'Varieties shown include',
      names: [
        'Avis Varner — mid season', 'Big Ben — early', 'Bowl of Cream — mid season', 'Blush Queen — late season',
        'Catharina Fontijn — mid season', 'Charles White — mid season', 'Coral Charm — very early', 'Coral Sunset — early',
        'Félix Crousse — mid season', 'Felix Supreme — mid season', 'Festiva Maxima — early', 'Florence Nicholls — mid season',
        'Joker', 'Jules Elie — mid season',
      ],
    },
  },
  {
    slug: 'carnation',
    name: 'Carnation',
    botanical: 'Dianthus caryophyllus · Caryophyllaceae',
    kicker: 'Flower Meaning',
    image: 'carnations/pink-carnations',
    imageAlt: 'Close view of ruffled blush and pink carnations',
    content: [
      {
        type: 'p',
        text: 'Carnations generally symbolize love, fascination, and distinction. Their specific meaning changes by color, representing deep romantic passion in red shades, maternal gratitude in pink, and pure love or remembrance in white.',
      },
      {
        type: 'colors',
        title: 'Color Meanings',
        items: [
          { name: 'Red', text: 'Deep love, passion, and admiration.' },
          { name: 'Pink', text: 'Gratitude, appreciation, and a mother’s love.' },
          { name: 'White', text: 'Purity, innocence, and good luck.' },
          { name: 'Yellow', text: 'Disappointment and rejection.' },
        ],
      },
      {
        type: 'callout',
        text: 'Carnations are also widely chosen for special events like Mother’s Day, weddings, and significant in funerals to express love, gratitude, and remembrance.',
      },
    ],
    media: [{ image: 'carnations/carnation-varieties', alt: 'Chart of nine carnation colours with their names', caption: 'Carnation colours', chart: true }],
    varieties: {
      title: 'Colours shown',
      names: ['Ivory / Cream', 'Blush', 'Bi-Color', 'Beige', 'Terra Cotta', 'Dusty Mauve', 'Hypnosis', 'Minerva', 'Burgundy'],
    },
  },
  {
    slug: 'hydrangea',
    name: 'Hydrangea',
    botanical: 'Hydrangea · Hydrangeaceae',
    kicker: 'Flower Meaning',
    image: 'hydrangeas/hydrangea-bouquet',
    imageAlt: 'Bouquet of pink, blue, purple and cream hydrangeas',
    content: [
      {
        type: 'p',
        text: 'There are six main types of garden hydrangeas: Bigleaf, Panicle, Smooth, Oakleaf, Mountain, and Climbing. These types vary in bloom shape, sun tolerance, and pruning requirements.',
      },
      {
        type: 'cards',
        items: [
          { title: 'Bigleaf Hydrangea', latin: 'H. macrophylla', text: 'Features mophead or lacecap blooms that change color with soil pH; blooms on old wood.' },
          { title: 'Panicle Hydrangea', latin: 'H. paniculata', text: 'Hardy and sun-loving, with cone-shaped white blooms that age to pink; blooms on new wood.' },
          { title: 'Smooth Hydrangea', latin: 'H. arborescens', text: 'Known for large, round, white flower heads such as ‘Annabelle’; very cold-hardy.' },
          { title: 'Oakleaf Hydrangea', latin: 'H. quercifolia', text: 'Distinct for its oak-like foliage, fall color, and white panicle blooms.' },
          { title: 'Mountain Hydrangea', latin: 'H. serrata', text: 'Resembles a smaller bigleaf with delicate lacecap flowers and better cold tolerance.' },
          { title: 'Climbing Hydrangea', latin: 'H. anomala', text: 'A woody vine with white, lacey, flat-topped flowers that clings to structures.' },
        ],
      },
      { type: 'p', text: 'Hydrangeas symbolize gratitude, grace, and beauty, but their meaning changes by color, culture, and history.' },
      {
        type: 'colors',
        title: 'Color Meanings',
        items: [
          { name: 'Pink', text: 'True feelings, romance, and sincere love.' },
          { name: 'Blue', text: 'Apology, regret, forgiveness, and gratitude.' },
          { name: 'White', text: 'Purity, grace, and abundance.' },
          { name: 'Purple', text: 'Wealth, royalty, and deep understanding.' },
          { name: 'Green', text: 'Renewal, good fortune, and youth.' },
        ],
      },
    ],
    media: [{ image: 'hydrangeas/hydrangea-types', alt: 'Chart: 9 types of hydrangeas that add charm and color to any garden', caption: '9 types of hydrangeas', chart: true }],
    varieties: {
      title: 'Types shown',
      names: ['Bigleaf', 'Panicle', 'Smooth', 'Oakleaf', 'Climbing', 'Mountain', 'Reblooming', 'PeeGee', 'Hydrangea involucrata'],
    },
  },
  {
    slug: 'chrysanthemums',
    name: 'Chrysanthemums',
    subtitle: '(Mums)',
    botanical: 'Chrysanthemum · Asteraceae',
    kicker: 'Flower Meaning',
    image: 'chrysanthemums/pink-chrysanthemums',
    imageAlt: 'Close view of pink and white incurved chrysanthemums',
    content: [
      {
        type: 'p',
        text: 'Chrysanthemums are magnificent flowers split into 13 official blooms based on petal shape and flower form. They range from tight spheres to daisy-like shapes and dramatic spidery varieties.',
      },
      {
        type: 'cards',
        title: 'Popular Bloom Forms',
        items: [
          { title: 'Pompon', text: 'Small, tight, perfectly round globe-shaped blooms.' },
          { title: 'Spider', text: 'Long, narrow, tubular petals that stretch out.' },
          { title: 'Anemone', text: 'Daisy-like flowers featuring a prominent raised center.' },
          { title: 'Spoon', text: 'Flat outer ray petals that widen at the tips.' },
          { title: 'Quill', text: 'Straight, long, tubular petals that look like quills.' },
          { title: 'Incurve', text: 'Large formal globe blooms with inward-curving petals.' },
          { title: 'Reflex', text: 'Large blossoms with petals that curve downward.' },
          { title: 'Single / Daisy', text: 'Simple flat flowers with a prominent center disk.' },
        ],
      },
      {
        type: 'colors',
        title: 'Meaning by Color',
        items: [
          { name: 'Red', text: 'Love, deep passion, or romantic affection.' },
          { name: 'Yellow', text: 'Slighted love, or bright gratitude and positivity.' },
          { name: 'White', text: 'Purity, honesty, truth, or solemn remembrance.' },
          { name: 'Purple', text: 'Good wishes, well-being, or a desire for health.' },
        ],
      },
    ],
    media: [{ image: 'chrysanthemums/chrysanthemum-varieties', alt: 'Chrysanthemum blooms in twenty-four colours', caption: 'Chrysanthemum colours', chart: true }],
  },
  {
    slug: 'dahlias',
    name: 'Dahlias',
    botanical: 'Dahlia · Asteraceae',
    kicker: 'Flower Meaning',
    image: 'dahlias/dahlia-collection',
    imageAlt: 'Abundant collection of pink, coral, peach and white dahlias',
    content: [
      {
        type: 'p',
        text: 'Dahlias are easy to grow, come in a brilliant rainbow of colors, are nearly unmatched in terms of production, and have flowers in a range of shapes that resemble daisies, peonies, and even water lilies.',
      },
      {
        type: 'p',
        text: 'Dahlia flowers symbolize inner strength, dignity, elegance, and a lasting commitment. They also represent positive change, creativity, and standing out in a crowd.',
      },
      {
        type: 'stat',
        value: '30–49',
        label: 'Wild species',
        text: 'Human breeding has created tens of thousands of named cultivars and varieties, with estimates ranging from 20,000 to over 50,000 distinct types.',
      },
      {
        type: 'cards',
        title: 'Symbolism of Dahlias',
        items: [
          { title: 'Inner Strength', text: 'Reflects the plant’s hardy nature and ability to thrive through tough conditions.' },
          { title: 'Elegance & Grace', text: 'Associated with sophistication and dignified beauty.' },
          { title: 'Commitment', text: 'Symbolizes a lasting bond and devotion between people.' },
        ],
      },
      {
        type: 'colors',
        title: 'Meanings by Color',
        items: [
          { name: 'Red', text: 'Strength, power, and deep passion.' },
          { name: 'Pink & Purple', text: 'Grace, kindness, dignity, and royalty.' },
          { name: 'White', text: 'Purity, innocence, and new beginnings.' },
          { name: 'Yellow & Orange', text: 'Joy, warmth, and optimism.' },
          { name: 'Dark Burgundy / Black', text: 'Mystery, depth, and bold individuality.' },
        ],
      },
    ],
    media: [{ image: 'dahlias/dahlia-varieties', alt: 'Nine dahlia blooms in pink, cream, coral, lilac and red', caption: 'Dahlia forms and colours', chart: true }],
  },
  {
    slug: 'lilies',
    name: 'Lilies',
    botanical: 'Lilium · Liliaceae',
    kicker: 'Flower Meaning',
    image: 'lilies/tiger-lily',
    imageAlt: 'Orange tiger lily with dark spots',
    content: [
      {
        type: 'p',
        text: 'Lilies are popular garden plants. Twelve common types of lilies grown in home gardens include Asiatic, Oriental, Trumpet, Tiger, Easter, Martagon, Calla, Turk’s Cap, LA Hybrid, Wood, Stargazer, and Red lilies.',
      },
      {
        type: 'p',
        text: 'Lilies generally symbolize purity, devotion, and rebirth. Their meaning changes based on color and culture, representing everything from royal elegance to passionate love.',
      },
      {
        type: 'colors',
        title: 'Meanings by Color',
        items: [
          { name: 'White', text: 'Purity, innocence, and rebirth.' },
          { name: 'Pink', text: 'Prosperity, romance, and admiration.' },
          { name: 'Red', text: 'Passion, desire, and deep love.' },
          { name: 'Yellow', text: 'Joy, gratitude, and new beginnings.' },
          { name: 'Orange', text: 'Energy, confidence, and warmth.' },
        ],
      },
    ],
    media: [{ image: 'lilies/lily-varieties', alt: 'Chart: lily flower names, eighteen lily types', caption: 'Lily flower names', chart: true }],
    varieties: {
      title: 'Lilies shown',
      names: [
        'Asiatic', 'Oriental', 'Trumpet', 'Tiger', 'Easter', 'Madonna', 'Stargazer', 'Casablanca', 'Rubrum',
        'Golden-Rayed', 'Canada', 'Leopard', 'Turk’s Cap', 'Regal', 'Gloriosa', 'Flame', 'Henry’s', 'Japanese',
      ],
    },
  },
  {
    slug: 'tulips',
    name: 'Tulips',
    botanical: 'Tulipa · Liliaceae',
    kicker: 'Flower Meaning',
    image: 'tulips/tulip-field',
    imageAlt: 'Field of red, yellow, white and pink tulips',
    content: [
      {
        type: 'p',
        text: 'Once spring has sprung, that means the tulip is showcasing her spectacular beauty. Tulips belong to the lily family and are native to Eurasia and North Africa.',
      },
      {
        type: 'p',
        text: 'Different types of tulips have different bloom times, divided into early spring, mid-spring and late spring. In their peak season, tulips make stunning floral arrangements that can range from simple to exotic.',
      },
      {
        type: 'p',
        text: 'Tulips generally symbolize deep love, rebirth, and charity. As one of the first spring blooms, they represent new beginnings.',
      },
      {
        type: 'cards',
        title: 'Symbolism',
        items: [
          { title: 'Rebirth', text: 'Springtime return, fresh starts, and overcoming hard times.' },
          { title: 'Deep Love', text: 'Honest, enduring affection and profound connection.' },
          { title: 'Charity', text: 'Open-hearted generosity, warmth, and goodwill.' },
        ],
      },
      {
        type: 'colors',
        title: 'Meanings by Color',
        items: [
          { name: 'Red', text: 'True love, passion, and romance.' },
          { name: 'Yellow', text: 'Joy, cheerfulness, and hope.' },
          { name: 'White', text: 'Forgiveness, respect, purity, and remembrance.' },
          { name: 'Pink', text: 'Affection, care, and good wishes.' },
          { name: 'Purple', text: 'Royalty, elegance, and dignity.' },
          { name: 'Orange', text: 'Enthusiasm, energy, and warmth.' },
        ],
      },
    ],
    media: [{ image: 'tulips/tulip-varieties', alt: 'Chart of thirty-three tulip varieties with their names', caption: 'Tulip varieties', chart: true }],
    varieties: {
      title: 'Varieties shown include',
      names: [
        'Snowboard', 'Striped Bellona', 'Strong Gold', 'Sugar Love', 'Sweet Rosy', 'Switch', 'Synaeda Amour', 'Synaeda Blue',
        'Synaeda Orange', 'The Cure', 'Unique de France', 'Upstar', 'Verandi', 'Verona', 'Viking', 'Washington',
        'White Dream', 'White Marvel', 'World’s Favourite', 'Yellow Flight', 'Yokohama',
      ],
    },
  },
  {
    slug: 'calla-lilies',
    name: 'Calla Lilies',
    subtitle: '(Zantedeschia)',
    botanical: 'Zantedeschia · Araceae',
    kicker: 'Flower Meaning',
    image: 'calla-lilies/calla-lily-field',
    imageAlt: 'Rows of yellow, red, white and dark burgundy calla lilies',
    content: [
      {
        type: 'p',
        text: 'Calla lilies feature elegant trumpet-shaped blooms and come in two main groups: large, classic white species and compact, vibrant colored hybrids.',
      },
      {
        type: 'p',
        text: 'There are 8 wild species in the Zantedeschia genus, but growers have bred hundreds of named cultivars and hybrid varieties in a wide range of colors.',
      },
      {
        type: 'p',
        text: 'Calla lilies generally symbolize beauty, rebirth, and purity, drawing their name from the Greek word calla, meaning “beautiful”. They are frequent choices for weddings and funerals alike because they represent both life transitions and majestic elegance.',
      },
      {
        type: 'cards',
        title: 'Symbolism',
        items: [
          { title: 'Purity and Innocence', text: 'Linked deeply with holiness and the Virgin Mary in Christian traditions.' },
          { title: 'Rebirth and Resurrection', text: 'Often tied to Easter and new beginnings because of their trumpet shape and spring blooming cycle.' },
          { title: 'Faithfulness and Devotion', text: 'Frequently used in bridal bouquets to wish couples marital bliss.' },
        ],
      },
    ],
    media: [],
  },
  {
    slug: 'lisianthus',
    name: 'Lisianthus',
    botanical: 'Eustoma grandiflorum · Gentianaceae',
    kicker: 'Flower Meaning',
    image: 'lisianthus/lisianthus-stems',
    imageAlt: 'Stems of cream and blush double lisianthus',
    content: [
      {
        type: 'p',
        text: 'Lisianthus flowers (Eustoma grandiflorum) are grouped by petal form, growth habit, and bloom time. They feature rose-like or tulip-like blooms with tissue-thin ruffled petals in shades of white, pink, purple, lavender, champagne, and bicolors.',
      },
      {
        type: 'cards',
        title: 'Petal Types',
        items: [
          { title: 'Single-Flowered', text: 'Cup-shaped blooms that resemble tulips or single poppies.' },
          { title: 'Double-Flowered', text: 'Dense, multi-layered petals that closely mimic garden roses or peonies.' },
          { title: 'Triple-Flowered / Extra' },
        ],
      },
      {
        type: 'cards',
        title: 'Common Colors',
        items: [
          { title: 'White & Cream', text: 'Pure tones often used for weddings and elegant bouquets.' },
          { title: 'Pinks & Roses', text: 'Ranging from soft blush and light pink to deep rose.' },
          { title: 'Purples & Lavenders', text: 'Deep violet, rich purple, and soft lavender.' },
          { title: 'Bicolors', text: 'Multi-colored petals featuring contrasting tips.' },
          { title: 'Unique Tones', text: 'Earthy champagne, apricot, pale antique green, and bold tones.' },
        ],
      },
      {
        type: 'callout',
        text: 'Lisianthus flowers symbolize lifelong bonds, deep gratitude, appreciation, and charisma. These ruffled blooms represent a graceful journey of rising above humble beginnings.',
      },
      {
        type: 'cards',
        title: 'Core Meanings',
        items: [
          { title: 'Lifelong Bonds', text: 'Represent deep devotion and a lifelong commitment between partners.' },
          { title: 'Gratitude & Appreciation', text: 'Serve as an ideal gift to say thank you or show deep admiration.' },
          { title: 'Charisma & Charm', text: 'Mirror an outgoing, magnetic, and sociable personality.' },
        ],
      },
    ],
    media: [{ image: 'lisianthus/lisianthus-varieties', alt: 'Twelve lisianthus colours from lavender and white to pink, apricot and green', caption: 'Lisianthus colours', chart: true }],
  },
  {
    slug: 'amaryllis',
    name: 'Amaryllis',
    botanical: 'Hippeastrum · Amaryllidaceae',
    kicker: 'Flower Meaning',
    image: 'amaryllis/red-amaryllis',
    imageAlt: 'Red amaryllis blooms with white star centres',
    content: [
      {
        type: 'p',
        text: 'Amaryllis flowers (commonly sold as Hippeastrum) are popular bulb plants known for large, trumpet-shaped blooms.',
      },
      {
        type: 'cards',
        items: [
          { title: 'Large Flowering', text: 'Grand, classic single blossoms up to 8–10 inches wide.' },
          { title: 'Double Flowering', text: 'Lush, multi-layered petals that look full and fluffy.' },
          { title: 'Cybister', text: 'Thin, exotic spider-like petals.' },
          { title: 'Trumpet-Shaped', text: 'Elegant, elongated blooms.' },
        ],
      },
      {
        type: 'p',
        text: 'The amaryllis flower symbolizes strength, determination, pride, and radiant beauty. It represents fierce resilience because it grows tall and blooms brightly during the cold winter months.',
      },
      {
        type: 'cards',
        title: 'Core Meanings',
        items: [
          { title: 'Pride', text: 'The tall, straight stem makes the flower look proud and bold.' },
          { title: 'Determination', text: 'The story of Amaryllis links the flower to deep grit and focused effort.' },
          { title: 'Resilience', text: 'The plant bursts from a dormant bulb into a massive bloom, showing inner power and triumph over hardship.' },
        ],
      },
      {
        type: 'colors',
        title: 'Color Meanings',
        items: [
          { name: 'Red', text: 'Deep love, passion, and holiday joy.' },
          { name: 'White', text: 'Purity, innocence, and new starts.' },
          { name: 'Pink', text: 'Affection, friendship, and playful love.' },
          { name: 'Orange', text: 'Good health, energy, and happiness.' },
          { name: 'Yellow', text: 'Good luck, joy, and optimism.' },
          { name: 'Purple', text: 'Royalty, respect, and deep spirituality.' },
        ],
      },
    ],
    media: [{ image: 'amaryllis/amaryllis-varieties', alt: 'Sixteen amaryllis varieties: red, pink, white, striped, green and spider forms', caption: 'Amaryllis varieties', chart: true }],
  },
  {
    slug: 'ranunculus',
    name: 'Ranunculus',
    botanical: 'Ranunculus asiaticus · Ranunculaceae',
    kicker: 'Flower Meaning',
    image: 'ranunculus/pink-ranunculus',
    imageAlt: 'Close view of a pink and white picotee ranunculus',
    content: [
      {
        type: 'p',
        text: 'Ranunculus flowers are popular plants known for their multi-layered, rose-like petals and bright colors. They grow from claw-like corms in cool conditions.',
      },
      {
        type: 'p',
        text: 'Ranunculus flowers come in several popular commercial and garden series, categorized by bloom shape, size, and breeding origin. Major types include Italian Elegance, Cloni, Amandine, La Belle, Pon Pon, and Butterfly varieties.',
      },
      {
        type: 'callout',
        text: 'The ranunculus flower universally symbolizes charm, radiant attractiveness, and the feeling of being dazzled by someone. Its tightly layered petals unfurling from a bud also represent opening one’s heart, inner radiance, and new beginnings.',
      },
      {
        type: 'cards',
        title: 'General Symbolism',
        items: [
          { title: 'Charm & Appeal', text: 'Means “I am dazzled by your charms” or signifies a deep, budding crush.' },
          { title: 'Personal Growth', text: 'The way the paper-thin petals unfold signifies opening the mind or heart to a new chapter.' },
        ],
      },
    ],
    media: [{ image: 'ranunculus/ranunculus-varieties', alt: 'Chart of thirty-three ranunculus colours with their Italian names', caption: 'Ranunculus colours', chart: true }],
    varieties: {
      title: 'Colours shown',
      names: [
        'Bianco Sfumato', 'Bianco uno', 'Bianco due', 'Bianco tre', 'Ciclamino uno', 'Ciclamino due',
        'Clementine uno', 'Clementine due', 'Clementine tre', 'Clementine quattro', 'Clementine cinque', 'Clementine sei',
        'Giallo uno', 'Giallo due', 'Giallo tre', 'Pastello', 'Pesca',
        'Rosa Chiaro uno', 'Rosa Chiaro due', 'Rosa Chiaro tre', 'Rosa Chiaro quattro', 'Rosa Chiaro cinque',
        'Rosa Scuro uno', 'Rosa Scuro due', 'Rosa Scuro tre', 'Rosa Scuro quattro',
        'Rosso uno', 'Rosso due', 'Rosso tre', 'Rosso quattro', 'Rosso cinque', 'Vaniglia', 'Viola',
      ],
    },
  },
  {
    slug: 'bird-of-paradise',
    name: 'Bird of Paradise',
    botanical: 'Strelitzia reginae · Strelitziaceae',
    kicker: 'Spiritual Meaning',
    image: 'bird-of-paradise/bird-of-paradise',
    imageAlt: 'Orange and blue bird of paradise flower among green leaves',
    content: [
      {
        type: 'p',
        text: 'The bird of paradise’s spiritual meaning delves into the mystical realm. Representing reaching a heavenly state and symbolizing enlightenment, the plant is often seen as a guide for spiritual growth and self-realization. Its connection to paradise resonates with themes of transformation, inner peace, and connection to the divine.',
      },
    ],
    media: [{ image: 'bird-of-paradise/bird-of-paradise-leaves', alt: 'Bird of paradise flower rising between broad leaves against a pale background', caption: 'Bird of paradise' }],
  },
];

/** Filter pills, in display order. */
export const CATEGORIES = [{ slug: 'all', name: 'All Flowers' }, ...FLOWERS.map(({ slug, name }) => ({ slug, name }))];

export const HERO = {
  eyebrow: 'A Guide to Flowers',
  title: 'Every flower has a story',
  intro:
    'From love and devotion to friendship, strength and new beginnings, flowers have long been used to express feelings that words cannot always capture.',
  image: 'hero/florist-atelier',
  imageAlt: 'Florist arranging fresh roses, peonies and orchids in a sunlit flower studio',
};

export const CLOSING = {
  eyebrow: 'The Flower Directory',
  title: 'Meanings & Symbolism',
  text: 'Our florists hand-select the season’s finest flowers and arrange them fresh at our Toronto studio — ready to say what words alone cannot.',
  cta: { label: 'Explore the Shop', to: '/shop-all' },
  image: 'hero/hand-tied-bouquet',
  imageAlt: 'Hand-tied bouquet of pink garden roses, white lilies and burgundy hydrangea tied with a blush ribbon',
};
