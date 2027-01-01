import React, { useRef, useEffect } from 'react';
import { View, Text, Animated, StyleSheet, Pressable } from 'react-native';
import { useTheme } from '../../theme';

/**
 * TimelineEmptyState Component
 * A premium empty state display supporting dynamic illustrations/emojis,
 * customizable messages, and CTA buttons.
 */
const TimelineEmptyState = ({
  icon = '🔍',
  title = 'No transactions found',
  message = 'Try clearing your filters or logging a new record.',
  ctaText = null,
  onCtaPress = null,
}) => {
  const { colors, spacing, typography, fontSize, borderRadius } = useTheme();
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 350,
      useNativeDriver: true,
    }).start();
  }, [fadeAnim]);

  return (
    <Animated.View style={[styles.container, { padding: spacing['3xl'], opacity: fadeAnim }]}>
      <Text style={styles.emoji}>{icon}</Text>
      <Text
        style={{
          fontFamily: typography.h3.fontFamily,
          fontSize: fontSize.lg,
          color: colors.textPrimary,
          textAlign: 'center',
          marginTop: spacing.base,
        }}
      >
        {title}
      </Text>
      <Text
        style={{
          fontFamily: typography.body.fontFamily,
          fontSize: fontSize.sm,
          color: colors.textSecondary,
          textAlign: 'center',
          marginTop: spacing.xs,
          lineHeight: 20,
          maxWidth: 260,
        }}
      >
        {message}
      </Text>

      {ctaText && onCtaPress && (
        <Pressable
          onPress={onCtaPress}
          style={({ pressed }) => [
            styles.ctaBtn,
            {
              backgroundColor: colors.accent,
              borderRadius: borderRadius.lg,
              marginTop: spacing.lg,
              opacity: pressed ? 0.8 : 1,
            }
          ]}
        >
          <Text style={{ fontFamily: typography.bodySemiBold.fontFamily, fontSize: fontSize.sm, color: colors.primary }}>
            {ctaText}
          </Text>
        </Pressable>
      )}
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
    marginTop: 40,
  },
  emoji: {
    fontSize: 52,
  },
  ctaBtn: {
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
});

export default React.memo(TimelineEmptyState);
