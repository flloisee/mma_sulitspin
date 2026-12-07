export type ThemeMode = 'light' | 'dark';

export interface ThemeColors {
  ink: string;
  surface: string;
  elevated: string;
  recessed: string;
  hairline: string;
  hairlineStrong: string;
  text: string;
  secondary: string;
  muted: string;
  // Primary CTA (high-contrast neutral from the ramp)
  actionBg: string;
  actionText: string;
  // Single chrome accent: brushed brass
  accent: string;
  accentBright: string;
  accentText: string;
  accentBorder: string;
  accentSoft: string;
  onAccent: string;
  // Physical game stage (obsidian table well & parlor baize felt)
  stageBg: string;
  stageSurface: string;
  stageHairline: string;
  stageText: string;
  stageMuted: string;
  felt: string;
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
  ink: '#F6F3EE',
  surface: '#FDFBF7',
  elevated: '#EFEAE1',
  recessed: '#E8E2D7',
  hairline: 'rgba(26,23,20,0.08)',
  hairlineStrong: 'rgba(26,23,20,0.16)',
  text: '#1A1714',
  secondary: '#575047',
  muted: '#746C61',
  actionBg: '#1A1714',
  actionText: '#FDFBF7',
  accent: '#E0A11B',
  accentBright: '#F2C14E',
  accentText: '#946107',
  accentBorder: 'rgba(148,97,7,0.32)',
  accentSoft: 'rgba(224,161,27,0.12)',
  onAccent: '#1A150B',
  stageBg: '#181614',
  stageSurface: '#23201D',
  stageHairline: 'rgba(244,238,228,0.12)',
  stageText: '#F4EEE4',
  stageMuted: '#A8A095',
  felt: '#143B2A',
  feltBorder: 'rgba(244,238,228,0.16)',
  positive: '#15803D',
  positiveSoft: 'rgba(21,128,61,0.10)',
  positiveBorder: 'rgba(21,128,61,0.26)',
  negative: '#C8322B',
  negativeSoft: 'rgba(200,50,43,0.10)',
  negativeBorder: 'rgba(200,50,43,0.26)',
  gcash: '#0070E0',
  maya: '#0B9E5F',
  overlayScrim: 'rgba(18,16,14,0.72)',
};

export const darkColors: ThemeColors = {
  ink: '#121110',
  surface: '#1A1816',
  elevated: '#24211E',
  recessed: '#151311',
  hairline: 'rgba(242,237,228,0.08)',
  hairlineStrong: 'rgba(242,237,228,0.16)',
  text: '#F2EDE4',
  secondary: '#ABA396',
  muted: '#888075',
  actionBg: '#F2EDE4',
  actionText: '#121110',
  accent: '#E5A924',
  accentBright: '#F3C75F',
  accentText: '#ECC052',
  accentBorder: 'rgba(229,169,36,0.32)',
  accentSoft: 'rgba(229,169,36,0.14)',
  onAccent: '#16120A',
  stageBg: '#0E0D0C',
  stageSurface: '#1D1A17',
  stageHairline: 'rgba(242,237,228,0.10)',
  stageText: '#F2EDE4',
  stageMuted: '#9B9387',
  felt: '#113324',
  feltBorder: 'rgba(242,237,228,0.14)',
  positive: '#4CC38A',
  positiveSoft: 'rgba(76,195,138,0.12)',
  positiveBorder: 'rgba(76,195,138,0.28)',
  negative: '#E5584F',
  negativeSoft: 'rgba(229,88,79,0.12)',
  negativeBorder: 'rgba(229,88,79,0.28)',
  gcash: '#2E90FA',
  maya: '#34C782',
  overlayScrim: 'rgba(10,9,8,0.84)',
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
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  pill: 999,
} as const;

export const typeScale = {
  display: {
    fontFamily: fonts.displayMedium,
    fontSize: 28,
    lineHeight: 34,
    letterSpacing: -0.4,
  },
  title: {
    fontFamily: fonts.displayMedium,
    fontSize: 20,
    lineHeight: 26,
  },
  heading: {
    fontFamily: fonts.uiBold,
    fontSize: 16,
    lineHeight: 22,
  },
  body: {
    fontFamily: fonts.body,
    fontSize: 15,
    lineHeight: 22,
  },
  label: {
    fontFamily: fonts.ui,
    fontSize: 14,
    lineHeight: 20,
  },
  caption: {
    fontFamily: fonts.body,
    fontSize: 12,
    lineHeight: 16,
  },
  money: {
    fontFamily: fonts.display,
    fontSize: 24,
    lineHeight: 28,
    fontVariant: ['tabular-nums'] as ('tabular-nums')[],
  },
} as const;
