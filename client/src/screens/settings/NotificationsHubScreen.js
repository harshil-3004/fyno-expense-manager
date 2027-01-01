import React from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../theme';
import ProfileCard from '../../components/profile/ProfileCard';

const NotificationsHubScreen = ({ navigation }) => {
  const { colors, spacing, typography, fontSize } = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + spacing.base, borderBottomColor: colors.border }]}>
        <Pressable onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={colors.textPrimary} />
        </Pressable>
        <Text style={[styles.headerTitle, { fontFamily: typography.h3.fontFamily, fontSize: fontSize.lg, color: colors.textPrimary }]}>
          Notifications
        </Text>
        <View style={{ width: 32 }} />
      </View>

      <ScrollView contentContainerStyle={{ padding: spacing.xl, paddingBottom: spacing['4xl'] }} showsVerticalScrollIndicator={false}>
        <Text style={[styles.groupHeader, { fontFamily: typography.captionMedium.fontFamily, fontSize: fontSize.xs, color: colors.textMuted }]}>
          NOTIFICATIONS & REMINDERS
        </Text>

        <View style={{ gap: 8 }}>
          <ProfileCard
            icon="notifications-outline"
            iconBg="rgba(245, 158, 11, 0.15)"
            iconColor="#F59E0B"
            title="Notification Settings"
            subtitle="Manage budget alerts, check-ins & preferences"
            onPress={() => navigation.navigate('Notifications')}
          />

          <ProfileCard
            icon="alarm-outline"
            iconBg="rgba(59, 130, 246, 0.15)"
            iconColor="#3B82F6"
            title="Daily Expense Reminder"
            subtitle="Timer to remind logging whole day expenses"
            onPress={() => navigation.navigate('DailyReminder')}
          />
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 16,
    borderBottomWidth: 1,
  },
  backBtn: { padding: 4 },
  headerTitle: { fontWeight: '600', textAlign: 'center', flex: 1 },
  groupHeader: {
    textTransform: 'uppercase',
    letterSpacing: 1.2,
    marginBottom: 8,
    paddingLeft: 4,
  },
});

export default NotificationsHubScreen;
