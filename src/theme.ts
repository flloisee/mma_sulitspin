import { Platform, type ViewStyle } from 'react-native';

export type ThemeMode = 'light' | 'dark';

export interface ThemeColors {
  ink: string;
  surface: string;
  elevated: string;
  recessed: string;
  hairline: string;
  hairlineStrong: string;
  surfaceHighlight: string;
  text: string;
  secondary: string;
  muted: string;
  // Primary CTA (high-contrast neutral from the ramp)
  actionBg: string;
  actionText: string;
  // Single chrome accent: brushed brass
  accent: string;
  accentBright: string;
  accentDeep: string;
  accentText: string;
  accentBorder: string;
  accentSoft: string;
  onAccent: string;
  // Physical game stage (obsidian table well & parlor baize felt)
  stageBg: string;
  stageDeep: string;
  stageSurface: string;
  stageHairline: string;
  stageHighlight: string;
  stageText: string;
  stageMuted: string;
  felt: string;
  feltDeep: string;
  feltBorder: string;
  // Semantic (toned to sit inside the warm ramp)
  positive: string;
  positiveSoft: string;
  positiveBorder: string;
  negative: string;
  negativeSoft: string;
  negativeBorder: string;
  // Payment channel indicators
  gcash: string;
  maya: string;
  // Modal backdrop
  overlayScrim: string;
}

export const lightColors: ThemeColors = {
  ink: '#F4F1EB',
  surface: '#FCFBF8',
  elevated: '#EDE8DF',
  recessed: '#E6E0D5',
  hairline: 'rgba(26,23,20,0.08)',
  hairlineStrong: 'rgba(26,23,20,0.15)',
  surfaceHighlight: 'rgba(255,255,255,0.85)',
  text: '#171411',
  secondary: '#544D44',
  muted: '#736B60',
  actionBg: '#171411',
  actionText: '#FCFBF8',
  accent: '#E0A11B',
  accentBright: '#F4C95D',
  accentDeep: '#C6850E',
  accentText: '#8E5B05',
  accentBorder: 'rgba(148,97,7,0.30)',
  accentSoft: 'rgba(224,161,27,0.12)',
  onAccent: '#181309',
  stageBg: '#191714',
  stageDeep: '#100E0C',
  stageSurface: '#24201C',
  stageHairline: 'rgba(244,238,228,0.11)',
  stageHighlight: 'rgba(255,248,235,0.12)',
  stageText: '#F5EFE5',
  stageMuted: '#A8A095',
  felt: '#153F2D',
  feltDeep: '#0D291D',
  feltBorder: 'rgba(244,238,228,0.15)',
  positive: '#15803D',
  positiveSoft: 'rgba(21,128,61,0.10)',
  positiveBorder: 'rgba(21,128,61,0.26)',
  negative: '#C8322B',
  negativeSoft: 'rgba(200,50,43,0.10)',
  negativeBorder: 'rgba(200,50,43,0.26)',
  gcash: '#0070E0',
  maya: '#0B9E5F',
  overlayScrim: 'rgba(14,12,10,0.74)',
};

