# Fyno Motion Design Guidelines

> Every animation should feel **intentional**, **responsive**, and **invisible** — users should feel the quality, not notice the animation.

---

## Core Principles

### 1. Physics First
**Always prefer spring animations over timing.**
Springs feel natural because they simulate real-world physics. Timing-based animations should only be used for opacity fades, color transitions, and cases where a linear/eased curve genuinely feels better.

```js
// ✅ Correct — spring physics
value.value = withSpring(1, Motion.Card.spring);

// ❌ Avoid — timing for movement
value.value = withTiming(1, { duration: 300 });
```

### 2. Semantic, Not Technical
Use **Motion Tokens** to describe _what_ is animating, not _how_.

```js
// ✅ Semantic — what is this element?
<Animated.View entering={Motion.Card.entering} layout={Motion.Card.layout}>

// ❌ Technical — how should it move?
<Animated.View entering={FadeInDown.springify().damping(20).stiffness(180)}>
```

### 3. Reduced Motion Respect
**Every animation must degrade gracefully** when the user enables "Reduce Motion" in OS settings. Use the `useReducedMotion()` hook and pass the flag to animation helpers.

```js
const reduceMotion = useReducedMotion();
opacity.value = fadeIn(reduceMotion);
```

### 4. UI Thread Only
**Never animate on the JS thread.** All animations must use Reanimated worklets, shared values, and animated styles. The `runOnJS()` bridge should only be used for state updates and API calls triggered _after_ an animation completes.

### 5. No Magic Numbers
All durations, spring configs, thresholds, and spacing come from centralized constants. Never use inline values.

```js
// ✅ From constants
import { DURATION, SPRING_CONFIG } from '../animations/constants';

// ❌ Magic numbers
withTiming(1, { duration: 250 });
withSpring(1, { damping: 20, stiffness: 180 });
```

---

## Motion Token Reference

| Token | Use Case | Spring | Press Scale |
|-------|----------|--------|-------------|
| `Motion.Button` | All tappable buttons | `button` (tight, immediate) | 0.96 |
| `Motion.Card` | Expense cards, summary cards | `card` (balanced) | 0.98 |
| `Motion.Modal` | Bottom sheets, dialogs | `modal` (gentle, iOS-style) | — |
| `Motion.Screen` | Screen/page transitions | `medium` | — |
| `Motion.ListItem` | Transaction rows, list entries | `medium` | 0.985 |
| `Motion.FAB` | Floating action buttons | `bouncy` (playful) | 0.92 |
| `Motion.Tab` | Tab bar items | `fast` (snappy) | 0.99 |
| `Motion.Toast` | Notification banners | `bouncy` | — |
| `Motion.Chip` | Category chips, filter badges | `fast` | 0.94 |
| `Motion.IconButton` | Icon-only buttons | `fast` | 0.90 |
| `Motion.Expandable` | Accordions, expandable cards | `soft` (elegant) | — |
| `Motion.Search` | Search bar expand/collapse | `medium` | — |
| `Motion.Overlay` | Backdrop dimming | timing (250ms) | — |
| `Motion.Skeleton` | Loading placeholders | timing (800ms shimmer) | — |
| `Motion.AI` | Fynn AI orb, AI responses | `elastic` (organic) | — |
| `Motion.Settings` | Settings toggles, options | `medium` | — |

---

## Interaction Patterns

### Button Press
```
Touch down → scale to 0.96 (spring.button) + haptics.lightTap()
Touch up   → scale to 1.0 (spring.button)
```

### Card Tap
```
Touch down → scale to 0.98 (spring.card) + opacity to 0.75
Touch up   → scale to 1.0 (spring.card) + opacity to 1.0
```

### Modal Present
```
Overlay    → opacity 0→0.5 (timing, 250ms, ios easing)
Sheet      → translateY from bottom (spring.modal)
Dismiss    → reverse with spring.modal
```

### List Item Entrance
```
Each item  → opacity 0→1 (timing, 250ms) + translateY 20→0 (spring.medium)
Stagger    → 50ms delay between items
```

### Swipe to Delete
```
Pan X      → translate follows finger (UI thread)
Threshold  → 100px or 500px/s velocity → haptics.swipeThreshold()
Release    → spring to dismiss position or snap back
```

