import {
  brand,
  gold,
  goldDark,
  gradients,
  mint,
  mintDark,
  neutral,
  neutralDark,
  semantic,
  semanticDark,
  status,
  statusDark,
  storeAccents,
  storeAccentsDark,
  type GradientToken,
} from './colors';
import { radii } from './spacing';
import { fontFamily } from './typography';

type Shades<T> = { [K in keyof T]: T[K] extends string ? string : Shades<T[K]> };

export type ButtonMetrics = {
  height: number;
  radius: number;
  paddingHorizontal: number;
  text: 'button' | 'buttonSmall' | 'controlLarge' | 'controlSmall';
};

export type Theme = {
  scheme: 'light' | 'dark';
  brand: Shades<typeof brand>;
  mint: Shades<typeof mint>;
  gold: Shades<typeof gold>;
  neutral: Shades<typeof neutral>;
  status: Shades<typeof status>;
  semantic: Shades<typeof semantic>;
  storeAccents: Shades<typeof storeAccents>;
  gradients: Record<GradientToken, { colors: readonly string[] }>;
  button: { large: ButtonMetrics; small: ButtonMetrics; onGold: string };
  field: { borderColor: string; fontFamily?: string };
};

/** The look an app keeps when it mounts no `ThemeProvider`. The rider app relies on it. */
export const classicTheme: Theme = {
  scheme: 'light',
  brand,
  mint,
  gold,
  neutral,
  status,
  semantic,
  storeAccents,
  gradients,
  button: {
    large: { height: 50, radius: radii.pill, paddingHorizontal: 16, text: 'button' },
    small: { height: 34, radius: radii.pill, paddingHorizontal: 16, text: 'buttonSmall' },
    onGold: brand.green,
  },
  field: { borderColor: semantic.border },
};

const faint = '#838F88';

export const lightTheme: Theme = {
  ...classicTheme,
  neutral: { ...neutral, faint },
  semantic: { ...semantic, textFaint: faint },
  button: {
    large: { height: 52, radius: radii.lg, paddingHorizontal: 20, text: 'controlLarge' },
    small: { height: 36, radius: radii.sm, paddingHorizontal: 14, text: 'controlSmall' },
    onGold: brand.forest,
  },
  field: { borderColor: semantic.borderStrong, fontFamily: fontFamily['500'] },
};

export const darkTheme: Theme = {
  ...lightTheme,
  scheme: 'dark',
  mint: mintDark,
  gold: goldDark,
  neutral: neutralDark,
  status: statusDark,
  semantic: semanticDark,
  field: { ...lightTheme.field, borderColor: semanticDark.borderStrong },
  storeAccents: storeAccentsDark,
  gradients: {
    ...gradients,
    art: { ...gradients.art, colors: ['#E2EDE6', '#C9DDD0'] },
    mint: { ...gradients.mint, colors: [mintDark[100], '#1C3A2B'] },
    blush: { ...gradients.blush, colors: [storeAccentsDark.women.bg, '#3A1D2B'] },
    lab: { ...gradients.lab, colors: [mintDark[100], '#1C3A2B'] },
  },
};
