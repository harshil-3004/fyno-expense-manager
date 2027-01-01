// ============================================================================
// Fyno Timing Animation Utilities
// ============================================================================
// All timing-based (non-spring) animations go through these helpers.
// Springs should be preferred — use timing only for opacity fades,
// color transitions, and cases where linear/eased curves feel better.
//
// Usage:
//   import { timingTo, timingFast, timingFade } from '../animations/timing';
//   opacity.value = timingFade(0);
// ============================================================================

import { withTiming } from 'react-native-reanimated';
import { DURATION, REDUCED_DURATION, EASING } from './constants';

// ─── Internal: Resolve duration for reduced motion ────────────────────────────
const resolveDuration = (durationKey, reduceMotion = false) => {
  'worklet';
  const durations = reduceMotion ? REDUCED_DURATION : DURATION;
  // Accept string key or raw number
  if (typeof durationKey === 'string') {
    return durations[durationKey] ?? DURATION.normal;
  }
  return reduceMotion ? Math.min(durationKey, 100) : durationKey;
};

// ─── Core Timing Helper ──────────────────────────────────────────────────────
/**
 * Animate to a target value with timing.
 *
 * @param {number} toValue - Target value
 * @param {string|number} [duration='normal'] - Duration key or ms value
 * @param {object} [easing=EASING.standard] - Reanimated easing function
 * @param {boolean} [reduceMotion=false] - Whether reduced motion is active
 * @param {function} [callback] - Optional completion callback
 * @returns Reanimated timing animation
 */
export const timingTo = (toValue, duration = 'normal', easing = EASING.standard, reduceMotion = false, callback) => {
  'worklet';
  return withTiming(toValue, {
    duration: resolveDuration(duration, reduceMotion),
    easing,
  }, callback);
};

// ─── Preset Shortcuts ─────────────────────────────────────────────────────────

/** Instant micro-feedback (60ms) */
export const timingInstant = (toValue, reduceMotion, callback) => {
  'worklet';
  return timingTo(toValue, 'instant', EASING.sharp, reduceMotion, callback);
};

/** Fast interaction response (150ms) */
export const timingFast = (toValue, reduceMotion, callback) => {
  'worklet';
  return timingTo(toValue, 'fast', EASING.standard, reduceMotion, callback);
};

/** Standard transition (250ms) */
export const timingNormal = (toValue, reduceMotion, callback) => {
  'worklet';
  return timingTo(toValue, 'normal', EASING.standard, reduceMotion, callback);
};

/** Medium transition (350ms) */
export const timingMedium = (toValue, reduceMotion, callback) => {
  'worklet';
  return timingTo(toValue, 'medium', EASING.standard, reduceMotion, callback);
};

/** Slow reveal (500ms) */
export const timingSlow = (toValue, reduceMotion, callback) => {
  'worklet';
  return timingTo(toValue, 'slow', EASING.decelerate, reduceMotion, callback);
};

// ─── Semantic Timing Helpers ──────────────────────────────────────────────────

/** Opacity fade — uses iOS-style easing */
export const timingFade = (toValue, reduceMotion, callback) => {
  'worklet';
  return timingTo(toValue, 'normal', EASING.ios, reduceMotion, callback);
};

/** Color/theme transition */
export const timingColor = (toValue, reduceMotion, callback) => {
  'worklet';
  return timingTo(toValue, 'themeSwitch', EASING.smooth, reduceMotion, callback);
};

/** Enter screen — decelerate from off-screen */
export const timingEnter = (toValue, reduceMotion, callback) => {
  'worklet';
  return timingTo(toValue, 'medium', EASING.decelerate, reduceMotion, callback);
};

/** Exit screen — accelerate out */
export const timingExit = (toValue, reduceMotion, callback) => {
  'worklet';
  return timingTo(toValue, 'normal', EASING.accelerate, reduceMotion, callback);
};

// ─── Duration Resolver (for external use) ─────────────────────────────────────
/**
 * Get resolved duration in ms for a named key.
 * Useful when passing to Moti or third-party libs.
 */
export const getDuration = (key = 'normal', reduceMotion = false) => {
  'worklet';
  return resolveDuration(key, reduceMotion);
};
