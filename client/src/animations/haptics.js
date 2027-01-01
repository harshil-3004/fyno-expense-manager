// ============================================================================
// Fyno Haptic Feedback Utilities
// ============================================================================
// Consistent haptic feedback across the app via expo-haptics.
// All haptic calls should go through these helpers for consistency.
//
// Usage:
//   import { haptics } from '../animations/haptics';
//   haptics.lightTap();
//   haptics.success();
// ============================================================================

import * as Haptics from 'expo-haptics';

// ─── Impact Feedback ─────────────────────────────────────────────────────────

/** Light tap — toggles, switches, tab selection */
export const lightTap = () => {
  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
};

/** Medium tap — button press, card selection */
export const mediumTap = () => {
  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
};

/** Heavy tap — destructive action confirmation, drag end */
export const heavyTap = () => {
  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
};

// ─── Notification Feedback ───────────────────────────────────────────────────

/** Success — task complete, save confirmed, transaction added */
export const success = () => {
  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
};

/** Warning — approaching limit, validation issue */
export const warning = () => {
  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
};

/** Error — failed action, invalid input, network error */
export const error = () => {
  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
};

// ─── Selection Feedback ──────────────────────────────────────────────────────

/** Selection — scrolling through picker, segment change */
export const selection = () => {
  Haptics.selectionAsync();
};

// ─── Compound Patterns ───────────────────────────────────────────────────────

/** Button press — light impact on press down */
export const buttonPress = () => {
  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
};

/** Button release — no haptic (handled by spring animation) */
export const buttonRelease = () => {
  // Intentionally silent — visual spring feedback is sufficient
};

/** Swipe threshold reached — medium impact */
export const swipeThreshold = () => {
  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
};

/** Snap to position — light impact */
export const snap = () => {
  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
};

/** Delete — heavy impact followed by success */
export const deleteAction = async () => {
  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
};

/** Pull to refresh trigger */
export const pullToRefresh = () => {
  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
};

// ─── Convenience object ──────────────────────────────────────────────────────

export const haptics = Object.freeze({
  lightTap,
  mediumTap,
  heavyTap,
  success,
  warning,
  error,
  selection,
  buttonPress,
  buttonRelease,
  swipeThreshold,
  snap,
  deleteAction,
  pullToRefresh,
});

export default haptics;
