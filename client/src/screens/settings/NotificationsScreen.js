import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Switch,
  Pressable,
  ScrollView,
  Modal,
  TextInput,
  Platform,
  Linking,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useDispatch, useSelector } from 'react-redux';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../theme';
import { updateProfile } from '../../redux/slices/authSlice';
import { showToast } from '../../redux/slices/uiSlice';
import ProfileCard from '../../components/profile/ProfileCard';
import Button from '../../components/ui/Button';
import * as notificationService from '../../services/notificationService';

// Preset Messages
const PRESET_MESSAGES = [
  "Don't forget to track today's expenses 💰",
  "Every expense tells a story. Log yours today.",
  "Keep your budget healthy by logging today's spending.",
  "Small habits build big savings.",
  "One minute now saves hours later.",
];

// Helper: 12-hour format string
const format12h = (hStr, mStr) => {
  const h = parseInt(hStr, 10);
  const m = parseInt(mStr, 10);
  if (isNaN(h) || isNaN(m)) return '09:00 PM';
  const ampm = h >= 12 ? 'PM' : 'AM';
  const displayH = h % 12 === 0 ? 12 : h % 12;
  const displayM = m.toString().padStart(2, '0');
  return `${displayH.toString().padStart(2, '0')}:${displayM} ${ampm}`;
};

