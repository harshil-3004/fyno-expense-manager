import React from 'react';
import { Pressable, View, Text, StyleSheet } from 'react-native';
import Animated, { useSharedValue, useAnimatedStyle, withSpring } from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../theme';

export const triggerHaptic = (type = 'light') => {
  // Haptics disabled for minimal phase
};

const ProfileCard = ({
  icon,
  iconBg,
  iconColor = '#FFFFFF',
  title,
  subtitle,
  value,
  badge,
  onPress,
  rightComponent,
  isDanger,
  disabled,
  style,
}) => {
  const { colors, spacing, typography, fontSize, borderRadius } = useTheme();
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePressIn = () => {
    scale.value = withSpring(0.97, { damping: 15, stiffness: 300 });
  };

  const handlePressOut = () => {
    scale.value = withSpring(1, { damping: 15, stiffness: 300 });
  };

  const handlePress = () => {
    if (disabled || !onPress) return;
    onPress();
  };

  return (
    <Animated.View style={[animatedStyle, style]}>
      <Pressable
        onPress={handlePress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        disabled={disabled || !onPress}
        style={({ pressed }) => [
          styles.container,
          {
            backgroundColor: colors.surface,
            borderColor: colors.border,
            borderRadius: borderRadius.xl || 16,
            opacity: disabled ? 0.5 : pressed ? 0.9 : 1,
          },
        ]}
      >
        {/* Icon Wrapper */}
        {icon && (
          <View
            style={[
              styles.iconWrapper,
              {
                backgroundColor: iconBg || `${colors.accent}15`,
              },
            ]}
          >
            <Ionicons name={icon} size={20} color={iconColor || colors.accent} />
          </View>
        )}

        {/* Content */}
        <View style={styles.textContainer}>
          <View style={styles.titleRow}>
            <Text
              style={[
                styles.title,
                {
                  fontFamily: typography.bodyMedium.fontFamily,
                  fontSize: fontSize.md,
                  color: isDanger ? colors.danger : colors.textPrimary,
                },
              ]}
            >
              {title}
            </Text>
            {badge && (
              <View
                style={[
                  styles.badge,
                  {
                    backgroundColor: `${colors.accent}20`,
                    borderColor: `${colors.accent}40`,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.badgeText,
                    {
                      fontFamily: typography.captionMedium.fontFamily,
                      fontSize: fontSize.xs - 2,
                      color: colors.accent,
                    },
                  ]}
                >
                  {badge}
                </Text>
              </View>
            )}
          </View>
          {subtitle ? (
            <Text
              style={[
                styles.subtitle,
                {
                  fontFamily: typography.caption.fontFamily,
                  fontSize: fontSize.xs,
                  color: colors.textMuted,
                },
              ]}
            >
              {subtitle}
            </Text>
          ) : null}
        </View>

        {/* Right side value / Component / Chevron */}
        {value ? (
          <Text
            style={[
              styles.valueText,
              {
                fontFamily: typography.body.fontFamily,
                fontSize: fontSize.sm,
                color: colors.textSecondary,
                marginRight: spacing.xs,
              },
            ]}
          >
            {value}
          </Text>
        ) : null}

        {rightComponent ? (
          rightComponent
        ) : onPress ? (
          <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
        ) : null}
      </Pressable>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderWidth: 1,
    marginVertical: 4,
  },
  iconWrapper: {
    width: 38,
    height: 38,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  textContainer: {
    flex: 1,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  title: {
    fontWeight: '600',
  },
  subtitle: {
    marginTop: 2,
  },
  valueText: {
    marginRight: 6,
  },
  badge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
    marginLeft: 8,
  },
  badgeText: {
    textTransform: 'uppercase',
    fontWeight: '700',
    letterSpacing: 0.5,
  },
});

export default ProfileCard;
