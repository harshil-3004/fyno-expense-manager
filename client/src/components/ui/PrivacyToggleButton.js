import React, { useRef } from 'react';
import { Pressable, Animated, StyleSheet, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../theme';
import { usePrivacyMode } from '../../hooks/usePrivacyMode';

let Haptics = null;
try {
  Haptics = require('expo-haptics');
} catch (e) {
  // Safe fallback if module fails to resolve
}

/**
 * PrivacyToggleButton
 *
 * A premium toggle button to turn Privacy Mode on/off.
 * Features:
 * - Soft haptic feedback on toggle (mobile native)
 * - Press pulse animation (scale scale down-up)
 * - Icon morph animation (scale pop)
 * - Glassmorphic circular container matching Fyno's design language
 * - 44x44 minimum touch target
 */
const PrivacyToggleButton = ({ darkBg = false }) => {
  const { colors } = useTheme();
  const { hideAmounts, togglePrivacyMode } = usePrivacyMode();

  // Animation values
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const iconScaleAnim = useRef(new Animated.Value(1)).current;

  // Trigger light haptic impact
  const triggerHaptic = () => {
    if (Haptics && Haptics.impactAsync) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
  };

  const handlePress = () => {
    triggerHaptic();

    // Pulse button animation
    Animated.sequence([
      Animated.timing(scaleAnim, {
        toValue: 0.9,
        duration: 80,
        useNativeDriver: true,
      }),
      Animated.timing(scaleAnim, {
        toValue: 1,
        duration: 120,
        useNativeDriver: true,
      }),
    ]).start();

    // Morph icon animation
    Animated.sequence([
      Animated.timing(iconScaleAnim, {
        toValue: 0.5,
        duration: 80,
        useNativeDriver: true,
      }),
      Animated.timing(iconScaleAnim, {
        toValue: 1,
        duration: 150,
        useNativeDriver: true,
      }),
    ]).start();

    togglePrivacyMode();
  };

  // Glassmorphic background depending on light/dark mode and context
  const glassBg = darkBg
    ? 'rgba(255, 255, 255, 0.15)'
    : colors.isDark
    ? 'rgba(255, 255, 255, 0.08)'
    : 'rgba(0, 0, 0, 0.04)';

  const iconColor = darkBg
    ? '#FFFFFF'
    : colors.isDark
    ? colors.textPrimary
    : colors.textSecondary;

  return (
    <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
      <Pressable
        onPress={handlePress}
        style={[
          styles.button,
          {
            backgroundColor: glassBg,
            borderColor: darkBg ? 'rgba(255, 255, 255, 0.1)' : colors.border,
          },
        ]}
        hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
        accessible={true}
        accessibilityRole="button"
        accessibilityLabel={hideAmounts ? 'Show balances' : 'Hide balances'}
        accessibilityHint="Toggles privacy mode to mask or unmask all financial values on the screen"
      >
        <Animated.View style={{ transform: [{ scale: iconScaleAnim }] }}>
          <Ionicons
            name={hideAmounts ? 'eye-off-outline' : 'eye-outline'}
            size={20}
            color={iconColor}
          />
        </Animated.View>
      </Pressable>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  button: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.04,
        shadowRadius: 3,
      },
      android: {
        elevation: 2,
      },
    }),
  },
});

export default React.memo(PrivacyToggleButton);
