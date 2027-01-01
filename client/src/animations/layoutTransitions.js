// ============================================================================
// Fyno Layout Transition Wrappers
// ============================================================================
// Pre-configured Reanimated layout transitions using Fyno's spring configs.
// These wrap Reanimated's entering/exiting/layout APIs so you never need
// to configure spring values inline.
//
// Usage:
//   import { Entering, Exiting, LayoutAnim } from '../animations/layoutTransitions';
//
//   <Animated.View entering={Entering.fadeSlideDown} exiting={Exiting.fadeUp} layout={LayoutAnim.spring}>
// ============================================================================

import {
  // Entering animations
  FadeIn,
  FadeInDown,
  FadeInUp,
  FadeInLeft,
  FadeInRight,
  // Exiting animations
  FadeOut,
  FadeOutDown,
  FadeOutUp,
  FadeOutLeft,
  FadeOutRight,
  // Slide
  SlideInDown,
  SlideInUp,
  SlideInLeft,
  SlideInRight,
  SlideOutDown,
  SlideOutUp,
  SlideOutLeft,
  SlideOutRight,
  // Zoom
  ZoomIn,
  ZoomOut,
  // Layout
  LinearTransition,
  Layout,
  SequencedTransition,
  FadingTransition,
  JumpingTransition,
  CurvedTransition,
} from 'react-native-reanimated';

import { SPRING_CONFIG, DURATION } from './constants';

// ─── Helper: Apply spring config to an animation builder ──────────────────────
const applySpring = (animation, preset = 'medium') => {
  const config = SPRING_CONFIG[preset] || SPRING_CONFIG.medium;
  return animation
    .springify()
    .damping(config.damping)
    .stiffness(config.stiffness)
    .mass(config.mass);
};

// ─── Entering Animations ─────────────────────────────────────────────────────

export const Entering = Object.freeze({
  // Fade only
  fade:             FadeIn.duration(DURATION.normal),
  fadeFast:         FadeIn.duration(DURATION.fast),
  fadeSlow:         FadeIn.duration(DURATION.slow),

  // Fade + slide (spring physics)
  fadeSlideDown:    applySpring(FadeInDown, 'medium'),
  fadeSlideUp:      applySpring(FadeInUp, 'medium'),
  fadeSlideLeft:    applySpring(FadeInLeft, 'medium'),
  fadeSlideRight:   applySpring(FadeInRight, 'medium'),

  // Slide only (spring physics)
  slideDown:        applySpring(SlideInDown, 'modal'),
  slideUp:          applySpring(SlideInUp, 'modal'),
  slideLeft:        applySpring(SlideInLeft, 'medium'),
  slideRight:       applySpring(SlideInRight, 'medium'),

  // Zoom
  zoom:             applySpring(ZoomIn, 'bouncy'),
  zoomFast:         ZoomIn.duration(DURATION.fast),

  // Semantic shortcuts (match Motion tokens)
  card:             applySpring(FadeInDown, 'card'),
  modal:            applySpring(SlideInDown, 'modal'),
  toast:            applySpring(SlideInUp, 'bouncy'),
  fab:              applySpring(ZoomIn, 'bouncy'),
  listItem:         applySpring(FadeInDown, 'medium'),
  screen:           applySpring(SlideInRight, 'medium'),
  search:           applySpring(FadeInUp, 'medium'),
  expandable:       applySpring(FadeInDown, 'soft'),
});

// ─── Exiting Animations ──────────────────────────────────────────────────────

export const Exiting = Object.freeze({
  // Fade only
  fade:             FadeOut.duration(DURATION.normal),
  fadeFast:         FadeOut.duration(DURATION.fast),
  fadeSlow:         FadeOut.duration(DURATION.slow),

  // Fade + slide
  fadeDown:         FadeOutDown.duration(DURATION.normal),
  fadeUp:           FadeOutUp.duration(DURATION.normal),
  fadeLeft:         FadeOutLeft.duration(DURATION.normal),
  fadeRight:        FadeOutRight.duration(DURATION.normal),

  // Slide only (spring physics)
  slideDown:        applySpring(SlideOutDown, 'modal'),
  slideUp:          applySpring(SlideOutUp, 'modal'),
  slideLeft:        SlideOutLeft.duration(DURATION.normal),
  slideRight:       SlideOutRight.duration(DURATION.normal),

  // Zoom
  zoom:             ZoomOut.duration(DURATION.fast),

  // Semantic shortcuts
  card:             FadeOutDown.duration(DURATION.normal),
  modal:            applySpring(SlideOutDown, 'modal'),
  toast:            FadeOutUp.duration(DURATION.normal),
  fab:              ZoomOut.duration(DURATION.fast),
  listItem:         FadeOut.duration(DURATION.fast),
  screen:           SlideOutLeft.duration(DURATION.normal),
  search:           FadeOutUp.duration(DURATION.fast),
  expandable:       FadeOutUp.duration(DURATION.normal),
});

// ─── Layout Transitions ──────────────────────────────────────────────────────
// Used with Animated.View's `layout` prop to animate layout changes.

export const LayoutAnim = Object.freeze({
  // Spring-based (recommended for most cases)
  spring:           LinearTransition.springify()
                      .damping(SPRING_CONFIG.medium.damping)
                      .stiffness(SPRING_CONFIG.medium.stiffness)
                      .mass(SPRING_CONFIG.medium.mass),

  springFast:       LinearTransition.springify()
                      .damping(SPRING_CONFIG.fast.damping)
                      .stiffness(SPRING_CONFIG.fast.stiffness)
                      .mass(SPRING_CONFIG.fast.mass),

  springSoft:       LinearTransition.springify()
                      .damping(SPRING_CONFIG.soft.damping)
                      .stiffness(SPRING_CONFIG.soft.stiffness)
                      .mass(SPRING_CONFIG.soft.mass),

  springBouncy:     LinearTransition.springify()
                      .damping(SPRING_CONFIG.bouncy.damping)
                      .stiffness(SPRING_CONFIG.bouncy.stiffness)
                      .mass(SPRING_CONFIG.bouncy.mass),

  // Timing-based
  linear:           LinearTransition.duration(DURATION.normal),
  linearFast:       LinearTransition.duration(DURATION.fast),
  linearSlow:       LinearTransition.duration(DURATION.slow),

  // Special
  sequenced:        SequencedTransition.duration(DURATION.medium),
  fading:           FadingTransition.duration(DURATION.normal),
  jumping:          JumpingTransition.duration(DURATION.medium),
  curved:           CurvedTransition.duration(DURATION.medium),
});

export default { Entering, Exiting, LayoutAnim };
