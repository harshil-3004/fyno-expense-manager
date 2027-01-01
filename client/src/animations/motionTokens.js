// ============================================================================
// Fyno Semantic Motion Tokens
// ============================================================================
// These are the "nouns" of the animation system — Motion.Card, Motion.Modal,
// Motion.Button, Motion.Screen, etc. Each token defines the COMPLETE motion
// profile for a UI element type, combining spring/timing/scale/opacity configs.
//
// Unlike technical presets (fadeIn, slideUp), these are semantic:
// they describe WHAT is animating, not HOW.
//
// Usage:
//   import { Motion } from '../animations/motionTokens';
//
//   // Use with Reanimated
//   value.value = withSpring(1, Motion.Card.spring);
//
//   // Use with Moti
//   <MotiView transition={Motion.Card.motiTransition} ... />
//
//   // Layout transitions
//   <Animated.View layout={Motion.Card.layout} ... />
// ============================================================================

import {
  FadeIn,
  FadeOut,
  SlideInDown,
  SlideOutDown,
  SlideInRight,
  SlideOutRight,
  SlideInLeft,
  SlideOutLeft,
  SlideInUp,
  SlideOutUp,
  LinearTransition,
  FadeInDown,
  FadeInUp,
  FadeOutDown,
  FadeOutUp,
  ZoomIn,
  ZoomOut,
  Layout,
} from 'react-native-reanimated';
import { SPRING_CONFIG, DURATION, EASING, TOUCH_SCALE, OPACITY } from './constants';

// ─── Helper: Build Moti transition from spring config ─────────────────────────
const motiSpring = (springConfig) => ({
  type: 'spring',
  damping: springConfig.damping,
  stiffness: springConfig.stiffness,
  mass: springConfig.mass,
});

const motiTiming = (duration, easingName = 'easeInOut') => ({
  type: 'timing',
  duration,
});

// ─── Motion Tokens ───────────────────────────────────────────────────────────

