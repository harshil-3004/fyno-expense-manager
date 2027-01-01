// ============================================================================
// Fyno Performance Optimization Helpers
// ============================================================================
// Utilities to prevent unnecessary re-renders, optimize FlatList,
// and enforce performance best practices.
//
// Usage:
//   import { optimizedFlatListProps, withMemo } from '../animations/performance';
//
//   <FlatList {...optimizedFlatListProps()} renderItem={memoizedRenderItem} />
// ============================================================================

import React, { memo, useCallback, useMemo, useRef } from 'react';

// ─── FlatList Optimization Props ─────────────────────────────────────────────
/**
 * Returns optimized FlatList props. Spread these onto any FlatList.
 *
 * @param {object} [options]
 * @param {number} [options.itemHeight] - Fixed item height (enables getItemLayout)
 * @param {number} [options.windowSize=5] - Number of viewport-heights to render
 * @param {number} [options.maxToRenderPerBatch=10] - Items per render batch
 * @param {number} [options.initialNumToRender=10] - Initial render count
 * @param {boolean} [options.removeClippedSubviews=true] - Unmount off-screen items
 * @returns {object} Props to spread on FlatList
 */
export const optimizedFlatListProps = ({
  itemHeight,
  windowSize = 5,
  maxToRenderPerBatch = 10,
  initialNumToRender = 10,
  removeClippedSubviews = true,
} = {}) => {
  const props = {
    windowSize,
    maxToRenderPerBatch,
    initialNumToRender,
    removeClippedSubviews,
    updateCellsBatchingPeriod: 50,
  };

  // If item height is known, add getItemLayout for O(1) scroll-to-index
  if (itemHeight) {
    props.getItemLayout = (_data, index) => ({
      length: itemHeight,
      offset: itemHeight * index,
      index,
    });
  }

  return props;
};

// ─── Memoized keyExtractor ──────────────────────────────────────────────────

/**
 * Create a memoized keyExtractor function.
 * Avoids re-creating the function on every render.
 *
 * @param {string} [idField='_id'] - The field name to use as key
 * @returns {function}
 */
export const createKeyExtractor = (idField = '_id') => {
  return (item, index) => item[idField]?.toString() ?? index.toString();
};

// ─── Hook: useMemoizedCallback ──────────────────────────────────────────────
/**
 * Creates a stable callback ref that always calls the latest version
 * without causing re-renders. Useful for FlatList renderItem and
 * event handlers where dependencies change frequently.
 *
 * @param {function} callback
 * @returns {function} Stable reference that delegates to latest callback
 */
export const useStableCallback = (callback) => {
  const ref = useRef(callback);
  ref.current = callback;

  return useCallback((...args) => {
    return ref.current?.(...args);
  }, []);
};

// ─── Component Memoization Helper ────────────────────────────────────────────

/**
 * Higher-order function for creating deeply memoized components.
 * Compares all props shallowly, plus optional custom comparator.
 *
 * @param {React.Component} Component
 * @param {function} [arePropsEqual] - Custom equality check
 * @returns {React.MemoExoticComponent}
 */
export const withMemo = (Component, arePropsEqual) => {
  const Memoized = memo(Component, arePropsEqual);
  Memoized.displayName = `Memo(${Component.displayName || Component.name || 'Component'})`;
  return Memoized;
};

/**
 * Shallow comparison that also handles arrays (by reference).
 * Use with React.memo for components that receive array/object props.
 */
export const shallowEqual = (prevProps, nextProps) => {
  const prevKeys = Object.keys(prevProps);
  const nextKeys = Object.keys(nextProps);

  if (prevKeys.length !== nextKeys.length) return false;

  for (const key of prevKeys) {
    if (prevProps[key] !== nextProps[key]) return false;
  }

  return true;
};

// ─── Render Guard ────────────────────────────────────────────────────────────

/**
 * Hook that logs render count in development. Helps identify
 * components that re-render too frequently.
 *
 * @param {string} componentName - Name for logging
 */
export const useRenderCount = (componentName) => {
  const renderCount = useRef(0);
  renderCount.current += 1;

  if (__DEV__) {
    if (renderCount.current > 10) {
      console.warn(
        `[Performance] ${componentName} has rendered ${renderCount.current} times. Consider memoization.`
      );
    }
  }
};

// ─── Debounced Shared Value ──────────────────────────────────────────────────

/**
 * Creates a debounced version of a callback.
 * Useful for scroll-linked state updates that shouldn't fire on every frame.
 *
 * @param {function} callback
 * @param {number} delay - Debounce delay in ms
 * @returns {function}
 */
export const useDebouncedCallback = (callback, delay = 100) => {
  const timeoutRef = useRef(null);

  return useCallback((...args) => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
    timeoutRef.current = setTimeout(() => {
      callback(...args);
    }, delay);
  }, [callback, delay]);
};

// ─── Animation Frame Batcher ─────────────────────────────────────────────────

/**
 * Batch multiple state updates into a single animation frame.
 * Prevents layout thrashing from rapid successive updates.
 *
 * @param {function} callback
 * @returns {function}
 */
export const useRAFCallback = (callback) => {
  const rafRef = useRef(null);

  return useCallback((...args) => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
    }
    rafRef.current = requestAnimationFrame(() => {
      callback(...args);
    });
  }, [callback]);
};
