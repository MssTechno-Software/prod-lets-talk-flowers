export const websiteConfig = {
  activeTheme: 'christmas', // 'christmas' | 'newyear' | 'default'

  useAutomaticTheme: false,
  automaticThemeSchedule: [
    // Dates are inclusive, use YYYY-MM-DD. Set useAutomaticTheme to true to enable.
    { theme: 'christmas', startsOn: '2026-11-15', endsOn: '2026-12-31' },
    { theme: 'newyear', startsOn: '2027-01-01', endsOn: '2027-01-10' },
  ],
  occasions: {
    birthday: true,
    wedding: false, // true: wedding experiences (Vivaha, Nikah, Christian, Mehndi) · false: the original Weddings menu and listing
    sympathy: true, // Sympathy, Funerals & Condolence page (/sympathy-funerals)
    romance: true, // the whole Love & Romance page (/love-and-romance), with "Love in Every Colour"
    anniversary: true, // the whole Anniversary page (/anniversary), with the animated hero, "Every Turn, Another Year" and "Your Years, in Flowers"
    newBaby: true,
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
export const isOccasionMusicEnabled = (occasion) => isOccasionRedesignEnabled(occasion) && Boolean(websiteConfig.occasionMusic[occasion]);
