// ============================================================================
// Fyno Animation Constants
// ============================================================================
// Central source of truth for ALL animation values across the app.
// Never use magic numbers — always reference these constants.
//
// Usage:
//   import { DURATION, SPRING_CONFIG, THRESHOLD } from '../animations/constants';
// ============================================================================

import { Easing } from 'react-native-reanimated';

// ─── Duration Constants (milliseconds) ────────────────────────────────────────
// Named semantically so intent is clear at call site.
export const DURATION = Object.freeze({
  instant:      60,    // Micro-feedback (opacity flicker, scale nudge)
  fast:         150,   // Button press, toggle, chip tap
  normal:       250,   // Standard transitions (fade, slide)
  medium:       350,   // Modal open, card expand
  slow:         500,   // Page transitions, hero animations
  glacial:      800,   // Onboarding reveals, staggered lists
  themeSwitch:  300,   // Dark ↔ Light mode crossfade
});

// ─── Reduced Motion Durations ─────────────────────────────────────────────────
// When "Reduce Motion" is ON, all animations collapse to these.
export const REDUCED_DURATION = Object.freeze({
  instant:      0,
  fast:         0,
  normal:       0,
  medium:       100,
  slow:         150,
  glacial:      200,
  themeSwitch:  0,
});

// ─── Spring Configurations ────────────────────────────────────────────────────
// Physics-based. These mirror Apple's UIKit spring curves.
// damping  → higher = less bounce (overdamped)
// stiffness → higher = snappier
// mass     → higher = heavier feel
export const SPRING_CONFIG = Object.freeze({
  // Snappy & crisp — button press, toggle
  fast: {
    damping: 20,
    stiffness: 300,
    mass: 0.6,
  },

  // Standard interaction — cards, list items
  medium: {
    damping: 18,
    stiffness: 200,
    mass: 0.8,
  },

  // Gentle & elegant — modals, sheets
  soft: {
    damping: 22,
    stiffness: 150,
    mass: 1,
  },

  // Playful bounce — success feedback, FAB
  bouncy: {
    damping: 12,
    stiffness: 150,
    mass: 0.8,
  },

  // Modal/sheet presentation — iOS-style
  modal: {
    damping: 24,
    stiffness: 180,
    mass: 1,
  },

  // Card interaction — swipe, drag
  card: {
    damping: 20,
    stiffness: 180,
    mass: 0.8,
  },

  // Button press — tight, immediate
  button: {
    damping: 22,
    stiffness: 350,
    mass: 0.5,
  },

  // Elastic — overshoot on purpose
  elastic: {
    damping: 8,
    stiffness: 120,
    mass: 0.9,
  },

  // Gentle settle — parallax, scroll-linked
  gentle: {
    damping: 26,
    stiffness: 120,
    mass: 1.2,
  },
});

// ─── Reduced Motion Spring Configs ────────────────────────────────────────────
// Overdamped (no bounce), very stiff — effectively instant settle.
export const REDUCED_SPRING_CONFIG = Object.freeze({
  fast:    { damping: 100, stiffness: 500, mass: 1 },
  medium:  { damping: 100, stiffness: 500, mass: 1 },
  soft:    { damping: 100, stiffness: 500, mass: 1 },
  bouncy:  { damping: 100, stiffness: 500, mass: 1 },
  modal:   { damping: 100, stiffness: 500, mass: 1 },
  card:    { damping: 100, stiffness: 500, mass: 1 },
  button:  { damping: 100, stiffness: 500, mass: 1 },
  elastic: { damping: 100, stiffness: 500, mass: 1 },
  gentle:  { damping: 100, stiffness: 500, mass: 1 },
});

// ─── Easing Presets ───────────────────────────────────────────────────────────
export const EASING = Object.freeze({
  standard:    Easing.bezier(0.4, 0.0, 0.2, 1.0),   // Material standard
  decelerate:  Easing.bezier(0.0, 0.0, 0.2, 1.0),   // Enter screen
  accelerate:  Easing.bezier(0.4, 0.0, 1.0, 1.0),   // Leave screen
  sharp:       Easing.bezier(0.4, 0.0, 0.6, 1.0),   // Quick transitions
  ios:         Easing.bezier(0.25, 0.1, 0.25, 1.0),  // iOS default curve
  bounce:      Easing.bezier(0.34, 1.56, 0.64, 1.0), // Slight overshoot
  smooth:      Easing.bezier(0.45, 0.0, 0.55, 1.0),  // Symmetrical ease
});

// ─── Touch Scale Values ───────────────────────────────────────────────────────
export const TOUCH_SCALE = Object.freeze({
  button:       0.96,
  card:         0.98,
  chip:         0.94,
  fab:          0.92,
  iconButton:   0.90,
  listItem:     0.985,
  subtle:       0.99,
});

// ─── Opacity Values ───────────────────────────────────────────────────────────
export const OPACITY = Object.freeze({
  pressed:      0.75,
  disabled:     0.4,
  overlay:      0.5,
  dimmed:       0.6,
  full:         1.0,
  hidden:       0.0,
  glass:        0.85,
  frosted:      0.7,
});

// ─── Gesture Thresholds ───────────────────────────────────────────────────────
export const THRESHOLD = Object.freeze({
  swipeDismiss:       100,  // px — minimum distance to trigger swipe dismiss
  swipeVelocity:      500,  // px/s — velocity threshold for fling dismiss
  longPressDuration:  500,  // ms — duration before long press fires
  doubleTapMaxDelay:  300,  // ms — max interval between taps
  panActivation:      10,   // px — minimum pan distance to activate
  pinchMinScale:      0.8,  // scale — minimum before triggering pinch action
  pinchMaxScale:      3.0,  // scale — maximum zoom
  snapVelocity:       800,  // px/s — velocity for snap-to-position
  pullToRefresh:      80,   // px — pull distance to trigger refresh
});

// ─── Stagger & Delay ─────────────────────────────────────────────────────────
export const STAGGER = Object.freeze({
  fast:     30,   // ms between items — rapid list entrance
  normal:   50,   // ms — standard list entrance
  slow:     80,   // ms — dramatic reveals
  card:     60,   // ms — card grid stagger
});

// ─── Layout Dimensions for Animations ─────────────────────────────────────────
export const LAYOUT = Object.freeze({
  headerHeight:         56,
  collapsedHeaderHeight: 44,
  tabBarHeight:         80,
  bottomSheetPeek:      120,
  parallaxRatio:        0.3,  // Parallax speed relative to scroll
  overscrollMax:        60,   // Maximum overscroll stretch in px
});
