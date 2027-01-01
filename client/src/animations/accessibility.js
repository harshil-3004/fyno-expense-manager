// ============================================================================
// Fyno Reduced Motion Accessibility
// ============================================================================
// Respects the user's OS-level "Reduce Motion" preference.
// All animation utilities in this stack can accept a `reduceMotion` flag.
// This module provides React hooks and helpers to access that setting.
//
// Usage:
//   import { useReducedMotion, useMotionValue } from '../animations/accessibility';
//
//   const reduceMotion = useReducedMotion();
//   const scale = useMotionValue(reduceMotion ? 1 : 0.96);
// ============================================================================

import { useCallback, useMemo } from 'react';
import {
  useReducedMotion as useReanimatedReducedMotion,
  useSharedValue,
  withTiming,
  withSpring,
} from 'react-native-reanimated';
import { REDUCED_DURATION, REDUCED_SPRING_CONFIG, SPRING_CONFIG, DURATION } from './constants';

// ─── Hook: useReducedMotion ──────────────────────────────────────────────────
/**
 * Returns `true` if the user has enabled "Reduce Motion" in OS accessibility.
 * Wraps Reanimated's native hook with a stable boolean output.
 */
export const useReducedMotion = () => {
  return useReanimatedReducedMotion();
};

// ─── Hook: useMotionConfig ───────────────────────────────────────────────────
/**
 * Returns the correct animation config set based on reduced motion state.
 *
 * @returns {{ durations, springs, shouldAnimate }}
 */
export const useMotionConfig = () => {
  const reduceMotion = useReducedMotion();

  return useMemo(() => ({
    durations: reduceMotion ? REDUCED_DURATION : DURATION,
    springs: reduceMotion ? REDUCED_SPRING_CONFIG : SPRING_CONFIG,
    shouldAnimate: !reduceMotion,
    reduceMotion,
  }), [reduceMotion]);
};

// ─── Hook: useAccessibleAnimation ────────────────────────────────────────────
/**
 * Returns animation runner functions that automatically respect reduced motion.
 * No need to pass `reduceMotion` at every call site.
 *
 * @returns {{ springTo, timingTo, reduceMotion }}
 */
export const useAccessibleAnimation = () => {
  const reduceMotion = useReducedMotion();

  const accessibleSpring = useCallback((toValue, preset = 'medium', overrides = {}, callback) => {
    'worklet';
    const configs = reduceMotion ? REDUCED_SPRING_CONFIG : SPRING_CONFIG;
    const config = { ...(configs[preset] || configs.medium), ...overrides };
    return withSpring(toValue, config, callback);
  }, [reduceMotion]);

  const accessibleTiming = useCallback((toValue, durationKey = 'normal', easing, callback) => {
    'worklet';
    const durations = reduceMotion ? REDUCED_DURATION : DURATION;
    const duration = typeof durationKey === 'string'
      ? (durations[durationKey] ?? 250)
      : (reduceMotion ? Math.min(durationKey, 100) : durationKey);
    return withTiming(toValue, { duration, easing }, callback);
  }, [reduceMotion]);

  return useMemo(() => ({
    springTo: accessibleSpring,
    timingTo: accessibleTiming,
    reduceMotion,
    shouldAnimate: !reduceMotion,
  }), [accessibleSpring, accessibleTiming, reduceMotion]);
};

// ─── Worklet: resolveAnimation ───────────────────────────────────────────────
/**
 * Worklet-safe helper that picks the appropriate animation based on
 * reduced motion. Use inside `useAnimatedStyle` or gesture handlers.
 *
 * @param {number} toValue
 * @param {'spring'|'timing'} type
 * @param {object} config
 * @param {boolean} reduceMotion
 */
export const resolveAnimation = (toValue, type = 'spring', config = {}, reduceMotion = false) => {
  'worklet';
  if (reduceMotion) {
    // Overdamped instant settle
    return type === 'spring'
      ? withSpring(toValue, { damping: 100, stiffness: 500, mass: 1, ...config })
      : withTiming(toValue, { duration: 0, ...config });
  }
  return type === 'spring'
    ? withSpring(toValue, config)
    : withTiming(toValue, config);
};
