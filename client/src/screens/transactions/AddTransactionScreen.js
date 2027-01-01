import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  TextInput,
  ScrollView,
  Pressable,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Animated,
  Modal,
} from 'react-native';
import { useTheme } from '../../theme';
import { useDispatch, useSelector } from 'react-redux';
import { createExpense } from '../../redux/slices/expenseSlice';
import { createIncome } from '../../redux/slices/incomeSlice';
import { showToast } from '../../redux/slices/uiSlice';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CATEGORIES } from '../../constants/categories';
import { Ionicons } from '@expo/vector-icons';
import appSettingsService from '../../services/appSettingsService';
import AlertModal from '../../components/ui/AlertModal';
import VoiceService from '../../services/VoiceService';
import { parseNaturalLanguageTransaction } from '../../utils/nlpParser';
import BottomSheet from '../../components/ui/BottomSheet';
import Button from '../../components/ui/Button';

// Income categories matching server model schema enum values
const INCOME_CATEGORIES = [
  { id: 'Salary', label: 'Salary', emoji: '💰', color: '#10B981' },
  { id: 'Investment', label: 'Investment', emoji: '📈', color: '#3B82F6' },
  { id: 'Transfer', label: 'Transfer', emoji: '🔄', color: '#8B5CF6' },
  { id: 'Other', label: 'Other', emoji: '✨', color: '#6B7280' },
];

const monthNames = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

const getDaysInMonth = (month, year) => {
  return new Date(year, month + 1, 0).getDate();
};

const getFirstDayOfMonth = (month, year) => {
  return new Date(year, month, 1).getDay(); // 0 is Sunday, 6 is Saturday
};

