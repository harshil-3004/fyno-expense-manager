// Animation & Micro-Interaction Principles for Fyno
// Subtle, modern, predictable, and calm transitions.

export const animationTiming = {
  fast: 150,
  normal: 250,
  slow: 350,
  themeSwitch: 300,
};

export const springConfig = {
  subtle: {
    damping: 20,
    stiffness: 180,
    mass: 0.8,
  },
  bouncy: {
    damping: 14,
    stiffness: 140,
    mass: 1,
  },
  stiff: {
    damping: 25,
    stiffness: 250,
    mass: 0.5,
  },
};

export const touchScale = {
  button: 0.96,
  card: 0.98,
  chip: 0.94,
  fab: 0.92,
  iconButton: 0.90,
  activeOpacity: 0.75,
};

export const animationPresets = {
  timing: animationTiming,
  spring: springConfig,
  scale: touchScale,
};

export default animationPresets;
