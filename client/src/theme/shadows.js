import { Platform } from 'react-native';

export const shadows = {
  level0: {
    shadowColor: 'transparent',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0,
    shadowRadius: 0,
    elevation: 0,
  },
  level1: Platform.select({
    ios: {
      shadowColor: '#0F172A',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.04,
      shadowRadius: 6,
    },
    android: {
      elevation: 2,
    },
    default: {
      shadowColor: 'rgba(15, 23, 42, 0.04)',
      shadowOffset: { width: 0, height: 2 },
      shadowRadius: 6,
    },
  }),
  level2: Platform.select({
    ios: {
      shadowColor: '#0F172A',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.07,
      shadowRadius: 12,
    },
    android: {
      elevation: 4,
    },
    default: {
      shadowColor: 'rgba(15, 23, 42, 0.07)',
      shadowOffset: { width: 0, height: 4 },
      shadowRadius: 12,
    },
  }),
  level3: Platform.select({
    ios: {
      shadowColor: '#0F172A',
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.10,
      shadowRadius: 20,
    },
    android: {
      elevation: 8,
    },
    default: {
      shadowColor: 'rgba(15, 23, 42, 0.10)',
      shadowOffset: { width: 0, height: 8 },
      shadowRadius: 20,
    },
  }),
  level4: Platform.select({
    ios: {
      shadowColor: '#0F172A',
      shadowOffset: { width: 0, height: 16 },
      shadowOpacity: 0.15,
      shadowRadius: 32,
    },
    android: {
      elevation: 16,
    },
    default: {
      shadowColor: 'rgba(15, 23, 42, 0.15)',
      shadowOffset: { width: 0, height: 16 },
      shadowRadius: 32,
    },
  }),

  // Backward compatibility aliases
  sm: Platform.select({
    ios: { shadowColor: '#0F172A', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.04, shadowRadius: 6 },
    android: { elevation: 2 },
  }),
  md: Platform.select({
    ios: { shadowColor: '#0F172A', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.07, shadowRadius: 12 },
    android: { elevation: 4 },
  }),
  lg: Platform.select({
    ios: { shadowColor: '#0F172A', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.10, shadowRadius: 20 },
    android: { elevation: 8 },
  }),
  xl: Platform.select({
    ios: { shadowColor: '#0F172A', shadowOffset: { width: 0, height: 16 }, shadowOpacity: 0.15, shadowRadius: 32 },
    android: { elevation: 16 },
  }),
};

// Dark Mode Shadow Helper (Uses ambient border glow or higher contrast shadow)
export const getDynamicShadow = (isDark, level = 2) => {
  if (!isDark) {
    return shadows[`level${level}`] || shadows.level2;
  }
  
  // In dark mode, iOS receives darker shadow color while Android relies on surface elevation color
  if (level === 0) return shadows.level0;
  
  const opacities = [0, 0.18, 0.30, 0.45, 0.60];
  const opacity = opacities[level] || 0.30;
  
  return Platform.select({
    ios: {
      shadowColor: '#000000',
      shadowOffset: { width: 0, height: level * 3 },
      shadowOpacity: opacity,
      shadowRadius: level * 6,
    },
    android: {
      elevation: level * 3,
    },
    default: {
      shadowColor: `rgba(0, 0, 0, ${opacity})`,
      shadowOffset: { width: 0, height: level * 3 },
      shadowRadius: level * 6,
    },
  });
};

export default shadows;

