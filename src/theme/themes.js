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
    },
  },
};
