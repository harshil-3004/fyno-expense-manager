import { Platform } from 'react-native';

const fontFamily = Platform.select({
  ios: {
    regular: 'Inter_400Regular',
    medium: 'Inter_500Medium',
    semiBold: 'Inter_600SemiBold',
    bold: 'Inter_700Bold',
    heading: 'Manrope_700Bold',
    headingMedium: 'Manrope_600SemiBold',
  },
  android: {
    regular: 'Inter_400Regular',
    medium: 'Inter_500Medium',
    semiBold: 'Inter_600SemiBold',
    bold: 'Inter_700Bold',
    heading: 'Manrope_700Bold',
    headingMedium: 'Manrope_600SemiBold',
  },
  default: {
    regular: 'Inter_400Regular',
    medium: 'Inter_500Medium',
    semiBold: 'Inter_600SemiBold',
    bold: 'Inter_700Bold',
    heading: 'Manrope_700Bold',
    headingMedium: 'Manrope_600SemiBold',
  },
});

const fontWeight = {
  regular: '400',
  medium: '500',
  semiBold: '600',
  bold: '700',
};

const fontSize = {
  xs: 11,
  sm: 13,
  md: 15,
  base: 16,
  lg: 18,
  xl: 20,
  '2xl': 24,
  '3xl': 30,
  '4xl': 36,
  '5xl': 44,
  '6xl': 52,
};

const lineHeight = {
  xs: 16,
  sm: 18,
  md: 22,
  base: 24,
  lg: 26,
  xl: 28,
  '2xl': 32,
  '3xl': 38,
  '4xl': 44,
  '5xl': 52,
  '6xl': 60,
};

const letterSpacing = {
  tight: -0.8,
  snug: -0.4,
  normal: 0,
  wide: 0.3,
  wider: 0.6,
};

const typography = {
  // Display Typography (Hero Figures & Primary Financial Amounts)
  displayLarge: {
    fontFamily: fontFamily.heading,
    fontWeight: fontWeight.bold,
    fontSize: fontSize['6xl'],
    lineHeight: lineHeight['6xl'],
    letterSpacing: letterSpacing.tight,
  },
  displayMedium: {
    fontFamily: fontFamily.heading,
    fontWeight: fontWeight.bold,
    fontSize: fontSize['5xl'],
    lineHeight: lineHeight['5xl'],
    letterSpacing: letterSpacing.snug,
  },

  // Headings
  h1: {
    fontFamily: fontFamily.heading,
    fontWeight: fontWeight.bold,
    fontSize: fontSize['3xl'],
    lineHeight: lineHeight['3xl'],
    letterSpacing: letterSpacing.snug,
  },
  h2: {
    fontFamily: fontFamily.heading,
    fontWeight: fontWeight.bold,
    fontSize: fontSize['2xl'],
    lineHeight: lineHeight['2xl'],
    letterSpacing: letterSpacing.snug,
  },
  h3: {
    fontFamily: fontFamily.headingMedium,
    fontWeight: fontWeight.semiBold,
    fontSize: fontSize.xl,
    lineHeight: lineHeight.xl,
    letterSpacing: letterSpacing.normal,
  },
  h4: {
    fontFamily: fontFamily.semiBold,
    fontWeight: fontWeight.semiBold,
    fontSize: fontSize.lg,
    lineHeight: lineHeight.lg,
    letterSpacing: letterSpacing.normal,
  },

  // Title & Subtitle
  title: {
    fontFamily: fontFamily.semiBold,
    fontWeight: fontWeight.semiBold,
    fontSize: fontSize.lg,
    lineHeight: lineHeight.lg,
  },
  subtitle: {
    fontFamily: fontFamily.medium,
    fontWeight: fontWeight.medium,
    fontSize: fontSize.md,
    lineHeight: lineHeight.md,
  },

  // Body Copy
  body: {
    fontFamily: fontFamily.regular,
    fontWeight: fontWeight.regular,
    fontSize: fontSize.base,
    lineHeight: lineHeight.base,
  },
  bodyLarge: {
    fontFamily: fontFamily.regular,
    fontWeight: fontWeight.regular,
    fontSize: fontSize.lg,
    lineHeight: lineHeight.lg,
  },
  bodyMedium: {
    fontFamily: fontFamily.medium,
    fontWeight: fontWeight.medium,
    fontSize: fontSize.base,
    lineHeight: lineHeight.base,
  },
  bodySemiBold: {
    fontFamily: fontFamily.semiBold,
    fontWeight: fontWeight.semiBold,
    fontSize: fontSize.base,
    lineHeight: lineHeight.base,
  },
  bodySmall: {
    fontFamily: fontFamily.regular,
    fontWeight: fontWeight.regular,
    fontSize: fontSize.sm,
    lineHeight: lineHeight.sm,
  },

  // Captions, Labels & Buttons
  caption: {
    fontFamily: fontFamily.regular,
    fontWeight: fontWeight.regular,
    fontSize: fontSize.xs,
    lineHeight: lineHeight.xs,
  },
  captionMedium: {
    fontFamily: fontFamily.medium,
    fontWeight: fontWeight.medium,
    fontSize: fontSize.xs,
    lineHeight: lineHeight.xs,
  },
  label: {
    fontFamily: fontFamily.semiBold,
    fontWeight: fontWeight.semiBold,
    fontSize: fontSize.xs,
    lineHeight: lineHeight.xs,
    letterSpacing: letterSpacing.wider,
    textTransform: 'uppercase',
  },
  button: {
    fontFamily: fontFamily.semiBold,
    fontWeight: fontWeight.semiBold,
    fontSize: fontSize.md,
    lineHeight: lineHeight.md,
  },

  // Financial Amounts
  amount: {
    fontFamily: fontFamily.bold,
    fontWeight: fontWeight.bold,
    fontSize: fontSize['4xl'],
    lineHeight: lineHeight['4xl'],
    letterSpacing: letterSpacing.snug,
  },
  amountLarge: {
    fontFamily: fontFamily.bold,
    fontWeight: fontWeight.bold,
    fontSize: fontSize['5xl'],
    lineHeight: lineHeight['5xl'],
    letterSpacing: letterSpacing.tight,
  },
};

export { fontFamily, fontWeight, fontSize, lineHeight, letterSpacing, typography };
export default typography;

