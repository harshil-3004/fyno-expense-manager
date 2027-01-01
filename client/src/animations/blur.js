// ============================================================================
// Fyno Blur & Glass Effect Utilities
// ============================================================================
// Reusable blur presets and glassmorphism components using expo-blur.
// These provide consistent blur effects across the app.
//
// Usage:
//   import { BlurPreset, GlassCard, ModalBlur } from '../animations/blur';
//
//   // Use presets for BlurView props
//   <BlurView {...BlurPreset.glass} />
//
//   // Or use ready-made components
//   <GlassCard><YourContent /></GlassCard>
// ============================================================================

import React, { memo } from 'react';
import { StyleSheet, View } from 'react-native';
import { BlurView } from 'expo-blur';
import { OPACITY } from './constants';

// ─── Blur Presets (props for BlurView) ───────────────────────────────────────

export const BlurPreset = Object.freeze({
  /** Light frosted glass — cards, surfaces */
  glass: {
    intensity: 40,
    tint: 'light',
  },

  /** Dark frosted glass — dark mode cards, overlays */
  darkGlass: {
    intensity: 60,
    tint: 'dark',
  },

  /** Navigation bar blur — subtle, non-distracting */
  navigation: {
    intensity: 80,
    tint: 'systemChromeMaterial',
  },

  /** Modal backdrop blur */
  modal: {
    intensity: 30,
    tint: 'dark',
  },

  /** Background blur — heavy for overlays */
  background: {
    intensity: 50,
    tint: 'default',
  },

  /** Ultra-thin blur — status bar, subtle overlays */
  ultraThin: {
    intensity: 20,
    tint: 'systemUltraThinMaterial',
  },

  /** Prominent blur — search bar backgrounds */
  prominent: {
    intensity: 70,
    tint: 'prominent',
  },
});

// ─── Glass Card Component ────────────────────────────────────────────────────

export const GlassCard = memo(({ children, style, intensity, tint, isDark = false, ...props }) => (
  <View style={[styles.glassContainer, style]} {...props}>
    <BlurView
      style={StyleSheet.absoluteFill}
      intensity={intensity ?? (isDark ? BlurPreset.darkGlass.intensity : BlurPreset.glass.intensity)}
      tint={tint ?? (isDark ? BlurPreset.darkGlass.tint : BlurPreset.glass.tint)}
    />
    <View style={styles.glassContent}>
      {children}
    </View>
  </View>
));
GlassCard.displayName = 'GlassCard';

// ─── Dark Glass Component ────────────────────────────────────────────────────

export const DarkGlass = memo(({ children, style, ...props }) => (
  <View style={[styles.glassContainer, style]} {...props}>
    <BlurView
      style={StyleSheet.absoluteFill}
      {...BlurPreset.darkGlass}
    />
    <View style={styles.glassContent}>
      {children}
    </View>
  </View>
));
DarkGlass.displayName = 'DarkGlass';

// ─── Navigation Blur Component ───────────────────────────────────────────────

export const NavigationBlur = memo(({ children, style, ...props }) => (
  <View style={[styles.navContainer, style]} {...props}>
    <BlurView
      style={StyleSheet.absoluteFill}
      {...BlurPreset.navigation}
    />
    <View style={styles.navContent}>
      {children}
    </View>
  </View>
));
NavigationBlur.displayName = 'NavigationBlur';

// ─── Modal Blur Backdrop ─────────────────────────────────────────────────────

export const ModalBlur = memo(({ children, style, ...props }) => (
  <View style={[styles.modalContainer, style]} {...props}>
    <BlurView
      style={StyleSheet.absoluteFill}
      {...BlurPreset.modal}
    />
    {children}
  </View>
));
ModalBlur.displayName = 'ModalBlur';

// ─── Background Blur ─────────────────────────────────────────────────────────

export const BackgroundBlur = memo(({ children, style, ...props }) => (
  <View style={[styles.backgroundContainer, style]} {...props}>
    <BlurView
      style={StyleSheet.absoluteFill}
      {...BlurPreset.background}
    />
    {children}
  </View>
));
BackgroundBlur.displayName = 'BackgroundBlur';

// ─── Styles ──────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  glassContainer: {
    overflow: 'hidden',
    borderRadius: 20,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  glassContent: {
    padding: 16,
  },
  navContainer: {
    overflow: 'hidden',
  },
  navContent: {
    paddingHorizontal: 16,
  },
  modalContainer: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
  },
  backgroundContainer: {
    ...StyleSheet.absoluteFillObject,
  },
});
