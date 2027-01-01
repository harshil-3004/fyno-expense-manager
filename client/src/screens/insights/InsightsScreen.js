import React, { useEffect, useCallback, useState, useMemo } from 'react';
import {
  ScrollView,
  View,
  Text,
  RefreshControl,
  StyleSheet,
  Pressable,
  Animated,
  Dimensions,
} from 'react-native';
import { useTheme } from '../../theme';
import { useDispatch, useSelector } from 'react-redux';
import { fetchMonthly, fetchCategory, fetchIncomeExpense, fetchInsights } from '../../redux/slices/analyticsSlice';
import { fetchBudgets } from '../../redux/slices/budgetSlice';
import { fetchGoals } from '../../redux/slices/goalSlice';
import { fetchExpenses } from '../../redux/slices/expenseSlice';
import { fetchIncomes } from '../../redux/slices/incomeSlice';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRoute, useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';

import Card from '../../components/ui/Card';
import ShimmerSkeleton from '../../components/ui/ShimmerSkeleton';
import TimelineEmptyState from '../../components/history/TimelineEmptyState';
import BarChartCard from '../../components/charts/BarChartCard';
import LineChartCard from '../../components/charts/LineChartCard';
import PlanScreen from '../plan/PlanScreen';
import PlansAndGoalsTab from '../../components/insights/PlansAndGoalsTab';
import AIReviewTab from '../../components/insights/AIReviewTab';
import { fetchWeeklyReview, fetchMonthlyReview } from '../../redux/slices/fynnSlice';
import { WeeklyReviewCard, MonthlyReviewCard } from '../../components/fynn/AIReviewCards';

// Core utilities
import { calculateFinancialHealthScore } from '../../utils/financialHealthEngine';
import { formatCurrency } from '../../utils/formatCurrency';
import { getCategoryById } from '../../constants/categories';

const screenWidth = Dimensions.get('window').width;

