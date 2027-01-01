import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../theme';

const AchievementsSection = ({ currentStreak = 0, goalsCount = 0, fynnSessionsCount = 0, expensesCount = 0 }) => {
  const { colors, spacing, typography, fontSize, borderRadius } = useTheme();

  const achievements = [
    {
      id: 'streak',
      title: 'Streak Master',
      icon: 'flame',
      iconColor: '#F59E0B',
      unlocked: currentStreak >= 3,
      subtitle: `${currentStreak} day streak`,
      progress: Math.min(100, Math.round((currentStreak / 7) * 100)),
    },
    {
      id: 'goal',
      title: 'Goal Getter',
      icon: 'trophy',
      iconColor: '#8B5CF6',
      unlocked: goalsCount > 0,
      subtitle: `${goalsCount} goals active`,
      progress: goalsCount > 0 ? 100 : 0,
    },
    {
      id: 'ai',
      title: 'AI Explorer',
      icon: 'trophy-outline',
      iconColor: '#818CF8',
      unlocked: fynnSessionsCount > 0,
      subtitle: `${fynnSessionsCount} AI sessions`,
      progress: fynnSessionsCount > 0 ? 100 : 0,
    },
    {
      id: 'tracker',
      title: 'Smart Tracker',
      icon: 'checkmark-done-circle',
      iconColor: '#10B981',
      unlocked: expensesCount >= 5,
      subtitle: `${expensesCount} logged`,
      progress: Math.min(100, Math.round((expensesCount / 5) * 100)),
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
        ACHIEVEMENTS & BADGES
      </Text>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: 12, paddingVertical: 4 }}
      >
        {achievements.map((item) => {
          return (
            <View
              key={item.id}
              style={[
                styles.badgeCard,
                {
                  backgroundColor: colors.surface,
                  borderColor: item.unlocked ? `${item.iconColor}60` : colors.border,
                  borderRadius: borderRadius.xl || 16,
                  opacity: item.unlocked ? 1 : 0.6,
                },
              ]}
            >
              <View
                style={[
                  styles.iconContainer,
                  {
                    backgroundColor: `${item.iconColor}18`,
                  },
                ]}
              >
                <Ionicons name={item.icon} size={22} color={item.iconColor} />
              </View>

              <Text
                style={[
                  styles.badgeTitle,
                  {
                    fontFamily: typography.bodySemiBold.fontFamily,
                    fontSize: fontSize.xs + 1,
                    color: colors.textPrimary,
                  },
                ]}
                numberOfLines={1}
              >
                {item.title}
              </Text>

              <Text
                style={[
                  styles.badgeSubtitle,
                  {
                    fontFamily: typography.caption.fontFamily,
                    fontSize: fontSize.xs - 2,
                    color: colors.textMuted,
                  },
                ]}
              >
                {item.subtitle}
              </Text>

              {/* Mini progress bar */}
              <View style={[styles.progressTrack, { backgroundColor: colors.border }]}>
                <View
                  style={[
                    styles.progressFill,
                    {
                      width: `${item.progress}%`,
                      backgroundColor: item.unlocked ? item.iconColor : colors.textMuted,
                    },
                  ]}
                />
              </View>
            </View>
          );
        })}
      </ScrollView>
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
  badgeCard: {
    width: 124,
    padding: 12,
    borderWidth: 1,
    alignItems: 'center',
  },
  iconContainer: {
    width: 42,
    height: 42,
    borderRadius: 21,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  badgeTitle: {
    fontWeight: '600',
    textAlign: 'center',
  },
  badgeSubtitle: {
    marginTop: 2,
    marginBottom: 8,
    textAlign: 'center',
  },
  progressTrack: {
    width: '100%',
    height: 4,
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 2,
  },
});

export default AchievementsSection;
