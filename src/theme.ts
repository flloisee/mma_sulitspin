export const colors = {
  ink: '#0B0C10',
  surface: '#14161D',
  elevated: '#1B1E27',
  hairline: 'rgba(255,255,255,0.08)',
  text: '#F5F3EE',
  muted: '#9BA0AE',
  gold: '#F4C95D',
  goldDim: '#8A6B25',
  jade: '#47D18A',
  coral: '#FF6B6B',
  violet: '#8B7CF6',
  blue: '#5AA9E6',
  orange: '#F08A4B',
  red: '#E45757',
} as const;

export const fonts = {
  display: 'SpaceGrotesk_700Bold',
  displayMedium: 'SpaceGrotesk_500Medium',
  body: 'Inter_400Regular',
  ui: 'Inter_500Medium',
  uiBold: 'Inter_600SemiBold',
} as const;

export const radius = { sm: 12, md: 16, lg: 24, pill: 999 } as const;

export const spacing = (n: number) => n * 4;

export const typeScale = {
  display: { fontFamily: fonts.display, fontSize: 28, lineHeight: 34 },
  title: { fontFamily: fonts.display, fontSize: 20, lineHeight: 26 },
  heading: { fontFamily: fonts.displayMedium, fontSize: 16, lineHeight: 22 },
  body: { fontFamily: fonts.body, fontSize: 15, lineHeight: 21 },
  label: { fontFamily: fonts.ui, fontSize: 12, lineHeight: 16 },
  caption: { fontFamily: fonts.body, fontSize: 11, lineHeight: 15 },
  money: { fontFamily: fonts.display, fontSize: 24, lineHeight: 28 },
} as const;
