import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Pressable, Animated } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../theme';

/**
 * FynnInsightCard
 * 
 * Compact AI preview widget for the Pulse screen.
 * Shows a single Fynn insight with a tap to open full chat.
 * Preserves navigation to FynnChat when tapped.
 */
const FynnInsightCard = ({ insight, onPress }) => {
  const { colors, spacing, typography, fontSize, borderRadius, getShadow, isDark } = useTheme();

  // Entrance animation
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const translateAnim = useRef(new Animated.Value(12)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 400,
        delay: 200,
        useNativeDriver: true,
      }),
      Animated.timing(translateAnim, {
        toValue: 0,
        duration: 400,
        delay: 200,
        useNativeDriver: true,
      }),
    ]).start();
  }, [fadeAnim, translateAnim]);

  // Default insight text if none provided
  const insightText = insight || "I'm analyzing your spending patterns. Chat with me for personalized insights!";

  return (
    <Animated.View
      style={{
        opacity: fadeAnim,
        transform: [{ translateY: translateAnim }],
        marginHorizontal: spacing.xl,
        marginTop: spacing.base,
      }}
    >
      <Pressable
        onPress={onPress}
        style={({ pressed }) => [
          styles.card,
          {
            backgroundColor: isDark ? colors.aiAccentLight : colors.aiAccentLight,
            borderRadius: borderRadius.card,
            borderLeftWidth: 3,
            borderLeftColor: colors.aiAccent,
            padding: spacing.base,
            opacity: pressed ? 0.85 : 1,
            transform: [{ scale: pressed ? 0.98 : 1 }],
            ...getShadow(1),
          },
        ]}
      >
        {/* Header */}
        <View style={styles.header}>
          <Text
            style={{
              fontFamily: typography.label.fontFamily,
              fontSize: fontSize.xs,
              color: colors.aiAccent,
              letterSpacing: 0.6,
              textTransform: 'uppercase',
            }}
          >
            Fynn Insight
          </Text>
        </View>

        {/* Insight body */}
        <Text
          style={{
            fontFamily: typography.body.fontFamily,
            fontSize: fontSize.sm,
            color: colors.textPrimary,
            lineHeight: 20,
            marginTop: spacing.sm,
          }}
          numberOfLines={2}
        >
          {insightText}
        </Text>

        {/* CTA link */}
        <View style={[styles.ctaRow, { marginTop: spacing.md }]}>
          <Text
            style={{
              fontFamily: typography.captionMedium.fontFamily,
              fontSize: fontSize.xs,
              color: colors.aiAccent,
            }}
          >
            Chat with Fynn
          </Text>
          <Ionicons name="arrow-forward" size={14} color={colors.aiAccent} style={{ marginLeft: 4 }} />
        </View>
      </Pressable>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  card: {
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconBadge: {
    width: 26,
    height: 26,
    justifyContent: 'center',
    alignItems: 'center',
  },
  ctaRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});

export default FynnInsightCard;
