// ============================================================================
// Fyno Animation System — Barrel Export
// ============================================================================
// Single import point for the entire animation stack.
//
// Usage:
//   import {
//     Motion, Entering, Exiting, LayoutAnim,
//     springTo, timingTo, haptics,
//     useReducedMotion, useAnimatedHeader,
//   } from '../animations';
// ============================================================================

// ─── Constants ───────────────────────────────────────────────────────────────
export {
  DURATION,
  REDUCED_DURATION,
  SPRING_CONFIG,
  REDUCED_SPRING_CONFIG,
  EASING,
  TOUCH_SCALE,
  OPACITY,
  THRESHOLD,
  STAGGER,
  LAYOUT,
} from './constants';

// ─── Spring Animations ──────────────────────────────────────────────────────
export {
  springTo,
  springFast,
  springMedium,
  springSoft,
  springBouncy,
  springModal,
  springCard,
  springButton,
  springElastic,
  springGentle,
  getSpringPreset,
} from './spring';

// ─── Timing Animations ──────────────────────────────────────────────────────
export {
  timingTo,
  timingInstant,
  timingFast,
  timingNormal,
  timingMedium,
  timingSlow,
  timingFade,
  timingColor,
  timingEnter,
  timingExit,
  getDuration,
} from './timing';

// ─── Animation Presets ───────────────────────────────────────────────────────
export {
  fadeIn,
  fadeOut,
  slideUp,
  slideDown,
  slideLeft,
  slideRight,
  scaleIn,
  scaleOut,
  scalePress,
  scaleRelease,
  bounce,
  shake,
  pulse,
  floating,
  staggerDelay,
  listEntrance,
  cardEntrance,
  ripple,
  heroTransitionConfig,
} from './presets';

// ─── Shared Values & Worklet Helpers ─────────────────────────────────────────
export {
  clampWorklet,
  lerpWorklet,
  mapRange,
  interpolateClamp,
  interpolateOpacity,
  useAnimatedVisibility,
  useAnimatedToggle,
  useStaggeredEntrance,
  safeRunOnJS,
  safeRunOnUI,
} from './shared';

// ─── Accessibility (Reduced Motion) ─────────────────────────────────────────
export {
  useReducedMotion,
  useMotionConfig,
  useAccessibleAnimation,
  resolveAnimation,
} from './accessibility';

// ─── Semantic Motion Tokens ──────────────────────────────────────────────────
export { Motion } from './motionTokens';

// ─── Layout Transitions ─────────────────────────────────────────────────────
export { Entering, Exiting, LayoutAnim } from './layoutTransitions';

// ─── Haptics ─────────────────────────────────────────────────────────────────
export { haptics } from './haptics';

// ─── Blur & Glass Effects ────────────────────────────────────────────────────
export {
  BlurPreset,
  GlassCard,
  DarkGlass,
  NavigationBlur,
  ModalBlur,
  BackgroundBlur,
} from './blur';

// ─── Gesture Helpers ─────────────────────────────────────────────────────────
export {
  createTapGesture,
  createDoubleTapGesture,
  createLongPressGesture,
  createPanGesture,
  createSwipeGesture,
  createPinchGesture,
  createFlingGesture,
  createTapOrLongPress,
  createTapOrDoubleTap,
} from './gestures';

// ─── Scroll Animations ──────────────────────────────────────────────────────
export {
  useAnimatedHeader,
  useCollapsingHeader,
  useStickyHeader,
  useParallax,
  useScrollProgress,
  usePullStretch,
  useScrollVelocity,
  useSnapScroll,
} from './scroll';

// ─── Performance ─────────────────────────────────────────────────────────────
export {
  optimizedFlatListProps,
  createKeyExtractor,
  useStableCallback,
  withMemo,
  shallowEqual,
  useRenderCount,
  useDebouncedCallback,
  useRAFCallback,
} from './performance';
