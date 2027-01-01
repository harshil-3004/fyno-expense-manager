import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '../../theme';
import Card from '../ui/Card';

const StreakCard = ({ currentStreak, longestStreak }) => {
  const { colors, spacing, typography, fontSize, borderRadius, getShadow } = useTheme();

  const motivationalTexts = [
    'Start tracking to build your streak!',
    'Great start! Keep it going!',
    'You\'re building a habit!',
    'Consistency is key — keep tracking!',
    'Amazing! You\'re on a roll!',
    'Your financial awareness is growing!',
    'Incredible discipline! 🔥',
  ];

  const textIndex = Math.min(Math.floor(currentStreak / 3), motivationalTexts.length - 1);

  return (
    <Card
      style={{
        marginHorizontal: spacing.xl,
        marginTop: spacing.base,
        borderRadius: borderRadius.card,
        borderLeftWidth: 3,
        borderLeftColor: colors.savingsAccent,
        ...getShadow(1),
      }}
    >
      <View style={styles.row}>
        <View
          style={[
            styles.emojiContainer,
            {
              backgroundColor: colors.savingsAccentLight,
              borderRadius: borderRadius.sm,
            },
          ]}
        >
          <Text style={{ fontSize: 24 }}>🔥</Text>
        </View>
        <View style={styles.content}>
          <Text
            style={{
              fontFamily: typography.h4.fontFamily,
              fontSize: fontSize.lg,
              color: colors.textPrimary,
              letterSpacing: -0.3,
            }}
          >
            {currentStreak} Day{currentStreak !== 1 ? 's' : ''} Streak
          </Text>
          <Text
            style={{
              fontFamily: typography.bodySmall.fontFamily,
              fontSize: fontSize.sm,
              color: colors.textSecondary,
              marginTop: 2,
            }}
          >
            {motivationalTexts[textIndex]}
          </Text>
          {longestStreak > currentStreak && (
            <Text
              style={{
                fontFamily: typography.caption.fontFamily,
                fontSize: fontSize.xs,
                color: colors.textMuted,
                marginTop: spacing.xs,
              }}
            >
              Longest: {longestStreak} days
            </Text>
          )}
        </View>
      </View>
    </Card>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  emojiContainer: {
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  content: {
    flex: 1,
  },
});

export default StreakCard;