const NotificationsScreen = ({ navigation }) => {
  const { colors, spacing, typography, fontSize, borderRadius } = useTheme();
  const dispatch = useDispatch();
  const insets = useSafeAreaInsets();
  const { user } = useSelector((state) => state.auth);

  const initialPrefs = user?.notificationPrefs || {};

  // Master Switch State
  const [masterEnabled, setMasterEnabled] = useState(initialPrefs.masterEnabled ?? true);

  // 1. Daily Expense Logging Reminder States
  const [dailyEnabled, setDailyEnabled] = useState(initialPrefs.dailyReminder ?? true);
  const initialTime = initialPrefs.dailyReminderTime || '21:00';
  const [initH, initM] = initialTime.split(':');
  const [hour, setHour] = useState(initH || '21');
  const [minute, setMinute] = useState(initM || '00');
  const [message, setMessage] = useState(initialPrefs.dailyReminderMessage || PRESET_MESSAGES[0]);

  // 2. Separate Daily Spending Check-In Notification States
  const [checkInEnabled, setCheckInEnabled] = useState(initialPrefs.checkInReminder ?? true);
  const initialCheckInTime = initialPrefs.checkInReminderTime || '20:00';
  const [initCheckInH, initCheckInM] = initialCheckInTime.split(':');
  const [checkInHour, setCheckInHour] = useState(initCheckInH || '20');
  const [checkInMinute, setCheckInMinute] = useState(initCheckInM || '00');

  // Sound and other alerts
  const [soundEnabled, setSoundEnabled] = useState(initialPrefs.dailyReminderSound !== 'silent');
  const [budgetAlerts, setBudgetAlerts] = useState(initialPrefs.budgetAlerts ?? true);
  const [goalProgress, setGoalProgress] = useState(initialPrefs.goalProgress ?? true);
  const [weeklySummary, setWeeklySummary] = useState(initialPrefs.weeklyInsights ?? true);
  const [monthlyReport, setMonthlyReport] = useState(initialPrefs.monthlyReport ?? true);
  const [billReminder, setBillReminder] = useState(initialPrefs.billReminder ?? true);
  const [securityAlerts, setSecurityAlerts] = useState(initialPrefs.securityAlerts ?? true);

  const [permissionDenied, setPermissionDenied] = useState(false);

  // Time Picker Modal State
  const [pickerTarget, setPickerTarget] = useState('expense'); // 'expense' | 'checkin'
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [showMsgModal, setShowMsgModal] = useState(false);
  const [tempHour, setTempHour] = useState('09');
  const [tempMinute, setTempMinute] = useState('00');
  const [tempAmPm, setTempAmPm] = useState('PM');
  const [tempMessage, setTempMessage] = useState(message);

  useEffect(() => {
    async function checkPerms() {
      if (Platform.OS !== 'web') {
        try {
          const Notifications = require('expo-notifications');
          const { status } = await Notifications.getPermissionsAsync();
          if (status !== 'granted' && status !== 'undetermined') {
            setPermissionDenied(true);
          } else {
            setPermissionDenied(false);
          }
        } catch (e) {}
      }
    }
    checkPerms();
  }, []);

  const savePrefsToBackend = (updates) => {
    dispatch(
      updateProfile({
        notificationPrefs: {
          ...initialPrefs,
          ...updates,
        },
      })
    );
  };

  const openTimePicker = (target) => {
    setPickerTarget(target);
    const targetH = target === 'checkin' ? checkInHour : hour;
    const targetM = target === 'checkin' ? checkInMinute : minute;

    const hVal = parseInt(targetH, 10);
    const mVal = parseInt(targetM, 10);
    const ampm = hVal >= 12 ? 'PM' : 'AM';
    const displayH = hVal % 12 === 0 ? 12 : hVal % 12;

    setTempHour(displayH.toString());
    setTempMinute(mVal.toString().padStart(2, '0'));
    setTempAmPm(ampm);
    setShowTimePicker(true);
  };

  const confirmTimePicker = () => {
    let h = parseInt(tempHour, 10);
    if (isNaN(h) || h < 1 || h > 12) h = 12;
    let m = parseInt(tempMinute, 10);
    if (isNaN(m) || m < 0 || m > 59) m = 0;

    let finalH = h;
    if (tempAmPm === 'AM') {
      if (finalH === 12) finalH = 0;
    } else {
      if (finalH !== 12) finalH += 12;
    }

    const cleanH = finalH.toString().padStart(2, '0');
    const cleanM = m.toString().padStart(2, '0');
    const timeStr = `${cleanH}:${cleanM}`;

    if (pickerTarget === 'checkin') {
      setCheckInHour(cleanH);
      setCheckInMinute(cleanM);
      savePrefsToBackend({ checkInReminderTime: timeStr });
      notificationService.scheduleDailyCheckInReminder(checkInEnabled, cleanH, cleanM);
    } else {
      setHour(cleanH);
      setMinute(cleanM);
      savePrefsToBackend({ dailyReminderTime: timeStr });
      notificationService.scheduleDailyReminder(dailyEnabled, cleanH, cleanM, 'Every Day', [], message, soundEnabled ? 'default' : 'silent');
    }

    setShowTimePicker(false);
    dispatch(showToast({ message: 'Notification timer updated ⏰', type: 'success' }));
  };

  const handleMasterToggle = (val) => {
    setMasterEnabled(val);
    savePrefsToBackend({ masterEnabled: val });
    dispatch(showToast({ message: val ? 'Notifications Enabled 🔔' : 'Notifications Muted 🔕', type: val ? 'success' : 'info' }));
  };

  const handleSubToggle = (setter, key, label, val) => {
    setter(val);
    savePrefsToBackend({ [key]: val });
    dispatch(showToast({ message: `${label} ${val ? 'enabled' : 'disabled'}`, type: 'info' }));
  };

  const handleCheckInToggle = (val) => {
    setCheckInEnabled(val);
    savePrefsToBackend({ checkInReminder: val });
    notificationService.scheduleDailyCheckInReminder(val, checkInHour, checkInMinute);
    dispatch(showToast({ message: `Check-In Notification ${val ? 'enabled' : 'disabled'}`, type: 'info' }));
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + spacing.base, borderBottomColor: colors.border }]}>
        <Pressable onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={colors.textPrimary} />
        </Pressable>
        <View style={{ flex: 1, marginLeft: 8 }}>
          <Text style={[styles.headerTitle, { fontFamily: typography.h3.fontFamily, fontSize: fontSize.lg, color: colors.textPrimary }]}>
            Notification Settings
          </Text>
          <Text style={{ fontFamily: typography.caption.fontFamily, fontSize: fontSize.xs, color: colors.textMuted }}>
            Manage expense logging, daily check-in & financial alerts.
          </Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={{ padding: spacing.xl, paddingBottom: spacing['5xl'] }} showsVerticalScrollIndicator={false}>
        {/* Permission Denied Warning */}
        {permissionDenied && (
          <View style={[styles.warningCard, { backgroundColor: `${colors.danger || '#EF4444'}15`, borderColor: `${colors.danger || '#EF4444'}40` }]}>
            <Ionicons name="warning-outline" size={22} color={colors.danger || '#EF4444'} style={{ marginRight: 10 }} />
            <View style={{ flex: 1 }}>
              <Text style={{ fontFamily: typography.bodySemiBold.fontFamily, fontSize: fontSize.sm, color: colors.danger || '#EF4444' }}>
                Notifications Disabled in Settings
              </Text>
              <Text style={{ fontFamily: typography.caption.fontFamily, fontSize: fontSize.xs, color: colors.textSecondary, marginTop: 2 }}>
                Enable permissions in your device OS settings to receive alerts.
              </Text>
            </View>
          </View>
        )}

        {/* Master Switch */}
        <View style={styles.cardGroup}>
          <ProfileCard
            icon="notifications-circle-outline"
            iconBg="rgba(245, 158, 11, 0.2)"
            iconColor="#F59E0B"
            title="Enable Notifications"
            subtitle={masterEnabled ? 'All push notifications active' : 'All notifications muted'}
            rightComponent={
              <Switch
                value={masterEnabled}
                onValueChange={handleMasterToggle}
                trackColor={{ false: colors.border, true: colors.accent }}
              />
            }
          />
        </View>

        {/* Faded container when Master Notifications is OFF */}
        <View style={{ opacity: masterEnabled ? 1 : 0.45 }} pointerEvents={masterEnabled ? 'auto' : 'none'}>
          
          {/* DAILY EXPENSE LOGGING REMINDER */}
          <Text style={[styles.sectionHeader, { fontFamily: typography.captionMedium.fontFamily, fontSize: fontSize.xs, color: colors.accent, marginTop: 12 }]}>
            DAILY EXPENSE LOGGING REMINDER
          </Text>

          <View style={styles.cardGroup}>
            {/* Switch Only */}
            <ProfileCard
              icon="alarm-outline"
              iconBg="rgba(59, 130, 246, 0.15)"
              iconColor="#3B82F6"
              title="Daily Expense Reminder"
              subtitle="Get prompted every day to log spending"
              rightComponent={
                <Switch
                  value={dailyEnabled}
                  onValueChange={(val) => handleSubToggle(setDailyEnabled, 'dailyReminder', 'Daily Expense Reminder', val)}
                  trackColor={{ false: colors.border, true: colors.accent }}
                />
              }
            />
          </View>

          {/* DAILY SPENDING CHECK-IN NOTIFICATION */}
          <Text style={[styles.sectionHeader, { fontFamily: typography.captionMedium.fontFamily, fontSize: fontSize.xs, color: '#A855F7', marginTop: 24 }]}>
            DAILY SPENDING CHECK-IN NOTIFICATION
          </Text>

          <View style={styles.cardGroup}>
            {/* 1. On/Off Switch */}
            <ProfileCard
              icon="calendar-outline"
              iconBg="rgba(168, 85, 247, 0.15)"
              iconColor="#A855F7"
              title="Daily Check-In Notification"
              subtitle="Prompt to reflect on today's spending habits"
              rightComponent={
                <Switch
                  value={checkInEnabled}
                  onValueChange={(val) => handleCheckInToggle(val)}
                  trackColor={{ false: colors.border, true: colors.accent }}
                />
              }
            />

            {/* 2. Check-In Delivery Time */}
            <ProfileCard
              icon="time-outline"
              iconBg="rgba(59, 130, 246, 0.15)"
              iconColor="#3B82F6"
              title="Check-In Notification Time"
              subtitle="Delivery time for spending reflection prompt"
              value={format12h(checkInHour, checkInMinute)}
              onPress={() => openTimePicker('checkin')}
            />
          </View>

          {/* FINANCIAL ALERTS SECTION */}
          <Text style={[styles.sectionHeader, { fontFamily: typography.captionMedium.fontFamily, fontSize: fontSize.xs, color: colors.textMuted, marginTop: 24 }]}>
            FINANCIAL ALERTS & REPORTS
          </Text>

          <View style={styles.cardGroup}>
            <ProfileCard
              icon="alert-circle-outline"
              iconBg="rgba(239, 68, 68, 0.15)"
              iconColor="#EF4444"
              title="Budget Alerts"
              subtitle="Alert when approaching 80% limit"
              rightComponent={
                <Switch
                  value={budgetAlerts}
                  onValueChange={(val) => handleSubToggle(setBudgetAlerts, 'budgetAlerts', 'Budget Alerts', val)}
                  trackColor={{ false: colors.border, true: colors.accent }}
                />
              }
            />
            <ProfileCard
              icon="trophy-outline"
              iconBg="rgba(139, 92, 246, 0.15)"
              iconColor="#8B5CF6"
              title="Goal Progress"
              subtitle="Milestone celebrations and updates"
              rightComponent={
                <Switch
                  value={goalProgress}
                  onValueChange={(val) => handleSubToggle(setGoalProgress, 'goalProgress', 'Goal Progress', val)}
                  trackColor={{ false: colors.border, true: colors.accent }}
                />
              }
            />
          </View>
        </View>
      </ScrollView>

      {/* Time Picker Modal */}
      <Modal visible={showTimePicker} transparent animationType="slide" onRequestClose={() => setShowTimePicker(false)}>
        <Pressable style={styles.modalOverlay} onPress={() => setShowTimePicker(false)}>
          <View style={[styles.modalContent, { backgroundColor: colors.surface, borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingBottom: 24 }]}>
            <View style={[styles.modalHeader, { borderBottomColor: colors.border }]}>
              <Text style={{ color: colors.textPrimary, fontFamily: typography.h3.fontFamily, fontSize: fontSize.md }}>
                {pickerTarget === 'checkin' ? 'Check-In Notification Time' : 'Expense Reminder Time'}
              </Text>
              <Pressable onPress={() => setShowTimePicker(false)} style={styles.closeBtn}>
                <Ionicons name="close" size={24} color={colors.textPrimary} />
              </Pressable>
            </View>

            <View style={{ paddingHorizontal: 20, paddingVertical: 12 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'center', marginVertical: 12 }}>
                <TextInput
                  value={tempHour}
                  onChangeText={(val) => {
                    const clean = val.replace(/\D/g, '');
                    if (clean === '') { setTempHour(''); return; }
                    const num = parseInt(clean, 10);
                    if (num >= 1 && num <= 12) setTempHour(num.toString());
                  }}
                  onBlur={() => {
                    if (!tempHour || parseInt(tempHour, 10) < 1 || parseInt(tempHour, 10) > 12) setTempHour('08');
                  }}
                  keyboardType="numeric"
                  maxLength={2}
                  style={[styles.timeInput, { borderColor: colors.border, color: colors.textPrimary, backgroundColor: colors.surfaceElevated || colors.background }]}
                />
                <Text style={{ color: colors.textPrimary, fontSize: 28, fontWeight: '700', marginHorizontal: 8 }}>:</Text>
                <TextInput
                  value={tempMinute}
                  onChangeText={(val) => {
                    const clean = val.replace(/\D/g, '');
                    if (clean === '') { setTempMinute(''); return; }
                    const num = parseInt(clean, 10);
                    if (num >= 0 && num <= 59) setTempMinute(num.toString().padStart(2, '0'));
                  }}
                  onBlur={() => {
                    if (!tempMinute || parseInt(tempMinute, 10) < 0 || parseInt(tempMinute, 10) > 59) setTempMinute('00');
                  }}
                  keyboardType="numeric"
                  maxLength={2}
                  style={[styles.timeInput, { borderColor: colors.border, color: colors.textPrimary, backgroundColor: colors.surfaceElevated || colors.background }]}
                />

                <View style={{ marginLeft: 16, gap: 6 }}>
                  {['AM', 'PM'].map((mode) => {
                    const isActive = tempAmPm === mode;
                    return (
                      <Pressable
                        key={mode}
                        onPress={() => setTempAmPm(mode)}
                        style={{
                          paddingVertical: 8,
                          paddingHorizontal: 14,
                          borderRadius: 8,
                          backgroundColor: isActive ? colors.accent : colors.surfaceElevated,
                          borderWidth: 1,
                          borderColor: isActive ? colors.accent : colors.border,
                        }}
                      >
                        <Text style={{ color: isActive ? colors.primary : colors.textPrimary, fontFamily: typography.bodySemiBold.fontFamily, fontSize: 13 }}>
                          {mode}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              <View style={{ flexDirection: 'row', gap: 10, marginTop: 16 }}>
                <Button title="Cancel" variant="secondary" onPress={() => setShowTimePicker(false)} style={{ flex: 1 }} />
                <Button title="Confirm Time" variant="accent" onPress={confirmTimePicker} style={{ flex: 1 }} />
              </View>
            </View>
          </View>
        </Pressable>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 14,
    borderBottomWidth: 1,
  },
  backBtn: { padding: 4 },
  headerTitle: { fontWeight: '600' },
  sectionHeader: {
    letterSpacing: 0.8,
    marginBottom: 8,
    marginTop: 12,
  },
  cardGroup: {
    gap: 8,
  },
  warningCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 16,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: { width: '100%' },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
  },
  closeBtn: { padding: 4 },
  timeInput: {
    width: 58,
    height: 48,
    borderRadius: 10,
    borderWidth: 1,
    textAlign: 'center',
    fontSize: 22,
    fontWeight: '700',
  },
});

export default NotificationsScreen;