### Tab Switch
```
Indicator  → translateX spring.fast to new position
Old tab    → opacity 1→0.6 (timing, 150ms)
New tab    → opacity 0.6→1 (timing, 150ms)
```

---

## Spring Presets Reference

| Preset | Damping | Stiffness | Mass | Feel |
|--------|---------|-----------|------|------|
| `fast` | 20 | 300 | 0.6 | Snappy, crisp |
| `medium` | 18 | 200 | 0.8 | Balanced |
| `soft` | 22 | 150 | 1.0 | Gentle, elegant |
| `bouncy` | 12 | 150 | 0.8 | Playful overshoot |
| `modal` | 24 | 180 | 1.0 | iOS sheet-style |
| `card` | 20 | 180 | 0.8 | Card interaction |
| `button` | 22 | 350 | 0.5 | Tight, immediate |
| `elastic` | 8 | 120 | 0.9 | Strong overshoot |
| `gentle` | 26 | 120 | 1.2 | Slow settle |

---

## Timing Presets Reference

| Name | Duration | Use Case |
|------|----------|----------|
| `instant` | 60ms | Micro-feedback |
| `fast` | 150ms | Toggles, chips |
| `normal` | 250ms | Standard transitions |
| `medium` | 350ms | Modal, card expand |
| `slow` | 500ms | Page transitions |
| `glacial` | 800ms | Onboarding reveals |

---

## Haptics Guide

| Action | Haptic | When |
|--------|--------|------|
| Button tap | `haptics.lightTap()` | Touch down |
| Card selection | `haptics.mediumTap()` | Selection confirmed |
| Destructive action | `haptics.heavyTap()` | Delete, critical action |
| Success | `haptics.success()` | Transaction saved, goal met |
| Warning | `haptics.warning()` | Budget near limit |
| Error | `haptics.error()` | Validation fail, network error |
| Picker scroll | `haptics.selection()` | Each detent change |
| Swipe threshold | `haptics.swipeThreshold()` | Dismiss distance reached |
| Snap | `haptics.snap()` | Element snaps to position |

---

## Performance Rules

1. **Memoize everything** — `React.memo()`, `useCallback()`, `useMemo()` for all animated components
2. **Avoid JS thread** — No `Animated.timing()`, no `setState()` inside scroll handlers
3. **FlatList optimization** — Always use `optimizedFlatListProps()`, memoized `renderItem`, stable `keyExtractor`
4. **No anonymous functions** in `renderItem`, `onPress`, or any prop passed to memoized components
5. **No layout thrashing** — Batch state updates, use `useRAFCallback()` for rapid-fire events
6. **Shared values** — Use `useSharedValue` instead of `useState` for any value that drives animation
7. **Derived values** — Use `useDerivedValue` instead of computing in `useAnimatedStyle`

---

## File Structure

```
src/animations/
├── index.js              ← Barrel export (single import point)
├── constants.js          ← All magic numbers live here
├── spring.js             ← Spring animation helpers
├── timing.js             ← Timing animation helpers
├── presets.js            ← Composable animation presets (fadeIn, slideUp, etc.)
├── shared.js             ← Shared value helpers, worklet utilities
├── accessibility.js      ← Reduced motion support
├── motionTokens.js       ← Semantic tokens (Motion.Card, Motion.Modal, etc.)
├── layoutTransitions.js  ← Reanimated layout transitions (Entering, Exiting)
├── haptics.js            ← Haptic feedback utilities
├── blur.js               ← Blur/glass effect components
├── gestures.js           ← Gesture factory helpers
├── scroll.js             ← Animated scroll system
├── performance.js        ← Performance optimization utilities
└── MOTION_GUIDELINES.md  ← This file
```

---

## Checklist for New Animations

Before shipping any new animation, verify:

- [ ] Uses a Motion Token or centralized constant (no magic numbers)
- [ ] Runs on UI thread (worklet, shared value, animated style)
- [ ] Respects Reduced Motion (`useReducedMotion()`)
- [ ] Paired with appropriate haptic feedback
- [ ] Spring-based (unless opacity/color transition)
- [ ] Component is memoized (`React.memo`)
- [ ] Tested on low-end Android device
- [ ] No jank visible in Perf Monitor (60 FPS minimum)
