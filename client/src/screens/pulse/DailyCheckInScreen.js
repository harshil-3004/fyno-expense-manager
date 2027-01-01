import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  TextInput,
  Animated,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useDispatch } from 'react-redux';
import { useTheme } from '../../theme';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import { showToast } from '../../redux/slices/uiSlice';

const MOOD_OPTIONS = [
  { id: 'excellent', emoji: '😁', label: 'Excellent', color: '#10B981', desc: 'Well under budget & feeling great!' },
  { id: 'good', emoji: '🙂', label: 'Good', color: '#3B82F6', desc: 'Normal spending, stayed on track.' },
  { id: 'okay', emoji: '😐', label: 'Okay', color: '#F59E0B', desc: 'Average day, minor extras.' },
  { id: 'overspent', emoji: '😟', label: 'Overspent', color: '#F97316', desc: 'Spent more than planned today.' },
  { id: 'need_help', emoji: '😫', label: 'Need Help', color: '#EF4444', desc: 'Unexpected heavy expense.' },
];

const getTodayDateKey = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
};

const DailyCheckInScreen = ({ navigation }) => {
  const { colors, spacing, typography, fontSize, borderRadius, shadows } = useTheme();
  const insets = useSafeAreaInsets();
  const dispatch = useDispatch();

  const [selectedMood, setSelectedMood] = useState(null);
  const [noteText, setNoteText] = useState('');
  const [isCompletedToday, setIsCompletedToday] = useState(false);
  const [todayRecord, setTodayRecord] = useState(null);
  const [isSubmittedSuccess, setIsSubmittedSuccess] = useState(false);
  const [loading, setLoading] = useState(true);

  const scaleAnim = useRef(new Animated.Value(0.9)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  const todayKey = getTodayDateKey();

  // Check if today's check-in is already saved
  const checkTodayStatus = useCallback(async () => {
    try {
      const storedItem = await AsyncStorage.getItem(`@fyno_daily_checkin_${todayKey}`);
      if (storedItem) {
        const parsed = JSON.parse(storedItem);
        setTodayRecord(parsed);
        setIsCompletedToday(true);
      }
    } catch (e) {
      console.warn('Error reading check-in status:', e.message);
    } finally {
      setLoading(false);
    }
  }, [todayKey]);

  useEffect(() => {
    checkTodayStatus();
  }, [checkTodayStatus]);

  const handleSubmit = async () => {
    if (!selectedMood) {
      dispatch(showToast({ message: 'Please select how your spending was today.', type: 'warning' }));
      return;
    }

    const moodObj = MOOD_OPTIONS.find((m) => m.id === selectedMood);

    const record = {
      dateKey: todayKey,
      timestamp: new Date().toISOString(),
      moodId: moodObj.id,
      moodLabel: moodObj.label,
      moodEmoji: moodObj.emoji,
      note: noteText.trim(),
    };

    try {
      // 1. Save today's record
      await AsyncStorage.setItem(`@fyno_daily_checkin_${todayKey}`, JSON.stringify(record));

      // 2. Append to overall check-in history
      const historyStr = await AsyncStorage.getItem('@fyno_checkins_history');
      let historyList = [];
      if (historyStr) {
        try { historyList = JSON.parse(historyStr); } catch (e) {}
      }
      historyList.unshift(record);
      await AsyncStorage.setItem('@fyno_checkins_history', JSON.stringify(historyList));

      setTodayRecord(record);
      setIsSubmittedSuccess(true);

      // Trigger success animation
      Animated.parallel([
        Animated.spring(scaleAnim, { toValue: 1, friction: 6, useNativeDriver: true }),
        Animated.timing(fadeAnim, { toValue: 1, duration: 400, useNativeDriver: true }),
      ]).start();

      dispatch(showToast({ message: 'Check-in completed 🎉', type: 'success' }));

      // Automatically return to Home (Pulse) screen after 1.5 seconds
      setTimeout(() => {
        navigation.navigate('Tabs', { screen: 'Pulse' });
      }, 1600);
    } catch (e) {
      dispatch(showToast({ message: 'Failed to submit check-in.', type: 'danger' }));
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Top Header */}
      <View style={[styles.header, { paddingTop: insets.top + spacing.sm, borderBottomColor: colors.border }]}>
        <Pressable onPress={() => navigation.navigate('Tabs', { screen: 'Pulse' })} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={colors.textPrimary} />
        </Pressable>
        <Text style={[styles.headerTitle, { fontFamily: typography.h3.fontFamily, fontSize: fontSize.md, color: colors.textPrimary }]}>
          Daily Spending Check-In
        </Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView
        contentContainerStyle={{ paddingHorizontal: spacing.xl, paddingBottom: insets.bottom + spacing['5xl'], paddingTop: spacing.lg }}
        showsVerticalScrollIndicator={false}
      >
        {/* SUCCESS SUBMISSION SCREEN */}
        {isSubmittedSuccess ? (
          <Animated.View style={[styles.successBox, { opacity: fadeAnim, transform: [{ scale: scaleAnim }] }]}>
            <Card style={[styles.successCard, { backgroundColor: colors.surfaceElevated, borderColor: colors.accent, borderRadius: borderRadius.xl || 20 }]}>
              <Text style={{ fontSize: 48, textAlign: 'center', marginBottom: 12 }}>🎉</Text>
              <Text style={{ fontFamily: typography.h2.fontFamily, fontSize: fontSize.lg, color: colors.textPrimary, textAlign: 'center', marginBottom: 8 }}>
                Check-In Complete!
              </Text>
              <Text style={{ fontFamily: typography.body.fontFamily, fontSize: fontSize.xs, color: colors.textSecondary, textAlign: 'center', lineHeight: 20, marginBottom: 16 }}>
                "Thanks! Fynn will use today's check-in to improve your future financial reviews."
              </Text>
              <Text style={{ fontFamily: typography.caption.fontFamily, fontSize: 11, color: colors.textMuted, textAlign: 'center' }}>
                Returning to Home screen...
              </Text>
            </Card>
          </Animated.View>
        ) : isCompletedToday && todayRecord ? (
          /* TODAY ALREADY COMPLETED (READ-ONLY STATE) */
          <View>
            <Card style={[styles.completedCard, { backgroundColor: colors.surfaceElevated, borderColor: colors.border, borderRadius: borderRadius.xl || 20 }]}>
              <View style={[styles.completedBadge, { backgroundColor: `${colors.success}15` }]}>
                <Text style={{ fontFamily: typography.captionMedium.fontFamily, fontSize: 11, color: colors.success }}>
                  Today's Check-In Completed 🎉
                </Text>
              </View>

              <View style={{ alignItems: 'center', marginVertical: 16 }}>
                <Text style={{ fontSize: 52, marginBottom: 8 }}>{todayRecord.moodEmoji}</Text>
                <Text style={{ fontFamily: typography.h2.fontFamily, fontSize: fontSize.md, color: colors.textPrimary }}>
                  {todayRecord.moodLabel}
                </Text>
                {todayRecord.note ? (
                  <View style={[styles.recordedNoteBox, { backgroundColor: colors.background, borderColor: colors.border }]}>
                    <Text style={{ fontFamily: typography.body.fontFamily, fontSize: fontSize.xs, color: colors.textSecondary, fontStyle: 'italic' }}>
                      "{todayRecord.note}"
                    </Text>
                  </View>
                ) : null}
              </View>

              <Text style={{ fontFamily: typography.body.fontFamily, fontSize: fontSize.xs, color: colors.textMuted, textAlign: 'center', marginBottom: 20, lineHeight: 18 }}>
                You've already completed your spending check-in for today. Come back tomorrow for the next check-in!
              </Text>

              <Button
                title="Return to Home Screen"
                onPress={() => navigation.navigate('Tabs', { screen: 'Pulse' })}
                variant="accent"
                size="md"
              />
            </Card>
          </View>
        ) : (
          /* FORM ENTRY FLOW */
          <View>
            {/* Title & Subtitle */}
            <View style={{ marginBottom: spacing.xl }}>
              <Text style={[styles.screenTitle, { fontFamily: typography.h2.fontFamily, fontSize: fontSize.xl, color: colors.textPrimary }]}>
                How was your spending today?
              </Text>
              <Text style={{ fontFamily: typography.body.fontFamily, fontSize: fontSize.xs, color: colors.textSecondary, marginTop: 4 }}>
                Your answer helps Fynn provide better financial insights.
              </Text>
            </View>

            {/* Mood Options Grid */}
            <View style={{ gap: spacing.md, marginBottom: spacing.xl }}>
              {MOOD_OPTIONS.map((mood) => {
                const isSelected = selectedMood === mood.id;
                return (
                  <Pressable key={mood.id} onPress={() => setSelectedMood(mood.id)}>
                    <Card
                      style={[
                        styles.moodTile,
                        {
                          backgroundColor: isSelected ? `${mood.color}15` : colors.surfaceElevated,
                          borderColor: isSelected ? mood.color : colors.border,
                          borderWidth: isSelected ? 2 : 1,
                        },
                      ]}
                    >
                      <Text style={{ fontSize: 32, marginRight: 14 }}>{mood.emoji}</Text>
                      <View style={{ flex: 1 }}>
                        <Text style={{ fontFamily: typography.bodySemiBold.fontFamily, fontSize: fontSize.md, color: colors.textPrimary }}>
                          {mood.label}
                        </Text>
                        <Text style={{ fontFamily: typography.caption.fontFamily, fontSize: 11, color: colors.textSecondary, marginTop: 2 }}>
                          {mood.desc}
                        </Text>
                      </View>
                      <View style={[styles.radioDot, { borderColor: isSelected ? mood.color : colors.textMuted, backgroundColor: isSelected ? mood.color : 'transparent' }]}>
                        {isSelected && <Ionicons name="checkmark" size={12} color="#FFFFFF" />}
                      </View>
                    </Card>
                  </Pressable>
                );
              })}
            </View>

            {/* Optional Note */}
            <View style={{ marginBottom: spacing.xl }}>
              <Text style={{ fontFamily: typography.captionMedium.fontFamily, fontSize: fontSize.xs, color: colors.textMuted, marginBottom: 8, textTransform: 'uppercase', letterSpacing: 0.8 }}>
                Optional Note
              </Text>
              <TextInput
                style={[
                  styles.noteInput,
                  {
                    backgroundColor: colors.surfaceElevated,
                    color: colors.textPrimary,
                    borderColor: colors.border,
                    borderRadius: borderRadius.md || 12,
                  },
                ]}
                placeholder="What happened today? (e.g., Ate out with friends, Unexpected expense)"
                placeholderTextColor={colors.textMuted}
                multiline
                numberOfLines={3}
                value={noteText}
                onChangeText={setNoteText}
              />
            </View>

            {/* Submit Button */}
            <Button
              title="Submit Check-In"
              onPress={handleSubmit}
              variant="accent"
              size="lg"
              disabled={!selectedMood}
            />
          </View>
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 14,
    borderBottomWidth: 1,
  },
  backBtn: { padding: 4 },
  headerTitle: { fontWeight: '600' },
  screenTitle: { fontWeight: '700' },
  moodTile: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 16,
  },
  radioDot: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    justifyContent: 'center',
    alignItems: 'center',
  },
  noteInput: {
    padding: 14,
    borderWidth: 1,
    fontSize: 14,
    minHeight: 80,
    textAlignVertical: 'top',
  },
  successBox: {
    marginVertical: 30,
  },
  successCard: {
    padding: 24,
    borderWidth: 1.5,
  },
  completedCard: {
    padding: 24,
    borderWidth: 1,
  },
  completedBadge: {
    alignSelf: 'center',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 14,
  },
  recordedNoteBox: {
    marginTop: 12,
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    width: '100%',
  },
});

export default DailyCheckInScreen;
