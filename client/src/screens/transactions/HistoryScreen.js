import React, { useEffect, useState, useCallback, useMemo, useRef } from 'react';
import {
  View,
  Text,
  SectionList,
  Pressable,
  TextInput,
  RefreshControl,
  StyleSheet,
  Modal,
  ScrollView,
  Animated,
  Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../theme';
import { useDispatch, useSelector } from 'react-redux';
import { fetchExpenses, deleteExpense, createExpense } from '../../redux/slices/expenseSlice';
import { fetchIncomes, deleteIncome, createIncome } from '../../redux/slices/incomeSlice';
import { fetchSummary } from '../../redux/slices/dashboardSlice';
import { showToast } from '../../redux/slices/uiSlice';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CATEGORIES, getCategoryById } from '../../constants/categories';
import { groupTransactionsByDate } from '../../utils/groupTransactionsByDate';
import TimelineSectionHeader from '../../components/history/TimelineSectionHeader';
import TimelineTransactionCard from '../../components/history/TimelineTransactionCard';
import TimelineEmptyState from '../../components/history/TimelineEmptyState';
import ShimmerSkeleton from '../../components/ui/ShimmerSkeleton';
import BottomSheet from '../../components/ui/BottomSheet';
import ConfirmModal from '../../components/ui/ConfirmModal';
import MoneyText from '../../components/ui/MoneyText';

const screenWidth = Dimensions.get('window').width;

const monthNames = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