export const darkColors: ThemeColors = {
  ink: '#100F0E',
  surface: '#191715',
  elevated: '#24211E',
  recessed: '#141210',
  hairline: 'rgba(242,237,228,0.08)',
  hairlineStrong: 'rgba(242,237,228,0.16)',
  surfaceHighlight: 'rgba(255,248,236,0.08)',
  text: '#F4EFE6',
  secondary: '#AEA69A',
  muted: '#867E73',
  actionBg: '#F4EFE6',
  actionText: '#100F0E',
  accent: '#E5A924',
  accentBright: '#F5CC65',
  accentDeep: '#C78A12',
  accentText: '#ECC052',
  accentBorder: 'rgba(229,169,36,0.34)',
  accentSoft: 'rgba(229,169,36,0.14)',
  onAccent: '#16120A',
  stageBg: '#12110F',
  stageDeep: '#090807',
  stageSurface: '#1E1B18',
  stageHairline: 'rgba(242,237,228,0.10)',
  stageHighlight: 'rgba(255,248,236,0.10)',
  stageText: '#F4EFE6',
  stageMuted: '#9B9387',
  felt: '#123727',
  feltDeep: '#0A2217',
  feltBorder: 'rgba(242,237,228,0.14)',
  positive: '#4CC38A',
  positiveSoft: 'rgba(76,195,138,0.12)',
  positiveBorder: 'rgba(76,195,138,0.28)',
  negative: '#E5584F',
  negativeSoft: 'rgba(229,88,79,0.12)',
  negativeBorder: 'rgba(229,88,79,0.28)',
  gcash: '#2E90FA',
  maya: '#34C782',
  overlayScrim: 'rgba(8,7,6,0.86)',
};

export const themes: Record<ThemeMode, ThemeColors> = {
  light: lightColors,
  dark: darkColors,
};

export const colors = lightColors;

export const fonts = {
  display: 'SpaceGrotesk_600SemiBold',
  displayMedium: 'SpaceGrotesk_500Medium',
  body: 'Inter_400Regular',
  ui: 'Inter_500Medium',
  uiBold: 'Inter_600SemiBold',
} as const;

export const space = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  section: 32,
} as const;

export const radius = {
  xs: 6,
  sm: 10,
  md: 14,
  lg: 18,
  xl: 22,
  pill: 999,
} as const;

// Optical sizing: negative tracking on display/money, neutral on body, positive on small captions.
export const typeScale = {
  hero: {
    fontFamily: fonts.display,
    fontSize: 36,
    lineHeight: 40,
    letterSpacing: -0.9,
    fontVariant: ['tabular-nums'] as ('tabular-nums')[],
  },
  display: {
    fontFamily: fonts.display,
    fontSize: 28,
    lineHeight: 33,
    letterSpacing: -0.6,
  },
  title: {
    fontFamily: fonts.display,
    fontSize: 20,
    lineHeight: 25,
    letterSpacing: -0.35,
  },
  heading: {
    fontFamily: fonts.uiBold,
    fontSize: 16,
    lineHeight: 21,
    letterSpacing: -0.2,
  },
  body: {
    fontFamily: fonts.body,
    fontSize: 15,
    lineHeight: 22,
    letterSpacing: -0.1,
  },
  label: {
    fontFamily: fonts.ui,
    fontSize: 14,
    lineHeight: 19,
    letterSpacing: -0.05,
  },
  caption: {
    fontFamily: fonts.body,
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: 0.15,
  },
  micro: {
    fontFamily: fonts.ui,
    fontSize: 11,
    lineHeight: 14,
    letterSpacing: 0.25,
  },
  money: {
    fontFamily: fonts.display,
    fontSize: 22,
    lineHeight: 26,
    letterSpacing: -0.4,
    fontVariant: ['tabular-nums'] as ('tabular-nums')[],
  },
} as const;

export function elevation(level: 'card' | 'floating' | 'stage', isDark: boolean): ViewStyle {
  if (Platform.OS === 'android') {
    return {
      elevation: level === 'floating' ? 8 : level === 'stage' ? 5 : isDark ? 0 : 2,
    };
  }
  if (level === 'floating') {
    return {
      shadowColor: '#000000',
      shadowOpacity: isDark ? 0.45 : 0.16,
      shadowRadius: 20,
      shadowOffset: { width: 0, height: 10 },
    };
  }
  if (level === 'stage') {
    return {
      shadowColor: '#000000',
      shadowOpacity: isDark ? 0.36 : 0.14,
      shadowRadius: 16,
      shadowOffset: { width: 0, height: 8 },
    };
  }
  return {
    shadowColor: '#171411',
    shadowOpacity: isDark ? 0 : 0.05,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
  };
}
