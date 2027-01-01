// ============================================================================
// Fyno Animated Scroll System
// ============================================================================
// Hooks for scroll-linked animations: collapsing headers, parallax,
// scroll progress, snap-to-position, and velocity detection.
// All built on Reanimated shared values — runs entirely on UI thread.
//
// Usage:
//   import { useAnimatedHeader, useScrollProgress } from '../animations/scroll';
//
//   const { scrollHandler, headerStyle, titleStyle } = useAnimatedHeader();
//   <Animated.ScrollView onScroll={scrollHandler}>...
// ============================================================================

import { useCallback } from 'react';
import {
  useSharedValue,
  useAnimatedStyle,
  useAnimatedScrollHandler,
  interpolate,
  Extrapolation,
  withSpring,
  useDerivedValue,
} from 'react-native-reanimated';
import { LAYOUT, SPRING_CONFIG, THRESHOLD } from './constants';

// ─── Hook: useAnimatedHeader ─────────────────────────────────────────────────
/**
 * Collapsing/animated header driven by scroll position.
 * Header shrinks from `expandedHeight` to `collapsedHeight` as user scrolls.
 *
 * @param {object} [options]
 * @param {number} [options.expandedHeight=LAYOUT.headerHeight]
 * @param {number} [options.collapsedHeight=LAYOUT.collapsedHeaderHeight]
 * @param {number} [options.scrollThreshold] - Scroll distance for full collapse
 * @returns {{ scrollHandler, scrollY, headerHeight, headerStyle, titleOpacity, titleStyle }}
 */
export const useAnimatedHeader = ({
  expandedHeight = LAYOUT.headerHeight,
  collapsedHeight = LAYOUT.collapsedHeaderHeight,
  scrollThreshold,
} = {}) => {
  const scrollY = useSharedValue(0);
  const threshold = scrollThreshold ?? (expandedHeight - collapsedHeight);

  const scrollHandler = useAnimatedScrollHandler({
    onScroll: (event) => {
      scrollY.value = event.contentOffset.y;
    },
  });

  const headerHeight = useDerivedValue(() => {
    return interpolate(
      scrollY.value,
      [0, threshold],
      [expandedHeight, collapsedHeight],
      Extrapolation.CLAMP,
    );
  });

  const headerStyle = useAnimatedStyle(() => ({
    height: headerHeight.value,
  }));

  const titleOpacity = useDerivedValue(() => {
    return interpolate(
      scrollY.value,
      [0, threshold * 0.6, threshold],
      [1, 0.5, 0],
      Extrapolation.CLAMP,
    );
  });

  const titleStyle = useAnimatedStyle(() => ({
    opacity: titleOpacity.value,
    transform: [{
      translateY: interpolate(
        scrollY.value,
        [0, threshold],
        [0, -10],
        Extrapolation.CLAMP,
      ),
    }],
  }));

  return {
    scrollHandler,
    scrollY,
    headerHeight,
    headerStyle,
    titleOpacity,
    titleStyle,
  };
};

// ─── Hook: useCollapsingHeader ───────────────────────────────────────────────
/**
 * Advanced collapsing header with sticky behavior.
 * Header hides on scroll down, shows on scroll up (like iOS).
 *
 * @param {object} [options]
 * @param {number} [options.headerHeight=LAYOUT.headerHeight]
 * @returns {{ scrollHandler, scrollY, headerTranslateY, headerStyle }}
 */
export const useCollapsingHeader = ({ headerHeight = LAYOUT.headerHeight } = {}) => {
  const scrollY = useSharedValue(0);
  const previousScrollY = useSharedValue(0);
  const headerTranslateY = useSharedValue(0);

  const scrollHandler = useAnimatedScrollHandler({
    onScroll: (event) => {
      const currentY = event.contentOffset.y;
      const diff = currentY - previousScrollY.value;

      // Scrolling down → hide header
      if (diff > 0 && currentY > headerHeight) {
        headerTranslateY.value = Math.max(
          headerTranslateY.value - diff,
          -headerHeight,
        );
      }
      // Scrolling up → show header
      else if (diff < 0) {
        headerTranslateY.value = Math.min(
          headerTranslateY.value - diff,
          0,
        );
      }

      previousScrollY.value = currentY;
    },
  });

  const headerStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: headerTranslateY.value }],
  }));

  return { scrollHandler, scrollY, headerTranslateY, headerStyle };
};

// ─── Hook: useStickyHeader ───────────────────────────────────────────────────
/**
 * Sticky header that stays at the top after scrolling past a threshold.
 *
 * @param {number} [stickyPoint=0] - Y offset where header becomes sticky
 * @returns {{ scrollHandler, scrollY, isSticky, stickyStyle }}
 */
export const useStickyHeader = (stickyPoint = 0) => {
  const scrollY = useSharedValue(0);

  const scrollHandler = useAnimatedScrollHandler({
    onScroll: (event) => {
      scrollY.value = event.contentOffset.y;
    },
  });

  const isSticky = useDerivedValue(() => scrollY.value >= stickyPoint);

  const stickyStyle = useAnimatedStyle(() => ({
    position: scrollY.value >= stickyPoint ? 'absolute' : 'relative',
    top: scrollY.value >= stickyPoint ? 0 : undefined,
    zIndex: scrollY.value >= stickyPoint ? 100 : 0,
    shadowOpacity: interpolate(
      scrollY.value,
      [stickyPoint, stickyPoint + 20],
      [0, 0.1],
      Extrapolation.CLAMP,
    ),
  }));

  return { scrollHandler, scrollY, isSticky, stickyStyle };
};