export const Motion = Object.freeze({
  // ── Button ──────────────────────────────────────────────────────────────
  Button: {
    spring: SPRING_CONFIG.button,
    pressScale: TOUCH_SCALE.button,
    pressOpacity: OPACITY.pressed,
    motiTransition: motiSpring(SPRING_CONFIG.button),
    entering: FadeIn.duration(DURATION.fast),
    exiting: FadeOut.duration(DURATION.fast),
    layout: LinearTransition.springify()
      .damping(SPRING_CONFIG.button.damping)
      .stiffness(SPRING_CONFIG.button.stiffness)
      .mass(SPRING_CONFIG.button.mass),
  },

  // ── Card ────────────────────────────────────────────────────────────────
  Card: {
    spring: SPRING_CONFIG.card,
    pressScale: TOUCH_SCALE.card,
    pressOpacity: OPACITY.pressed,
    motiTransition: motiSpring(SPRING_CONFIG.card),
    entering: FadeInDown.springify()
      .damping(SPRING_CONFIG.card.damping)
      .stiffness(SPRING_CONFIG.card.stiffness)
      .mass(SPRING_CONFIG.card.mass),
    exiting: FadeOutDown.duration(DURATION.normal),
    layout: LinearTransition.springify()
      .damping(SPRING_CONFIG.card.damping)
      .stiffness(SPRING_CONFIG.card.stiffness)
      .mass(SPRING_CONFIG.card.mass),
  },

  // ── Modal / Bottom Sheet ────────────────────────────────────────────────
  Modal: {
    spring: SPRING_CONFIG.modal,
    overlayOpacity: OPACITY.overlay,
    motiTransition: motiSpring(SPRING_CONFIG.modal),
    entering: SlideInDown.springify()
      .damping(SPRING_CONFIG.modal.damping)
      .stiffness(SPRING_CONFIG.modal.stiffness)
      .mass(SPRING_CONFIG.modal.mass),
    exiting: SlideOutDown.springify()
      .damping(SPRING_CONFIG.modal.damping)
      .stiffness(SPRING_CONFIG.modal.stiffness)
      .mass(SPRING_CONFIG.modal.mass),
    layout: Layout.springify()
      .damping(SPRING_CONFIG.modal.damping)
      .stiffness(SPRING_CONFIG.modal.stiffness),
  },

  // ── Screen / Page Transition ────────────────────────────────────────────
  Screen: {
    spring: SPRING_CONFIG.medium,
    motiTransition: motiSpring(SPRING_CONFIG.medium),
    entering: SlideInRight.springify()
      .damping(SPRING_CONFIG.medium.damping)
      .stiffness(SPRING_CONFIG.medium.stiffness)
      .mass(SPRING_CONFIG.medium.mass),
    exiting: SlideOutLeft.duration(DURATION.normal),
    layout: LinearTransition.springify()
      .damping(SPRING_CONFIG.medium.damping)
      .stiffness(SPRING_CONFIG.medium.stiffness),
  },

  // ── List Item ───────────────────────────────────────────────────────────
  ListItem: {
    spring: SPRING_CONFIG.medium,
    pressScale: TOUCH_SCALE.listItem,
    motiTransition: motiSpring(SPRING_CONFIG.medium),
    entering: FadeInDown.springify()
      .damping(SPRING_CONFIG.medium.damping)
      .stiffness(SPRING_CONFIG.medium.stiffness),
    exiting: FadeOut.duration(DURATION.fast),
    layout: LinearTransition.springify()
      .damping(SPRING_CONFIG.medium.damping)
      .stiffness(SPRING_CONFIG.medium.stiffness),
  },

  // ── FAB (Floating Action Button) ────────────────────────────────────────
  FAB: {
    spring: SPRING_CONFIG.bouncy,
    pressScale: TOUCH_SCALE.fab,
    motiTransition: motiSpring(SPRING_CONFIG.bouncy),
    entering: ZoomIn.springify()
      .damping(SPRING_CONFIG.bouncy.damping)
      .stiffness(SPRING_CONFIG.bouncy.stiffness),
    exiting: ZoomOut.duration(DURATION.fast),
    layout: Layout.springify()
      .damping(SPRING_CONFIG.bouncy.damping)
      .stiffness(SPRING_CONFIG.bouncy.stiffness),
  },

  // ── Tab Bar ─────────────────────────────────────────────────────────────
  Tab: {
    spring: SPRING_CONFIG.fast,
    pressScale: TOUCH_SCALE.subtle,
    motiTransition: motiSpring(SPRING_CONFIG.fast),
    entering: FadeIn.duration(DURATION.fast),
    exiting: FadeOut.duration(DURATION.fast),
    layout: LinearTransition.springify()
      .damping(SPRING_CONFIG.fast.damping)
      .stiffness(SPRING_CONFIG.fast.stiffness),
  },

  // ── Toast / Notification Banner ─────────────────────────────────────────
  Toast: {
    spring: SPRING_CONFIG.bouncy,
    motiTransition: motiSpring(SPRING_CONFIG.bouncy),
    entering: SlideInUp.springify()
      .damping(SPRING_CONFIG.bouncy.damping)
      .stiffness(SPRING_CONFIG.bouncy.stiffness),
    exiting: FadeOutUp.duration(DURATION.normal),
    layout: Layout.springify()
      .damping(SPRING_CONFIG.bouncy.damping)
      .stiffness(SPRING_CONFIG.bouncy.stiffness),
  },

  // ── Chip / Badge ────────────────────────────────────────────────────────
  Chip: {
    spring: SPRING_CONFIG.fast,
    pressScale: TOUCH_SCALE.chip,
    pressOpacity: OPACITY.pressed,
    motiTransition: motiSpring(SPRING_CONFIG.fast),
    entering: ZoomIn.duration(DURATION.fast),
    exiting: ZoomOut.duration(DURATION.fast),
    layout: LinearTransition.springify()
      .damping(SPRING_CONFIG.fast.damping)
      .stiffness(SPRING_CONFIG.fast.stiffness),
  },

  // ── Icon Button ─────────────────────────────────────────────────────────
  IconButton: {
    spring: SPRING_CONFIG.fast,
    pressScale: TOUCH_SCALE.iconButton,
    motiTransition: motiSpring(SPRING_CONFIG.fast),
    entering: FadeIn.duration(DURATION.fast),
    exiting: FadeOut.duration(DURATION.fast),
    layout: Layout.springify()
      .damping(SPRING_CONFIG.fast.damping)
      .stiffness(SPRING_CONFIG.fast.stiffness),
  },

  // ── Expandable Card / Accordion ─────────────────────────────────────────
  Expandable: {
    spring: SPRING_CONFIG.soft,
    motiTransition: motiSpring(SPRING_CONFIG.soft),
    entering: FadeInDown.springify()
      .damping(SPRING_CONFIG.soft.damping)
      .stiffness(SPRING_CONFIG.soft.stiffness),
    exiting: FadeOutUp.duration(DURATION.normal),
    layout: LinearTransition.springify()
      .damping(SPRING_CONFIG.soft.damping)
      .stiffness(SPRING_CONFIG.soft.stiffness),
  },

  // ── Search Bar ──────────────────────────────────────────────────────────
  Search: {
    spring: SPRING_CONFIG.medium,
    motiTransition: motiSpring(SPRING_CONFIG.medium),
    entering: FadeInUp.springify()
      .damping(SPRING_CONFIG.medium.damping)
      .stiffness(SPRING_CONFIG.medium.stiffness),
    exiting: FadeOutUp.duration(DURATION.fast),
    layout: LinearTransition.springify()
      .damping(SPRING_CONFIG.medium.damping)
      .stiffness(SPRING_CONFIG.medium.stiffness),
  },

  // ── Overlay / Backdrop ──────────────────────────────────────────────────
  Overlay: {
    overlayOpacity: OPACITY.overlay,
    motiTransition: motiTiming(DURATION.normal),
    entering: FadeIn.duration(DURATION.normal),
    exiting: FadeOut.duration(DURATION.normal),
  },

  // ── Skeleton / Placeholder ──────────────────────────────────────────────
  Skeleton: {
    motiTransition: motiTiming(DURATION.glacial),
    shimmerDuration: 1200,
  },

  // ── AI Response / Voice Orb (future-ready) ──────────────────────────────
  AI: {
    spring: SPRING_CONFIG.elastic,
    motiTransition: motiSpring(SPRING_CONFIG.elastic),
    entering: ZoomIn.springify()
      .damping(SPRING_CONFIG.elastic.damping)
      .stiffness(SPRING_CONFIG.elastic.stiffness),
    exiting: ZoomOut.springify()
      .damping(SPRING_CONFIG.elastic.damping)
      .stiffness(SPRING_CONFIG.elastic.stiffness),
    pulseDuration: 1500,
  },

  // ── Settings / Toggle ───────────────────────────────────────────────────
  Settings: {
    spring: SPRING_CONFIG.medium,
    motiTransition: motiSpring(SPRING_CONFIG.medium),
    entering: FadeIn.duration(DURATION.normal),
    exiting: FadeOut.duration(DURATION.fast),
    layout: LinearTransition.springify()
      .damping(SPRING_CONFIG.medium.damping)
      .stiffness(SPRING_CONFIG.medium.stiffness),
  },
});

export default Motion;
