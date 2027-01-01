import React from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../theme';
import Card from '../../components/ui/Card';

const StreakScreen = ({ navigation }) => {
  const { colors, spacing, typography, fontSize, borderRadius, getShadow } = useTheme();
  const insets = useSafeAreaInsets();

  // Mock data for achievements/milestones
  const achievements = [
    { title: 'Habit Builder', description: 'Log expenses for 3 consecutive days.', unlocked: true, icon: 'checkmark-circle-outline', color: colors.success },
    { title: 'Consistent Saver', description: 'Track 10 transactions in a week.', unlocked: true, icon: 'analytics-outline', color: colors.accent },
    { title: 'Centurion', description: 'Maintain a 30-day streak.', unlocked: false, icon: 'shield-outline', color: colors.textMuted },
  ];

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Custom Header */}
      <View
        style={[
          styles.header,
          {
            paddingTop: insets.top + spacing.sm,
            paddingBottom: spacing.md,
            paddingHorizontal: spacing.xl,
            borderBottomColor: colors.border,
            borderBottomWidth: 0.5,
            backgroundColor: colors.surface,
          },
        ]}
      >
        <Pressable
          onPress={() => navigation.goBack()}
          style={({ pressed }) => [
            styles.backButton,
            {
              backgroundColor: colors.surfaceVariant,
              borderRadius: borderRadius.pill,
              opacity: pressed ? 0.75 : 1,
            },
          ]}
        >
          <Ionicons name="arrow-back" size={20} color={colors.textPrimary} />
        </Pressable>
        <Text
          style={{
            fontFamily: typography.h3.fontFamily,
            fontSize: fontSize.lg,
            color: colors.textPrimary,
            flex: 1,
            textAlign: 'center',
            marginRight: 40, // Offset for back button alignment
          }}
        >
          Streak History
        </Text>
      </View>

      <ScrollView
        contentContainerStyle={{ paddingHorizontal: spacing.xl, paddingTop: spacing.xl, paddingBottom: spacing['4xl'] }}
        showsVerticalScrollIndicator={false}
      >
        {/* Streak Main Card */}
        <Card
          style={{
            backgroundColor: colors.savingsAccent,
            borderRadius: borderRadius.card,
            padding: spacing.xl,
            alignItems: 'center',
            ...getShadow(2),
          }}
        >
          <Text style={{ fontSize: 64 }}>🔥</Text>
          <Text
            style={{
              fontFamily: typography.displayMedium.fontFamily,
              fontSize: fontSize['4xl'],
              color: '#FFFFFF',
              marginTop: spacing.sm,
            }}
          >
            Active Streak
          </Text>
          <Text
            style={{
              fontFamily: typography.body.fontFamily,
              fontSize: fontSize.sm,
              color: 'rgba(255, 255, 255, 0.8)',
              marginTop: spacing.xs,
              textAlign: 'center',
            }}
          >
            Log transactions daily to build your tracking discipline and unlock Fynn intelligence features.
          </Text>
        </Card>

        {/* Milestones Section */}
        <Text
          style={{
            fontFamily: typography.h4.fontFamily,
            fontSize: fontSize.md,
            color: colors.textPrimary,
            marginTop: spacing.xl,
            marginBottom: spacing.base,
          }}
        >
          Achievements & Milestones
        </Text>

        {achievements.map((ach, idx) => (
          <Card
            key={idx}
            style={{
              backgroundColor: colors.surface,
              borderRadius: borderRadius.card,
              padding: spacing.base,
              marginBottom: spacing.base,
              flexDirection: 'row',
              alignItems: 'center',
              ...getShadow(1),
            }}
          >
            <View
              style={[
                styles.iconBadge,
                {
                  backgroundColor: ach.unlocked ? `${ach.color}15` : colors.surfaceVariant,
                  borderRadius: borderRadius.sm,
                },
              ]}
            >
              <Ionicons
                name={ach.icon}
                size={22}
                color={ach.unlocked ? ach.color : colors.textMuted}
              />
            </View>
            <View style={{ flex: 1, marginLeft: spacing.base }}>
              <Text
                style={{
                  fontFamily: typography.title.fontFamily,
                  fontSize: fontSize.base,
                  color: ach.unlocked ? colors.textPrimary : colors.textSecondary,
                }}
              >
                {ach.title}
              </Text>
              <Text
                style={{
                  fontFamily: typography.bodySmall.fontFamily,
                  fontSize: fontSize.xs,
                  color: colors.textSecondary,
                  marginTop: 2,
                }}
              >
                {ach.description}
              </Text>
            </View>
            {ach.unlocked && (
              <Ionicons name="ribbon-outline" size={20} color={colors.savingsAccent} />
            )}
          </Card>
        ))}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  backButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  iconBadge: {
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },
});

export default StreakScreen;