const HistoryScreen = ({ navigation }) => {
  const { colors, spacing, typography, fontSize, borderRadius, shadows } = useTheme();
  const dispatch = useDispatch();
  const insets = useSafeAreaInsets();
  
  // Selectors
  const { user } = useSelector((state) => state.auth);
  const expenses = useSelector((state) => state.expenses);
  const income = useSelector((state) => state.income);

  // Expanded Search State
  const [searchActive, setSearchActive] = useState(false);
  const [search, setSearch] = useState('');
  const searchAnimWidth = useRef(new Animated.Value(0)).current;

  // Filter & Sorting State
  const [activeType, setActiveType] = useState('all'); // 'all' | 'expense' | 'income'
  const [selectedCategories, setSelectedCategories] = useState([]);
  const [timeRange, setTimeRange] = useState('all'); // 'all' | 'today' | 'week' | 'month'
  const [sortBy, setSortBy] = useState('-date');
  const [refreshing, setRefreshing] = useState(false);

  // Month Jumper State
  const [showCalendarModal, setShowCalendarModal] = useState(false);
  const [selectedMonthYear, setSelectedMonthYear] = useState(null); // { month: 0-11, year: YYYY } or null
  const [pickerYear, setPickerYear] = useState(new Date().getFullYear());

  // Bottom Sheet Details State
  const [selectedTx, setSelectedTx] = useState(null);
  const [showDetailsSheet, setShowDetailsSheet] = useState(false);

  // Delete Action Confirmation State
  const [txToDelete, setTxToDelete] = useState(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  // Filters bottom modal (Sort selections)
  const [showSortModal, setShowSortModal] = useState(false);

  // Fetch actions
  const loadData = useCallback(() => {
    const params = { sort: sortBy, limit: 50 };
    if (search) params.search = search;
    if (selectedCategories.length > 0) params.category = selectedCategories.join(',');
    dispatch(fetchExpenses(params));
    dispatch(fetchIncomes({ sort: sortBy, limit: 50, search }));
    dispatch(fetchSummary());
  }, [dispatch, search, selectedCategories, sortBy]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await Promise.all([
      dispatch(fetchExpenses({ sort: sortBy, limit: 50, category: selectedCategories.join(',') })),
      dispatch(fetchIncomes({ sort: sortBy, limit: 50 })),
      dispatch(fetchSummary()),
    ]);
    setRefreshing(false);
  }, [dispatch, sortBy, selectedCategories]);

  // Search input expand/collapse animator
  const toggleSearch = () => {
    if (searchActive) {
      Animated.timing(searchAnimWidth, {
        toValue: 0,
        duration: 250,
        useNativeDriver: false,
      }).start(() => {
        setSearchActive(false);
        setSearch('');
      });
    } else {
      setSearchActive(true);
      Animated.timing(searchAnimWidth, {
        toValue: screenWidth - 140, // leave space for title/close icon
        duration: 250,
        useNativeDriver: false,
      }).start();
    }
  };

  // Helper date filters matcher
  const isDateWithinRange = (txDateStr, range) => {
    const txDate = new Date(txDateStr);
    const today = new Date();
    
    if (range === 'today') {
      return txDate.toDateString() === today.toDateString();
    }
    if (range === 'week') {
      const oneWeekAgo = new Date();
      oneWeekAgo.setDate(today.getDate() - 7);
      return txDate >= oneWeekAgo;
    }
    if (range === 'month') {
      return txDate.getMonth() === today.getMonth() && txDate.getFullYear() === today.getFullYear();
    }
    return true;
  };

  // Compile expense/income list, apply filters, and sort
  const filteredTransactions = useMemo(() => {
    let merged = [];
    
    // 1. Filter by transaction type
    if (activeType === 'all' || activeType === 'expense') {
      let filteredExpenses = expenses.items;
      
      // Category filter
      if (selectedCategories.length > 0) {
        filteredExpenses = filteredExpenses.filter((e) => selectedCategories.includes(e.category));
      }
      merged = [...merged, ...filteredExpenses.map((e) => ({ ...e, type: 'expense' }))];
    }
    
    if (activeType === 'all' || activeType === 'income') {
      let filteredIncomes = income.items;
      
      // Income category filter
      if (selectedCategories.length > 0) {
        filteredIncomes = filteredIncomes.filter((i) => selectedCategories.includes(i.category));
      }
      merged = [...merged, ...filteredIncomes.map((i) => ({ ...i, type: 'income', title: i.sourceName }))];
    }

    // 2. Filter by search query
    if (search.trim()) {
      const query = search.toLowerCase();
      merged = merged.filter((t) => {
        const titleMatch = (t.title || t.sourceName || '').toLowerCase().includes(query);
        const noteMatch = (t.notes || '').toLowerCase().includes(query);
        const catMatch = (t.category || '').toLowerCase().includes(query);
        const amountMatch = String(t.amount).includes(query);
        return titleMatch || noteMatch || catMatch || amountMatch;
      });
    }

    // 3. Filter by Time Range chip
    if (timeRange !== 'all') {
      merged = merged.filter((t) => isDateWithinRange(t.date, timeRange));
    }

    // 4. Filter by Custom Date Jumper Selection
    if (selectedMonthYear) {
      merged = merged.filter((t) => {
        const txDate = new Date(t.date);
        return txDate.getMonth() === selectedMonthYear.month && txDate.getFullYear() === selectedMonthYear.year;
      });
    }

    // 5. Sort items
    merged.sort((a, b) => {
      if (sortBy === '-date') return new Date(b.date) - new Date(a.date);
      if (sortBy === 'date') return new Date(a.date) - new Date(b.date);
      if (sortBy === '-amount') return b.amount - a.amount;
      if (sortBy === 'amount') return a.amount - b.amount;
      return 0;
    });

    return merged;
  }, [expenses.items, income.items, activeType, selectedCategories, search, timeRange, selectedMonthYear, sortBy]);

  // Group transactions into SectionList timeline
  const sections = useMemo(() => groupTransactionsByDate(filteredTransactions), [filteredTransactions]);

  const currency = user?.currency || 'INR';
  const loading = expenses.loading || income.loading;

  // Sorting configurations
  const sorts = [
    { id: '-date', label: 'Newest First', icon: 'arrow-down' },
    { id: 'date', label: 'Oldest First', icon: 'arrow-up' },
    { id: '-amount', label: 'Highest Amount', icon: 'trending-up' },
    { id: 'amount', label: 'Lowest Amount', icon: 'trending-down' },
  ];

  // Action handlers
  const handleTxPress = (tx) => {
    setSelectedTx(tx);
    setShowDetailsSheet(true);
  };

  const handleEdit = (tx) => {
    setShowDetailsSheet(false);
    navigation.navigate('EditTransaction', { transaction: tx });
  };

  const handleDuplicate = async (tx) => {
    setShowDetailsSheet(false);
    dispatch(showToast({ message: 'Duplicating...', type: 'info' }));
    try {
      if (tx.type === 'expense') {
        await dispatch(
          createExpense({
            title: tx.title || 'Expense Duplicate',
            amount: tx.amount,
            category: tx.category || 'other',
            notes: tx.notes || '',
            date: new Date().toISOString(),
            source: 'manual',
          })
        ).unwrap();
      } else {
        await dispatch(
          createIncome({
            sourceName: tx.title || 'Income Duplicate',
            amount: tx.amount,
            category: tx.category || 'Other',
            notes: tx.notes || '',
            date: new Date().toISOString(),
            source: 'manual',
          })
        ).unwrap();
      }
      dispatch(showToast({ message: 'Transaction duplicated! 📋✨', type: 'success' }));
      loadData();
    } catch (err) {
      dispatch(showToast({ message: err || 'Failed to duplicate', type: 'error' }));
    }
  };

  const handleDeleteConfirm = (tx) => {
    setShowDetailsSheet(false);
    setTxToDelete(tx);
    setShowDeleteConfirm(true);
  };

  const handleDelete = async () => {
    if (!txToDelete) return;
    setShowDeleteConfirm(false);
    const id = txToDelete._id;
    const type = txToDelete.type;

    dispatch(showToast({ message: 'Deleting...', type: 'info' }));
    try {
      if (type === 'expense') {
        await dispatch(deleteExpense(id)).unwrap();
      } else {
        await dispatch(deleteIncome(id)).unwrap();
      }
      dispatch(showToast({ message: 'Transaction deleted! 🗑️', type: 'success' }));
      setTxToDelete(null);
      loadData();
    } catch (err) {
      dispatch(showToast({ message: err || 'Failed to delete', type: 'error' }));
    }
  };

  const resetAllFilters = () => {
    setActiveType('all');
    setSelectedCategories([]);
    setTimeRange('all');
    setSelectedMonthYear(null);
    setSearch('');
  };

  const isAnyFilterActive = activeType !== 'all' || selectedCategories.length > 0 || timeRange !== 'all' || selectedMonthYear !== null || search !== '';

  const renderSectionHeader = useCallback(({ section }) => (
    <TimelineSectionHeader
      title={section.title}
      subtitle={section.subtitle}
      count={section.count}
      totalExpense={section.totalExpense}
      totalIncome={section.totalIncome}
      currency={currency}
    />
  ), [currency]);

  const renderItem = useCallback(({ item, index }) => (
    <TimelineTransactionCard
      transaction={item}
      currency={currency}
      onPress={handleTxPress}
      onEdit={() => handleEdit(item)}
      onDelete={() => handleDeleteConfirm(item)}
      index={index}
    />
  ), [currency]);

  // Loading skeleton rendering
  const renderLoadingSkeletons = () => (
    <View style={{ paddingHorizontal: spacing.xl, gap: spacing.md, marginTop: spacing.md }}>
      {[1, 2, 3, 4, 5].map((idx) => (
        <View key={idx} style={[styles.shimmerCard, { backgroundColor: colors.surface, borderRadius: borderRadius.lg, padding: spacing.base }]}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <ShimmerSkeleton width={44} height={44} style={{ borderRadius: borderRadius.md, marginRight: 12 }} />
            <View style={{ flex: 1, gap: 6 }}>
              <ShimmerSkeleton width="60%" height={16} />
              <ShimmerSkeleton width="40%" height={12} />
            </View>
            <ShimmerSkeleton width={70} height={20} />
          </View>
        </View>
      ))}
    </View>
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.background, paddingTop: insets.top }]}>
      {/* Modern Header Toolbar */}
      <View style={[styles.header, { paddingHorizontal: spacing.xl, paddingVertical: spacing.sm }]}>
        {!searchActive && (
          <Text style={{ fontFamily: typography.h2.fontFamily, fontSize: fontSize.xl, color: colors.textPrimary }}>
            History
          </Text>
        )}

        {/* Expandable Search Input */}
        {searchActive ? (
          <Animated.View style={[styles.expandedSearchWrapper, { width: searchAnimWidth, backgroundColor: colors.surfaceVariant, borderRadius: borderRadius.pill }]}>
            <Ionicons name="search-outline" size={16} color={colors.textMuted} style={{ marginLeft: 10 }} />
            <TextInput
              value={search}
              onChangeText={setSearch}
              placeholder="Search history..."
              placeholderTextColor={colors.textMuted}
              autoFocus
              style={[styles.searchInputField, { color: colors.textPrimary, fontFamily: typography.body.fontFamily, fontSize: fontSize.sm }]}
            />
            <Pressable onPress={toggleSearch} style={{ padding: 6 }}>
              <Ionicons name="close" size={16} color={colors.textMuted} />
            </Pressable>
          </Animated.View>
        ) : (
          <View style={{ flex: 1 }} />
        )}

        {/* Toolbar Buttons */}
        <View style={styles.headerButtonsRow}>
          {!searchActive && (
            <Pressable onPress={toggleSearch} style={({ pressed }) => [styles.headerIconBtn, { backgroundColor: colors.surfaceVariant, borderRadius: borderRadius.pill, opacity: pressed ? 0.8 : 1 }]}>
              <Ionicons name="search-outline" size={18} color={colors.textPrimary} />
            </Pressable>
          )}

          <Pressable onPress={() => setShowSortModal(true)} style={({ pressed }) => [styles.headerIconBtn, { backgroundColor: colors.surfaceVariant, borderRadius: borderRadius.pill, opacity: pressed ? 0.8 : 1 }]}>
            <Ionicons name="funnel-outline" size={18} color={colors.textPrimary} />
          </Pressable>

          <Pressable onPress={() => setShowCalendarModal(true)} style={({ pressed }) => [styles.headerIconBtn, { backgroundColor: colors.surfaceVariant, borderRadius: borderRadius.pill, opacity: pressed ? 0.8 : 1 }]}>
            <Ionicons name="calendar-outline" size={18} color={colors.textPrimary} />
          </Pressable>

          <Pressable onPress={() => navigation.navigate('ExportScreen', { filteredTransactions })} style={({ pressed }) => [styles.headerIconBtn, { backgroundColor: colors.surfaceVariant, borderRadius: borderRadius.pill, opacity: pressed ? 0.8 : 1 }]}>
            <Ionicons name="download-outline" size={18} color={colors.textPrimary} />
          </Pressable>
        </View>
      </View>

      {/* Smart Filters Chips row */}
      <View style={{ height: 42, marginBottom: spacing.xs }}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ alignItems: 'center', paddingHorizontal: spacing.xl }}
        >
          {/* Active clear all button */}
          {isAnyFilterActive && (
            <Pressable
              onPress={resetAllFilters}
              style={({ pressed }) => [
                styles.resetChip,
                {
                  backgroundColor: colors.expenseAccent + '15',
                  borderColor: colors.expenseAccent,
                  borderRadius: borderRadius.full,
                  marginRight: spacing.sm,
                  opacity: pressed ? 0.75 : 1
                }
              ]}
            >
              <Text style={{ fontFamily: typography.bodySemiBold.fontFamily, fontSize: fontSize.xs, color: colors.expenseAccent }}>
                Clear Filters ×
              </Text>
            </Pressable>
          )}

          {/* Type filters */}
          {[
            { id: 'expense', label: 'Expenses' },
            { id: 'income', label: 'Income' },
          ].map((typeItem) => {
            const isSel = activeType === typeItem.id;
            return (
              <Pressable
                key={typeItem.id}
                onPress={() => setActiveType(isSel ? 'all' : typeItem.id)}
                style={[
                  styles.filterChip,
                  {
                    backgroundColor: isSel ? colors.accent : colors.surfaceVariant,
                    borderRadius: borderRadius.full,
                    marginRight: spacing.sm,
                  }
                ]}
              >
                <Text style={{
                  fontFamily: isSel ? typography.bodySemiBold.fontFamily : typography.body.fontFamily,
                  fontSize: fontSize.xs,
                  color: isSel ? colors.primary : colors.textSecondary
                }}>
                  {typeItem.label}
                </Text>
              </Pressable>
            );
          })}

          {/* Time range filters */}
          {[
            { id: 'today', label: 'Today' },
            { id: 'week', label: 'This Week' },
            { id: 'month', label: 'This Month' },
          ].map((timeItem) => {
            const isSel = timeRange === timeItem.id;
            return (
              <Pressable
                key={timeItem.id}
                onPress={() => setTimeRange(isSel ? 'all' : timeItem.id)}
                style={[
                  styles.filterChip,
                  {
                    backgroundColor: isSel ? colors.accent : colors.surfaceVariant,
                    borderRadius: borderRadius.full,
                    marginRight: spacing.sm,
                  }
                ]}
              >
                <Text style={{
                  fontFamily: isSel ? typography.bodySemiBold.fontFamily : typography.body.fontFamily,
                  fontSize: fontSize.xs,
                  color: isSel ? colors.primary : colors.textSecondary
                }}>
                  {timeItem.label}
                </Text>
              </Pressable>
            );
          })}

          {/* Core category filters */}
          {(activeType === 'all' || activeType === 'expense') &&
            CATEGORIES.map((cat) => {
              const isSel = selectedCategories.includes(cat.id);
              return (
                <Pressable
                  key={cat.id}
                  onPress={() => {
                    setSelectedCategories((prev) => {
                      if (prev.includes(cat.id)) {
                        return prev.filter((id) => id !== cat.id);
                      }
                      return [...prev, cat.id];
                    });
                  }}
                  style={[
                    styles.filterChip,
                    {
                      backgroundColor: isSel ? `${colors.accent}20` : colors.surfaceVariant,
                      borderColor: isSel ? colors.accent : 'transparent',
                      borderWidth: isSel ? 1 : 0,
                      borderRadius: borderRadius.full,
                      marginRight: spacing.sm,
                    }
                  ]}
                >
                  <Text style={{
                    fontFamily: isSel ? typography.bodySemiBold.fontFamily : typography.body.fontFamily,
                    fontSize: fontSize.xs,
                    color: isSel ? colors.accent : colors.textSecondary
                  }}>
                    {cat.emoji} {cat.label}
                  </Text>
                </Pressable>
              );
            })}
        </ScrollView>
      </View>

      {/* Date Jumper Active Banner */}
      {selectedMonthYear && (
        <View style={[styles.activeMonthBanner, { backgroundColor: colors.surfaceVariant, marginHorizontal: spacing.xl, borderRadius: borderRadius.lg, paddingVertical: spacing.xs, paddingHorizontal: spacing.md }]}>
          <Ionicons name="calendar-outline" size={14} color={colors.textSecondary} />
          <Text style={{ fontFamily: typography.bodyMedium.fontFamily, fontSize: fontSize.xs, color: colors.textSecondary, marginLeft: 6 }}>
            Showing: {monthNames[selectedMonthYear.month]} {selectedMonthYear.year}
          </Text>
          <Pressable onPress={() => setSelectedMonthYear(null)} style={{ marginLeft: 'auto', padding: 4 }}>
            <Ionicons name="close-circle" size={16} color={colors.textMuted} />
          </Pressable>
        </View>
      )}

      {/* Loading Skeletons vs Timeline Lists */}
      {loading && filteredTransactions.length === 0 ? (
        renderLoadingSkeletons()
      ) : (
        <SectionList
          sections={sections}
          keyExtractor={(item) => item._id}
          renderSectionHeader={renderSectionHeader}
          renderItem={renderItem}
          ListEmptyComponent={() => (
            <TimelineEmptyState
              message={isAnyFilterActive ? "No transactions match your active filters." : "No records tracked yet."}
              ctaText={isAnyFilterActive ? "Reset Filters" : "Log a transaction"}
              onCtaPress={isAnyFilterActive ? resetAllFilters : () => navigation.navigate('AddTransaction')}
            />
          )}
          stickySectionHeadersEnabled={true}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={colors.accent}
              colors={[colors.accent]}
            />
          }
          contentContainerStyle={{ flexGrow: 1, paddingBottom: spacing['5xl'], paddingTop: spacing.sm }}
          showsVerticalScrollIndicator={false}
          initialNumToRender={15}
          maxToRenderPerBatch={10}
          windowSize={7}
        />
      )}

      {/* Details Bottom Sheet View */}
      <BottomSheet
        visible={showDetailsSheet}
        onClose={() => setShowDetailsSheet(false)}
        title="Transaction Details"
      >
        {selectedTx && (() => {
          const isExp = selectedTx.type === 'expense';
          const cat = isExp ? getCategoryById(selectedTx.category) : { label: 'Income', emoji: '💰', color: colors.success };
          const activeAccentColor = isExp ? colors.expense : colors.success;
          
          return (
            <View style={styles.sheetTxDetailsContainer}>
              {/* Massive Amount Display */}
              <View style={styles.sheetAmountBlock}>
                <MoneyText
                  amount={selectedTx.amount}
                  currency={currency}
                  signed={true}
                  type={selectedTx.type}
                  style={{
                    fontFamily: typography.amountLarge.fontFamily,
                    fontSize: fontSize['4xl'],
                    color: activeAccentColor,
                  }}
                />
              </View>

              {/* Transaction Metadata Grid */}
              <View style={[styles.sheetMetadataGrid, { borderTopColor: colors.border, borderBottomColor: colors.border }]}>
                {/* Title */}
                <View style={styles.sheetMetaRow}>
                  <Text style={[styles.sheetLabelText, { color: colors.textMuted }]}>Merchant / Title</Text>
                  <Text style={[styles.sheetValueText, { color: colors.textPrimary }]}>
                    {selectedTx.title || selectedTx.sourceName}
                  </Text>
                </View>

                {/* Category */}
                <View style={styles.sheetMetaRow}>
                  <Text style={[styles.sheetLabelText, { color: colors.textMuted }]}>Category</Text>
                  <View style={styles.sheetCategoryChip}>
                    <Text style={{ fontSize: 16, marginRight: 4 }}>{cat.emoji}</Text>
                    <Text style={{ fontFamily: typography.bodySemiBold.fontFamily, fontSize: fontSize.sm, color: colors.textPrimary }}>
                      {cat.label}
                    </Text>
                  </View>
                </View>

                {/* Date */}
                <View style={styles.sheetMetaRow}>
                  <Text style={[styles.sheetLabelText, { color: colors.textMuted }]}>Date & Time</Text>
                  <Text style={[styles.sheetValueText, { color: colors.textPrimary }]}>
                    {new Date(selectedTx.date).toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric', year: 'numeric' })}
                    {' at '}
                    {new Date(selectedTx.date).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}
                  </Text>
                </View>

                {/* Notes */}
                <View style={styles.sheetMetaRow}>
                  <Text style={[styles.sheetLabelText, { color: colors.textMuted }]}>Notes / Context</Text>
                  <Text style={[styles.sheetValueText, { color: selectedTx.notes ? colors.textPrimary : colors.textMuted, fontStyle: selectedTx.notes ? 'normal' : 'italic' }]}>
                    {selectedTx.notes || 'No description added.'}
                  </Text>
                </View>
              </View>

              {/* Bottom Sheet Action Buttons */}
              <View style={styles.sheetActionsRow}>
                <Pressable
                  onPress={() => handleEdit(selectedTx)}
                  style={({ pressed }) => [
                    styles.sheetActionBtn,
                    { backgroundColor: colors.surfaceVariant, borderRadius: borderRadius.lg, opacity: pressed ? 0.8 : 1 }
                  ]}
                >
                  <Ionicons name="pencil-outline" size={18} color={colors.accent} />
                  <Text style={[styles.sheetActionBtnText, { color: colors.accent }]}>Edit</Text>
                </Pressable>

                <Pressable
                  onPress={() => handleDuplicate(selectedTx)}
                  style={({ pressed }) => [
                    styles.sheetActionBtn,
                    { backgroundColor: colors.surfaceVariant, borderRadius: borderRadius.lg, opacity: pressed ? 0.8 : 1 }
                  ]}
                >
                  <Ionicons name="copy-outline" size={18} color={colors.textPrimary} />
                  <Text style={[styles.sheetActionBtnText, { color: colors.textPrimary }]}>Duplicate</Text>
                </Pressable>

                <Pressable
                  onPress={() => handleDeleteConfirm(selectedTx)}
                  style={({ pressed }) => [
                    styles.sheetActionBtn,
                    { backgroundColor: colors.expenseAccent + '15', borderRadius: borderRadius.lg, opacity: pressed ? 0.8 : 1 }
                  ]}
                >
                  <Ionicons name="trash-outline" size={18} color={colors.expenseAccent} />
                  <Text style={[styles.sheetActionBtnText, { color: colors.expenseAccent }]}>Delete</Text>
                </Pressable>
              </View>
            </View>
          );
        })()}
      </BottomSheet>

      {/* Sort selection Modal */}
      <Modal
        visible={showSortModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowSortModal(false)}
      >
        <Pressable style={styles.sortModalOverlay} onPress={() => setShowSortModal(false)}>
          <View style={[styles.sortModalContent, { backgroundColor: colors.surface, borderRadius: borderRadius.card }]}>
            <Text style={[styles.sortModalTitle, { color: colors.textPrimary, fontFamily: typography.bodySemiBold.fontFamily, fontSize: fontSize.base, borderBottomColor: colors.border }]}>
              Sort Transactions By
            </Text>
            <View>
              {sorts.map((s) => {
                const isSelected = sortBy === s.id;
                return (
                  <Pressable
                    key={s.id}
                    onPress={() => {
                      setSortBy(s.id);
                      setShowSortModal(false);
                    }}
                    style={({ pressed }) => [
                      styles.sortOptionRow,
                      { opacity: pressed ? 0.85 : 1 }
                    ]}
                  >
                    <Ionicons name={s.icon} size={18} color={isSelected ? colors.accent : colors.textSecondary} style={{ marginRight: 10 }} />
                    <Text style={{
                      fontFamily: isSelected ? typography.bodySemiBold.fontFamily : typography.body.fontFamily,
                      fontSize: fontSize.sm,
                      color: isSelected ? colors.accent : colors.textPrimary
                    }}>
                      {s.label}
                    </Text>
                    {isSelected && <Ionicons name="checkmark" size={18} color={colors.accent} style={{ marginLeft: 'auto' }} />}
                  </Pressable>
                );
              })}
            </View>
          </View>
        </Pressable>
      </Modal>

      {/* Custom Calendar Month Jumper Modal */}
      <Modal
        visible={showCalendarModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowCalendarModal(false)}
      >
        <Pressable style={styles.sortModalOverlay} onPress={() => setShowCalendarModal(false)}>
          <View style={[styles.calendarJumperContent, { backgroundColor: colors.surface, borderRadius: borderRadius.card }]}>
            {/* Year Selector row */}
            <View style={styles.jumperYearRow}>
              <Pressable onPress={() => setPickerYear(prev => prev - 1)} style={styles.jumperYearBtn}>
                <Ionicons name="chevron-back" size={18} color={colors.textPrimary} />
              </Pressable>
              <Text style={{ fontFamily: typography.bodySemiBold.fontFamily, fontSize: fontSize.base, color: colors.textPrimary }}>
                {pickerYear}
              </Text>
              <Pressable onPress={() => setPickerYear(prev => prev + 1)} style={styles.jumperYearBtn}>
                <Ionicons name="chevron-forward" size={18} color={colors.textPrimary} />
              </Pressable>
            </View>

            {/* Months grid */}
            <View style={styles.jumperMonthsGrid}>
              {monthNames.map((monthName, idx) => {
                const isSelected = selectedMonthYear && selectedMonthYear.month === idx && selectedMonthYear.year === pickerYear;
                return (
                  <Pressable
                    key={idx}
                    onPress={() => {
                      setSelectedMonthYear({ month: idx, year: pickerYear });
                      setShowCalendarModal(false);
                    }}
                    style={({ pressed }) => [
                      styles.jumperMonthCell,
                      {
                        backgroundColor: isSelected ? colors.accent : colors.surfaceVariant,
                        borderRadius: borderRadius.lg,
                        opacity: pressed ? 0.8 : 1,
                      }
                    ]}
                  >
                    <Text style={{
                      fontFamily: isSelected ? typography.bodySemiBold.fontFamily : typography.body.fontFamily,
                      fontSize: fontSize.xs,
                      color: isSelected ? '#FFFFFF' : colors.textPrimary,
                    }}>
                      {monthName.slice(0, 3)}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Pressable
              onPress={() => {
                setSelectedMonthYear(null);
                setShowCalendarModal(false);
              }}
              style={({ pressed }) => [
                styles.jumperClearBtn,
                { borderTopColor: colors.border, opacity: pressed ? 0.8 : 1 }
              ]}
            >
              <Text style={{ fontFamily: typography.bodySemiBold.fontFamily, fontSize: fontSize.sm, color: colors.expenseAccent }}>
                Clear Date Jumper
              </Text>
            </Pressable>
          </View>
        </Pressable>
      </Modal>

      {/* Delete confirmation dialog */}
      <ConfirmModal
        visible={showDeleteConfirm}
        title="Delete Transaction"
        message="Are you sure you want to delete this transaction? This action cannot be undone."
        confirmText="Delete"
        cancelText="Cancel"
        onCancel={() => setShowDeleteConfirm(false)}
        onConfirm={handleDelete}
        danger={true}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 56,
  },
  expandedSearchWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 4,
    paddingHorizontal: 8,
    marginRight: 10,
    height: 38,
  },
  searchInputField: {
    flex: 1,
    paddingVertical: 4,
    marginLeft: 6,
  },
  headerButtonsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerIconBtn: {
    width: 36,
    height: 36,
    justifyContent: 'center',
    alignItems: 'center',
  },
  resetChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    justifyContent: 'center',
    alignItems: 'center',
  },
  shimmerCard: {
    height: 76,
    justifyContent: 'center',
  },
  activeMonthBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 4,
  },
  sheetTxDetailsContainer: {
    paddingTop: 10,
  },
  sheetAmountBlock: {
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 20,
  },
  sheetMetadataGrid: {
    borderTopWidth: 1,
    borderBottomWidth: 1,
    paddingVertical: 14,
    gap: 14,
    marginBottom: 20,
  },
  sheetMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sheetLabelText: {
    fontSize: 12,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  sheetValueText: {
    fontSize: 14,
    fontWeight: '500',
    maxWidth: '65%',
    textAlign: 'right',
  },
  sheetCategoryChip: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  sheetActionsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
  },
  sheetActionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    gap: 6,
  },
  sheetActionBtnText: {
    fontSize: 13,
    fontWeight: '600',
  },
  sortModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  sortModalContent: {
    width: '80%',
    padding: 16,
  },
  sortModalTitle: {
    paddingBottom: 10,
    marginBottom: 10,
    borderBottomWidth: 1,
    textAlign: 'center',
  },
  sortOptionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
  },
  calendarJumperContent: {
    width: '85%',
    padding: 16,
  },
  jumperYearRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  jumperYearBtn: {
    padding: 8,
  },
  jumperMonthsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    justifyContent: 'space-between',
  },
  jumperMonthCell: {
    width: '30%',
    paddingVertical: 10,
    alignItems: 'center',
    marginBottom: 8,
  },
  jumperClearBtn: {
    marginTop: 16,
    paddingTop: 12,
    borderTopWidth: 1,
    alignItems: 'center',
  },
});

export default HistoryScreen;
