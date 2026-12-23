/**
 * MedMate colour variables, taken from the Figma design system.
 * A hex literal inside a component is a bug — use these tokens.
 */

export const brand = {
  forest: '#1B3D29',
  green: '#2F7D52',
  green700: '#256B46',
  gold: '#D9A648',
  mint: '#8FD4A8',
} as const;

export const mint = {
  50: '#F4FBF6',
  100: '#E9F6EE',
  200: '#D9F0E1',
  300: '#BDE5CB',
  400: '#8FD4A8',
} as const;

export const gold = {
  50: '#FDF8EA',
  100: '#FAEDC9',
  200: '#F2D996',
  300: '#D9A648',
  ink: '#855B0C',
} as const;

export const neutral = {
  ink: '#14201A',
  ink2: '#3B4842',
  muted: '#65726B',
  faint: '#9AA59F',
  line2: '#D5DDD8',
  line: '#E7ECE9',
  surface: '#FFFFFF',
  surface2: '#F5F8F6',
  surface3: '#EDF2EF',
  page: '#F4F8F5',
} as const;

export const status = {
  red: '#C2392D',
  redBg: '#FCECE9',
} as const;

export const storeAccents = {
  ortho: { bg: '#EAF3FB', ink: '#1F5E8C' },
  baby: { bg: '#FFF1E6', ink: '#A4541B' },
  women: { bg: '#FBEFF4', ink: '#9B2F5E' },
  diabetes: { bg: '#EEF4EA', ink: '#256B46' },
  heart: { bg: '#FDECEC', ink: '#C2392D' },
  elderly: { bg: '#FDF8EA', ink: '#855B0C' },
} as const;

export type StoreAccentKey = keyof typeof storeAccents;

export const colors = {
  ...brand,
  ...mint,
  ...gold,
  ...neutral,
  ...status,
} as const;

export type Colors = typeof colors;

export const semantic = {
  page: neutral.page,
  surface: neutral.surface,
  surfaceMuted: neutral.surface2,
  surfaceSunken: neutral.surface3,
  text: neutral.ink,
  textSecondary: neutral.ink2,
  textMuted: neutral.muted,
  textFaint: neutral.faint,
  /** Green, darker green, and forest as text, icon, or outline on a surface. Fills use `action`. */
  textAccent: brand.green,
  textAccentStrong: brand.green700,
  textBrand: brand.forest,
  textOnBrand: '#FFFFFF',
  textOnGold: brand.forest,
  border: neutral.line,
  borderStrong: neutral.line2,
  action: brand.green,
  actionPressed: brand.green700,
  anchor: brand.forest,
  savings: gold.ink,
  savingsFill: gold[300],
  tint: mint[50],
  tintBorder: mint[200],
  tintStrong: mint[100],
  danger: status.red,
  dangerMuted: status.redBg,
  scrim: 'rgba(20, 32, 26, 0.55)',
} as const;

export type Semantic = typeof semantic;

export const mintDark = {
  50: '#12211A',
  100: '#173024',
  200: '#2F4138',
  300: '#2F4138',
  400: '#8FD4A8',
} as const;

export const goldDark = {
  50: '#2A2213',
  100: '#3B2F17',
  200: '#5A4720',
  300: '#D9A648',
  ink: '#E8C47A',
} as const;

export const neutralDark = {
  ink: '#E6EEE9',
  ink2: '#C0CCC5',
  muted: '#93A299',
  faint: '#6F7E76',
  line2: '#2F4138',
  line: '#22312A',
  surface: '#131E18',
  surface2: '#17231D',
  surface3: '#1E2B24',
  page: '#0C1410',
} as const;

export const statusDark = {
  red: '#FF8A7A',
  redBg: '#3A1A17',
} as const;

export const storeAccentsDark = {
  ortho: { bg: '#142533', ink: '#8CC4EF' },
  baby: { bg: '#2E1F14', ink: '#F2B17F' },
  women: { bg: '#2E1722', ink: '#F19CC2' },
  diabetes: { bg: '#15261A', ink: '#7FD6A3' },
  heart: { bg: '#301818', ink: '#FF8A7A' },
  elderly: { bg: '#2A2213', ink: '#E8C47A' },
} as const;

/** Dark counterpart of `semantic`. Brand fills stay the same; text and surfaces change. */
export const semanticDark = {
  page: neutralDark.page,
  surface: neutralDark.surface,
  surfaceMuted: neutralDark.surface2,
  surfaceSunken: neutralDark.surface3,
  text: neutralDark.ink,
  textSecondary: neutralDark.ink2,
  textMuted: neutralDark.muted,
  textFaint: neutralDark.faint,
  textAccent: '#6FCF97',
  textAccentStrong: '#7FD6A3',
  textBrand: '#D4ECDC',
  textOnBrand: '#FFFFFF',
  textOnGold: brand.forest,
  border: neutralDark.line,
  borderStrong: neutralDark.line2,
  action: brand.green,
  actionPressed: brand.green700,
  anchor: brand.forest,
  savings: goldDark.ink,
  savingsFill: goldDark[300],
  tint: mintDark[50],
  tintBorder: mintDark[200],
  tintStrong: mintDark[100],
  danger: statusDark.red,
  dangerMuted: statusDark.redBg,
  scrim: 'rgba(0, 0, 0, 0.72)',
} as const;

export type SemanticDark = typeof semanticDark;

export const gradients = {
  brand: { colors: [brand.forest, brand.green700], start: { x: 0.5, y: 0 }, end: { x: 0.5, y: 1 } },
  art: { colors: [mint[50], mint[200]], start: { x: 0.5, y: 0 }, end: { x: 0.5, y: 1 } },
  mint: { colors: [mint[50], mint[300]], start: { x: 0.5, y: 0 }, end: { x: 0.5, y: 1 } },
  gold: { colors: ['#F7E3A8', gold[300]], start: { x: 0.5, y: 0 }, end: { x: 0.5, y: 1 } },
  blush: { colors: ['#FFFFFF', '#F3D9E3'], start: { x: 0.5, y: 0 }, end: { x: 0.5, y: 1 } },
  lab: { colors: [mint[100], mint[200]], start: { x: 0.5, y: 0 }, end: { x: 0.5, y: 1 } },
} as const;

export type GradientToken = keyof typeof gradients;
