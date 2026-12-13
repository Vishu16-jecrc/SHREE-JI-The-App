import { ThemePreference } from '../data/types';

export interface ThemePalette {
  mode: 'light' | 'dark';
  background: string;
  surface: string;
  surfaceElevated: string;
  surfaceSubtle: string;
  surfaceGlass: string;
  surfaceMiniPlayer: string;
  accent: string;
  accentSoft: string;
  textPrimary: string;
  textSecondary: string;
  textTertiary: string;
  border: string;
  hairline: string;
  tabInactive: string;
  badgeBg: string;
  success: string;
  gold: string;
  goldSoft: string;
  cardRim: string;
}

export const LIGHT_THEME: ThemePalette = {
  mode: 'light',
  background: '#FAF6EF', // Warm Sandalwood Ivory Parchment
  surface: '#F3ECE0', // Warm Alabaster
  surfaceElevated: '#FFFDF9', // Luminous Warm Cream Card
  surfaceSubtle: '#E8DFD1', // Recessed Parchment Track
  surfaceGlass: 'rgba(250, 246, 239, 0.88)',
  surfaceMiniPlayer: 'rgba(255, 252, 246, 0.92)',
  accent: '#D9381E', // Sacred Sindoor Saffron-Vermilion
  accentSoft: 'rgba(217, 56, 30, 0.11)',
  textPrimary: '#1B1410', // Deep Espresso Ink
  textSecondary: '#54463C', // Warm Bronze Ink
  textTertiary: '#8A7B6F', // Soft Earth Gray
  border: 'rgba(110, 74, 42, 0.13)',
  hairline: 'rgba(110, 74, 42, 0.18)',
  tabInactive: '#8A7B6F',
  badgeBg: '#F1E8DA',
  success: '#16A34A',
  gold: '#C5881E', // Antique Temple Gold
  goldSoft: 'rgba(197, 136, 30, 0.13)',
  cardRim: 'rgba(197, 136, 30, 0.24)',
};

export const DARK_THEME: ThemePalette = {
  mode: 'dark',
  background: '#0A0812', // Velvet Temple Obsidian
  surface: '#151122', // Midnight Plum-Slate
  surfaceElevated: '#1D1730', // Elevated Obsidian Card
  surfaceSubtle: '#2A2242',
  surfaceGlass: 'rgba(14, 11, 24, 0.88)',
  surfaceMiniPlayer: 'rgba(25, 20, 42, 0.92)',
  accent: '#FF4D38', // Glowing Sacred Vermilion
  accentSoft: 'rgba(255, 77, 56, 0.18)',
  textPrimary: '#FAF5EE', // Luminous Ivory Pearl
  textSecondary: 'rgba(240, 232, 222, 0.78)',
  textTertiary: '#9B92AE',
  border: 'rgba(245, 185, 66, 0.13)',
  hairline: 'rgba(255, 255, 255, 0.14)',
  tabInactive: '#8C84A1',
  badgeBg: '#1C1630',
  success: '#22C55E',
  gold: '#F5B942', // Radiant Temple Gold
  goldSoft: 'rgba(245, 185, 66, 0.16)',
  cardRim: 'rgba(245, 185, 66, 0.25)',
};

export function resolveTheme(
  preference: ThemePreference,
  systemScheme: 'light' | 'dark' | null | undefined
): ThemePalette {
  const effective =
    preference === 'system' ? (systemScheme === 'dark' ? 'dark' : 'light') : preference;
  return effective === 'dark' ? DARK_THEME : LIGHT_THEME;
}

export const TYPOGRAPHY = {
  largeTitle: {
    fontSize: 34,
    lineHeight: 41,
    fontWeight: '700' as const,
    letterSpacing: 0.37,
  },
  compactTitle: {
    fontSize: 17,
    lineHeight: 22,
    fontWeight: '600' as const,
    letterSpacing: -0.41,
  },
  sectionTitle: {
    fontSize: 22,
    lineHeight: 28,
    fontWeight: '700' as const,
    letterSpacing: 0.35,
  },
  headline: {
    fontSize: 17,
    lineHeight: 22,
    fontWeight: '600' as const,
    letterSpacing: -0.41,
  },
  body: {
    fontSize: 15,
    lineHeight: 21,
    fontWeight: '400' as const,
  },
  caption: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '500' as const,
  },
  micro: {
    fontSize: 11,
    lineHeight: 14,
    fontWeight: '600' as const,
  },
  shlokaDisplay: {
    fontSize: 21,
    lineHeight: 33,
    fontWeight: '600' as const,
  },
};

export const LAYOUT = {
  horizontalPadding: 20,
  miniPlayerHeight: 56,
  tabBarHeight: 58,
  cardRadius: 14,
  heroRadius: 18,
  pillRadius: 999,
};
