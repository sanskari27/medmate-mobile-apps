import { createContext, useContext, type ReactNode } from 'react';
import { classicTheme, type Theme } from '@medmate/theme';

const ThemeContext = createContext<Theme>(classicTheme);

export function ThemeProvider({ theme, children }: { theme: Theme; children?: ReactNode }) {
  return <ThemeContext.Provider value={theme}>{children}</ThemeContext.Provider>;
}

export function useTheme(): Theme {
  return useContext(ThemeContext);
}

/** Build a stylesheet from the active theme. Each theme's sheet is built once and reused. */
export function themedStyles<Styles>(build: (theme: Theme) => Styles): () => Styles {
  const built = new Map<Theme, Styles>();
  return function useStyles() {
    const theme = useTheme();
    const styles = built.get(theme) ?? build(theme);
    built.set(theme, styles);
    return styles;
  };
}
