// ============================================================================
// Fyno Shared Value & Worklet Utilities
// ============================================================================
// Helpers for creating and managing Reanimated shared values,
// derived values, and animated styles in a DRY, worklet-safe way.
//
// Usage:
//   import { useAnimatedVisibility, clampWorklet, interpolateClamp } from '../animations/shared';
// ============================================================================

import { useCallback } from 'react';
import {
  useSharedValue,
  useDerivedValue,
  useAnimatedStyle,
  interpolate,
  Extrapolation,
  runOnJS,
  runOnUI,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { SPRING_CONFIG, DURATION, EASING } from './constants';

// ─── Worklet Math Utilities ──────────────────────────────────────────────────

/** Clamp a value between min and max (worklet-safe). */
export const clampWorklet = (value, min, max) => {
  'worklet';
  return Math.min(Math.max(value, min), max);
};

/** Linear interpolation between a and b (worklet-safe). */
export const lerpWorklet = (a, b, t) => {
  'worklet';
  return a + (b - a) * t;
};

/** Map a value from one range to another (worklet-safe). */
export const mapRange = (value, inMin, inMax, outMin, outMax) => {
  'worklet';
  const clamped = clampWorklet(value, inMin, inMax);
  return outMin + ((clamped - inMin) / (inMax - inMin)) * (outMax - outMin);
};

// ─── Interpolation Helpers ───────────────────────────────────────────────────

/** Interpolate with CLAMP extrapolation (most common case). */
export const interpolateClamp = (value, inputRange, outputRange) => {
  'worklet';
  return interpolate(value, inputRange, outputRange, Extrapolation.CLAMP);
};

/** Interpolate for opacity (0→1 over 0→1 progress). */
export const interpolateOpacity = (progress, fadeInAt = 0, fadeCompleteAt = 1) => {
  'worklet';
  return interpolate(
    progress,
    [fadeInAt, fadeCompleteAt],
    [0, 1],
    Extrapolation.CLAMP,
  );
};

// ─── Hook: useAnimatedVisibility ─────────────────────────────────────────────
/**
 * Manages a boolean visibility state with animated transitions.
 * Returns shared value (0 or 1) and animated style for opacity + scale.
 *
 * @param {boolean} initialVisible
 * @param {string} springPreset
 * @returns {{ progress, animatedStyle, show, hide, toggle }}
 */
export const useAnimatedVisibility = (initialVisible = false, springPreset = 'fast') => {
  const progress = useSharedValue(initialVisible ? 1 : 0);
  const springConfig = SPRING_CONFIG[springPreset] || SPRING_CONFIG.fast;

  const show = useCallback(() => {
    progress.value = withSpring(1, springConfig);
  }, [progress, springConfig]);

  const hide = useCallback(() => {
    progress.value = withSpring(0, springConfig);
  }, [progress, springConfig]);

  const toggle = useCallback(() => {
    progress.value = withSpring(progress.value > 0.5 ? 0 : 1, springConfig);
  }, [progress, springConfig]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [{ scale: interpolateClamp(progress.value, [0, 1], [0.9, 1]) }],
  }));

  return { progress, animatedStyle, show, hide, toggle };
};

// ─── Hook: useAnimatedToggle ─────────────────────────────────────────────────
/**
 * Simple toggle between 0 and 1 with spring physics.
 *
 * @returns {{ value, toggle, setOn, setOff }}
 */
export const useAnimatedToggle = (initialOn = false, springPreset = 'fast') => {
  const value = useSharedValue(initialOn ? 1 : 0);
  const springConfig = SPRING_CONFIG[springPreset] || SPRING_CONFIG.fast;

  const setOn = useCallback(() => {
    value.value = withSpring(1, springConfig);
  }, [value, springConfig]);

  const setOff = useCallback(() => {
    value.value = withSpring(0, springConfig);
  }, [value, springConfig]);

  const toggle = useCallback(() => {
    value.value = withSpring(value.value > 0.5 ? 0 : 1, springConfig);
  }, [value, springConfig]);

  return { value, toggle, setOn, setOff };
};

// ─── Hook: useStaggeredEntrance ──────────────────────────────────────────────
/**
 * Creates entrance animation values for staggered list rendering.
 *
 * @param {number} index - Item index for stagger delay calculation
 * @param {number} [staggerMs=50] - Delay between items
 * @returns {{ opacity, translateY, animatedStyle }}
 */
export const useStaggeredEntrance = (index, staggerMs = 50) => {
  const opacity = useSharedValue(0);
  const translateY = useSharedValue(20);
  const delay = index * staggerMs;

  const animate = useCallback(() => {
    const timeout = setTimeout(() => {
      opacity.value = withTiming(1, { duration: DURATION.normal, easing: EASING.decelerate });
      translateY.value = withSpring(0, SPRING_CONFIG.medium);
    }, delay);
    return () => clearTimeout(timeout);
  }, [opacity, translateY, delay]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateY: translateY.value }],
  }));

  return { opacity, translateY, animatedStyle, animate };
};

// ─── runOnJS / runOnUI wrappers ──────────────────────────────────────────────

/**
 * Safely run a JS function from the UI thread.
 * Only use when you need to trigger state updates or API calls from worklets.
 */
export const safeRunOnJS = (fn) => {
  'worklet';
  if (fn) {
    runOnJS(fn)();
  }
};

/**
 * Safely run a worklet on the UI thread from JS.
 */
export const safeRunOnUI = (fn) => {
  if (fn) {
    runOnUI(fn)();
  }
};
