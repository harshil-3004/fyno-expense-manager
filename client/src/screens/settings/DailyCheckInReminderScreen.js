import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Switch,
  ScrollView,
  Modal,
  TextInput,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useDispatch, useSelector } from 'react-redux';
import { useTheme } from '../../theme';
import { updateProfile } from '../../redux/slices/authSlice';
import { showToast } from '../../redux/slices/uiSlice';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import * as notificationService from '../../services/notificationService';

// 12-hour format helper
const format12h = (hStr, mStr) => {
  const h = parseInt(hStr, 10);
  const m = parseInt(mStr, 10);
  if (isNaN(h) || isNaN(m)) return '08:00 PM';
  const ampm = h >= 12 ? 'PM' : 'AM';
  const displayH = h % 12 === 0 ? 12 : h % 12;
  const displayM = m.toString().padStart(2, '0');
  return `${displayH}:${displayM} ${ampm}`;
};

const DailyCheckInReminderScreen = ({ navigation }) => {
  const { colors, spacing, typography, fontSize, borderRadius } = useTheme();
  const insets = useSafeAreaInsets();
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);

  const initialPrefs = user?.notificationPrefs || {};
  const initialCheckInEnabled = initialPrefs.checkInReminder ?? true;
  const initialCheckInTime = initialPrefs.checkInReminderTime || '20:00';
  const [initH, initM] = initialCheckInTime.split(':');

  const [isEnabled, setIsEnabled] = useState(initialCheckInEnabled);
  const [hour, setHour] = useState(initH || '20');
  const [minute, setMinute] = useState(initM || '00');
  const [loading, setLoading] = useState(false);

  // Time picker modal state
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [tempHour, setTempHour] = useState('08');
  const [tempMinute, setTempMinute] = useState('00');
  const [tempAmPm, setTempAmPm] = useState('PM');

  useEffect(() => {
    if (user?.notificationPrefs) {
      const p = user.notificationPrefs;
      setIsEnabled(p.checkInReminder ?? true);
      const [h, m] = (p.checkInReminderTime || '20:00').split(':');
      setHour(h || '20');
      setMinute(m || '00');
    }
  }, [user]);

  const openTimePicker = () => {
    const hVal = parseInt(hour, 10);
    const mVal = parseInt(minute, 10);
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

    setHour(finalH.toString().padStart(2, '0'));
    setMinute(m.toString().padStart(2, '0'));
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

  const handleSaveChanges = async () => {
    setLoading(true);
    const cleanTime = `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`;

    await notificationService.scheduleDailyCheckInReminder(isEnabled, hour, minute);

    dispatch(
      updateProfile({
        notificationPrefs: {
          ...user?.notificationPrefs,
          checkInReminder: isEnabled,
          checkInReminderTime: cleanTime,
        },
      })
    ).then((res) => {
      setLoading(false);
      if (!res.error) {
        dispatch(showToast({ message: 'Daily Check-In notification settings saved 🤖', type: 'success' }));
        navigation.goBack();
      } else {
        dispatch(showToast({ message: 'Failed to save configuration.', type: 'error' }));
      }
    });
  };

  const handleSendTestNotification = async () => {
    dispatch(showToast({ message: 'Test check-in notification will trigger in 5 seconds ⏰', type: 'info' }));
    await notificationService.scheduleTestNotification(
      'How was your spending today? Take 30 seconds to help Fynn understand your financial habits.',
      'DailyCheckIn'
    );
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
            Daily Check-In Notification
          </Text>
          <Text style={{ fontFamily: typography.caption.fontFamily, fontSize: fontSize.xs, color: colors.textMuted }}>
            Separate timer for daily spending reflection
          </Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={{ paddingHorizontal: spacing.xl, paddingBottom: insets.bottom + spacing['4xl'] }} showsVerticalScrollIndicator={false}>
        {/* Switch card */}
        <Card style={{ marginVertical: spacing.md, backgroundColor: colors.surfaceElevated, borderColor: colors.border }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <View style={{ flex: 1, marginRight: spacing.md }}>
              <Text style={{ fontFamily: typography.bodySemiBold.fontFamily, fontSize: fontSize.md, color: colors.textPrimary }}>
                Enable Check-In Notification
              </Text>
              <Text style={{ fontFamily: typography.caption.fontFamily, fontSize: fontSize.xs, color: colors.textMuted, marginTop: 2 }}>
                Prompt every day to reflect on financial habits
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

        {/* Configurations layout */}
        <View style={{ opacity: isEnabled ? 1 : 0.45 }} pointerEvents={isEnabled ? 'auto' : 'none'}>
          {/* Scheduled Delivery Time */}
          <Text style={[styles.groupHeader, { fontFamily: typography.captionMedium.fontFamily, fontSize: fontSize.xs, color: colors.textMuted }]}>
            NOTIFICATION TIMER
          </Text>

          <Card style={{ backgroundColor: colors.surfaceElevated, borderColor: colors.border, marginBottom: spacing.lg }}>
            <Pressable onPress={openTimePicker} style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 6 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <View style={[styles.iconWrapper, { backgroundColor: `${colors.accent}15` }]}>
                  <Ionicons name="time-outline" size={20} color={colors.accentDark} />
                </View>
                <View style={{ marginLeft: 12 }}>
                  <Text style={{ fontFamily: typography.bodySemiBold.fontFamily, fontSize: fontSize.sm, color: colors.textPrimary }}>
                    Daily Check-In Delivery Time
                  </Text>
                  <Text style={{ fontFamily: typography.caption.fontFamily, fontSize: 11, color: colors.textMuted, marginTop: 1 }}>
                    Independent from daily expense logging timer
                  </Text>
                </View>
              </View>

              <Text style={{ fontFamily: typography.bodySemiBold.fontFamily, fontSize: fontSize.md, color: colors.accentDark }}>
                {format12h(hour, minute)}
              </Text>
            </Pressable>
          </Card>

          {/* Test & Manual Launch Actions */}
          <Text style={[styles.groupHeader, { fontFamily: typography.captionMedium.fontFamily, fontSize: fontSize.xs, color: colors.textMuted }]}>
            TEST & QUICK LAUNCH
          </Text>

          <Card style={{ backgroundColor: colors.surfaceElevated, borderColor: colors.border, gap: 12, marginBottom: spacing.xl }}>
            <Pressable
              onPress={() => navigation.navigate('DailyCheckIn')}
              style={styles.actionRow}
            >
              <View style={[styles.iconWrapper, { backgroundColor: `${colors.success}15` }]}>
                <Ionicons name="calendar-outline" size={18} color={colors.success} />
              </View>
              <View style={{ flex: 1, marginLeft: 10 }}>
                <Text style={{ fontFamily: typography.bodySemiBold.fontFamily, fontSize: fontSize.xs, color: colors.textPrimary }}>
                  Start Today's Check-In Now
                </Text>
                <Text style={{ fontFamily: typography.caption.fontFamily, fontSize: 11, color: colors.textMuted }}>
                  Launch Check-In screen manually
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
            </Pressable>

            <Pressable
              onPress={handleSendTestNotification}
              style={styles.actionRow}
            >
              <View style={[styles.iconWrapper, { backgroundColor: `${colors.accent}15` }]}>
                <Ionicons name="notifications-outline" size={18} color={colors.accentDark} />
              </View>
              <View style={{ flex: 1, marginLeft: 10 }}>
                <Text style={{ fontFamily: typography.bodySemiBold.fontFamily, fontSize: fontSize.xs, color: colors.textPrimary }}>
                  Send Test Check-In Notification (5s)
                </Text>
                <Text style={{ fontFamily: typography.caption.fontFamily, fontSize: 11, color: colors.textMuted }}>
                  Simulate notification delivery
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
            </Pressable>
          </Card>
        </View>

        {/* Save button */}
        <Button
          title="Save Timer Settings"
          variant="accent"
          size="lg"
          loading={loading}
          onPress={handleSaveChanges}
          style={{ marginTop: spacing.md }}
        />
      </ScrollView>

      {/* Time Picker Modal */}
      {showTimePicker && (
        <Modal visible={showTimePicker} transparent animationType="slide" onRequestClose={() => setShowTimePicker(false)}>
          <Pressable style={styles.modalOverlay} onPress={() => setShowTimePicker(false)}>
            <View style={[styles.modalContent, { backgroundColor: colors.surface, borderTopLeftRadius: borderRadius['2xl'], borderTopRightRadius: borderRadius['2xl'], paddingBottom: spacing.xl }]}>
              <View style={[styles.modalHeader, { borderBottomColor: colors.border }]}>
                <Text style={{ color: colors.textPrimary, fontFamily: typography.h3.fontFamily, fontSize: fontSize.md }}>
                  Check-In Delivery Time
                </Text>
                <Pressable onPress={() => setShowTimePicker(false)} style={styles.closeBtn}>
                  <Ionicons name="close" size={24} color={colors.textPrimary} />
                </Pressable>
              </View>

              <View style={{ paddingHorizontal: spacing.xl, paddingVertical: spacing.md }}>
                <View style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'center', marginVertical: spacing.md }}>
                  <View style={{ alignItems: 'center', marginHorizontal: spacing.md }}>
                    <Pressable onPress={() => adjustTempHour(1)} style={styles.adjustBtn}>
                      <Ionicons name="chevron-up" size={24} color={colors.accent} />
                    </Pressable>
                    <TextInput
                      value={tempHour}
                      onChangeText={(val) => {
                        const clean = val.replace(/\D/g, '');
                        if (clean === '') { setTempHour(''); return; }
                        const num = parseInt(clean, 10);
                        if (num >= 1 && num <= 12) setTempHour(num.toString());
                      }}
                      onBlur={() => {
                        if (tempHour === '' || parseInt(tempHour, 10) < 1 || parseInt(tempHour, 10) > 12) setTempHour('12');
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

                  <View style={{ alignItems: 'center', marginHorizontal: spacing.md }}>
                    <Pressable onPress={() => adjustTempMinute(1)} style={styles.adjustBtn}>
                      <Ionicons name="chevron-up" size={24} color={colors.accent} />
                    </Pressable>
                    <TextInput
                      value={tempMinute}
                      onChangeText={(val) => {
                        const clean = val.replace(/\D/g, '');
                        if (clean === '') { setTempMinute(''); return; }
                        const num = parseInt(clean, 10);
                        if (num >= 0 && num <= 59) setTempMinute(num.toString().padStart(2, '0'));
                      }}
                      onBlur={() => {
                        if (tempMinute === '' || parseInt(tempMinute, 10) < 0 || parseInt(tempMinute, 10) > 59) setTempMinute('00');
                      }}
                      keyboardType="numeric"
                      maxLength={2}
                      style={[styles.webTimeInput, { borderColor: colors.border, color: colors.textPrimary, backgroundColor: colors.surfaceElevated }]}
                    />
                    <Pressable onPress={() => adjustTempMinute(-1)} style={styles.adjustBtn}>
                      <Ionicons name="chevron-down" size={24} color={colors.accent} />
                    </Pressable>
                  </View>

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

                <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md }}>
                  <Button title="Cancel" variant="secondary" onPress={() => setShowTimePicker(false)} style={{ flex: 1 }} />
                  <Button title="Confirm" variant="accent" onPress={confirmTimePicker} style={{ flex: 1 }} />
                </View>
              </View>
            </View>
          </Pressable>
        </Modal>
      )}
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
  groupHeader: {
    textTransform: 'uppercase',
    letterSpacing: 1.2,
    marginBottom: 8,
    marginTop: 12,
  },
  iconWrapper: {
    width: 38,
    height: 38,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 4,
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
  adjustBtn: { padding: 4 },
  webTimeInput: {
    width: 54,
    height: 48,
    borderRadius: 10,
    borderWidth: 1,
    textAlign: 'center',
    fontSize: 20,
    fontWeight: '700',
  },
});

export default DailyCheckInReminderScreen;
