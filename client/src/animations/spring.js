// ============================================================================
// Fyno Spring Animation Utilities
// ============================================================================
// All spring animations should go through these helpers.
// They respect reduced motion settings and use centralized configs.
//
// Usage:
//   import { springTo, springFast, springBouncy } from '../animations/spring';
//   myValue.value = springTo(1, 'fast');
// ============================================================================

import { withSpring } from 'react-native-reanimated';
import { SPRING_CONFIG, REDUCED_SPRING_CONFIG } from './constants';

// ─── Internal: Get spring config respecting reduced motion ────────────────────
// `reduceMotion` flag is passed explicitly so it can be driven by
// useReducedMotion() at the call site (keeps this module worklet-safe).
const getSpringConfig = (preset, reduceMotion = false) => {
  'worklet';
  const configs = reduceMotion ? REDUCED_SPRING_CONFIG : SPRING_CONFIG;
  return configs[preset] || configs.medium;
};

// ─── Core Spring Helper ──────────────────────────────────────────────────────
/**
 * Animate to a target value using a named spring preset.
 *
 * @param {number} toValue - Target value
 * @param {string} [preset='medium'] - Spring preset name from SPRING_CONFIG
 * @param {object} [overrides={}] - Per-call config overrides
 * @param {boolean} [reduceMotion=false] - Whether reduced motion is active
 * @param {function} [callback] - Optional completion callback
 * @returns Reanimated spring animation
 */
export const springTo = (toValue, preset = 'medium', overrides = {}, reduceMotion = false, callback) => {
  'worklet';
  const config = {
    ...getSpringConfig(preset, reduceMotion),
    ...overrides,
  };
  return withSpring(toValue, config, callback);
};

// ─── Preset Shortcuts ─────────────────────────────────────────────────────────
// Each returns a Reanimated spring animation with the named config.

export const springFast = (toValue, overrides, reduceMotion, callback) => {
  'worklet';
  return springTo(toValue, 'fast', overrides, reduceMotion, callback);
};

export const springMedium = (toValue, overrides, reduceMotion, callback) => {
  'worklet';
  return springTo(toValue, 'medium', overrides, reduceMotion, callback);
};

export const springSoft = (toValue, overrides, reduceMotion, callback) => {
  'worklet';
  return springTo(toValue, 'soft', overrides, reduceMotion, callback);
};

export const springBouncy = (toValue, overrides, reduceMotion, callback) => {
  'worklet';
  return springTo(toValue, 'bouncy', overrides, reduceMotion, callback);
};

export const springModal = (toValue, overrides, reduceMotion, callback) => {
  'worklet';
  return springTo(toValue, 'modal', overrides, reduceMotion, callback);
};

export const springCard = (toValue, overrides, reduceMotion, callback) => {
  'worklet';
  return springTo(toValue, 'card', overrides, reduceMotion, callback);
};

export const springButton = (toValue, overrides, reduceMotion, callback) => {
  'worklet';
  return springTo(toValue, 'button', overrides, reduceMotion, callback);
};

export const springElastic = (toValue, overrides, reduceMotion, callback) => {
  'worklet';
  return springTo(toValue, 'elastic', overrides, reduceMotion, callback);
};

export const springGentle = (toValue, overrides, reduceMotion, callback) => {
  'worklet';
  return springTo(toValue, 'gentle', overrides, reduceMotion, callback);
};

// ─── Spring Config Getter (for external use) ─────────────────────────────────
/**
 * Get the raw spring config object for a preset.
 * Useful when passing to `withSpring` or Moti's `transition` prop directly.
 */
export const getSpringPreset = (preset = 'medium', reduceMotion = false) => {
  'worklet';
  return getSpringConfig(preset, reduceMotion);
};
