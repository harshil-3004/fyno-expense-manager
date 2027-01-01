import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../theme';
import { triggerHaptic } from './ProfileCard';

const QuickStatsGrid = ({
  expensesCount = 0,
  incomeCount = 0,
  currentStreak = 0,
  goalsCount = 0,
  fynnSessionsCount = 0,
  onStatPress,
}) => {
  const { colors, spacing, typography, fontSize, borderRadius } = useTheme();

  const stats = [
    {
      id: 'expenses',
      label: 'Expenses Logged',
      value: expensesCount,
      icon: 'receipt-outline',
      color: colors.expenseAccent || '#FB7185',
      bgColor: colors.expenseAccentLight || 'rgba(251, 113, 133, 0.15)',
    },
    {
      id: 'income',
      label: 'Income Recorded',
      value: incomeCount,
      icon: 'wallet-outline',
      color: colors.incomeAccent || '#34D399',
      bgColor: colors.incomeAccentLight || 'rgba(52, 211, 153, 0.15)',
    },
    {
      id: 'streak',
      label: 'Current Streak',
      value: `${currentStreak} Days`,
      icon: 'flame-outline',
      color: colors.warning || '#FBBF24',
      bgColor: 'rgba(251, 191, 36, 0.15)',
    },
    {
      id: 'goals',
      label: 'Savings Goals',
      value: goalsCount,
      icon: 'trophy-outline',
      color: colors.goalAccent || '#A78BFA',
      bgColor: 'rgba(167, 139, 250, 0.15)',
    },
    {
      id: 'fynn',
      label: 'AI Conversations',
      value: fynnSessionsCount,
      icon: 'chatbubbles-outline',
      color: colors.aiAccent || '#818CF8',
      bgColor: 'rgba(129, 140, 248, 0.15)',
    },
  ];

  return (
    <View style={styles.container}>
      <Text
        style={[
          styles.sectionHeader,
          {
            fontFamily: typography.captionMedium.fontFamily,
            fontSize: fontSize.xs,
            color: colors.textMuted,
          },
        ]}
      >
        ACTIVITY QUICK STATS
      </Text>

      <View style={styles.grid}>
        {stats.map((stat) => (
          <Pressable
            key={stat.id}
            onPress={() => {
              triggerHaptic('light');
              onStatPress?.(stat.id);
            }}
            style={({ pressed }) => [
              styles.tile,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                borderRadius: borderRadius.xl || 16,
                transform: [{ scale: pressed ? 0.96 : 1 }],
              },
            ]}
          >
            <View style={[styles.iconBox, { backgroundColor: stat.bgColor }]}>
              <Ionicons name={stat.icon} size={18} color={stat.color} />
            </View>
            <Text
              style={[
                styles.statValue,
                {
                  fontFamily: typography.h3.fontFamily,
                  fontSize: fontSize.lg,
                  color: colors.textPrimary,
                },
              ]}
            >
              {stat.value}
            </Text>
            <Text
              style={[
                styles.statLabel,
                {
                  fontFamily: typography.caption.fontFamily,
                  fontSize: fontSize.xs - 1,
                  color: colors.textMuted,
                },
              ]}
              numberOfLines={1}
            >
              {stat.label}
            </Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: 20,
  },
  sectionHeader: {
    textTransform: 'uppercase',
    letterSpacing: 1.2,
    marginBottom: 10,
    paddingLeft: 4,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  tile: {
    width: '48%',
    flexGrow: 1,
    padding: 14,
    borderWidth: 1,
    justifyContent: 'center',
  },
  iconBox: {
    width: 34,
    height: 34,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  statValue: {
    fontWeight: '700',
  },
  statLabel: {
    marginTop: 2,
  },
});

export default QuickStatsGrid;
