// ============================================================================
// Fyno Gesture Factory Helpers
// ============================================================================
// Pre-configured gesture factories using react-native-gesture-handler's
// modern Gesture API. Returns configured Gesture objects that can be
// composed with GestureDetector.
//
// Usage:
//   import { createTapGesture, createPanGesture } from '../animations/gestures';
//   import { GestureDetector } from 'react-native-gesture-handler';
//
//   const tap = createTapGesture({ onTap: () => console.log('tapped') });
//   <GestureDetector gesture={tap}><Animated.View ... /></GestureDetector>
// ============================================================================

import { Gesture } from 'react-native-gesture-handler';
import { THRESHOLD } from './constants';

// ─── Tap Gesture ─────────────────────────────────────────────────────────────

/**
 * Create a tap gesture with optional haptic feedback integration.
 *
 * @param {object} options
 * @param {function} options.onTap - Called on successful tap
 * @param {function} [options.onBegin] - Called when finger touches down
 * @param {function} [options.onEnd] - Called when finger lifts (success or fail)
 * @param {number} [options.maxDuration] - Max press duration in ms
 * @returns {Gesture}
 */
export const createTapGesture = ({ onTap, onBegin, onEnd, maxDuration } = {}) => {
  const gesture = Gesture.Tap();

  if (maxDuration) gesture.maxDuration(maxDuration);

  if (onBegin) gesture.onBegin(onBegin);
  if (onTap) gesture.onEnd((event, success) => {
    if (success) onTap(event);
  });
  if (onEnd) gesture.onFinalize(onEnd);

  return gesture;
};

// ─── Double Tap Gesture ──────────────────────────────────────────────────────

/**
 * Create a double-tap gesture.
 *
 * @param {object} options
 * @param {function} options.onDoubleTap - Called on successful double tap
 * @param {number} [options.maxDelay] - Max delay between taps
 * @returns {Gesture}
 */
export const createDoubleTapGesture = ({ onDoubleTap, maxDelay } = {}) => {
  const gesture = Gesture.Tap()
    .numberOfTaps(2)
    .maxDelay(maxDelay ?? THRESHOLD.doubleTapMaxDelay);

  if (onDoubleTap) gesture.onEnd((event, success) => {
    if (success) onDoubleTap(event);
  });

  return gesture;
};

// ─── Long Press Gesture ──────────────────────────────────────────────────────

/**
 * Create a long press gesture.
 *
 * @param {object} options
 * @param {function} options.onLongPress - Called when long press activates
 * @param {function} [options.onBegin] - Called when finger first touches
 * @param {function} [options.onEnd] - Called when finger lifts
 * @param {number} [options.minDuration] - Min hold duration in ms
 * @returns {Gesture}
 */
export const createLongPressGesture = ({
  onLongPress,
  onBegin,
  onEnd,
  minDuration,
} = {}) => {
  const gesture = Gesture.LongPress()
    .minDuration(minDuration ?? THRESHOLD.longPressDuration);

  if (onBegin) gesture.onBegin(onBegin);
  if (onLongPress) gesture.onStart(onLongPress);
  if (onEnd) gesture.onEnd(onEnd);

  return gesture;
};

// ─── Pan Gesture ─────────────────────────────────────────────────────────────

/**
 * Create a pan (drag) gesture.
 *
 * @param {object} options
 * @param {function} [options.onStart] - Called when pan starts
 * @param {function} options.onUpdate - Called on each movement (receives event with translationX/Y)
 * @param {function} [options.onEnd] - Called when pan ends (receives event with velocityX/Y)
 * @param {number} [options.activeOffsetX] - Min horizontal offset to activate
 * @param {number} [options.activeOffsetY] - Min vertical offset to activate
 * @param {number} [options.failOffsetX] - Horizontal offset that fails the gesture
 * @param {number} [options.failOffsetY] - Vertical offset that fails the gesture
 * @returns {Gesture}
 */
