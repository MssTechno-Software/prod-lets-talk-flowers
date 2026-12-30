export const websiteConfig = {
  activeTheme: 'newyear', // 'christmas' | 'newyear' (with the countdown to midnight in Toronto) | 'default'
  
  // Google Analytics 4 measurement ID ('G-XXXXXXXXXX', Google Analytics › Admin › Data streams).
  // Empty: no analytics at all. Filled in: visits to letstalkflowers.ca are counted and the Privacy Policy says so.
  googleAnalyticsId: '',

  useAutomaticTheme: false,
  automaticThemeSchedule: [
    // Dates are inclusive, use YYYY-MM-DD. Set useAutomaticTheme to true to enable.
    { theme: 'christmas', startsOn: '2026-11-15', endsOn: '2026-12-31' },
    { theme: 'newyear', startsOn: '2027-01-01', endsOn: '2027-01-10' },
  ],
  occasions: {
    birthday: true,
    sympathy: true, // Sympathy, Funerals & Condolence page (/sympathy-funerals)
    romance: true, // the whole Love & Romance page (/love-and-romance), with "Love in Every Colour"
    anniversary: true, // the whole Anniversary page (/anniversary), with the animated hero, "Every Turn, Another Year", "Your Years, in Flowers" and the LGBTQ+ section "Every Year, in Every Colour"
    newBaby: true,
    corporate: true, // the whole Corporate page (/corporate), with the tower in bloom, "Every Floor in Bloom" and "Say It With a Box of Roses"
  },
  // Weddings: every page, the menu and the card have a switch of their own. Changing one never
  // changes the others. true = the new design · false = as it was before.
  weddings: {
    megaMenu: false, // the Weddings menu in the header · false: the original menu
    homeCard: false, // the Weddings card in "Shop By Occasion" (home page and /occasions) · false: no card
    mainPage: false, // /weddings · false: the original product listing

    // Wedding traditions · false: the page is closed and every link to it disappears
    vivaha: false, // /weddings/vivaha (Hindu)
    nikah: false, // /weddings/nikah (Muslim)
    christian: false, // /weddings/christian
    mehndi: false, // /weddings/mehndi

    // Wedding services · false: the original product listing, and the menu link opens the Events page
    arches: false, // /weddings/arches
    bridesmaidsBouquets: false, // /weddings/bridesmaids-bouquets
    ceremonyFlorals: false, // /weddings/ceremony-florals
  },
  // Homepage, in every theme: a switch for each new section.
  homePage: {
    flowerStudio: false, // the flower studio, "A Private Studio for Custom Flowers", above the quote form · false: no such section
  },
  // Background music of the occasion pages, page by page.
  // true: the music plays by default and the small player is shown · false: no music and no player on that page.
  // A page switched off in `occasions` above has no music either.
  occasionMusic: {
    birthday: true,
    newBaby: true,
    sympathy: true,
    romance: true,
    anniversary: true,
    corporate: true,
  },
};

const supportedThemes = new Set(['christmas', 'newyear', 'default']);

export function getActiveTheme(today = new Date()) {
  if (websiteConfig.useAutomaticTheme) {
    const day = today.toISOString().slice(0, 10);
    const scheduled = websiteConfig.automaticThemeSchedule.find(
      ({ startsOn, endsOn }) => day >= startsOn && day <= endsOn,
    );
    if (scheduled && supportedThemes.has(scheduled.theme)) return scheduled.theme;
  }
  return supportedThemes.has(websiteConfig.activeTheme) ? websiteConfig.activeTheme : 'default';
}

export const ACTIVE_HOME_THEME = getActiveTheme();
export const isOccasionRedesignEnabled = (occasion) => Boolean(websiteConfig.occasions[occasion]);
/** One switch of `websiteConfig.weddings`: 'megaMenu', 'homeCard', 'mainPage', 'vivaha' … */
export const isWeddingEnabled = (name) => Boolean(websiteConfig.weddings[name]);
/** The same for a page's address: 'bridesmaids-bouquets' (/weddings/bridesmaids-bouquets) → bridesmaidsBouquets. */
export const isWeddingPageEnabled = (slug) => isWeddingEnabled(slug.replace(/-([a-z])/g, (_, letter) => letter.toUpperCase()));
/** One switch of `websiteConfig.homePage`: 'flowerStudio'. */
export const isHomeSectionEnabled = (name) => Boolean(websiteConfig.homePage[name]);
export const isOccasionMusicEnabled = (occasion) => isOccasionRedesignEnabled(occasion) && Boolean(websiteConfig.occasionMusic[occasion]);