// ─── Hook: useParallax ───────────────────────────────────────────────────────
/**
 * Parallax effect for scroll-linked elements.
 *
 * @param {number} [ratio=LAYOUT.parallaxRatio] - Parallax speed ratio (0–1)
 * @returns {{ scrollHandler, scrollY, parallaxStyle }}
 */
export const useParallax = (ratio = LAYOUT.parallaxRatio) => {
  const scrollY = useSharedValue(0);

  const scrollHandler = useAnimatedScrollHandler({
    onScroll: (event) => {
      scrollY.value = event.contentOffset.y;
    },
  });

  const parallaxStyle = useAnimatedStyle(() => ({
    transform: [{
      translateY: scrollY.value * ratio,
    }],
  }));

  return { scrollHandler, scrollY, parallaxStyle };
};

// ─── Hook: useScrollProgress ─────────────────────────────────────────────────
/**
 * Track scroll progress as a 0–1 value.
 *
 * @param {number} contentHeight - Total scrollable content height
 * @param {number} viewportHeight - Visible viewport height
 * @returns {{ scrollHandler, scrollY, progress, progressStyle }}
 */
export const useScrollProgress = (contentHeight, viewportHeight) => {
  const scrollY = useSharedValue(0);
  const maxScroll = Math.max(contentHeight - viewportHeight, 1);

  const scrollHandler = useAnimatedScrollHandler({
    onScroll: (event) => {
      scrollY.value = event.contentOffset.y;
    },
  });

  const progress = useDerivedValue(() => {
    return interpolate(
      scrollY.value,
      [0, maxScroll],
      [0, 1],
      Extrapolation.CLAMP,
    );
  });

  const progressStyle = useAnimatedStyle(() => ({
    width: `${progress.value * 100}%`,
  }));

  return { scrollHandler, scrollY, progress, progressStyle };
};

// ─── Hook: usePullStretch ────────────────────────────────────────────────────
/**
 * Overscroll stretch effect (iOS-style rubber banding).
 *
 * @param {object} [options]
 * @param {number} [options.maxStretch=LAYOUT.overscrollMax]
 * @param {function} [options.onRefresh] - Called when pull-to-refresh threshold is met
 * @returns {{ scrollHandler, scrollY, stretchStyle, isRefreshing }}
 */
export const usePullStretch = ({
  maxStretch = LAYOUT.overscrollMax,
  onRefresh,
} = {}) => {
  const scrollY = useSharedValue(0);
  const isRefreshing = useSharedValue(false);

  const scrollHandler = useAnimatedScrollHandler({
    onScroll: (event) => {
      scrollY.value = event.contentOffset.y;
    },
    onEndDrag: (event) => {
      if (event.contentOffset.y < -THRESHOLD.pullToRefresh && onRefresh) {
        isRefreshing.value = true;
      }
    },
  });

  const stretchStyle = useAnimatedStyle(() => {
    if (scrollY.value >= 0) return {};

    const stretch = interpolate(
      scrollY.value,
      [-maxStretch * 2, 0],
      [maxStretch, 0],
      Extrapolation.CLAMP,
    );

    return {
      transform: [
        { scaleY: 1 + stretch / 200 },
        { translateY: stretch / 2 },
      ],
    };
  });

  return { scrollHandler, scrollY, stretchStyle, isRefreshing };
};

// ─── Hook: useScrollVelocity ─────────────────────────────────────────────────
/**
 * Track scroll velocity for momentum-based effects.
 *
 * @returns {{ scrollHandler, scrollY, velocity }}
 */
export const useScrollVelocity = () => {
  const scrollY = useSharedValue(0);
  const velocity = useSharedValue(0);
  const previousY = useSharedValue(0);
  const previousTime = useSharedValue(0);

  const scrollHandler = useAnimatedScrollHandler({
    onScroll: (event) => {
      const currentY = event.contentOffset.y;
      const currentTime = Date.now();
      const dt = currentTime - previousTime.value;

      if (dt > 0) {
        velocity.value = (currentY - previousY.value) / dt * 1000; // px/s
      }

      scrollY.value = currentY;
      previousY.value = currentY;
      previousTime.value = currentTime;
    },
  });

  return { scrollHandler, scrollY, velocity };
};

// ─── Hook: useSnapScroll ─────────────────────────────────────────────────────
/**
 * Snap-to-position scroll helper.
 * Provides snap points that the scroll will lock to.
 *
 * @param {number[]} snapPoints - Array of Y positions to snap to
 * @returns {{ scrollHandler, scrollY, currentSnapIndex }}
 */
export const useSnapScroll = (snapPoints = []) => {
  const scrollY = useSharedValue(0);
  const currentSnapIndex = useSharedValue(0);

  const scrollHandler = useAnimatedScrollHandler({
    onEndDrag: (event) => {
      const y = event.contentOffset.y;
      const v = event.velocity?.y ?? 0;

      // Find nearest snap point
      let nearestIndex = 0;
      let nearestDist = Infinity;

      for (let i = 0; i < snapPoints.length; i++) {
        const dist = Math.abs(y - snapPoints[i]);
        if (dist < nearestDist) {
          nearestDist = dist;
          nearestIndex = i;
        }
      }

      // If velocity is high enough, snap to next/previous
      if (Math.abs(v) > THRESHOLD.snapVelocity) {
        if (v > 0 && nearestIndex < snapPoints.length - 1) {
          nearestIndex++;
        } else if (v < 0 && nearestIndex > 0) {
          nearestIndex--;
        }
      }

      currentSnapIndex.value = nearestIndex;
      scrollY.value = withSpring(snapPoints[nearestIndex], SPRING_CONFIG.medium);
    },
    onScroll: (event) => {
      scrollY.value = event.contentOffset.y;
    },
  });

  return { scrollHandler, scrollY, currentSnapIndex };
};
