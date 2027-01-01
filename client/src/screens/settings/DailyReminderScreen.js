import React, { useState, useEffect, useMemo } from 'react';
import { View, Text, StyleSheet, Pressable, Switch, ScrollView, Modal, TextInput, Platform, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../theme';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useDispatch, useSelector } from 'react-redux';
import { updateProfile } from '../../redux/slices/authSlice';
import { showToast } from '../../redux/slices/uiSlice';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import * as notificationService from '../../services/notificationService';

// Default presets requested by user
const PRESET_MESSAGES = [
  "Don't forget to record today's expenses.",
  "Track today's spending.",
  "Review your finances before the day ends.",
  "Log today's transactions.",
  "Keep your financial records updated.",
];

const REPEAT_OPTIONS = ['Every Day', 'Weekdays', 'Weekends', 'Custom Days'];
const SOUND_OPTIONS = ['Default', 'Silent', 'System Sound'];
const DAYS_OF_WEEK = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

// 12-hour format helper
const format12h = (hStr, mStr) => {
  const h = parseInt(hStr, 10);
  const m = parseInt(mStr, 10);
  const ampm = h >= 12 ? 'PM' : 'AM';
  const displayH = h % 12 === 0 ? 12 : h % 12;
  const displayM = m.toString().padStart(2, '0');
  return `${displayH}:${displayM} ${ampm}`;
};

const DailyReminderScreen = ({ navigation }) => {
  const { colors, spacing, typography, fontSize, borderRadius } = useTheme();
  const insets = useSafeAreaInsets();
  const dispatch = useDispatch();
  const { user } = useSelector(state => state.auth);

  // Retrieve initial backend configuration (default to 9:00 PM for new users)
  const initialPrefs = user?.notificationPrefs || {};
  const initialEnabled = initialPrefs.dailyReminder ?? true;
  const initialTime = initialPrefs.dailyReminderTime || '21:00'; 
  const [initH, initM] = initialTime.split(':');
  
  // Local Config States
  const [isEnabled, setIsEnabled] = useState(initialEnabled);
  const [hour, setHour] = useState(initH || '21');
  const [minute, setMinute] = useState(initM || '00');

  // Daily Spending Check-In Notification Setting States
  const initialCheckInEnabled = initialPrefs.checkInReminder ?? true;
  const initialCheckInTime = initialPrefs.checkInReminderTime || '20:00';
  const [initCheckInH, initCheckInM] = initialCheckInTime.split(':');
  const [checkInEnabled, setCheckInEnabled] = useState(initialCheckInEnabled);
  const [checkInHour, setCheckInHour] = useState(initCheckInH || '20');
  const [checkInMinute, setCheckInMinute] = useState(initCheckInM || '00');
  const [timePickerTarget, setTimePickerTarget] = useState('reminder'); // 'reminder' | 'checkin'

  const [repeatType, setRepeatType] = useState(() => {
    const days = initialPrefs.dailyReminderDays || DAYS_OF_WEEK;
    if (days.length === 7) return 'Every Day';
    if (days.length === 5 && !days.includes('Sat') && !days.includes('Sun')) return 'Weekdays';
    if (days.length === 2 && days.includes('Sat') && days.includes('Sun')) return 'Weekends';
    return 'Custom Days';
  });
  const [customDays, setCustomDays] = useState(initialPrefs.dailyReminderDays || DAYS_OF_WEEK);
  const [message, setMessage] = useState(initialPrefs.dailyReminderMessage || PRESET_MESSAGES[0]);
  const [sound, setSound] = useState(initialPrefs.dailyReminderSound || 'Default');

  // Modal displays
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [tempHour, setTempHour] = useState('12');
  const [tempMinute, setTempMinute] = useState('00');
  const [tempAmPm, setTempAmPm] = useState('PM');
  
  const [showRepeatModal, setShowRepeatModal] = useState(false);
  const [showMessageModal, setShowMessageModal] = useState(false);
  const [showSoundModal, setShowSoundModal] = useState(false);
  
  // Custom message input state (for modal overlay)
  const [tempMessage, setTempMessage] = useState(message);
  const [isCustomMsgActive, setIsCustomMsgActive] = useState(() => !PRESET_MESSAGES.includes(message));

  // Saving states
  const [loading, setLoading] = useState(false);

  // Sync state if user changes (backend fetch completion)
  useEffect(() => {
    if (user?.notificationPrefs) {
      const p = user.notificationPrefs;
      setIsEnabled(p.dailyReminder ?? true);
      const [h, m] = (p.dailyReminderTime || '21:00').split(':');
      setHour(h || '21');
      setMinute(m || '00');
      setCustomDays(p.dailyReminderDays || DAYS_OF_WEEK);
      setMessage(p.dailyReminderMessage || PRESET_MESSAGES[0]);
      setSound(p.dailyReminderSound || 'Default');
    }
  }, [user]);

  // Compute actual repeat days based on chosen Repeat Type
  const activeDaysList = useMemo(() => {
    if (repeatType === 'Every Day') return DAYS_OF_WEEK;
    if (repeatType === 'Weekdays') return ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
    if (repeatType === 'Weekends') return ['Sat', 'Sun'];
    return customDays;
  }, [repeatType, customDays]);

  // Calculate Next Scheduled Reminder Time String
  const nextReminderText = useMemo(() => {
    if (!isEnabled) return 'No reminder scheduled.';
    if (repeatType === 'Custom Days' && customDays.length === 0) return 'No reminder scheduled (select a day).';

    const now = new Date();
    const hh = parseInt(hour, 10);
    const mm = parseInt(minute, 10);

    // Loop through next 7 days to find the first matching scheduled day
    for (let i = 0; i < 8; i++) {
      const testDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i, hh, mm, 0, 0);
      if (testDate > now) {
        const dayIdx = testDate.getDay(); // 0 = Sunday, 1 = Monday, etc.
        const dayAbbrMap = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
        const testDayAbbr = dayAbbrMap[dayIdx];

        let match = false;
        if (repeatType === 'Every Day') match = true;
        else if (repeatType === 'Weekdays') match = dayIdx >= 1 && dayIdx <= 5;
        else if (repeatType === 'Weekends') match = dayIdx === 0 || dayIdx === 6;
        else if (repeatType === 'Custom Days') match = customDays.includes(testDayAbbr);

        if (match) {
          const formattedTime = format12h(hour, minute);
          const prefix = i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : testDate.toLocaleDateString('en-US', { weekday: 'long' });
          return `${prefix} • ${formattedTime}`;
        }
      }
    }
    return 'No reminder scheduled.';
  }, [isEnabled, hour, minute, repeatType, customDays]);

  // Custom Days toggle handler
  const handleCustomDayToggle = (day) => {
    if (customDays.includes(day)) {
      setCustomDays(prev => prev.filter(d => d !== day));
    } else {
      setCustomDays(prev => [...prev, day]);
    }
  };

  // Check if any changes have been made (enables Save button)
  const isChanged = useMemo(() => {
    const isEnableChanged = isEnabled !== (initialPrefs.dailyReminder ?? true);
    const isTimeChanged = `${hour}:${minute}` !== (initialPrefs.dailyReminderTime || '21:00');
    
    // Check days change
    const initialDays = initialPrefs.dailyReminderDays || DAYS_OF_WEEK;
    const isDaysChanged = JSON.stringify([...activeDaysList].sort()) !== JSON.stringify([...initialDays].sort());
    
    const isMessageChanged = message !== (initialPrefs.dailyReminderMessage || PRESET_MESSAGES[0]);
    const isSoundChanged = sound !== (initialPrefs.dailyReminderSound || 'Default');

    return isEnableChanged || isTimeChanged || isDaysChanged || isMessageChanged || isSoundChanged;
  }, [isEnabled, hour, minute, activeDaysList, message, sound, initialPrefs]);

  // Validation conditions
  const isCustomDaysInvalid = repeatType === 'Custom Days' && customDays.length === 0;
  const isSaveDisabled = !isChanged || isCustomDaysInvalid || loading;

  const openTimePicker = () => {
    setTimePickerTarget('reminder');
    const hVal = parseInt(hour, 10);
    const mVal = parseInt(minute, 10);
    const ampm = hVal >= 12 ? 'PM' : 'AM';
    const displayH = hVal % 12 === 0 ? 12 : hVal % 12;
    setTempHour(displayH.toString());
    setTempMinute(mVal.toString().padStart(2, '0'));
    setTempAmPm(ampm);
    setShowTimePicker(true);
  };

  const openCheckInTimePicker = () => {
    setTimePickerTarget('checkin');
    const hVal = parseInt(checkInHour, 10);
    const mVal = parseInt(checkInMinute, 10);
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
    
    if (timePickerTarget === 'checkin') {
      setCheckInHour(finalH.toString().padStart(2, '0'));
      setCheckInMinute(m.toString().padStart(2, '0'));
    } else {
      setHour(finalH.toString().padStart(2, '0'));
      setMinute(m.toString().padStart(2, '0'));
    }
    setShowTimePicker(false);
  };

  const adjustTempHour = (amount) => {
    let h = parseInt(tempHour, 10);
    if (isNaN(h)) h = 12;
    h += amount;
    if (h > 12) h = 1;
    if (h < 1) h = 12;
    setTempHour(h.toString());
  };

  const adjustTempMinute = (amount) => {
    let m = parseInt(tempMinute, 10);
    if (isNaN(m)) m = 0;
    m += amount;
    if (m > 59) m = 0;
    if (m < 0) m = 59;
    setTempMinute(m.toString().padStart(2, '0'));
  };

  const handleTimePreset = (hStr, mStr, ampm) => {
    setTempHour(hStr);
    setTempMinute(mStr);
    setTempAmPm(ampm);
  };

  // Preset modal select confirmation
  const handleSelectMessageOption = (opt) => {
    if (opt === 'custom') {
      setIsCustomMsgActive(true);
    } else {
      setIsCustomMsgActive(false);
      setTempMessage(opt);
    }
  };

  const applyMessageSelection = () => {
    if (isCustomMsgActive && tempMessage.trim() === '') {
      dispatch(showToast({ message: 'Custom message cannot be blank.', type: 'error' }));
      return;
    }
    setMessage(tempMessage);
    setShowMessageModal(false);
  };

  // Reschedule and Save
  const handleSaveChanges = async () => {
    setLoading(true);
    
    const cleanTime = `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`;
    
    // 1. Reschedule Expense Logging Reminder Timer
    const rescheduleSuccess = await notificationService.scheduleDailyReminder(
      isEnabled,
      hour,
      minute,
      repeatType,
      activeDaysList,
      message,
      sound
    );

    // 2. Reschedule Daily Check-In Reminder Timer independently
    await notificationService.scheduleDailyCheckInReminder(
      checkInEnabled,
      checkInHour,
      checkInMinute
    );

    if (!rescheduleSuccess && isEnabled) {
      setLoading(false);
      return;
    }

    const cleanCheckInTime = `${checkInHour.toString().padStart(2, '0')}:${checkInMinute.toString().padStart(2, '0')}`;

    // Save configuration variables to backend database
    dispatch(
      updateProfile({
        notificationPrefs: {
          dailyReminder: isEnabled,
          dailyReminderTime: cleanTime,
          dailyReminderDays: activeDaysList,
          dailyReminderMessage: message,
          dailyReminderSound: sound,
          checkInReminder: checkInEnabled,
          checkInReminderTime: cleanCheckInTime,
        },
      })
    ).then((res) => {
      setLoading(false);
      if (!res.error) {
        dispatch(showToast({ message: 'Daily Reminder updated successfully! ⏰', type: 'success' }));
        navigation.goBack();
      } else {
        dispatch(showToast({ message: 'Failed to save configuration to server.', type: 'error' }));
      }
    });
  };

  // Dev-only trigger handler
  const handleSendTestNotification = async () => {
    if (Platform.OS === 'web') {
      dispatch(showToast({ message: 'Web Mock: Test notification scheduled in 5 seconds.', type: 'info' }));
    } else {
      dispatch(showToast({ message: 'Test notification will trigger in 5 seconds. Lock your screen!', type: 'info' }));
    }
    await notificationService.scheduleTestNotification(message);
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + spacing.base, borderBottomColor: colors.border }]}>
        <Pressable onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={colors.textPrimary} />
        </Pressable>
        <View style={{ flex: 1, marginLeft: spacing.base }}>
          <Text style={[styles.headerTitle, { fontFamily: typography.h3.fontFamily, fontSize: fontSize.lg, color: colors.textPrimary }]}>
            Daily Reminder
          </Text>
          <Text style={{ fontFamily: typography.caption.fontFamily, fontSize: fontSize.xs, color: colors.textMuted }}>
            Never miss tracking your daily expenses
          </Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={{ paddingHorizontal: spacing.xl, paddingBottom: insets.bottom + spacing['4xl'] }} showsVerticalScrollIndicator={false}>
        {/* Enable Reminder switch card */}
        <Card style={{ marginVertical: spacing.md }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <View style={{ flex: 1, marginRight: spacing.md }}>
              <Text style={{ fontFamily: typography.bodySemiBold.fontFamily, fontSize: fontSize.md, color: colors.textPrimary }}>
                Enable Daily Reminder
              </Text>
              <Text style={{ fontFamily: typography.caption.fontFamily, fontSize: fontSize.xs, color: colors.textMuted, marginTop: 2 }}>
                Get notified daily to log your transactions
              </Text>
            </View>
            <Switch
              value={isEnabled}
              onValueChange={setIsEnabled}
              trackColor={{ false: colors.border, true: colors.accent }}
              thumbColor="#FFFFFF"
            />
          </View>
        </Card>

        {/* Configurations layout (faded when reminders are disabled) */}
        <View style={{ opacity: isEnabled ? 1 : 0.45 }} pointerEvents={isEnabled ? 'auto' : 'none'}>
          
          {/* Next Reminder Box */}
          <View style={[styles.nextReminderBox, { borderColor: colors.border, backgroundColor: isEnabled ? `${colors.accent}08` : colors.surfaceElevated }]}>
            <Ionicons name="alarm-outline" size={20} color={isEnabled ? colors.accent : colors.textMuted} style={{ marginRight: spacing.sm }} />
            <View>
              <Text style={{ fontFamily: typography.caption.fontFamily, fontSize: 11, color: colors.textMuted, textTransform: 'uppercase', letterSpacing: 0.5 }}>
                Next Reminder
              </Text>
              <Text style={{ fontFamily: typography.bodySemiBold.fontFamily, fontSize: fontSize.sm, color: isEnabled ? colors.textPrimary : colors.textMuted, marginTop: 1 }}>
                {nextReminderText}
              </Text>
            </View>
          </View>

          {/* Time & Schedule Options list */}
          <Text style={[styles.groupHeader, { fontFamily: typography.captionMedium.fontFamily, fontSize: fontSize.xs, color: colors.textMuted }]}>
            SCHEDULE DETAILS
          </Text>
          
          <View style={[styles.cardGroup, { borderColor: colors.border, backgroundColor: colors.surface }]}>
            {/* Time Selection Row */}
            <Pressable onPress={openTimePicker} style={({ pressed }) => [styles.rowItem, { borderBottomColor: colors.border, opacity: pressed ? 0.7 : 1 }]}>
              <View style={[styles.rowIconWrapper, { backgroundColor: `${colors.accent}12` }]}>
                <Ionicons name="time" size={18} color={colors.accent} />
              </View>
              <Text style={[styles.rowLabel, { fontFamily: typography.bodyMedium.fontFamily, color: colors.textPrimary }]}>
                Reminder Time
              </Text>
              <Text style={[styles.rowVal, { fontFamily: typography.bodySemiBold.fontFamily, color: colors.accent }]}>
                {format12h(hour, minute)}
              </Text>
              <Ionicons name="chevron-forward" size={16} color={colors.textMuted} style={{ marginLeft: 4 }} />
            </Pressable>

            {/* Repeat Type Selection Row */}
            <Pressable onPress={() => setShowRepeatModal(true)} style={({ pressed }) => [styles.rowItem, { borderBottomColor: colors.border, opacity: pressed ? 0.7 : 1 }]}>
              <View style={[styles.rowIconWrapper, { backgroundColor: '#10b98112' }]}>
                <Ionicons name="repeat" size={18} color="#10b981" />
              </View>
              <Text style={[styles.rowLabel, { fontFamily: typography.bodyMedium.fontFamily, color: colors.textPrimary }]}>
                Repeat Schedule
              </Text>
              <Text style={[styles.rowVal, { fontFamily: typography.body.fontFamily, color: colors.textSecondary }]}>
                {repeatType}
              </Text>
              <Ionicons name="chevron-forward" size={16} color={colors.textMuted} style={{ marginLeft: 4 }} />
            </Pressable>

            {/* Custom Days Multi-select Sub-layout */}
            {repeatType === 'Custom Days' && (
              <View style={{ padding: spacing.md, backgroundColor: colors.surfaceElevated }}>
                <Text style={{ fontFamily: typography.caption.fontFamily, fontSize: fontSize.xs, color: colors.textMuted, marginBottom: spacing.sm }}>
                  Select weekdays for reminder prompts:
                </Text>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                  {DAYS_OF_WEEK.map((day) => {
                    const isSelected = customDays.includes(day);
                    return (
                      <Pressable
                        key={day}
                        onPress={() => handleCustomDayToggle(day)}
                        style={[
                          styles.dayCircle,
                          {
                            borderColor: isSelected ? colors.accent : colors.border,
                            backgroundColor: isSelected ? colors.accent : colors.surface,
                          }
                        ]}
                      >
                        <Text style={{ fontFamily: typography.bodySemiBold.fontFamily, fontSize: 12, color: isSelected ? colors.primary : colors.textPrimary }}>
                          {day.slice(0, 1)}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
                {isCustomDaysInvalid && (
                  <Text style={{ color: colors.danger, fontFamily: typography.caption.fontFamily, fontSize: 11, marginTop: spacing.xs }}>
                    ⚠️ Please select at least one day.
                  </Text>
                )}
              </View>
            )}

            {/* Notification Message Selector Row */}
            <Pressable onPress={() => { setTempMessage(message); setShowMessageModal(true); }} style={({ pressed }) => [styles.rowItem, { borderBottomColor: colors.border, opacity: pressed ? 0.7 : 1 }]}>
              <View style={[styles.rowIconWrapper, { backgroundColor: '#f59e0b12' }]}>
                <Ionicons name="chatbubble-ellipses" size={18} color="#f59e0b" />
              </View>
              <Text style={[styles.rowLabel, { fontFamily: typography.bodyMedium.fontFamily, color: colors.textPrimary }]}>
                Reminder Message
              </Text>
              <Text numberOfLines={1} style={[styles.rowVal, { flex: 1.5, fontFamily: typography.body.fontFamily, color: colors.textSecondary, textAlign: 'right' }]}>
                {message}
              </Text>
              <Ionicons name="chevron-forward" size={16} color={colors.textMuted} style={{ marginLeft: 4 }} />
            </Pressable>

            {/* Notification Sound Row */}
            <Pressable onPress={() => setShowSoundModal(true)} style={({ pressed }) => [styles.rowItem, { opacity: pressed ? 0.7 : 1 }]}>
              <View style={[styles.rowIconWrapper, { backgroundColor: '#8b5cf612' }]}>
                <Ionicons name="volume-high" size={18} color="#8b5cf6" />
              </View>
              <Text style={[styles.rowLabel, { fontFamily: typography.bodyMedium.fontFamily, color: colors.textPrimary }]}>
                Notification Sound
              </Text>
              <Text style={[styles.rowVal, { fontFamily: typography.body.fontFamily, color: colors.textSecondary }]}>
                {sound}
              </Text>
              <Ionicons name="chevron-forward" size={16} color={colors.textMuted} style={{ marginLeft: 4 }} />
            </Pressable>
          </View>

          {/* Realistic Notification Preview Section */}
          <Text style={[styles.groupHeader, { fontFamily: typography.captionMedium.fontFamily, fontSize: fontSize.xs, color: colors.textMuted, marginTop: spacing.xl }]}>
            SYSTEM PREVIEW
          </Text>

          {/* iOS / Android Native Style Card */}
          <View style={[styles.previewNotificationBox, { borderColor: colors.border, backgroundColor: colors.surfaceElevated }]}>
            <View style={styles.previewHeader}>
              <View style={styles.previewAppInfo}>
                <View style={[styles.previewAppIcon, { backgroundColor: colors.accent }]}>
                  <Text style={{ color: '#FFFFFF', fontWeight: 'bold', fontSize: 10 }}>F</Text>
                </View>
                <Text style={[styles.previewAppName, { fontFamily: typography.bodySemiBold.fontFamily, color: colors.textPrimary }]}>
                  Fyno
                </Text>
              </View>
              <Text style={[styles.previewTimeText, { fontFamily: typography.caption.fontFamily, color: colors.textMuted }]}>
                now
              </Text>
            </View>
            <Text style={[styles.previewTitleText, { fontFamily: typography.bodySemiBold.fontFamily, color: colors.textPrimary }]}>
              Fyno Reminder
            </Text>
            <Text style={[styles.previewBodyText, { fontFamily: typography.body.fontFamily, color: colors.textSecondary }]}>
              {message}
            </Text>
          </View>
        </View>

        {/* Development Test Trigger */}
        {__DEV__ && (
          <Button
            title="Send Test Notification (5s)"
            variant="secondary"
            onPress={handleSendTestNotification}
            style={{ marginTop: spacing.md }}
            icon="notifications"
          />
        )}

        {/* Save button layout */}
        <Button
          title="Save Changes"
          variant="accent"
          size="lg"
          loading={loading}
          disabled={isSaveDisabled}
          onPress={handleSaveChanges}
          style={{ marginTop: spacing.xl }}
        />
      </ScrollView>

      {/* Custom Time Picker Modal (Unified for Mobile & Web) */}
      {showTimePicker && (
        <Modal visible={showTimePicker} transparent animationType="slide" onRequestClose={() => setShowTimePicker(false)}>
          <Pressable style={styles.modalOverlay} onPress={() => setShowTimePicker(false)}>
            <View style={[styles.modalContent, { backgroundColor: colors.surface, borderTopLeftRadius: borderRadius['2xl'], borderTopRightRadius: borderRadius['2xl'], paddingBottom: spacing.xl }]}>
              <View style={[styles.modalHeader, { borderBottomColor: colors.border }]}>
                <Text style={{ color: colors.textPrimary, fontFamily: typography.h3.fontFamily, fontSize: fontSize.md }}>
                  Adjust Reminder Time
                </Text>
                <Pressable onPress={() => setShowTimePicker(false)} style={styles.closeBtn}>
                  <Ionicons name="close" size={24} color={colors.textPrimary} />
                </Pressable>
              </View>

              <View style={{ paddingHorizontal: spacing.xl, paddingVertical: spacing.md }}>
                {/* 12-Hour Selection Panel */}
                <View style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'center', marginVertical: spacing.md }}>
                  {/* Hours adjustment column */}
                  <View style={{ alignItems: 'center', marginHorizontal: spacing.md }}>
                    <Pressable onPress={() => adjustTempHour(1)} style={styles.adjustBtn}>
                      <Ionicons name="chevron-up" size={24} color={colors.accent} />
                    </Pressable>
                    <TextInput
                      value={tempHour}
                      onChangeText={(val) => {
                        const clean = val.replace(/\D/g, '');
                        if (clean === '') {
                          setTempHour('');
                          return;
                        }
                        const num = parseInt(clean, 10);
                        if (num >= 1 && num <= 12) setTempHour(num.toString());
                      }}
                      onBlur={() => {
                        if (tempHour === '' || parseInt(tempHour, 10) < 1 || parseInt(tempHour, 10) > 12) {
                          setTempHour('12');
                        }
                      }}
                      keyboardType="numeric"
                      maxLength={2}
                      style={[styles.webTimeInput, { borderColor: colors.border, color: colors.textPrimary, backgroundColor: colors.surfaceElevated }]}
                    />
                    <Pressable onPress={() => adjustTempHour(-1)} style={styles.adjustBtn}>
                      <Ionicons name="chevron-down" size={24} color={colors.accent} />
                    </Pressable>
                  </View>

                  <Text style={{ color: colors.textPrimary, fontSize: 32, fontWeight: '700', paddingBottom: spacing.md }}>:</Text>

                  {/* Minutes adjustment column */}
                  <View style={{ alignItems: 'center', marginHorizontal: spacing.md }}>
                    <Pressable onPress={() => adjustTempMinute(1)} style={styles.adjustBtn}>
                      <Ionicons name="chevron-up" size={24} color={colors.accent} />
                    </Pressable>
                    <TextInput
                      value={tempMinute}
                      onChangeText={(val) => {
                        const clean = val.replace(/\D/g, '');
                        if (clean === '') {
                          setTempMinute('');
                          return;
                        }
                        const num = parseInt(clean, 10);
                        if (num >= 0 && num <= 59) setTempMinute(num.toString().padStart(2, '0'));
                      }}
                      onBlur={() => {
                        if (tempMinute === '' || parseInt(tempMinute, 10) < 0 || parseInt(tempMinute, 10) > 59) {
                          setTempMinute('00');
                        }
                      }}
                      keyboardType="numeric"
                      maxLength={2}
                      style={[styles.webTimeInput, { borderColor: colors.border, color: colors.textPrimary, backgroundColor: colors.surfaceElevated }]}
                    />
                    <Pressable onPress={() => adjustTempMinute(-1)} style={styles.adjustBtn}>
                      <Ionicons name="chevron-down" size={24} color={colors.accent} />
                    </Pressable>
                  </View>

                  {/* AM/PM toggle stack */}
                  <View style={{ marginLeft: spacing.lg, gap: 8 }}>
                    {['AM', 'PM'].map((mode) => {
                      const isActive = tempAmPm === mode;
                      return (
                        <Pressable
                          key={mode}
                          onPress={() => setTempAmPm(mode)}
                          style={{
                            paddingVertical: 10,
                            paddingHorizontal: 16,
                            borderRadius: 8,
                            backgroundColor: isActive ? colors.accent : colors.surfaceElevated,
                            borderWidth: 1,
                            borderColor: isActive ? colors.accent : colors.border,
                            alignItems: 'center',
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

                {/* Presets */}
                <Text style={{ color: colors.textMuted, fontSize: 11, fontFamily: typography.captionMedium.fontFamily, textTransform: 'uppercase', marginBottom: spacing.sm, textAlign: 'center' }}>
                  Quick Presets
                </Text>
                <View style={{ flexDirection: 'row', justifyContent: 'center', flexWrap: 'wrap', gap: 6, marginBottom: spacing.md }}>
                  {[
                    { label: '8:00 AM', h: '8', m: '00', p: 'AM' },
                    { label: '9:00 AM', h: '9', m: '00', p: 'AM' },
                    { label: '12:00 PM', h: '12', m: '00', p: 'PM' },
                    { label: '8:00 PM', h: '8', m: '00', p: 'PM' },
                    { label: '9:00 PM', h: '9', m: '00', p: 'PM' },
                    { label: '10:00 PM', h: '10', m: '00', p: 'PM' }
                  ].map((preset) => {
                    const isPresetMatch = parseInt(tempHour, 10) === parseInt(preset.h, 10) && parseInt(tempMinute, 10) === parseInt(preset.m, 10) && tempAmPm === preset.p;
                    return (
                      <Pressable
                        key={preset.label}
                        onPress={() => handleTimePreset(preset.h, preset.m, preset.p)}
                        style={{
                          paddingVertical: 6,
                          paddingHorizontal: 12,
                          borderRadius: 16,
                          backgroundColor: isPresetMatch ? `${colors.accent}20` : colors.surfaceElevated,
                          borderWidth: 1,
                          borderColor: isPresetMatch ? colors.accent : colors.border,
                        }}
                      >
                        <Text style={{ color: isPresetMatch ? colors.accent : colors.textPrimary, fontFamily: typography.caption.fontFamily, fontSize: 11 }}>
                          {preset.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>

                {/* Actions */}
                <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md }}>
                  <Button title="Cancel" variant="secondary" onPress={() => setShowTimePicker(false)} style={{ flex: 1 }} />
                  <Button title="Confirm" variant="accent" onPress={confirmTimePicker} style={{ flex: 1 }} />
                </View>
              </View>
            </View>
          </Pressable>
        </Modal>
      )}

      {/* Repeat Schedule Type selection Modal */}
      <Modal visible={showRepeatModal} transparent animationType="slide" onRequestClose={() => setShowRepeatModal(false)}>
        <Pressable style={styles.modalOverlay} onPress={() => setShowRepeatModal(false)}>
          <View style={[styles.modalContent, { backgroundColor: colors.surface, borderTopLeftRadius: borderRadius['2xl'], borderTopRightRadius: borderRadius['2xl'], paddingBottom: spacing['2xl'] }]}>
            <View style={[styles.modalHeader, { borderBottomColor: colors.border }]}>
              <Text style={{ color: colors.textPrimary, fontFamily: typography.h3.fontFamily, fontSize: fontSize.md }}>
                Repeat Schedule
              </Text>
              <Pressable onPress={() => setShowRepeatModal(false)} style={styles.closeBtn}>
                <Ionicons name="close" size={24} color={colors.textPrimary} />
              </Pressable>
            </View>
            <View style={{ paddingHorizontal: spacing.xl, paddingVertical: spacing.md }}>
              {REPEAT_OPTIONS.map((opt) => {
                const isSelected = repeatType === opt;
                return (
                  <Pressable
                    key={opt}
                    onPress={() => { setRepeatType(opt); setShowRepeatModal(false); }}
                    style={[styles.modalOptionItem, { borderBottomColor: colors.border }]}
                  >
                    <Text style={{ color: isSelected ? colors.accent : colors.textPrimary, fontFamily: isSelected ? typography.bodySemiBold.fontFamily : typography.body.fontFamily, fontSize: fontSize.md }}>
                      {opt}
                    </Text>
                    {isSelected && <Ionicons name="checkmark" size={20} color={colors.accent} />}
                  </Pressable>
                );
              })}
            </View>
          </View>
        </Pressable>
      </Modal>

      {/* Preset / Custom Messages selection Modal */}
      <Modal visible={showMessageModal} transparent animationType="slide" onRequestClose={() => setShowMessageModal(false)}>
        <Pressable style={styles.modalOverlay} onPress={() => setShowMessageModal(false)}>
          <View style={[styles.modalContent, { backgroundColor: colors.surface, borderTopLeftRadius: borderRadius['2xl'], borderTopRightRadius: borderRadius['2xl'], paddingBottom: insets.bottom + spacing.xl }]}>
            <View style={[styles.modalHeader, { borderBottomColor: colors.border }]}>
              <Text style={{ color: colors.textPrimary, fontFamily: typography.h3.fontFamily, fontSize: fontSize.md }}>
                Reminder Message
              </Text>
              <Pressable onPress={() => setShowMessageModal(false)} style={styles.closeBtn}>
                <Ionicons name="close" size={24} color={colors.textPrimary} />
              </Pressable>
            </View>
            <ScrollView style={{ paddingHorizontal: spacing.xl, paddingVertical: spacing.md, maxHeight: 400 }} keyboardShouldPersistTaps="handled">
              
              {/* Presets checklist */}
              {PRESET_MESSAGES.map((preset) => {
                const isSelected = !isCustomMsgActive && tempMessage === preset;
                return (
                  <Pressable
                    key={preset}
                    onPress={() => handleSelectMessageOption(preset)}
                    style={[styles.modalOptionItem, { borderBottomColor: colors.border }]}
                  >
                    <Text style={{ flex: 1, color: isSelected ? colors.accent : colors.textPrimary, fontFamily: typography.body.fontFamily, fontSize: fontSize.sm, marginRight: spacing.sm }}>
                      {preset}
                    </Text>
                    <Ionicons name={isSelected ? "radio-button-on" : "radio-button-off"} size={20} color={isSelected ? colors.accent : colors.textMuted} />
                  </Pressable>
                );
              })}

              {/* Custom message row option */}
              <Pressable
                onPress={() => handleSelectMessageOption('custom')}
                style={[styles.modalOptionItem, { borderBottomColor: colors.border }]}
              >
                <Text style={{ color: isCustomMsgActive ? colors.accent : colors.textPrimary, fontFamily: typography.body.fontFamily, fontSize: fontSize.sm }}>
                  Write Custom Message...
                </Text>
                <Ionicons name={isCustomMsgActive ? "radio-button-on" : "radio-button-off"} size={20} color={isCustomMsgActive ? colors.accent : colors.textMuted} />
              </Pressable>

              {isCustomMsgActive && (
                <View style={{ marginTop: spacing.md, marginBottom: spacing.md }}>
                  <TextInput
                    value={tempMessage}
                    onChangeText={(val) => {
                      if (val.length <= 100) setTempMessage(val);
                    }}
                    placeholder="Enter custom notification message..."
                    placeholderTextColor={colors.textMuted}
                    maxLength={100}
                    multiline
                    style={[
                      styles.customMsgInput,
                      { borderColor: colors.border, color: colors.textPrimary, backgroundColor: colors.surfaceElevated }
                    ]}
                  />
                  <Text style={{ color: colors.textMuted, fontSize: 10, textAlign: 'right', marginTop: 4 }}>
                    {tempMessage.length}/100 characters
                  </Text>
                </View>
              )}

              <Button title="Apply Message" onPress={applyMessageSelection} style={{ marginTop: spacing.md }} />
            </ScrollView>
          </View>
        </Pressable>
      </Modal>

      {/* Sound selection Modal */}
      <Modal visible={showSoundModal} transparent animationType="slide" onRequestClose={() => setShowSoundModal(false)}>
        <Pressable style={styles.modalOverlay} onPress={() => setShowSoundModal(false)}>
          <View style={[styles.modalContent, { backgroundColor: colors.surface, borderTopLeftRadius: borderRadius['2xl'], borderTopRightRadius: borderRadius['2xl'], paddingBottom: spacing['2xl'] }]}>
            <View style={[styles.modalHeader, { borderBottomColor: colors.border }]}>
              <Text style={{ color: colors.textPrimary, fontFamily: typography.h3.fontFamily, fontSize: fontSize.md }}>
                Notification Sound
              </Text>
              <Pressable onPress={() => setShowSoundModal(false)} style={styles.closeBtn}>
                <Ionicons name="close" size={24} color={colors.textPrimary} />
              </Pressable>
            </View>
            <View style={{ paddingHorizontal: spacing.xl, paddingVertical: spacing.md }}>
              {SOUND_OPTIONS.map((opt) => {
                const isSelected = sound === opt;
                return (
                  <Pressable
                    key={opt}
                    onPress={() => { setSound(opt); setShowSoundModal(false); }}
                    style={[styles.modalOptionItem, { borderBottomColor: colors.border }]}
                  >
                    <Text style={{ color: isSelected ? colors.accent : colors.textPrimary, fontFamily: isSelected ? typography.bodySemiBold.fontFamily : typography.body.fontFamily, fontSize: fontSize.md }}>
                      {opt}
                    </Text>
                    {isSelected && <Ionicons name="checkmark" size={20} color={colors.accent} />}
                  </Pressable>
                );
              })}
            </View>
          </View>
        </Pressable>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 16,
    borderBottomWidth: 1,
  },
  backBtn: { padding: 4 },
  headerTitle: { fontWeight: '600' },
  nextReminderBox: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 16,
    borderWidth: 1.5,
    marginVertical: 12,
  },
  groupHeader: {
    fontWeight: '700',
    letterSpacing: 1,
    marginTop: 20,
    marginBottom: 8,
    paddingLeft: 4,
  },
  cardGroup: {
    borderRadius: 16,
    borderWidth: 1,
    overflow: 'hidden',
  },
  rowItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 0.5,
  },
  rowIconWrapper: {
    width: 30,
    height: 30,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  rowLabel: {
    flex: 1,
    fontSize: 14,
  },
  rowVal: {
    fontSize: 14,
    textAlign: 'right',
  },
  dayCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1.5,
    justifyContent: 'center',
    alignItems: 'center',
  },
  previewNotificationBox: {
    borderWidth: 1.5,
    borderRadius: 16,
    padding: 16,
    marginBottom: 20,
  },
  previewHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  previewAppInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  previewAppIcon: {
    width: 18,
    height: 18,
    borderRadius: 4,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 6,
  },
  previewAppName: {
    fontSize: 12,
    fontWeight: '600',
  },
  previewTimeText: {
    fontSize: 11,
  },
  previewTitleText: {
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 2,
  },
  previewBodyText: {
    fontSize: 13,
    lineHeight: 18,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    overflow: 'hidden',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 0.5,
  },
  closeBtn: {
    padding: 4,
  },
  modalOptionItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: 0.5,
  },
  webTimeInput: {
    width: 70,
    height: 50,
    borderWidth: 1.5,
    borderRadius: 10,
    textAlign: 'center',
    fontSize: 20,
    fontWeight: '700',
  },
  customMsgInput: {
    borderWidth: 1.5,
    borderRadius: 10,
    padding: 12,
    fontSize: 14,
    height: 80,
    textAlignVertical: 'top',
  },
  adjustBtn: {
    padding: 6,
    justifyContent: 'center',
    alignItems: 'center',
  },
});

export default DailyReminderScreen;
