import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { lightColors, darkColors } from './colors';
import { typography, fontFamily, fontWeight, fontSize, lineHeight, letterSpacing } from './typography';
import { spacingScale, spacing, borderRadius } from './spacing';
import { shadows, getDynamicShadow } from './shadows';
import { animationPresets } from './animations';

const THEME_STORAGE_KEY = '@fyno_theme_mode';

const ThemeContext = createContext(null);

export const ThemeProvider = ({ children }) => {
  const systemScheme = useColorScheme();
  const [themeMode, setThemeMode] = useState('system'); // 'light' | 'dark' | 'system'
  const [isReady, setIsReady] = useState(false);

  // Load saved theme preference
  useEffect(() => {
    const loadTheme = async () => {
      try {
        const saved = await AsyncStorage.getItem(THEME_STORAGE_KEY);
        if (saved && ['light', 'dark', 'system'].includes(saved)) {
          setThemeMode(saved);
        }
      } catch (e) {
        // Fallback to system
      } finally {
        setIsReady(true);
      }
    };
    loadTheme();
  }, []);

  // Determine actual dark/light
  const isDark =
    themeMode === 'system'
      ? systemScheme === 'dark'
      : themeMode === 'dark';

  const colors = isDark ? darkColors : lightColors;

  const setTheme = useCallback(async (mode) => {
    setThemeMode(mode);
    try {
      await AsyncStorage.setItem(THEME_STORAGE_KEY, mode);
    } catch (e) {
      // Silently fail
    }
  }, []);

  const toggleTheme = useCallback(async () => {
    const nextMode = isDark ? 'light' : 'dark';
    await setTheme(nextMode);
  }, [isDark, setTheme]);

  const getShadow = useCallback(
    (level = 2) => getDynamicShadow(isDark, level),
    [isDark]
  );

  const theme = {
    colors,
    typography,
    fontFamily,
    fontWeight,
    fontSize,
    lineHeight,
    letterSpacing,
    spacingScale,
    spacing,
    borderRadius,
    shadows,
    animations: animationPresets,
    getShadow,
    isDark,
    themeMode,
    setTheme,
    toggleTheme,
  };

  if (!isReady) return null;

  return (
    <ThemeContext.Provider value={theme}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within ThemeProvider');
  }
  return context;
};

export const useThemeColors = () => {
  const { colors } = useTheme();
  return colors;
};

export const useTypography = () => {
  const { typography } = useTheme();
  return typography;
};

export const useShadows = () => {
  const { shadows, getShadow } = useTheme();
  return { shadows, getShadow };
};

export const useAnimations = () => {
  const { animations } = useTheme();
  return animations;
};

export {
  lightColors,
  darkColors,
  typography,
  fontFamily,
  fontWeight,
  fontSize,
  lineHeight,
  letterSpacing,
  spacingScale,
  spacing,
  borderRadius,
  shadows,
  getDynamicShadow,
  animationPresets,
};

export default ThemeProvider;