const AddTransactionScreen = ({ navigation, route }) => {
  const { colors, spacing, typography, fontSize, borderRadius, getShadow, animations } = useTheme();
  const dispatch = useDispatch();
  const insets = useSafeAreaInsets();
  const { user } = useSelector((state) => state.auth);

  // Determine initial type from route params if specified
  const routeType = route?.params?.type === 'income' ? 'income' : 'expense';

  // Unified Form State
  const [type, setType] = useState(routeType); // 'expense' | 'income'
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState(null);
  const [title, setTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [date, setDate] = useState(new Date());

  // UI state
  const [loading, setLoading] = useState(false);
  const [enableOCR, setEnableOCR] = useState(true);
  const [showOcrBlocker, setShowOcrBlocker] = useState(false);
  
  // Custom expandable bottom sheet & collapsible section
  const [categorySheetVisible, setCategorySheetVisible] = useState(false);
  const [detailsExpanded, setDetailsExpanded] = useState(false);

  // Custom date picker modal states
  const [customDatePickerVisible, setCustomDatePickerVisible] = useState(false);
  const [pickerMonth, setPickerMonth] = useState(new Date().getMonth());
  const [pickerYear, setPickerYear] = useState(new Date().getFullYear());

  const handlePrevMonth = () => {
    if (pickerMonth === 0) {
      setPickerMonth(11);
      setPickerYear((prev) => prev - 1);
    } else {
      setPickerMonth((prev) => prev - 1);
    }
  };

  const handleNextMonth = () => {
    if (pickerMonth === 11) {
      setPickerMonth(0);
      setPickerYear((prev) => prev + 1);
    } else {
      setPickerMonth((prev) => prev + 1);
    }
  };

  // Generate grid rows for the calendar view
  const gridRows = useMemo(() => {
    const firstDayIndex = getFirstDayOfMonth(pickerMonth, pickerYear);
    const totalDays = getDaysInMonth(pickerMonth, pickerYear);

    const daysArray = [];
    for (let i = 0; i < firstDayIndex; i++) {
      daysArray.push(null);
    }
    for (let d = 1; d <= totalDays; d++) {
      daysArray.push(d);
    }

    const rows = [];
    let currentRow = [];
    daysArray.forEach((day, index) => {
      currentRow.push(day);
      if (currentRow.length === 7 || index === daysArray.length - 1) {
        while (currentRow.length < 7) {
          currentRow.push(null);
        }
        rows.push(currentRow);
        currentRow = [];
      }
    });
    return rows;
  }, [pickerMonth, pickerYear]);

  // Fynn AI Assist state
  const [fynnText, setFynnText] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [voiceTranscript, setVoiceTranscript] = useState('');

  // Animations
  const detailsPanelOpacity = useRef(new Animated.Value(0)).current;
  const detailsPanelTranslateY = useRef(new Animated.Value(24)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const settings = await appSettingsService.getSettings();
        setEnableOCR(settings.enableOCR);
      } catch (err) {
        // Fallback
      }
    };
    fetchSettings();
  }, []);

  // Sync animation state when amount changes
  const isAmountEntered = amount && parseFloat(amount) > 0;
  useEffect(() => {
    if (isAmountEntered) {
      Animated.parallel([
        Animated.timing(detailsPanelOpacity, {
          toValue: 1,
          duration: 250,
          useNativeDriver: true,
        }),
        Animated.timing(detailsPanelTranslateY, {
          toValue: 0,
          duration: 250,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(detailsPanelOpacity, {
          toValue: 0,
          duration: 150,
          useNativeDriver: true,
        }),
        Animated.timing(detailsPanelTranslateY, {
          toValue: 24,
          duration: 150,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [isAmountEntered, detailsPanelOpacity, detailsPanelTranslateY]);

  // Mic Pulse animation loop
  useEffect(() => {
    let animationLoop;
    if (isListening) {
      animationLoop = Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, { toValue: 1.25, duration: 800, useNativeDriver: true }),
          Animated.timing(pulseAnim, { toValue: 1, duration: 800, useNativeDriver: true }),
        ])
      );
      animationLoop.start();
    } else {
      pulseAnim.setValue(1);
    }
    return () => animationLoop?.stop();
  }, [isListening, pulseAnim]);

  const currency = user?.currency || 'INR';
  const currencySymbols = { INR: '₹', USD: '$', EUR: '€', GBP: '£', JPY: '¥', AUD: 'A$', CAD: 'C$', SGD: 'S$', AED: 'د.إ' };
  const sym = currencySymbols[currency] || '₹';

  // Highlight colors dynamically depending on transaction type
  const typeAccentColor = type === 'expense' ? colors.expenseAccent : colors.incomeAccent;
  const typeBadgeBg = type === 'expense' ? `${colors.expenseAccent}15` : `${colors.incomeAccent}15`;

  // Filter Categories for dynamic suggested chips
  const primarySuggestedCategories = useMemo(() => {
    if (type === 'expense') {
      // Top 3 expense categories
      return CATEGORIES.slice(0, 3);
    } else {
      // Top 3 income categories
      return INCOME_CATEGORIES.slice(0, 3);
    }
  }, [type]);

  const fullCategoriesList = type === 'expense' ? CATEGORIES : INCOME_CATEGORIES;

  const handleSave = async () => {
    if (!isAmountEntered) return;
    if (type === 'expense' && !category) {
      dispatch(showToast({ message: 'Please select a category', type: 'warning' }));
      return;
    }

    setLoading(true);
    try {
      if (type === 'expense') {
        const categoryObj = CATEGORIES.find((c) => c.id === category);
        await dispatch(
          createExpense({
            title: title.trim() || categoryObj?.label || 'Expense',
            amount: parseFloat(amount),
            category: category || 'other',
            notes,
            date: date.toISOString(),
            source: 'manual',
          })
        ).unwrap();
      } else {
        const incomeCatObj = INCOME_CATEGORIES.find((c) => c.id === category);
        await dispatch(
          createIncome({
            sourceName: title.trim() || incomeCatObj?.label || 'Income',
            amount: parseFloat(amount),
            category: category || 'Other',
            notes,
            date: date.toISOString(),
            source: 'manual',
          })
        ).unwrap();
      }
      dispatch(showToast({ message: 'Transaction created successfully! 👍', type: 'success' }));
      navigation.goBack();
    } catch (err) {
      dispatch(showToast({ message: err || 'Something went wrong', type: 'error' }));
    } finally {
      setLoading(false);
    }
  };

  const handleFynnParse = (textToParse) => {
    if (!textToParse.trim()) return;
    const parsed = parseNaturalLanguageTransaction(textToParse);
    if (parsed) {
      if (parsed.amount) setAmount(parsed.amount);
      if (parsed.type) setType(parsed.type);
      if (parsed.category) setCategory(parsed.category);
      if (parsed.title) setTitle(parsed.title);
      if (parsed.notes) setNotes(parsed.notes);
      dispatch(showToast({ message: 'Fynn prefilled compose details! 🤖✨', type: 'success' }));
      setFynnText('');
    } else {
      dispatch(showToast({ message: "Fynn couldn't extract transaction details.", type: 'warning' }));
    }
  };

  const handleVoicePress = () => {
    if (isListening) {
      VoiceService.stopListening();
      setIsListening(false);
    } else {
      if (!VoiceService.isSupported()) {
        dispatch(showToast({ message: 'Voice transcription requires a dev client.', type: 'error' }));
        return;
      }
      setIsListening(true);
      setVoiceTranscript('');
      VoiceService.startListening(
        (finalResult) => {
          setIsListening(false);
          if (finalResult) {
            handleFynnParse(finalResult);
          }
        },
        (error) => {
          setIsListening(false);
          dispatch(showToast({ message: `Voice Error: ${error}`, type: 'error' }));
        },
        (state) => {
          if (state === 'idle') setIsListening(false);
        },
        (interimText) => {
          setVoiceTranscript(interimText);
        }
      );
    }
  };

  const selectCategoryValue = (catId) => {
    setCategory(catId);
    // Auto fill description name if empty
    if (!title) {
      const matchCat = fullCategoriesList.find(c => c.id === catId);
      if (matchCat) setTitle(matchCat.label);
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: colors.background }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <View style={{ flex: 1, paddingTop: insets.top }}>
        {/* Fullscreen Header */}
        <View style={[styles.header, { paddingHorizontal: spacing.xl, paddingVertical: spacing.sm }]}>
          <Pressable
            onPress={() => navigation.goBack()}
            style={({ pressed }) => [
              styles.closeButton,
              { backgroundColor: colors.surfaceVariant, borderRadius: borderRadius.pill, opacity: pressed ? 0.75 : 1 }
            ]}
          >
            <Ionicons name="close" size={24} color={colors.textPrimary} />
          </Pressable>

          {/* Unified Composer Segmented Toggle */}
          <View style={[styles.toggleContainer, { backgroundColor: colors.surfaceVariant, borderRadius: borderRadius.pill, padding: 3 }]}>
            <Pressable
              onPress={() => { setType('expense'); setCategory(null); }}
              style={[
                styles.toggleBtn,
                {
                  backgroundColor: type === 'expense' ? colors.surface : 'transparent',
                  borderRadius: borderRadius.pill,
                  paddingVertical: spacing.sm - 2,
                  paddingHorizontal: spacing.base,
                }
              ]}
            >
              <Text style={{ fontFamily: typography.bodySemiBold.fontFamily, fontSize: fontSize.sm, color: type === 'expense' ? colors.expenseAccent : colors.textMuted }}>
                Expense
              </Text>
            </Pressable>
            <Pressable
              onPress={() => { setType('income'); setCategory(null); }}
              style={[
                styles.toggleBtn,
                {
                  backgroundColor: type === 'income' ? colors.surface : 'transparent',
                  borderRadius: borderRadius.pill,
                  paddingVertical: spacing.sm - 2,
                  paddingHorizontal: spacing.base,
                }
              ]}
            >
              <Text style={{ fontFamily: typography.bodySemiBold.fontFamily, fontSize: fontSize.sm, color: type === 'income' ? colors.incomeAccent : colors.textMuted }}>
                Income
              </Text>
            </Pressable>
          </View>

          {/* Top Right Scan Option */}
          {type === 'expense' ? (
            <Pressable
              onPress={() => {
                if (!enableOCR) {
                  setShowOcrBlocker(true);
                  return;
                }
                navigation.navigate('ReceiptScanner');
              }}
              style={({ pressed }) => [
                styles.closeButton,
                { backgroundColor: colors.surfaceVariant, borderRadius: borderRadius.pill, opacity: pressed ? 0.75 : 1 }
              ]}
            >
              <Ionicons name="camera-outline" size={20} color={colors.accent} />
            </Pressable>
          ) : (
            <View style={{ width: 40 }} />
          )}
        </View>

        <ScrollView
          contentContainerStyle={{ flexGrow: 1, paddingBottom: spacing['4xl'] }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* 1. Conversational AI Assistant */}
          <View style={[styles.aiSection, { marginHorizontal: spacing.xl, marginTop: spacing.xs }]}>
            <View style={[styles.aiCard, { backgroundColor: colors.aiAccentLight, borderRadius: borderRadius.card, borderColor: colors.glassBorder, borderWidth: 1 }]}>
              <View style={styles.aiHeader}>
                <Text style={{ fontFamily: typography.label.fontFamily, fontSize: fontSize.xs, color: colors.aiAccent, textTransform: 'uppercase', letterSpacing: 0.5 }}>
                  Fynn assistant prefill
                </Text>
              </View>

              <View style={styles.aiBodyRow}>
                <TextInput
                  value={isListening ? (voiceTranscript || 'Listening to voice...') : fynnText}
                  onChangeText={setFynnText}
                  placeholder="e.g. Starbucks coffee 250 rupees"
                  placeholderTextColor={colors.textMuted}
                  editable={!isListening}
                  onSubmitEditing={() => handleFynnParse(fynnText)}
                  returnKeyType="done"
                  style={[
                    styles.aiInput,
                    {
                      color: isListening ? colors.aiAccent : colors.textPrimary,
                      fontFamily: typography.body.fontFamily,
                      fontSize: fontSize.sm,
                    }
                  ]}
                />

                <Animated.View style={{ transform: [{ scale: pulseAnim }] }}>
                  <Pressable
                    onPress={handleVoicePress}
                    style={({ pressed }) => [
                      styles.micButton,
                      {
                        backgroundColor: isListening ? colors.expenseAccent : colors.aiAccent,
                        borderRadius: borderRadius.pill,
                        opacity: pressed ? 0.8 : 1,
                      }
                    ]}
                  >
                    <Ionicons name={isListening ? "stop" : "mic"} size={18} color="#FFFFFF" />
                  </Pressable>
                </Animated.View>
              </View>
            </View>
          </View>

          {/* 2. Amount Input (Hero Element) */}
          <View style={[styles.amountContainer, { paddingVertical: spacing.lg }]}>
            <View style={styles.amountInputRow}>
              <Text style={{ fontFamily: typography.amountLarge.fontFamily, fontSize: fontSize['4xl'], color: typeAccentColor }}>
                {sym}
              </Text>
              <TextInput
                value={amount}
                onChangeText={(text) => setAmount(text.replace(/[^0-9.]/g, ''))}
                placeholder="0"
                placeholderTextColor={colors.textMuted}
                keyboardType="decimal-pad"
                autoFocus
                style={[
                  styles.amountInput,
                  {
                    color: colors.textPrimary,
                    fontFamily: typography.amountLarge.fontFamily,
                    fontSize: fontSize['6xl'],
                  }
                ]}
              />
            </View>
          </View>

          {/* 3. Category Selector immediately after amount */}
          <Animated.View
            style={{
              opacity: detailsPanelOpacity,
              transform: [{ translateY: detailsPanelTranslateY }],
              paddingHorizontal: spacing.xl,
            }}
          >
            <View style={styles.sectionDivider} />

            <Text style={{ fontFamily: typography.label.fontFamily, fontSize: fontSize.xs, color: colors.textSecondary, textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: spacing.sm, textAlign: 'center' }}>
              What was it for?
            </Text>

            {/* Compact Category Pills Row (Show ALL categories, no BottomSheet selector) */}
            <View style={styles.categoryPillsRow}>
              {fullCategoriesList.map((cat) => {
                const isSelected = category === cat.id;
                return (
                  <Pressable
                    key={cat.id}
                    onPress={() => selectCategoryValue(cat.id)}
                    style={({ pressed }) => [
                      styles.categoryPill,
                      {
                        backgroundColor: isSelected ? typeBadgeBg : colors.surfaceVariant,
                        borderColor: isSelected ? typeAccentColor : colors.border,
                        borderRadius: borderRadius.pill,
                        transform: [{ scale: pressed ? 0.96 : 1 }],
                        marginVertical: 4,
                      }
                    ]}
                  >
                    <Text style={{ fontSize: 16, marginRight: 4 }}>{cat.emoji}</Text>
                    <Text style={{
                      fontFamily: isSelected ? typography.bodySemiBold.fontFamily : typography.body.fontFamily,
                      fontSize: fontSize.sm,
                      color: isSelected ? typeAccentColor : colors.textPrimary
                    }}>
                      {cat.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {/* 4. Merchant / Title input field (Always visible, directly below category) */}
            <View style={{ marginTop: spacing.lg }}>
              <Text style={styles.fieldLabel}>
                {type === 'expense' ? 'Merchant / Title' : 'Source / Title'}
              </Text>
              <TextInput
                value={title}
                onChangeText={setTitle}
                placeholder={type === 'expense' ? 'e.g. Starbucks, Amazon' : 'e.g. Google Salary'}
                placeholderTextColor={colors.textMuted}
                style={[
                  styles.formInput,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                    borderRadius: borderRadius.lg,
                    color: colors.textPrimary,
                    fontFamily: typography.body.fontFamily,
                    fontSize: fontSize.base,
                    padding: spacing.base,
                  }
                ]}
              />
            </View>

            {/* 5. Collapsible "More Details" Accordion */}
            <View style={{ marginTop: spacing.lg }}>
              <Pressable
                onPress={() => setDetailsExpanded(!detailsExpanded)}
                style={({ pressed }) => [
                  styles.detailsAccordionHeader,
                  {
                    backgroundColor: colors.surfaceVariant,
                    borderRadius: borderRadius.lg,
                    padding: spacing.base,
                    opacity: pressed ? 0.85 : 1,
                  }
                ]}
              >
                <Text style={{ fontFamily: typography.bodySemiBold.fontFamily, fontSize: fontSize.sm, color: colors.textPrimary }}>
                  More Details
                </Text>
                <Ionicons
                  name={detailsExpanded ? "chevron-up" : "chevron-down"}
                  size={18}
                  color={colors.textSecondary}
                />
              </Pressable>

              {detailsExpanded && (
                <View style={[styles.detailsAccordionContent, { marginTop: spacing.md, gap: spacing.md }]}>
                  {/* Date & Time Picker */}
                  <View>
                    <Text style={styles.fieldLabel}>Transaction Date</Text>
                    <View style={styles.dateSelectorRow}>
                      {[
                        { label: 'Today', value: 0 },
                        { label: 'Yesterday', value: 1 },
                      ].map((item) => {
                        const calculatedDate = new Date();
                        calculatedDate.setDate(calculatedDate.getDate() - item.value);
                        const isDateSelected = date.toDateString() === calculatedDate.toDateString();
                        return (
                          <Pressable
                            key={item.value}
                            onPress={() => {
                              const newDate = new Date();
                              newDate.setDate(newDate.getDate() - item.value);
                              setDate(newDate);
                            }}
                            style={[
                              styles.dateOptionPill,
                              {
                                backgroundColor: isDateSelected ? typeBadgeBg : colors.surfaceVariant,
                                borderColor: isDateSelected ? typeAccentColor : colors.border,
                                borderRadius: borderRadius.pill,
                              }
                            ]}
                          >
                            <Text
                              style={{
                                fontFamily: isDateSelected ? typography.bodySemiBold.fontFamily : typography.body.fontFamily,
                                fontSize: fontSize.xs,
                                color: isDateSelected ? typeAccentColor : colors.textPrimary,
                              }}
                            >
                                {item.label}
                            </Text>
                          </Pressable>
                        );
                      })}

                      {/* Custom Date switcher button */}
                      {(() => {
                        const isToday = date.toDateString() === new Date().toDateString();
                        const isYesterday = date.toDateString() === new Date(Date.now() - 86400000).toDateString();
                        const isCustomSelected = !isToday && !isYesterday;
                        return (
                          <Pressable
                            onPress={() => {
                              setPickerMonth(date.getMonth());
                              setPickerYear(date.getFullYear());
                              setCustomDatePickerVisible(true);
                            }}
                            style={[
                              styles.dateOptionPill,
                              {
                                backgroundColor: isCustomSelected ? typeBadgeBg : colors.surfaceVariant,
                                borderColor: isCustomSelected ? typeAccentColor : colors.border,
                                borderRadius: borderRadius.pill,
                              }
                            ]}
                          >
                            <Text
                              style={{
                                fontFamily: isCustomSelected ? typography.bodySemiBold.fontFamily : typography.body.fontFamily,
                                fontSize: fontSize.xs,
                                color: isCustomSelected ? typeAccentColor : colors.textPrimary,
                              }}
                            >
                              {isCustomSelected ? 'Custom ✓' : 'Custom...'}
                            </Text>
                          </Pressable>
                        );
                      })()}
                    </View>
                    <Text
                      style={{
                        fontFamily: typography.bodySmall.fontFamily,
                        fontSize: fontSize.xs,
                        color: colors.textSecondary,
                        marginTop: spacing.xs,
                        textAlign: 'center',
                      }}
                    >
                      Selected: {date.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}
                    </Text>
                  </View>

                  {/* Notes & Description */}
                  <View>
                    <Text style={styles.fieldLabel}>Notes / Details</Text>
                    <TextInput
                      value={notes}
                      onChangeText={setNotes}
                      placeholder="Add supplementary description..."
                      placeholderTextColor={colors.textMuted}
                      multiline
                      style={[
                        styles.formInput,
                        {
                          backgroundColor: colors.surface,
                          borderColor: colors.border,
                          borderRadius: borderRadius.lg,
                          color: colors.textPrimary,
                          fontFamily: typography.body.fontFamily,
                          fontSize: fontSize.base,
                          padding: spacing.base,
                          minHeight: 60,
                          textAlignVertical: 'top',
                        }
                      ]}
                    />
                  </View>
                </View>
              )}
            </View>
          </Animated.View>
        </ScrollView>

        {/* Floating CTA Button */}
        <View style={{ paddingHorizontal: spacing.xl, paddingBottom: insets.bottom + spacing.base }}>
          <Button
            title="Log Transaction"
            onPress={handleSave}
            variant="accent"
            size="lg"
            loading={loading}
            disabled={!isAmountEntered || (type === 'expense' && !category)}
          />
        </View>
      </View>

      {/* Custom Date Picker Modal */}
      <Modal
        visible={customDatePickerVisible}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setCustomDatePickerVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.calendarContainer, { backgroundColor: colors.surface, borderRadius: borderRadius.card }]}>
            <View style={styles.calendarHeader}>
              <Pressable onPress={handlePrevMonth} style={styles.calendarHeaderBtn}>
                <Ionicons name="chevron-back" size={20} color={colors.textPrimary} />
              </Pressable>
              <Text style={{ fontFamily: typography.bodySemiBold.fontFamily, fontSize: fontSize.base, color: colors.textPrimary }}>
                {monthNames[pickerMonth]} {pickerYear}
              </Text>
              <Pressable onPress={handleNextMonth} style={styles.calendarHeaderBtn}>
                <Ionicons name="chevron-forward" size={20} color={colors.textPrimary} />
              </Pressable>
            </View>

            <View style={styles.calendarWeekdayHeader}>
              {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((day, idx) => (
                <Text key={idx} style={[styles.calendarWeekdayText, { color: colors.textMuted, fontFamily: typography.label.fontFamily, fontSize: fontSize.xs }]}>
                  {day}
                </Text>
              ))}
            </View>

            <View>
              {gridRows.map((row, rIdx) => (
                <View key={rIdx} style={styles.calendarRow}>
                  {row.map((day, dIdx) => {
                    if (day === null) {
                      return <View key={dIdx} style={styles.calendarDayEmpty} />;
                    }
                    const isSelected = date.getDate() === day && date.getMonth() === pickerMonth && date.getFullYear() === pickerYear;
                    return (
                      <Pressable
                        key={dIdx}
                        onPress={() => {
                          const chosen = new Date(pickerYear, pickerMonth, day);
                          setDate(chosen);
                          setCustomDatePickerVisible(false);
                        }}
                        style={({ pressed }) => [
                          styles.calendarDayCell,
                          {
                            backgroundColor: isSelected ? typeAccentColor : 'transparent',
                            borderRadius: borderRadius.pill,
                            opacity: pressed ? 0.7 : 1,
                          }
                        ]}
                      >
                        <Text
                          style={{
                            fontFamily: isSelected ? typography.bodySemiBold.fontFamily : typography.body.fontFamily,
                            fontSize: fontSize.sm,
                            color: isSelected ? '#FFFFFF' : colors.textPrimary,
                          }}
                        >
                          {day}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              ))}
            </View>

            <Pressable
              onPress={() => setCustomDatePickerVisible(false)}
              style={({ pressed }) => [
                styles.calendarCloseBtn,
                { borderTopColor: colors.border, opacity: pressed ? 0.8 : 1 }
              ]}
            >
              <Text style={{ fontFamily: typography.bodySemiBold.fontFamily, fontSize: fontSize.sm, color: colors.textSecondary }}>
                Cancel
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      <AlertModal
        visible={showOcrBlocker}
        title="System Maintenance"
        message="The receipt scanning service is currently under maintenance. Please try again after some time!"
        icon="📸"
        buttonText="Close"
        onClose={() => setShowOcrBlocker(false)}
      />
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  closeButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  toggleContainer: {
    flexDirection: 'row',
  },
  toggleBtn: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  aiSection: {
    marginBottom: 4,
  },
  aiCard: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    marginVertical: 4,
  },
  aiHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  aiBodyRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  aiInput: {
    flex: 1,
    paddingVertical: 6,
    marginRight: 10,
  },
  micButton: {
    width: 32,
    height: 32,
    justifyContent: 'center',
    alignItems: 'center',
  },
  amountContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  amountInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  amountInput: {
    minWidth: 120,
    textAlign: 'center',
    padding: 0,
    margin: 0,
  },
  sectionDivider: {
    height: 1,
    backgroundColor: 'transparent',
    marginVertical: 10,
  },
  categoryPillsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    justifyContent: 'center',
  },
  categoryPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: 1,
  },
  calendarRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginVertical: 4,
  },
  calendarDayCell: {
    width: 36,
    height: 36,
    justifyContent: 'center',
    alignItems: 'center',
  },
  calendarDayEmpty: {
    width: 36,
    height: 36,
  },
  calendarWeekdayHeader: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    borderBottomWidth: 1,
    paddingBottom: 8,
    marginBottom: 8,
  },
  calendarWeekdayText: {
    width: 36,
    textAlign: 'center',
    fontWeight: '600',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  calendarContainer: {
    width: '90%',
    padding: 16,
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
  },
  calendarHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  calendarHeaderBtn: {
    padding: 8,
  },
  calendarCloseBtn: {
    marginTop: 16,
    paddingTop: 12,
    borderTopWidth: 1,
    alignItems: 'center',
  },
  detailsAccordionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  detailsAccordionContent: {
    paddingHorizontal: 4,
  },
  dateSelectorRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
    marginTop: 4,
  },
  dateOptionPill: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderWidth: 1,
  },
  fieldLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: '#94A3B8',
    marginBottom: 6,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  formInput: {
    borderWidth: 1.5,
    padding: 10,
  },
  inlineScanRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    padding: 12,
  },
  sheetGridContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    paddingVertical: 10,
    justifyContent: 'center',
  },
  sheetGridItem: {
    width: '22%',
    aspectRatio: 1,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1.5,
    padding: 4,
    marginBottom: 8,
  },
});

export default AddTransactionScreen;
