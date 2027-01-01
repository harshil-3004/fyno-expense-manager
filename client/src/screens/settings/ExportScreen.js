import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  TextInput,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useSelector, useDispatch } from 'react-redux';
import { useTheme } from '../../theme';
import { exportTransactions } from '../../services/export/ExportOrchestrator';
import { showToast } from '../../redux/slices/uiSlice';
import { formatCurrency } from '../../utils/formatCurrency';
import { formatProperDate } from '../../utils/formatDate';
import { CATEGORIES } from '../../constants/categories';
import Button from '../../components/ui/Button';
import FinancialCalculationEngine from '../../services/financial/FinancialCalculationEngine';

const DATE_RANGES = [
  { id: 'thisMonth', label: 'This Month' },
  { id: 'thisWeek', label: 'This Week' },
  { id: 'today', label: 'Today' },
  { id: 'thisYear', label: 'This Year' },
  { id: 'custom', label: 'Custom' },
];

const ExportScreen = ({ navigation }) => {
  const { colors, spacing, typography, fontSize, borderRadius } = useTheme();
  const insets = useSafeAreaInsets();
  const dispatch = useDispatch();

  const { user } = useSelector((state) => state.auth);
  const expenses = useSelector((state) => state.expenses.items);
  const incomes = useSelector((state) => state.income.items);
  const budgets = useSelector((state) => state.budgets.items || []);

  // Filter States
  const [dateRange, setDateRange] = useState('thisMonth');
  const [customStart, setCustomStart] = useState(
    new Date(new Date().setDate(new Date().getDate() - 7))
  );
  const [customEnd, setCustomEnd] = useState(new Date());

  // Category Filter States
  const [catFilterType, setCatFilterType] = useState('all'); // 'all' | 'custom'
  const [selectedCategories, setSelectedCategories] = useState(
    CATEGORIES.map((c) => c.id)
  );

  const [txFilter, setTxFilter] = useState('all'); // 'all' | 'income' | 'expense'
  const [format, setFormat] = useState('pdf'); // 'pdf' | 'csv'
  const [filename, setFilename] = useState('');
  const [isExporting, setIsExporting] = useState(false);

  const defaultFilenamePlaceholder = `Fyno_Financial_Report_${
    new Date().toISOString().split('T')[0]
  }.${format}`;

  const toYYYYMMDD = (d) => {
    return `${d.getFullYear()}-${(d.getMonth() + 1)
      .toString()
      .padStart(2, '0')}-${d
      .getDate()
      .toString()
      .padStart(2, '0')}`;
  };

  const handleCategoryToggle = (catId) => {
    if (selectedCategories.includes(catId)) {
      if (selectedCategories.length > 1) {
        setSelectedCategories((prev) => prev.filter((id) => id !== catId));
      } else {
        dispatch(
          showToast({
            message: 'Please select at least one category.',
            type: 'error',
          })
        );
      }
    } else {
      setSelectedCategories((prev) => [...prev, catId]);
    }
  };

  // Filtered Data Computation via FinancialCalculationEngine (Single Source of Truth)
  const filteredData = useMemo(() => {
    const rawTx = [
      ...expenses.map((e) => ({ ...e, type: 'expense' })),
      ...incomes.map((i) => ({
        ...i,
        type: 'income',
        title: i.sourceName || i.title,
        category: 'income',
      })),
    ];

    const result = FinancialCalculationEngine.filterTransactions(rawTx, {
      timeframe: dateRange,
      customStart,
      customEnd,
      type: txFilter,
      categories: catFilterType === 'custom' ? selectedCategories : [],
    });

    return result.sort((a, b) => new Date(b.date) - new Date(a.date));
  }, [
    dateRange,
    txFilter,
    catFilterType,
    selectedCategories,
    expenses,
    incomes,
    customStart,
    customEnd,
  ]);

  // Summary Metrics via FinancialCalculationEngine (Single Source of Truth)
  const summary = useMemo(() => {
    const calc = FinancialCalculationEngine.computeSummary(filteredData);
    let dateRangeString = 'All Time';
    if (filteredData.length > 0) {
      const start = filteredData[filteredData.length - 1].date;
      const end = filteredData[0].date;
      dateRangeString = `${formatProperDate(start)} - ${formatProperDate(end)}`;
    }

    return {
      count: calc.transactionCount,
      totalIncome: calc.totalIncome,
      totalExpense: calc.totalExpense,
      dateRangeString,
    };
  }, [filteredData]);

  // Primary Export Trigger (actionType: 'save' | 'share')
  const handleExport = async (actionType = 'share') => {
    if (filteredData.length === 0) {
      dispatch(
        showToast({
          message: 'No transactions found matching criteria.',
          type: 'error',
        })
      );
      return;
    }

    setIsExporting(true);

    const orchestratorOptions = {
      expenses: txFilter === 'all' || txFilter === 'expense',
      income: txFilter === 'all' || txFilter === 'income',
      category: true,
      notes: true,
      paymentMethod: true,
      summary: true,
      transactions: true,
      charts: true,
      source: true,
      dateAndTime: true,
    };

    const result = await exportTransactions(
      filteredData,
      format,
      summary,
      orchestratorOptions,
      user?.currency || 'INR',
      budgets,
      filename,
      actionType
    );

    setIsExporting(false);

    if (result.success) {
      const activeName = result.filename || defaultFilenamePlaceholder;
      if (actionType === 'save') {
        dispatch(
          showToast({
            message: `Saved to device as "${activeName}" 📁`,
            type: 'success',
          })
        );
      } else {
        dispatch(
          showToast({
            message: `Shared "${activeName}" 📄`,
            type: 'success',
          })
        );
      }
    } else {
      dispatch(
        showToast({
          message: result.error || 'An error occurred during export.',
          type: 'error',
        })
      );
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: colors.background }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      {/* Header */}
      <View
        style={[
          styles.header,
          {
            paddingTop: insets.top + spacing.base,
            borderBottomColor: colors.border,
          },
        ]}
      >
        <Pressable onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={colors.textPrimary} />
        </Pressable>
        <Text
          style={[
            styles.headerTitle,
            {
              fontFamily: typography.h3.fontFamily,
              fontSize: fontSize.lg,
              color: colors.textPrimary,
            },
          ]}
        >
          Export PDF
        </Text>
        <View style={{ width: 32 }} />
      </View>

      {/* Main Single Scroll View */}
      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: spacing.xl,
          paddingTop: spacing.lg,
          paddingBottom: spacing['4xl'] + 70,
        }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Date Range Selector */}
        <Text style={[styles.sectionLabel, { color: colors.textMuted }]}>
          DATE RANGE
        </Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.pillContainer}
        >
          {DATE_RANGES.map((range) => {
            const active = dateRange === range.id;
            return (
              <Pressable
                key={range.id}
                onPress={() => setDateRange(range.id)}
                style={({ pressed }) => [
                  styles.pill,
                  {
                    backgroundColor: active ? colors.accent : colors.surface,
                    borderColor: active ? colors.accent : colors.border,
                    opacity: pressed ? 0.8 : 1,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.pillText,
                    {
                      fontFamily: active
                        ? typography.bodySemiBold.fontFamily
                        : typography.body.fontFamily,
                      color: active ? '#FFFFFF' : colors.textPrimary,
                    },
                  ]}
                >
                  {range.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Custom Date Range Inputs */}
        {dateRange === 'custom' && (
          <View style={styles.customDateRow}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.inputSubLabel, { color: colors.textMuted }]}>
                START DATE
              </Text>
              <TextInput
                style={[
                  styles.dateInput,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                    color: colors.textPrimary,
                  },
                ]}
                placeholder="YYYY-MM-DD"
                placeholderTextColor={colors.textMuted}
                value={toYYYYMMDD(customStart)}
                onChangeText={(text) => {
                  if (text.length === 10) {
                    const parts = text.split('-');
                    if (parts.length === 3) {
                      setCustomStart(
                        new Date(
                          parseInt(parts[0]),
                          parseInt(parts[1]) - 1,
                          parseInt(parts[2])
                        )
                      );
                    }
                  }
                }}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.inputSubLabel, { color: colors.textMuted }]}>
                END DATE
              </Text>
              <TextInput
                style={[
                  styles.dateInput,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                    color: colors.textPrimary,
                  },
                ]}
                placeholder="YYYY-MM-DD"
                placeholderTextColor={colors.textMuted}
                value={toYYYYMMDD(customEnd)}
                onChangeText={(text) => {
                  if (text.length === 10) {
                    const parts = text.split('-');
                    if (parts.length === 3) {
                      setCustomEnd(
                        new Date(
                          parseInt(parts[0]),
                          parseInt(parts[1]) - 1,
                          parseInt(parts[2])
                        )
                      );
                    }
                  }
                }}
              />
            </View>
          </View>
        )}

        <View style={[styles.divider, { backgroundColor: colors.border }]} />

        {/* Category Filter Selector */}
        <Text style={[styles.sectionLabel, { color: colors.textMuted }]}>
          CATEGORY FILTER
        </Text>
        <View style={styles.catSegmentRow}>
          <Pressable
            onPress={() => setCatFilterType('all')}
            style={({ pressed }) => [
              styles.catSegmentBtn,
              {
                backgroundColor:
                  catFilterType === 'all' ? colors.accent : colors.surface,
                borderColor:
                  catFilterType === 'all' ? colors.accent : colors.border,
                opacity: pressed ? 0.8 : 1,
              },
            ]}
          >
            <Text
              style={[
                styles.catSegmentText,
                {
                  color: catFilterType === 'all' ? '#FFFFFF' : colors.textPrimary,
                  fontFamily:
                    catFilterType === 'all'
                      ? typography.bodySemiBold.fontFamily
                      : typography.body.fontFamily,
                },
              ]}
            >
              All Categories
            </Text>
          </Pressable>

          <Pressable
            onPress={() => setCatFilterType('custom')}
            style={({ pressed }) => [
              styles.catSegmentBtn,
              {
                backgroundColor:
                  catFilterType === 'custom' ? colors.accent : colors.surface,
                borderColor:
                  catFilterType === 'custom' ? colors.accent : colors.border,
                opacity: pressed ? 0.8 : 1,
              },
            ]}
          >
            <Text
              style={[
                styles.catSegmentText,
                {
                  color:
                    catFilterType === 'custom' ? '#FFFFFF' : colors.textPrimary,
                  fontFamily:
                    catFilterType === 'custom'
                      ? typography.bodySemiBold.fontFamily
                      : typography.body.fontFamily,
                },
              ]}
            >
              Select Categories ({selectedCategories.length})
            </Text>
          </Pressable>
        </View>

        {/* Multi-Select Category Grid when 'custom' selected */}
        {catFilterType === 'custom' && (
          <View style={styles.categoryGrid}>
            {CATEGORIES.map((cat) => {
              const isSelected = selectedCategories.includes(cat.id);
              return (
                <Pressable
                  key={cat.id}
                  onPress={() => handleCategoryToggle(cat.id)}
                  style={({ pressed }) => [
                    styles.categoryChip,
                    {
                      backgroundColor: isSelected
                        ? 'rgba(99, 102, 241, 0.15)'
                        : colors.surface,
                      borderColor: isSelected ? colors.accent : colors.border,
                      opacity: pressed ? 0.8 : 1,
                    },
                  ]}
                >
                  <Text style={{ fontSize: 14, marginRight: 6 }}>{cat.emoji}</Text>
                  <Text
                    style={[
                      styles.categoryChipText,
                      {
                        color: isSelected ? colors.accent : colors.textPrimary,
                        fontFamily: isSelected
                          ? typography.bodySemiBold.fontFamily
                          : typography.body.fontFamily,
                      },
                    ]}
                  >
                    {cat.label}
                  </Text>
                  {isSelected && (
                    <Ionicons
                      name="checkmark-circle"
                      size={14}
                      color={colors.accent}
                      style={{ marginLeft: 4 }}
                    />
                  )}
                </Pressable>
              );
            })}
          </View>
        )}

        <View style={[styles.divider, { backgroundColor: colors.border }]} />

        {/* Optional File Name Field */}
        <Text style={[styles.sectionLabel, { color: colors.textMuted }]}>
          FILE NAME (OPTIONAL)
        </Text>
        <TextInput
          style={[
            styles.filenameInput,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              color: colors.textPrimary,
              borderRadius: borderRadius.lg || 12,
            },
          ]}
          placeholder={defaultFilenamePlaceholder}
          placeholderTextColor={colors.textMuted}
          value={filename}
          onChangeText={setFilename}
          autoCapitalize="none"
        />

        <View style={[styles.divider, { backgroundColor: colors.border }]} />

        {/* Options & Filters (Type & Format) */}
        <Text style={[styles.sectionLabel, { color: colors.textMuted }]}>
          OPTIONS
        </Text>
        <View style={styles.optionsSegmentRow}>
          {/* Transaction Type Segment */}
          <View style={{ flex: 1 }}>
            <Text style={[styles.segmentSubLabel, { color: colors.textMuted }]}>
              TYPE
            </Text>
            <View
              style={[
                styles.segmentContainer,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              {['all', 'income', 'expense'].map((t) => {
                const active = txFilter === t;
                return (
                  <Pressable
                    key={t}
                    onPress={() => setTxFilter(t)}
                    style={[
                      styles.segmentBtn,
                      { backgroundColor: active ? colors.accent : 'transparent' },
                    ]}
                  >
                    <Text
                      style={[
                        styles.segmentText,
                        { color: active ? '#FFFFFF' : colors.textSecondary },
                      ]}
                    >
                      {t === 'all' ? 'All' : t === 'income' ? 'Income' : 'Expense'}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* Format Segment */}
          <View style={{ width: 120 }}>
            <Text style={[styles.segmentSubLabel, { color: colors.textMuted }]}>
              FORMAT
            </Text>
            <View
              style={[
                styles.segmentContainer,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              {['pdf', 'csv'].map((f) => {
                const active = format === f;
                return (
                  <Pressable
                    key={f}
                    onPress={() => setFormat(f)}
                    style={[
                      styles.segmentBtn,
                      { backgroundColor: active ? colors.accent : 'transparent' },
                    ]}
                  >
                    <Text
                      style={[
                        styles.segmentText,
                        { color: active ? '#FFFFFF' : colors.textSecondary },
                      ]}
                    >
                      {f.toUpperCase()}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        </View>

        {/* Quick Summary Pill */}
        <View
          style={[
            styles.summaryPill,
            {
              backgroundColor: isDarkColor(colors.background)
                ? 'rgba(99, 102, 241, 0.1)'
                : 'rgba(99, 102, 241, 0.06)',
              borderColor: 'rgba(99, 102, 241, 0.2)',
            },
          ]}
        >
          <Ionicons name="document-text-outline" size={16} color={colors.accent} />
          <Text style={[styles.summaryPillText, { color: colors.textSecondary }]}>
            {summary.count} transactions • Total Expense:{' '}
            {formatCurrency(summary.totalExpense, user?.currency)}
          </Text>
        </View>
      </ScrollView>

      {/* Floating Bottom Primary Action Row (Save vs Share) */}
      <View
        style={[
          styles.bottomFooter,
          {
            backgroundColor: colors.background,
            borderTopColor: colors.border,
            paddingBottom: Math.max(insets.bottom, 16),
          },
        ]}
      >
        <Button
          title="Save to Device"
          variant="secondary"
          onPress={() => handleExport('save')}
          loading={isExporting}
          disabled={isExporting || summary.count === 0}
          icon="save-outline"
          style={{ flex: 1, marginRight: 8 }}
        />
        <Button
          title={`Share ${format.toUpperCase()}`}
          onPress={() => handleExport('share')}
          loading={isExporting}
          disabled={isExporting || summary.count === 0}
          icon="share-outline"
          style={{ flex: 1.2 }}
        />
      </View>
    </KeyboardAvoidingView>
  );
};

const isDarkColor = (colorHex) => {
  return colorHex === '#0B0D14' || colorHex?.includes('141724');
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
  sectionLabel: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.2,
    marginBottom: 12,
    paddingLeft: 2,
  },
  pillContainer: {
    flexDirection: 'row',
    gap: 8,
    paddingBottom: 4,
  },
  pill: {
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 20,
    borderWidth: 1,
  },
  pillText: {
    fontSize: 13,
  },
  customDateRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 12,
  },
  inputSubLabel: {
    fontSize: 10,
    fontWeight: '700',
    marginBottom: 6,
  },
  dateInput: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
  },
  divider: {
    height: 1,
    marginVertical: 20,
    opacity: 0.6,
  },
  catSegmentRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 12,
  },
  catSegmentBtn: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
  },
  catSegmentText: {
    fontSize: 13,
  },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 6,
  },
  categoryChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 16,
    borderWidth: 1,
  },
  categoryChipText: {
    fontSize: 12,
  },
  filenameInput: {
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
  },
  optionsSegmentRow: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'center',
  },
  segmentSubLabel: {
    fontSize: 10,
    fontWeight: '700',
    marginBottom: 6,
  },
  segmentContainer: {
    flexDirection: 'row',
    borderWidth: 1,
    borderRadius: 10,
    padding: 3,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 7,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 7,
  },
  segmentText: {
    fontSize: 11,
    fontWeight: '700',
  },
  summaryPill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1,
    gap: 8,
    marginTop: 20,
  },
  summaryPillText: {
    fontSize: 12,
    fontWeight: '600',
  },
  bottomFooter: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 12,
    borderTopWidth: 1,
  },
});

export default ExportScreen;
