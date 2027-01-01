import React, { useState } from 'react';
import { View, Text, StyleSheet, Switch } from 'react-native';
import { useDispatch } from 'react-redux';
import { useTheme } from '../../theme';
import { updateProfile } from '../../redux/slices/authSlice';
import { showToast } from '../../redux/slices/uiSlice';
import ProfileCard, { triggerHaptic } from './ProfileCard';

const NotificationSettingsSection = ({ user, navigation }) => {
  const { colors, typography, fontSize } = useTheme();
  const dispatch = useDispatch();

  // Master Switch State
  const [masterEnabled, setMasterEnabled] = useState(user?.notificationPrefs?.masterEnabled ?? true);

  // Sub-Preferences
  const [dailyReminder, setDailyReminder] = useState(user?.notificationPrefs?.dailyReminder ?? true);
  const [budgetAlerts, setBudgetAlerts] = useState(user?.notificationPrefs?.budgetAlerts ?? true);
  const [savingsReminders, setSavingsReminders] = useState(user?.notificationPrefs?.savingsReminders ?? true);
  const [goalProgress, setGoalProgress] = useState(user?.notificationPrefs?.goalProgress ?? true);
  const [weeklySummary, setWeeklySummary] = useState(user?.notificationPrefs?.weeklyInsights ?? true);
  const [monthlyReport, setMonthlyReport] = useState(user?.notificationPrefs?.monthlyReport ?? true);
  const [billReminder, setBillReminder] = useState(user?.notificationPrefs?.billReminder ?? true);
  const [subscriptionReminder, setSubscriptionReminder] = useState(user?.notificationPrefs?.subscriptionReminder ?? true);
  const [securityAlerts, setSecurityAlerts] = useState(user?.notificationPrefs?.securityAlerts ?? true);

  const handleMasterToggle = (val) => {
    triggerHaptic('medium');
    setMasterEnabled(val);
    dispatch(
      updateProfile({
        notificationPrefs: {
          ...user?.notificationPrefs,
          masterEnabled: val,
        },
      })
    );
    dispatch(showToast({ message: val ? 'Notifications Enabled 🔔' : 'Notifications Muted 🔕', type: val ? 'success' : 'info' }));
  };

  const handleSubToggle = (setter, key, label, val) => {
    triggerHaptic('light');
    setter(val);
    dispatch(
      updateProfile({
        notificationPrefs: {
          ...user?.notificationPrefs,
          [key]: val,
        },
      })
    );
    dispatch(showToast({ message: `${label} ${val ? 'enabled' : 'disabled'}`, type: 'info' }));
  };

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
        NOTIFICATION PREFERENCES
      </Text>

      <View style={styles.cardGroup}>
        {/* Master Switch */}
        <ProfileCard
          icon="notifications-circle-outline"
          iconBg="rgba(245, 158, 11, 0.2)"
          iconColor="#F59E0B"
          title="All Push Notifications"
          subtitle="Master control for all push alerts"
          rightComponent={
            <Switch
              value={masterEnabled}
              onValueChange={handleMasterToggle}
              trackColor={{ false: colors.border, true: colors.accent }}
            />
          }
        />

        {/* Expense Reminder */}
        <ProfileCard
          icon="alarm-outline"
          iconBg="rgba(59, 130, 246, 0.15)"
          iconColor="#3B82F6"
          title="Daily Expense Reminder"
          subtitle="Prompt to record daily spending"
          onPress={() => navigation?.navigate('DailyReminder')}
          rightComponent={
            <Switch
              value={masterEnabled && dailyReminder}
              disabled={!masterEnabled}
              onValueChange={(val) => handleSubToggle(setDailyReminder, 'dailyReminder', 'Daily Reminder', val)}
              trackColor={{ false: colors.border, true: colors.accent }}
            />
          }
        />

        {/* Daily Spending Check-In Reminder */}
        <ProfileCard
          icon="calendar-outline"
          iconBg="rgba(168, 85, 247, 0.15)"
          iconColor="#A855F7"
          title="Daily Spending Check-In"
          subtitle="Separate timer for daily reflection prompt"
          onPress={() => navigation?.navigate('DailyCheckInReminder')}
          rightComponent={
            <Switch
              value={masterEnabled && (user?.notificationPrefs?.checkInReminder ?? true)}
              disabled={!masterEnabled}
              onValueChange={(val) => handleSubToggle(() => {}, 'checkInReminder', 'Check-In Reminder', val)}
              trackColor={{ false: colors.border, true: colors.accent }}
            />
          }
        />

        {/* Budget Alerts */}
        <ProfileCard
          icon="alert-circle-outline"
          iconBg="rgba(239, 68, 68, 0.15)"
          iconColor="#EF4444"
          title="Budget Threshold Alerts"
          subtitle="Alert when approaching 80% limit"
          rightComponent={
            <Switch
              value={masterEnabled && budgetAlerts}
              disabled={!masterEnabled}
              onValueChange={(val) => handleSubToggle(setBudgetAlerts, 'budgetAlerts', 'Budget Alerts', val)}
              trackColor={{ false: colors.border, true: colors.accent }}
            />
          }
        />

        {/* Savings Reminders */}
        <ProfileCard
          icon="card-outline"
          iconBg="rgba(16, 185, 129, 0.15)"
          iconColor="#10B981"
          title="Savings Reminders"
          subtitle="Encouragement to deposit to goals"
          rightComponent={
            <Switch
              value={masterEnabled && savingsReminders}
              disabled={!masterEnabled}
              onValueChange={(val) => handleSubToggle(setSavingsReminders, 'savingsReminders', 'Savings Reminders', val)}
              trackColor={{ false: colors.border, true: colors.accent }}
            />
          }
        />

        {/* Goal Progress */}
        <ProfileCard
          icon="trophy-outline"
          iconBg="rgba(139, 92, 246, 0.15)"
          iconColor="#8B5CF6"
          title="Goal Milestone Progress"
          subtitle="Celebrate reaching goal targets"
          rightComponent={
            <Switch
              value={masterEnabled && goalProgress}
              disabled={!masterEnabled}
              onValueChange={(val) => handleSubToggle(setGoalProgress, 'goalProgress', 'Goal Progress', val)}
              trackColor={{ false: colors.border, true: colors.accent }}
            />
          }
        />

        {/* Weekly Summary */}
        <ProfileCard
          icon="bar-chart-outline"
          iconBg="rgba(249, 115, 22, 0.15)"
          iconColor="#F97316"
          title="Weekly Insights Digest"
          subtitle="Summary of weekly finances"
          rightComponent={
            <Switch
              value={masterEnabled && weeklySummary}
              disabled={!masterEnabled}
              onValueChange={(val) => handleSubToggle(setWeeklySummary, 'weeklyInsights', 'Weekly Insights', val)}
              trackColor={{ false: colors.border, true: colors.accent }}
            />
          }
        />

        {/* Monthly Report */}
        <ProfileCard
          icon="document-text-outline"
          iconBg="rgba(14, 165, 233, 0.15)"
          iconColor="#0EA5E9"
          title="Monthly Financial Report"
          subtitle="Full monthly breakdown & trends"
          rightComponent={
            <Switch
              value={masterEnabled && monthlyReport}
              disabled={!masterEnabled}
              onValueChange={(val) => handleSubToggle(setMonthlyReport, 'monthlyReport', 'Monthly Report', val)}
              trackColor={{ false: colors.border, true: colors.accent }}
            />
          }
        />

        {/* Bill Reminder */}
        <ProfileCard
          icon="receipt-outline"
          iconBg="rgba(236, 72, 153, 0.15)"
          iconColor="#EC4899"
          title="Bill Due Reminders"
          subtitle="Upcoming bill payment alerts"
          rightComponent={
            <Switch
              value={masterEnabled && billReminder}
              disabled={!masterEnabled}
              onValueChange={(val) => handleSubToggle(setBillReminder, 'billReminder', 'Bill Reminders', val)}
              trackColor={{ false: colors.border, true: colors.accent }}
            />
          }
        />

        {/* Subscription Reminder */}
        <ProfileCard
          icon="repeat-outline"
          iconBg="rgba(99, 102, 241, 0.15)"
          iconColor="#6366F1"
          title="Subscription Renewal Alerts"
          subtitle="Upcoming recurring charges"
          rightComponent={
            <Switch
              value={masterEnabled && subscriptionReminder}
              disabled={!masterEnabled}
              onValueChange={(val) => handleSubToggle(setSubscriptionReminder, 'subscriptionReminder', 'Subscription Alerts', val)}
              trackColor={{ false: colors.border, true: colors.accent }}
            />
          }
        />

        {/* Security Alerts */}
        <ProfileCard
          icon="shield-checkmark-outline"
          iconBg="rgba(239, 68, 68, 0.15)"
          iconColor="#EF4444"
          title="Security & Sign-in Alerts"
          subtitle="New login location notifications"
          rightComponent={
            <Switch
              value={masterEnabled && securityAlerts}
              disabled={!masterEnabled}
              onValueChange={(val) => handleSubToggle(setSecurityAlerts, 'securityAlerts', 'Security Alerts', val)}
              trackColor={{ false: colors.border, true: colors.accent }}
            />
          }
        />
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
    marginBottom: 8,
    paddingLeft: 4,
  },
  cardGroup: {},
});

export default NotificationSettingsSection;
