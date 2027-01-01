// Official Spacing Scale Array: [4, 8, 12, 16, 20, 24, 32, 40, 48, 64]
const spacingScale = [4, 8, 12, 16, 20, 24, 32, 40, 48, 64];

const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  base: 16,
  lg: 20,
  xl: 24,
  '2xl': 32,
  xxl: 32,
  '3xl': 40,
  '4xl': 48,
  '5xl': 64,
};

const borderRadius = {
  xs: 4,
  sm: 8,       // Small elements / badges
  md: 12,      // Medium inputs / buttons
  lg: 16,      // Large buttons / inner cards
  xl: 20,      // Primary Cards
  '2xl': 24,   // Hero Cards & Dialogs
  xxl: 24,     // Alias
  sheet: 28,   // Top border radius for Bottom Sheets
  dialog: 24,  // Dialog overlays
  button: 14,  // Standard Button radius
  card: 20,    // Standard Card radius
  fab: 28,     // Floating Action Button
  pill: 999,   // Full Pill radius
  full: 999,   // Alias
};

export { spacingScale, spacing, borderRadius };
export default spacing;

