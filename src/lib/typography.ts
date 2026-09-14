export const fontFamilies = {
  display: {
    regular: 'Cinzel_400Regular',
    medium: 'Cinzel_600SemiBold',
    semibold: 'Cinzel_700Bold',
    bold: 'Cinzel_800ExtraBold',
    extrabold: 'Cinzel_900Black',
  },
  body: {
    regular: 'Inter_400Regular',
    medium: 'Inter_500Medium',
    semibold: 'Inter_600SemiBold',
    bold: 'Inter_700Bold',
  },
} as const;

export type DisplayWeight = keyof typeof fontFamilies.display;
export type BodyWeight = keyof typeof fontFamilies.body;

export const typography = {
  brand: {
    fontFamily: fontFamilies.display.bold,
    fontSize: 22,
    letterSpacing: 4,
    lineHeight: 28,
  },
  screenTitle: {
    fontFamily: fontFamilies.display.semibold,
    fontSize: 26,
    letterSpacing: 1.4,
    lineHeight: 32,
  },
  sectionTitle: {
    fontFamily: fontFamilies.display.medium,
    fontSize: 18,
    letterSpacing: 1.1,
    lineHeight: 24,
  },
  cardTitle: {
    fontFamily: fontFamilies.display.medium,
    fontSize: 16,
    letterSpacing: 0.8,
    lineHeight: 22,
  },
  watchName: {
    fontFamily: fontFamilies.display.medium,
    fontSize: 15,
    letterSpacing: 0.6,
    lineHeight: 20,
  },
  watchBrand: {
    fontFamily: fontFamilies.body.medium,
    fontSize: 11,
    letterSpacing: 1.2,
    lineHeight: 15,
    textTransform: 'uppercase' as const,
  },
  body: {
    fontFamily: fontFamilies.body.regular,
    fontSize: 14,
    letterSpacing: 0.1,
    lineHeight: 20,
  },
  bodyMedium: {
    fontFamily: fontFamilies.body.medium,
    fontSize: 14,
    letterSpacing: 0.1,
    lineHeight: 20,
  },
  caption: {
    fontFamily: fontFamilies.body.regular,
    fontSize: 12,
    letterSpacing: 0.2,
    lineHeight: 16,
  },
  label: {
    fontFamily: fontFamilies.body.medium,
    fontSize: 11,
    letterSpacing: 0.8,
    lineHeight: 15,
    textTransform: 'uppercase' as const,
  },
  nav: {
    fontFamily: fontFamilies.body.medium,
    fontSize: 11,
    letterSpacing: 0.6,
    lineHeight: 15,
  },
  spec: {
    fontFamily: fontFamilies.body.regular,
    fontSize: 13,
    letterSpacing: 0.15,
    lineHeight: 18,
  },
  price: {
    fontFamily: fontFamilies.body.semibold,
    fontSize: 13,
    letterSpacing: 0.4,
    lineHeight: 18,
  },
  button: {
    fontFamily: fontFamilies.body.semibold,
    fontSize: 13,
    letterSpacing: 1.6,
    lineHeight: 18,
  },
} as const;

export function displayFont(weight: DisplayWeight = 'bold') {
  return fontFamilies.display[weight];
}

export function bodyFont(weight: BodyWeight = 'regular') {
  return fontFamilies.body[weight];
}
