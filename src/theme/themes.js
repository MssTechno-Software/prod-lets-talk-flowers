// Homepage-only themes. Keep the existing website styling unchanged;
// migrate homepage sections to these tokens gradually when requested.

export const themes = {
  default: {
    name: "Default",
    colors: {
      page: "#FAF7F2",
      surface: "#FFFFFF",
      surfaceSoft: "#F8F5EF",
      text: "#1F2421",
      textMuted: "#646865",
      primary: "#5A6216",
      primaryHover: "#484F11",
      accent: "#EAE0B5",
      border: "#EAE4D8",
    },
    effects: {
      snowfall: false,
      christmasLights: false,
      santaSleigh: false,
      festiveDecorations: false,
      fireworks: false,
    },
  },

  christmas: {
    name: "Christmas",
    colors: {
      page: "#FAF7F2",
      surface: "#FFFFFF",
      surfaceSoft: "#F8F5EF",
      text: "#1F2421",
      textMuted: "#646865",
      primary: "#5A6216",
      primaryHover: "#484F11",
      accent: "#EAE0B5",
      border: "#EAE4D8",
    },
    effects: {
      snowfall: true,
      christmasLights: true,
      santaSleigh: true,
      festiveDecorations: true,
      fireworks: false,
    },
  },

  newyear: {
    name: 'New Year',
    colors: {
      page: '#FCF8EF', surface: '#FFFDF8', surfaceSoft: '#F6EEDF',
      text: '#28241E', textMuted: '#6B6258', primary: '#8A6A2D',
      primaryHover: '#6E5120', accent: '#E8D3A0', border: '#E9DDC8',
    },
    // Champagne-gold New Year celebration: animated fireworks + golden sparkles, no Christmas effects.
    effects: {
      snowfall: false,
      christmasLights: false,
      santaSleigh: false,
      festiveDecorations: false,
      fireworks: true,
    },
  },
};
