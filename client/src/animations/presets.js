// ============================================================================
// Fyno Composable Animation Presets
// ============================================================================
// Higher-level animation compositions built from spring/timing primitives.
// These are the "verbs" — fadeIn, slideUp, scaleOut, etc.
//
// For semantic "nouns" (Motion.Card, Motion.Modal), see motionTokens.js
//
// Usage:
//   import { fadeIn, slideUp, bounce } from '../animations/presets';
//   // In useAnimatedStyle:
//   opacity.value = fadeIn(reduceMotion);
// ============================================================================

import { withSpring, withTiming, withSequence, withDelay, withRepeat } from 'react-native-reanimated';
import { SPRING_CONFIG, DURATION, EASING, TOUCH_SCALE, STAGGER } from './constants';

// ─── Fade ─────────────────────────────────────────────────────────────────────

export const fadeIn = (reduceMotion = false) => {
  'worklet';
  return reduceMotion
    ? withTiming(1, { duration: 0 })
    : withTiming(1, { duration: DURATION.normal, easing: EASING.ios });
};

export const fadeOut = (reduceMotion = false, callback) => {
  'worklet';
  return reduceMotion
    ? withTiming(0, { duration: 0 }, callback)
    : withTiming(0, { duration: DURATION.normal, easing: EASING.ios }, callback);
};

// ─── Slide ────────────────────────────────────────────────────────────────────

export const slideUp = (fromOffset = 100, reduceMotion = false) => {
  'worklet';
  return reduceMotion
    ? withTiming(0, { duration: 0 })
    : withSpring(0, SPRING_CONFIG.modal);
};

export const slideDown = (toOffset = 100, reduceMotion = false, callback) => {
  'worklet';
  return reduceMotion
    ? withTiming(toOffset, { duration: 0 }, callback)
    : withSpring(toOffset, SPRING_CONFIG.modal, callback);
};

export const slideLeft = (fromOffset = 100, reduceMotion = false) => {
  'worklet';
  return reduceMotion
    ? withTiming(0, { duration: 0 })
    : withSpring(0, SPRING_CONFIG.medium);
};

export const slideRight = (toOffset = 100, reduceMotion = false, callback) => {
  'worklet';
  return reduceMotion
    ? withTiming(toOffset, { duration: 0 }, callback)
    : withSpring(toOffset, SPRING_CONFIG.medium, callback);
};

// ─── Scale ────────────────────────────────────────────────────────────────────

export const scaleIn = (reduceMotion = false) => {
  'worklet';
  return reduceMotion
    ? withTiming(1, { duration: 0 })
    : withSpring(1, SPRING_CONFIG.fast);
};

export const scaleOut = (reduceMotion = false, callback) => {
  'worklet';
  return reduceMotion
    ? withTiming(0.8, { duration: 0 }, callback)
    : withSpring(0.8, SPRING_CONFIG.fast, callback);
};

export const scalePress = (scale = TOUCH_SCALE.button) => {
  'worklet';
  return withSpring(scale, SPRING_CONFIG.button);
};

export const scaleRelease = () => {
  'worklet';
  return withSpring(1, SPRING_CONFIG.button);
};

// ─── Interactive Feedback ─────────────────────────────────────────────────────

export const bounce = (reduceMotion = false) => {
  'worklet';
  if (reduceMotion) return withTiming(1, { duration: 0 });
  return withSequence(
    withSpring(1.1, SPRING_CONFIG.elastic),
    withSpring(1, SPRING_CONFIG.bouncy),
  );
};

export const shake = (intensity = 10, reduceMotion = false) => {
  'worklet';
  if (reduceMotion) return withTiming(0, { duration: 0 });
  return withSequence(
    withTiming(-intensity, { duration: 50 }),
    withTiming(intensity, { duration: 50 }),
    withTiming(-intensity * 0.6, { duration: 50 }),
    withTiming(intensity * 0.6, { duration: 50 }),
    withTiming(0, { duration: 50 }),
  );
};

export const pulse = (reduceMotion = false) => {
  'worklet';
  if (reduceMotion) return withTiming(1, { duration: 0 });
  return withSequence(
    withSpring(1.05, SPRING_CONFIG.fast),
    withSpring(1, SPRING_CONFIG.fast),
  );
};

export const floating = (amplitude = 6, reduceMotion = false) => {
  'worklet';
  if (reduceMotion) return withTiming(0, { duration: 0 });
  return withRepeat(
    withSequence(
      withTiming(-amplitude, { duration: 1500, easing: EASING.smooth }),
      withTiming(amplitude, { duration: 1500, easing: EASING.smooth }),
    ),
    -1, // infinite
    true, // reverse
  );
};

// ─── List & Card Entrances ────────────────────────────────────────────────────

/**
 * Get the delay for a staggered list item.
 * @param {number} index - Item index
 * @param {string} speed - 'fast' | 'normal' | 'slow' | 'card'
 */
export const staggerDelay = (index, speed = 'normal') => {
  'worklet';
  const interval = STAGGER[speed] || STAGGER.normal;
  return index * interval;
};

/**
 * Fade + slide up for list items with stagger.
 * Returns config for both opacity and translateY.
 */
export const listEntrance = (index, reduceMotion = false) => {
  'worklet';
  const delay = staggerDelay(index, 'normal');
  if (reduceMotion) {
    return {
      opacity: withDelay(delay, withTiming(1, { duration: 0 })),
      translateY: withDelay(delay, withTiming(0, { duration: 0 })),
    };
  }
  return {
    opacity: withDelay(delay, withTiming(1, { duration: DURATION.normal, easing: EASING.decelerate })),
    translateY: withDelay(delay, withSpring(0, SPRING_CONFIG.medium)),
  };
};

/**
 * Scale + fade for card grid entrance with stagger.
 */
export const cardEntrance = (index, reduceMotion = false) => {
  'worklet';
  const delay = staggerDelay(index, 'card');
  if (reduceMotion) {
    return {
      opacity: withDelay(delay, withTiming(1, { duration: 0 })),
      scale: withDelay(delay, withTiming(1, { duration: 0 })),
    };
  }
  return {
    opacity: withDelay(delay, withTiming(1, { duration: DURATION.normal, easing: EASING.decelerate })),
    scale: withDelay(delay, withSpring(1, SPRING_CONFIG.bouncy)),
  };
};

// ─── Ripple Effect ────────────────────────────────────────────────────────────

export const ripple = (reduceMotion = false) => {
  'worklet';
  if (reduceMotion) {
    return {
      scale: withTiming(1, { duration: 0 }),
      opacity: withTiming(0, { duration: 0 }),
    };
  }
  return {
    scale: withTiming(2.5, { duration: DURATION.medium, easing: EASING.decelerate }),
    opacity: withTiming(0, { duration: DURATION.medium, easing: EASING.accelerate }),
  };
};

// ─── Hero / Shared Element Helpers (future-ready) ─────────────────────────────

/**
 * Calculate interpolation progress for hero transitions.
 * Returns config objects — actual shared element implementation
 * will use these when react-native-shared-element or
 * React Navigation shared transitions are integrated.
 */
export const heroTransitionConfig = {
  spring: SPRING_CONFIG.modal,
  duration: DURATION.medium,
  easing: EASING.ios,
};
