import { createContext, useContext, useMemo } from 'react';
import { themes } from './themes.js';
import { ACTIVE_HOME_THEME } from './themeConfig.js';

// Homepage-only seasonal theme (from the original site). Switch it in src/theme/themeConfig.js.
const HomeThemeContext = createContext(null);

export function HomeThemeProvider({ children }) {
  const theme = themes[ACTIVE_HOME_THEME] || themes.default;
  const isChristmasTheme = ACTIVE_HOME_THEME === 'christmas';
  const isNewYearTheme = ACTIVE_HOME_THEME === 'newyear';

  const value = useMemo(
    () => ({
      name: ACTIVE_HOME_THEME,
      theme,
      colors: theme.colors,
      effects: theme.effects,
      isChristmasTheme,
      isNewYearTheme,
    }),
    [theme, isChristmasTheme, isNewYearTheme],
  );

  return (
    <HomeThemeContext.Provider value={value}>
      <div
        className="home-theme-scope"
        data-home-theme={ACTIVE_HOME_THEME}
        style={{
          '--home-page': theme.colors.page,
          '--home-surface': theme.colors.surface,
          '--home-surface-soft': theme.colors.surfaceSoft,
          '--home-text': theme.colors.text,
          '--home-text-muted': theme.colors.textMuted,
          '--home-primary': theme.colors.primary,
          '--home-primary-hover': theme.colors.primaryHover,
          '--home-accent': theme.colors.accent,
          '--home-border': theme.colors.border,
        }}
      >
        {children}
      </div>
    </HomeThemeContext.Provider>
  );
}

export function useHomeTheme() {
  const context = useContext(HomeThemeContext);
  if (!context) throw new Error('useHomeTheme must be used inside HomeThemeProvider');
  return context;
}