export const createPanGesture = ({
  onStart,
  onUpdate,
  onEnd,
  activeOffsetX,
  activeOffsetY,
  failOffsetX,
  failOffsetY,
} = {}) => {
  const gesture = Gesture.Pan();

  if (activeOffsetX !== undefined) gesture.activeOffsetX(activeOffsetX);
  if (activeOffsetY !== undefined) gesture.activeOffsetY(activeOffsetY);
  if (failOffsetX !== undefined) gesture.failOffsetX(failOffsetX);
  if (failOffsetY !== undefined) gesture.failOffsetY(failOffsetY);

  if (onStart) gesture.onStart(onStart);
  if (onUpdate) gesture.onUpdate(onUpdate);
  if (onEnd) gesture.onEnd(onEnd);

  return gesture;
};

// ─── Swipe Gesture ───────────────────────────────────────────────────────────

/**
 * Create a horizontal swipe gesture for dismissing cards/items.
 *
 * @param {object} options
 * @param {function} options.onSwipe - Called with direction ('left'|'right') when threshold is met
 * @param {function} [options.onUpdate] - Called on each pan update
 * @param {function} [options.onEnd] - Called when gesture ends
 * @param {number} [options.threshold] - Minimum distance to trigger swipe
 * @returns {Gesture}
 */
export const createSwipeGesture = ({
  onSwipe,
  onUpdate,
  onEnd,
  threshold,
} = {}) => {
  const swipeThreshold = threshold ?? THRESHOLD.swipeDismiss;

  return Gesture.Pan()
    .activeOffsetX([-THRESHOLD.panActivation, THRESHOLD.panActivation])
    .failOffsetY([-20, 20])
    .onUpdate((event) => {
      if (onUpdate) onUpdate(event);
    })
    .onEnd((event) => {
      if (onSwipe) {
        const shouldDismiss =
          Math.abs(event.translationX) > swipeThreshold ||
          Math.abs(event.velocityX) > THRESHOLD.swipeVelocity;

        if (shouldDismiss) {
          const direction = event.translationX > 0 ? 'right' : 'left';
          onSwipe(direction, event);
        }
      }
      if (onEnd) onEnd(event);
    });
};

// ─── Pinch Gesture ───────────────────────────────────────────────────────────

/**
 * Create a pinch-to-zoom gesture.
 *
 * @param {object} options
 * @param {function} options.onUpdate - Called with scale value
 * @param {function} [options.onStart] - Called when pinch starts
 * @param {function} [options.onEnd] - Called when pinch ends
 * @returns {Gesture}
 */
export const createPinchGesture = ({ onUpdate, onStart, onEnd } = {}) => {
  const gesture = Gesture.Pinch();

  if (onStart) gesture.onStart(onStart);
  if (onUpdate) gesture.onUpdate(onUpdate);
  if (onEnd) gesture.onEnd(onEnd);

  return gesture;
};

// ─── Fling Gesture ───────────────────────────────────────────────────────────

/**
 * Create a fling gesture (quick swipe in a direction).
 *
 * @param {object} options
 * @param {function} options.onFling - Called when fling is detected
 * @param {number} [options.direction] - Direction constant from gesture handler
 * @param {number} [options.numberOfPointers] - Required number of fingers
 * @returns {Gesture}
 */
export const createFlingGesture = ({ onFling, direction, numberOfPointers } = {}) => {
  const gesture = Gesture.Fling();

  if (direction !== undefined) gesture.direction(direction);
  if (numberOfPointers) gesture.numberOfPointers(numberOfPointers);
  if (onFling) gesture.onEnd(onFling);

  return gesture;
};

// ─── Composed Gestures ───────────────────────────────────────────────────────

/**
 * Compose a tap + long press gesture (exclusive — only one fires).
 *
 * @param {object} options
 * @param {function} options.onTap
 * @param {function} options.onLongPress
 * @returns {Gesture}
 */
export const createTapOrLongPress = ({ onTap, onLongPress } = {}) => {
  const tap = createTapGesture({ onTap });
  const longPress = createLongPressGesture({ onLongPress });

  return Gesture.Exclusive(longPress, tap);
};

/**
 * Compose a single tap + double tap gesture (exclusive).
 *
 * @param {object} options
 * @param {function} options.onTap
 * @param {function} options.onDoubleTap
 * @returns {Gesture}
 */
export const createTapOrDoubleTap = ({ onTap, onDoubleTap } = {}) => {
  const singleTap = createTapGesture({ onTap });
  const doubleTap = createDoubleTapGesture({ onDoubleTap });

  return Gesture.Exclusive(doubleTap, singleTap);
};