const InsightsScreen = () => {
  const { colors, spacing, typography, fontSize, borderRadius, shadows } = useTheme();
  const dispatch = useDispatch();
  const insets = useSafeAreaInsets();
  const route = useRoute();
  const navigation = useNavigation();

  // Redux Selectors
  const { monthly, category: serverCategory, incomeExpense, insights, loading: analyticsLoading } = useSelector((state) => state.analytics);
  const { items: rawExpenses, loading: expensesLoading } = useSelector((state) => state.expenses);
  const { items: rawIncomes, loading: incomesLoading } = useSelector((state) => state.income);
  const { items: budgets, loading: budgetsLoading } = useSelector((state) => state.budgets);
  const { items: goals, loading: goalsLoading } = useSelector((state) => state.goals);
  const { weeklyReview, monthlyReview, weeklyReviewLoading, monthlyReviewLoading, weeklyReviewError, monthlyReviewError } = useSelector((state) => state.fynn);
  const { user } = useSelector((state) => state.auth);

  // States
  const [refreshing, setRefreshing] = useState(false);
  const [activeSegment, setActiveSegment] = useState('insights'); // 'insights' | 'reviews' | 'plan'
  const [selectedTimeframe, setSelectedTimeframe] = useState('month'); // 'week' | 'month' | 'lastMonth' | 'year'
  const [selectedCategoryDetails, setSelectedCategoryDetails] = useState(null); // category ID or null for drilldown details
  const [spendingTimeframe, setSpendingTimeframe] = useState('monthly');

  const currency = user?.currency || 'INR';
  const loading = analyticsLoading || expensesLoading || incomesLoading || budgetsLoading || goalsLoading;

  const handleTimeframeChange = (tf) => {
    setSpendingTimeframe(tf);
    dispatch(fetchMonthly(tf));
  };

  const loadData = useCallback(() => {
    if (activeSegment === 'insights') {
      dispatch(fetchMonthly(spendingTimeframe));
      dispatch(fetchCategory('month'));
      dispatch(fetchIncomeExpense());
      dispatch(fetchInsights());
      // Load raw datasets for local period calculations
      dispatch(fetchExpenses({ limit: 1000 }));
      dispatch(fetchIncomes({ limit: 1000 }));
    } else if (activeSegment === 'reviews') {
      dispatch(fetchWeeklyReview());
      dispatch(fetchMonthlyReview());
    } else {
      const now = new Date();
      dispatch(fetchBudgets({ month: now.getMonth() + 1, year: now.getFullYear() }));
      dispatch(fetchGoals());
    }
  }, [dispatch, activeSegment, spendingTimeframe]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Deep-linking from Pulse widgets
  useEffect(() => {
    if (route.params?.tab) {
      setActiveSegment(route.params.tab);
    }
  }, [route.params?.tab]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    if (activeSegment === 'insights') {
      await Promise.all([
        dispatch(fetchMonthly(spendingTimeframe)),
        dispatch(fetchCategory('month')),
        dispatch(fetchIncomeExpense()),
        dispatch(fetchInsights()),
        dispatch(fetchExpenses({ limit: 1000 })),
        dispatch(fetchIncomes({ limit: 1000 })),
      ]);
    } else if (activeSegment === 'reviews') {
      await Promise.all([
        dispatch(fetchWeeklyReview()),
        dispatch(fetchMonthlyReview()),
      ]);
    } else {
      const now = new Date();
      await Promise.all([
        dispatch(fetchBudgets({ month: now.getMonth() + 1, year: now.getFullYear() })),
        dispatch(fetchGoals()),
      ]);
    }
    setRefreshing(false);
  }, [dispatch, activeSegment, spendingTimeframe]);

  // Period Date Range Helper
  const getPeriodDateBoundaries = (period) => {
    const start = new Date();
    const end = new Date();
    const now = new Date();

    if (period === 'week') {
      start.setDate(now.getDate() - 7);
    } else if (period === 'month') {
      start.setDate(1); // 1st of current month
    } else if (period === 'lastMonth') {
      start.setMonth(now.getMonth() - 1, 1);
      end.setDate(0); // Last day of previous month
    } else if (period === 'year') {
      start.setMonth(0, 1); // Jan 1st of this year
    }
    
    start.setHours(0, 0, 0, 0);
    end.setHours(23, 59, 59, 999);
    
    return { start, end };
  };

  // Local Filtered Computations for Insights Card
  const periodTotals = useMemo(() => {
    const { start, end } = getPeriodDateBoundaries(selectedTimeframe);
    
    // Filter incomes
    const incomesInPeriod = rawIncomes.filter((i) => {
      const d = new Date(i.date);
      return d >= start && d <= end;
    });

    // Filter expenses
    const expensesInPeriod = rawExpenses.filter((e) => {
      const d = new Date(e.date);
      return d >= start && d <= end;
    });

    const incomeSum = incomesInPeriod.reduce((sum, i) => sum + (i.amount || 0), 0);
    const expenseSum = expensesInPeriod.reduce((sum, e) => sum + (e.amount || 0), 0);
    const netSavings = incomeSum - expenseSum;

    // Category Breakdown Calculation
    const categoryTotals = {};
    expensesInPeriod.forEach((e) => {
      const cat = e.category || 'other';
      categoryTotals[cat] = (categoryTotals[cat] || 0) + e.amount;
    });

    const breakdownList = Object.keys(categoryTotals).map((catId) => {
      const total = categoryTotals[catId];
      const percentage = expenseSum > 0 ? Math.round((total / expenseSum) * 100) : 0;
      return {
        id: catId,
        total,
        percentage,
      };
    }).sort((a, b) => b.total - a.total);

    return {
      income: incomeSum,
      expenses: expenseSum,
      savings: netSavings,
      breakdown: breakdownList,
      rawExpenses: expensesInPeriod,
    };
  }, [selectedTimeframe, rawExpenses, rawIncomes]);

  // Compute overall financial health score using the modular engine
  const healthScoreDetails = useMemo(() => {
    return calculateFinancialHealthScore({
      income: periodTotals.income,
      expenses: periodTotals.expenses,
      budgets,
      goals,
    });
  }, [periodTotals.income, periodTotals.expenses, budgets, goals]);

  // Timeframe selector configurations
  const periodTabs = [
    { id: 'week', label: '7D' },
    { id: 'month', label: 'This Month' },
    { id: 'lastMonth', label: 'Last Month' },
    { id: 'year', label: 'Year' },
  ];

  const hasData = periodTotals.income > 0 || periodTotals.expenses > 0;

  // Loading indicator helper
  const renderLoadingSkeletons = () => (
    <View style={{ gap: spacing.md, marginTop: spacing.md }}>
      <ShimmerSkeleton height={140} style={{ borderRadius: borderRadius.lg }} />
      <ShimmerSkeleton height={90} style={{ borderRadius: borderRadius.lg }} />
      <ShimmerSkeleton height={200} style={{ borderRadius: borderRadius.lg }} />
    </View>
  );

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={{ paddingBottom: spacing['5xl'], paddingTop: insets.top + spacing.base }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.accent} colors={[colors.accent]} />}
      showsVerticalScrollIndicator={false}
    >
      <View style={{ paddingHorizontal: spacing.xl }}>
        <Text style={{ fontFamily: typography.h2.fontFamily, fontSize: fontSize['2xl'], color: colors.textPrimary, marginBottom: spacing.md }}>
          Financial Insights
        </Text>

        {/* Dashboard Section Segmented Tab bar */}
        <View style={[styles.segmentedContainer, { backgroundColor: colors.surfaceElevated, borderRadius: borderRadius.md }]}>
          {[
            { id: 'insights', label: 'Spending' },
            { id: 'reviews', label: 'AI Reviews' },
            { id: 'plan', label: 'Plan & Goals' },
          ].map((tab) => (
            <Pressable
              key={tab.id}
              onPress={() => setActiveSegment(tab.id)}
              style={[
                styles.segmentButton,
                activeSegment === tab.id && {
                  backgroundColor: colors.surface,
                  borderRadius: borderRadius.sm,
                },
              ]}
            >
              <Text
                style={{
                  fontFamily: activeSegment === tab.id ? typography.bodySemiBold.fontFamily : typography.body.fontFamily,
                  color: activeSegment === tab.id ? colors.accentDark : colors.textSecondary,
                  fontSize: fontSize.xs,
                }}
              >
                {tab.label}
              </Text>
            </Pressable>
          ))}
        </View>

        {activeSegment === 'insights' ? (
          /* SPENDING / INSIGHTS INDEX TAB */
          <View style={{ gap: spacing.lg }}>
            {/* Period Date Segmented Selector (Always Visible) */}
            <View style={[styles.periodBar, { backgroundColor: colors.surfaceElevated, borderRadius: borderRadius.pill }]}>
              {periodTabs.map((p) => {
                const isSel = selectedTimeframe === p.id;
                return (
                  <Pressable
                    key={p.id}
                    onPress={() => {
                      setSelectedTimeframe(p.id);
                      setSelectedCategoryDetails(null);
                    }}
                    style={[styles.periodButton, isSel && { backgroundColor: colors.accent, borderRadius: borderRadius.pill }]}
                  >
                    <Text style={{
                      fontFamily: isSel ? typography.bodySemiBold.fontFamily : typography.body.fontFamily,
                      fontSize: 11,
                      color: isSel ? colors.primary : colors.textSecondary
                    }}>
                      {p.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {loading && !hasData ? (
              renderLoadingSkeletons()
            ) : !hasData ? (
              <TimelineEmptyState
                icon="📈"
                title="Dashboard is empty"
                message="Add your daily transactions to compile spending trends and health scores."
                ctaText="Add Transaction"
                onCtaPress={() => navigation.navigate('AddTransaction')}
              />
            ) : (
              <>
                {/* Centerpiece Hero Insights Card */}
                <Card style={[styles.heroCard, { backgroundColor: colors.surfaceElevated, borderRadius: borderRadius['2xl'] }, shadows.sm]}>
                  <Text style={{ fontFamily: typography.label.fontFamily, fontSize: fontSize.xs, color: colors.textMuted, textTransform: 'uppercase', letterSpacing: 1 }}>
                    Net Savings
                  </Text>
                  <Text style={{ fontFamily: typography.amountLarge.fontFamily, fontSize: fontSize['3xl'], color: periodTotals.savings >= 0 ? colors.income : colors.expense, marginVertical: spacing.xs }}>
                    {formatCurrency(periodTotals.savings, currency)}
                  </Text>
                  
                  <View style={[styles.divider, { backgroundColor: colors.divider }]} />
                  
                  <View style={styles.heroStatsRow}>
                    <View>
                      <Text style={{ fontFamily: typography.caption.fontFamily, fontSize: 10, color: colors.textMuted }}>TOTAL INCOME</Text>
                      <Text style={{ fontFamily: typography.bodySemiBold.fontFamily, fontSize: fontSize.md, color: colors.income, marginTop: 2 }}>
                        {formatCurrency(periodTotals.income, currency)}
                      </Text>
                    </View>
                    <View style={{ alignItems: 'flex-end' }}>
                      <Text style={{ fontFamily: typography.caption.fontFamily, fontSize: 10, color: colors.textMuted }}>TOTAL SPENT</Text>
                      <Text style={{ fontFamily: typography.bodySemiBold.fontFamily, fontSize: fontSize.md, color: colors.expense, marginTop: 2 }}>
                        {formatCurrency(periodTotals.expenses, currency)}
                      </Text>
                    </View>
                  </View>
                </Card>

                {/* Financial Health Score Gauge */}
                <Card style={{ backgroundColor: colors.surfaceElevated, padding: spacing.lg, borderRadius: borderRadius.xl }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Text style={{ fontFamily: typography.bodySemiBold.fontFamily, fontSize: fontSize.md, color: colors.textPrimary }}>
                      Financial Health
                    </Text>
                    <View style={[styles.scoreBadge, { backgroundColor: healthScoreDetails.ratingColor + '20' }]}>
                      <Text style={{ fontFamily: typography.bodySemiBold.fontFamily, fontSize: fontSize.xs, color: healthScoreDetails.ratingColor }}>
                        {healthScoreDetails.rating}
                      </Text>
                    </View>
                  </View>

                  {/* score index meter */}
                  <View style={styles.scoreIndexMeterRow}>
                    <View style={styles.meterProgressOuter}>
                      <View style={[styles.meterProgressFill, { width: `${healthScoreDetails.score}%`, backgroundColor: healthScoreDetails.ratingColor }]} />
                    </View>
                    <Text style={{ fontFamily: typography.h2.fontFamily, fontSize: fontSize.xl, color: colors.textPrimary, marginLeft: 12 }}>
                      {healthScoreDetails.score}
                    </Text>
                  </View>
                  <Text style={{ fontFamily: typography.body.fontFamily, fontSize: fontSize.xs, color: colors.textSecondary, marginTop: spacing.sm, lineHeight: 18 }}>
                    {healthScoreDetails.explanation}
                  </Text>
                </Card>

                {/* spending breakdown progress list */}
                <Card style={{ backgroundColor: colors.surfaceElevated, padding: spacing.lg, borderRadius: borderRadius.xl }}>
                  <Text style={{ fontFamily: typography.bodySemiBold.fontFamily, fontSize: fontSize.md, color: colors.textPrimary, marginBottom: spacing.md }}>
                    Category Breakdown
                  </Text>
                  
                  {periodTotals.breakdown.length === 0 ? (
                    <Text style={{ fontFamily: typography.body.fontFamily, fontSize: fontSize.xs, color: colors.textMuted, textAlign: 'center', marginVertical: 20 }}>
                      No expenses tracked in this range.
                    </Text>
                  ) : (
                    <View style={{ gap: spacing.md }}>
                      {periodTotals.breakdown.map((item) => {
                        const cat = getCategoryById(item.id) || { label: item.id, emoji: '📦', color: '#666' };
                        const isSelected = selectedCategoryDetails === item.id;
                        
                        return (
                          <View key={item.id}>
                            <Pressable
                              onPress={() => setSelectedCategoryDetails(isSelected ? null : item.id)}
                              style={styles.categoryProgressRow}
                            >
                              <Text style={{ fontSize: 20, marginRight: spacing.sm }}>{cat.emoji}</Text>
                              <View style={{ flex: 1 }}>
                                <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
                                  <Text style={{ fontFamily: typography.bodyMedium.fontFamily, fontSize: fontSize.sm, color: colors.textPrimary }}>
                                    {cat.label}
                                  </Text>
                                  <Text style={{ fontFamily: typography.bodySemiBold.fontFamily, fontSize: fontSize.sm, color: colors.textPrimary }}>
                                    {formatCurrency(item.total, currency)}
                                  </Text>
                                </View>
                                
                                {/* progress bars */}
                                <View style={styles.barBackground}>
                                  <View style={[styles.barFill, { width: `${item.percentage}%`, backgroundColor: cat.color || colors.accent }]} />
                                </View>
                                
                                <Text style={{ fontFamily: typography.caption.fontFamily, fontSize: 10, color: colors.textMuted, marginTop: 3 }}>
                                  {item.percentage}% of spending
                                </Text>
                              </View>
                            </Pressable>

                            {/* Drilldown details on tap */}
                            {isSelected && (
                              <View style={[styles.drilldownList, { backgroundColor: colors.background, borderRadius: borderRadius.md, padding: spacing.sm, marginTop: spacing.xs }]}>
                                <Text style={{ fontFamily: typography.captionMedium.fontFamily, fontSize: 9, color: colors.textMuted, textTransform: 'uppercase', marginBottom: 6 }}>
                                  Recent Transactions
                                </Text>
                                {periodTotals.rawExpenses
                                  .filter((e) => e.category === item.id)
                                  .slice(0, 3)
                                  .map((tx) => (
                                    <View key={tx._id} style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 4 }}>
                                      <Text style={{ fontFamily: typography.body.fontFamily, fontSize: fontSize.xs, color: colors.textPrimary }} numberOfLines={1}>
                                        {tx.title || 'Manual expense'}
                                      </Text>
                                      <Text style={{ fontFamily: typography.bodyMedium.fontFamily, fontSize: fontSize.xs, color: colors.textSecondary }}>
                                        {formatCurrency(tx.amount, currency)}
                                      </Text>
                                    </View>
                                  ))}
                              </View>
                            )}
                          </View>
                        );
                      })}
                    </View>
                  )}
                </Card>

                {/* Charts support the insights */}
                {monthly && monthly.length > 0 && (
                  <BarChartCard
                    data={monthly}
                    title="Spending Trends"
                    timeframe={spendingTimeframe}
                    onTimeframeChange={handleTimeframeChange}
                    currency={currency}
                  />
                )}

                {incomeExpense && incomeExpense.length > 0 && (
                  <LineChartCard
                    data={incomeExpense}
                    title="Income vs Expense"
                    currency={currency}
                  />
                )}

                {/* Fynn AI Insights */}
                {insights && insights.length > 0 && (
                  <View>
                    <Text style={{ fontFamily: typography.bodySemiBold.fontFamily, fontSize: fontSize.md, color: colors.textPrimary, marginBottom: spacing.md }}>
                      Fynn AI Insights
                    </Text>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.md }}>
                      {insights.map((insight, index) => {
                        const msg = insight.text || insight.message || String(insight);
                        const emoji = insight.emoji || '✨';
                        return (
                          <Card key={index} style={[styles.insightSliderCard, { backgroundColor: colors.surfaceElevated, borderRadius: borderRadius.lg }]}>
                            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 6 }}>
                              <Text style={{ fontSize: 16, marginRight: 6 }}>{emoji}</Text>
                              <Text style={{ fontFamily: typography.captionMedium.fontFamily, fontSize: 10, color: colors.accent, textTransform: 'uppercase' }}>
                                {insight.type || 'Intelligence'}
                              </Text>
                            </View>
                            <Text style={{ fontFamily: typography.body.fontFamily, fontSize: fontSize.xs, color: colors.textPrimary, lineHeight: 18 }}>
                              {msg}
                            </Text>
                          </Card>
                        );
                      })}
                    </ScrollView>
                  </View>
                )}
              </>
            )}
          </View>
        ) : activeSegment === 'reviews' ? (
          /* FYNN AI REVIEW TAB */
          <AIReviewTab />
        ) : (
          /* PLAN & GOALS TAB */
          <PlansAndGoalsTab />
        )}
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  segmentedContainer: {
    flexDirection: 'row',
    padding: 4,
    marginBottom: 16,
  },
  segmentButton: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  periodBar: {
    flexDirection: 'row',
    padding: 3,
    alignSelf: 'center',
    width: '90%',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  periodButton: {
    flex: 1,
    paddingVertical: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroCard: {
    padding: 20,
  },
  heroStatsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 12,
  },
  divider: {
    height: 1,
    marginVertical: 12,
  },
  scoreBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  scoreIndexMeterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 16,
  },
  meterProgressOuter: {
    flex: 1,
    height: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 5,
    overflow: 'hidden',
  },
  meterProgressFill: {
    height: '100%',
    borderRadius: 5,
  },
  categoryProgressRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  barBackground: {
    height: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 3,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: 3,
  },
  drilldownList: {
    marginLeft: 32,
    borderLeftWidth: 2,
    borderLeftColor: 'rgba(255, 255, 255, 0.1)',
    paddingLeft: 10,
  },
  insightSliderCard: {
    width: 250,
    padding: 14,
  },
});

export default InsightsScreen;
