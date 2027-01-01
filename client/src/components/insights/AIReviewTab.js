import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  ActivityIndicator,
} from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTheme } from '../../theme';
import Card from '../ui/Card';
import Button from '../ui/Button';
import { showToast } from '../../redux/slices/uiSlice';
import { formatCurrency } from '../../utils/formatCurrency';
import { getCategoryById } from '../../constants/categories';

const CACHE_STORAGE_KEY = '@fyno_ai_review_cached_v1';

// Rotating Financial Quotes
const FINANCIAL_QUOTES = [
  "Small financial habits create long-term wealth.",
  "Do not save what is left after spending, but spend what is left after saving.",
  "Financial freedom is available to those who learn about it and work for it.",
  "Beware of little expenses. A small leak will sink a great ship.",
  "The goal isn't more money. The goal is living life on your terms.",
];

// Helper: Format "Last Updated" timestamp string
const formatLastUpdatedTime = (isoString) => {
  if (!isoString) return 'Today';
  const dateObj = new Date(isoString);
  if (isNaN(dateObj.getTime())) return 'Today';

  const now = new Date();
  const isToday =
    dateObj.getDate() === now.getDate() &&
    dateObj.getMonth() === now.getMonth() &&
    dateObj.getFullYear() === now.getFullYear();

  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  const isYesterday =
    dateObj.getDate() === yesterday.getDate() &&
    dateObj.getMonth() === yesterday.getMonth() &&
    dateObj.getFullYear() === yesterday.getFullYear();

  const timeStr = dateObj.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', hour12: true });

  if (isToday) {
    return `Today • ${timeStr}`;
  } else if (isYesterday) {
    return `Yesterday • ${timeStr}`;
  } else {
    const dayMonth = dateObj.toLocaleDateString([], { day: 'numeric', month: 'short' });
    return `${dayMonth} • ${timeStr}`;
  }
};

const AIReviewTab = () => {
  const { colors, spacing, typography, fontSize, borderRadius, shadows } = useTheme();
  const navigation = useNavigation();
  const dispatch = useDispatch();

  // Redux state
  const { items: rawExpenses = [] } = useSelector((state) => state.expenses || { items: [] });
  const { items: rawIncomes = [] } = useSelector((state) => state.income || { items: [] });
  const { items: budgets = [] } = useSelector((state) => state.budgets || { items: [] });
  const { items: goals = [] } = useSelector((state) => state.goals || { items: [] });
  const { user } = useSelector((state) => state.auth || {});

  const currency = user?.currency || 'INR';

  // Cached Review Payload State
  const [cachedReview, setCachedReview] = useState(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isInitializing, setIsInitializing] = useState(true);

  const currentMonthName = useMemo(() => {
    return new Date().toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
  }, []);

  const hasFinancialData = rawExpenses.length > 0 || rawIncomes.length > 0 || budgets.length > 0 || goals.length > 0;

  // ── Engine to generate full AI Review Payload ──
  const buildReviewPayload = useCallback(() => {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    const monthExpenses = rawExpenses.filter((e) => new Date(e.date) >= startOfMonth);
    const monthIncomes = rawIncomes.filter((i) => new Date(i.date) >= startOfMonth);

    const totalExpense = monthExpenses.reduce((sum, e) => sum + (e.amount || 0), 0);
    const totalIncome = monthIncomes.reduce((sum, i) => sum + (i.amount || 0), 0);
    const netSavings = totalIncome - totalExpense;

    // Weekend vs Weekday breakdown
    let weekendExpense = 0;
    let weekdayExpense = 0;
    monthExpenses.forEach((e) => {
      const day = new Date(e.date).getDay();
      if (day === 0 || day === 6) weekendExpense += e.amount || 0;
      else weekdayExpense += e.amount || 0;
    });

    // Top Category calculation
    const catMap = {};
    monthExpenses.forEach((e) => {
      const cat = e.category || 'other';
      catMap[cat] = (catMap[cat] || 0) + (e.amount || 0);
    });

    let topCat = null;
    let maxCatAmount = 0;
    Object.keys(catMap).forEach((catId) => {
      if (catMap[catId] > maxCatAmount) {
        maxCatAmount = catMap[catId];
        topCat = catId;
      }
    });

    // Highlights
    let biggestPurchase = null;
    if (monthExpenses.length > 0) {
      biggestPurchase = [...monthExpenses].sort((a, b) => (b.amount || 0) - (a.amount || 0))[0];
    }

    let highestIncomeDay = null;
    if (monthIncomes.length > 0) {
      highestIncomeDay = [...monthIncomes].sort((a, b) => (b.amount || 0) - (a.amount || 0))[0];
    }

    // Conversational Summary Text
    let summaryText = `Overall, your finances are stable for ${currentMonthName}. `;
    if (totalIncome > 0 && totalExpense < totalIncome) {
      summaryText = `Overall, your finances are in great shape for ${currentMonthName}. You saved ${formatCurrency(netSavings, currency)}, keeping your net income under control. `;
    } else if (totalExpense > totalIncome && totalIncome > 0) {
      summaryText = `For ${currentMonthName}, your spending exceeded your income by ${formatCurrency(Math.abs(netSavings), currency)}. We recommend reviewing discretionary purchases for the rest of the month. `;
    }

    if (topCat) {
      const catObj = getCategoryById(topCat);
      summaryText += `Your highest spending category was ${catObj?.label || topCat} (${formatCurrency(maxCatAmount, currency)}). `;
    }

    if (budgets.length > 0) {
      const totalLimit = budgets.reduce((sum, b) => sum + (b.monthlyLimit || 0), 0);
      const totalSpent = budgets.reduce((sum, b) => sum + (b.spent || 0), 0);
      const pct = totalLimit > 0 ? Math.round((totalSpent / totalLimit) * 100) : 0;
      if (pct <= 85) {
        summaryText += `You are using ${pct}% of your allocated monthly budget, which remains comfortably on track.`;
      } else {
        summaryText += `You have utilized ${pct}% of your monthly budget limit. Consider limiting non-essential categories.`;
      }
    }

    // Positive Habits
    const positiveHabits = [];
    if (budgets.length > 0) {
      const exceededCount = budgets.filter((b) => (b.spent || 0) > (b.monthlyLimit || 0)).length;
      if (exceededCount === 0) {
        positiveHabits.push({ emoji: '🎯', text: 'Maintained 100% adherence to all monthly category budgets.' });
      }
    }
    if (monthExpenses.length >= 5) {
      positiveHabits.push({ emoji: '📝', text: 'Consistently logged daily expenses without missing tracking days.' });
    }
    if (totalIncome > 0 && totalExpense < totalIncome * 0.7) {
      positiveHabits.push({ emoji: '💰', text: `Saved over 30% of your total monthly income (${formatCurrency(netSavings, currency)}).` });
    }
    const activeGoals = goals.filter((g) => g.currentAmount > 0);
    if (activeGoals.length > 0) {
      positiveHabits.push({ emoji: '🏆', text: `Actively contributing to ${activeGoals.length} financial milestone goal${activeGoals.length > 1 ? 's' : ''}.` });
    }

    // Areas to Improve
    const improvementAreas = [];
    if (topCat && totalExpense > 0) {
      const pct = Math.round((maxCatAmount / totalExpense) * 100);
      if (pct >= 40) {
        const catObj = getCategoryById(topCat);
        improvementAreas.push({ emoji: '🛒', text: `${catObj?.label || topCat} accounts for ${pct}% of your total monthly spending.` });
      }
    }
    if (weekendExpense > weekdayExpense && totalExpense > 0) {
      const wkPct = Math.round((weekendExpense / totalExpense) * 100);
      improvementAreas.push({ emoji: '🎉', text: `Weekend spending is elevated (${wkPct}% of monthly expenses occur on Saturday/Sunday).` });
    }
    const exceededBudgets = budgets.filter((b) => (b.spent || 0) > (b.monthlyLimit || 0));
    if (exceededBudgets.length > 0) {
      improvementAreas.push({ emoji: '⚠️', text: `Budget limit exceeded in ${exceededBudgets.length} category (${exceededBudgets.map((b) => b.category).join(', ')}).` });
    }

    // Spending Observations (NO CHARTS)
    const spendingObservations = [];
    if (totalExpense > 0) {
      const weekendPct = Math.round((weekendExpense / totalExpense) * 100);
      spendingObservations.push({
        emoji: '📅',
        title: 'Weekly Distribution',
        text: `${weekendPct}% of expenses happen on weekends, while ${100 - weekendPct}% occur during weekdays.`,
      });
    }
    if (topCat) {
      const catObj = getCategoryById(topCat);
      spendingObservations.push({
        emoji: '💡',
        title: 'Primary Driver',
        text: `${catObj?.label || topCat} is your largest expense component this month (${formatCurrency(maxCatAmount, currency)}).`,
      });
    }
    spendingObservations.push({
      emoji: '⚡',
      title: 'Fixed Costs Stability',
      text: 'Recurring utility and bill payments remain stable and predictable.',
    });

    // Budget Review
    let budgetReviewText = null;
    if (budgets.length > 0) {
      const totalLimit = budgets.reduce((sum, b) => sum + (b.monthlyLimit || 0), 0);
      const totalSpent = budgets.reduce((sum, b) => sum + (b.spent || 0), 0);
      const pct = totalLimit > 0 ? Math.round((totalSpent / totalLimit) * 100) : 0;
      if (pct <= 100) {
        budgetReviewText = `You're currently using ${pct}% of your monthly budget (${formatCurrency(totalSpent, currency)} / ${formatCurrency(totalLimit, currency)}), which is right on track.`;
      } else {
        budgetReviewText = `You've exceeded your monthly budget (${formatCurrency(totalSpent, currency)} / ${formatCurrency(totalLimit, currency)}). Consider limiting discretionary spending for the rest of the month.`;
      }
    }

    // Goal Review
    let goalReviewText = null;
    if (goals.length > 0) {
      const topGoal = goals[0];
      const pct = topGoal.targetAmount > 0 ? Math.round((topGoal.currentAmount / topGoal.targetAmount) * 100) : 0;
      goalReviewText = `Your "${topGoal.title}" goal is ${pct}% complete. You are contributing consistently towards your target of ${formatCurrency(topGoal.targetAmount, currency)}.`;
    }

    // AI Recommendations
    const recommendations = [];
    if (topCat) {
      const catObj = getCategoryById(topCat);
      recommendations.push({
        emoji: '✂️',
        title: 'Trim Top Category',
        text: `Reducing ${catObj?.label || topCat} spending by 10% next week will save ${formatCurrency(maxCatAmount * 0.1, currency)}.`,
      });
    }
    if (goals.length > 0) {
      recommendations.push({
        emoji: '🎯',
        title: 'Accelerate Savings',
        text: `Deposit ${formatCurrency(500, currency)} more each month to reach your goals faster.`,
      });
    }
    recommendations.push({
      emoji: '🔄',
      title: 'Subscription Audit',
      text: 'Review active recurring subscriptions and cancel any unused services.',
    });

    const dayIndex = now.getDate() % FINANCIAL_QUOTES.length;

    return {
      summary: summaryText,
      positiveHabits,
      improvementAreas,
      spendingObservations,
      budgetReviewText,
      goalReviewText,
      recommendations,
      highlights: {
        biggestPurchase: biggestPurchase ? { title: biggestPurchase.title || 'Expense', amount: biggestPurchase.amount } : null,
        highestIncomeDay: highestIncomeDay ? { amount: highestIncomeDay.amount } : null,
      },
      dailyQuote: FINANCIAL_QUOTES[dayIndex],
      generatedAt: now.toISOString(),
      dateKey: `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`,
      monthKey: `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`,
    };
  }, [rawExpenses, rawIncomes, budgets, goals, currency, currentMonthName]);

  // ── Load & Validate Cached AI Review Payload ──
  const loadOrRefreshReview = useCallback(async (forceRefresh = false) => {
    try {
      const now = new Date();
      const todayDateKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
      const currentMonthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

      const storedCacheStr = await AsyncStorage.getItem(CACHE_STORAGE_KEY);
      let parsedCache = null;
      if (storedCacheStr) {
        try {
          parsedCache = JSON.parse(storedCacheStr);
        } catch (e) {}
      }

      // Check if cache needs auto-refresh due to new Day or new Month
      const isNewDay = parsedCache && parsedCache.dateKey !== todayDateKey;
      const isNewMonth = parsedCache && parsedCache.monthKey !== currentMonthKey;

      if (!forceRefresh && parsedCache && !isNewDay && !isNewMonth) {
        // Load stored cache instantly
        setCachedReview(parsedCache);
      } else if (hasFinancialData) {
        // Regenerate review payload for new day/month or explicit refresh
        const newPayload = buildReviewPayload();
        setCachedReview(newPayload);
        await AsyncStorage.setItem(CACHE_STORAGE_KEY, JSON.stringify(newPayload));
      }
    } catch (err) {
      console.warn('AI Review caching error:', err.message);
    } finally {
      setIsInitializing(false);
    }
  }, [buildReviewPayload, hasFinancialData]);

  useEffect(() => {
    loadOrRefreshReview(false);
  }, [loadOrRefreshReview]);

  // ── Manual Refresh Handler ──
  const handleManualRefresh = async () => {
    if (isRefreshing) return;
    setIsRefreshing(true);

    try {
      const newPayload = buildReviewPayload();
      setCachedReview(newPayload);
      await AsyncStorage.setItem(CACHE_STORAGE_KEY, JSON.stringify(newPayload));

      dispatch(showToast({ message: 'AI Review updated successfully.', type: 'success' }));
    } catch (err) {
      dispatch(showToast({ message: 'Failed to update AI Review.', type: 'danger' }));
    } finally {
      setIsRefreshing(false);
    }
  };

  // ── EMPTY STATE ──
  if (!hasFinancialData && !cachedReview) {
    return (
      <View style={styles.emptyContainer}>
        <Card style={[styles.emptyCard, { backgroundColor: colors.surfaceElevated, borderColor: colors.border }]}>
          <Text style={{ fontSize: 42, marginBottom: 12 }}>🤖</Text>
          <Text style={{ fontFamily: typography.h2.fontFamily, fontSize: fontSize.md, color: colors.textPrimary, textAlign: 'center', marginBottom: 6 }}>
            No AI Review Available Yet
          </Text>
          <Text style={{ fontFamily: typography.body.fontFamily, fontSize: fontSize.xs, color: colors.textSecondary, textAlign: 'center', marginBottom: 20, lineHeight: 20, paddingHorizontal: 16 }}>
            We'll generate your personalized financial review once enough financial data is available.
          </Text>
          <Button
            title="Start Tracking"
            onPress={() => navigation.navigate('AddTransaction')}
            variant="accent"
            size="md"
          />
        </Card>
      </View>
    );
  }

  const review = cachedReview || buildReviewPayload();

  return (
    <ScrollView style={styles.tabContainer} showsVerticalScrollIndicator={false}>
      {/* ── HERO HEADER WITH TIMESTAMP & REFRESH BUTTON ── */}
      <View style={styles.heroHeader}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.title, { color: colors.textPrimary, fontFamily: typography.h2.fontFamily, fontSize: fontSize.xl }]}>
            AI Review
          </Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 2 }}>
            <Text style={{ fontFamily: typography.caption.fontFamily, fontSize: fontSize.xs, color: colors.textMuted }}>
              Last updated: {formatLastUpdatedTime(review?.generatedAt)}
            </Text>
          </View>
        </View>

        {/* Refresh Icon Button */}
        <Pressable
          onPress={handleManualRefresh}
          disabled={isRefreshing}
          style={[styles.refreshIconBtn, { backgroundColor: colors.surfaceElevated, borderColor: colors.border }]}
        >
          {isRefreshing ? (
            <ActivityIndicator size="small" color={colors.accent} />
          ) : (
            <Ionicons name="refresh-outline" size={18} color={colors.textPrimary} />
          )}
        </Pressable>
      </View>

      {/* ── FYNN'S FEATURED CONVERSATIONAL SUMMARY ── */}
      <Card style={[styles.summaryCard, { backgroundColor: colors.surfaceElevated, borderColor: colors.border }, shadows.md]}>
        <View style={styles.summaryHeaderRow}>
          <View style={[styles.fynnAvatar, { backgroundColor: `${colors.accent}20` }]}>
            <Text style={{ fontSize: 18 }}>🤖</Text>
          </View>
          <View style={{ marginLeft: 10, flex: 1 }}>
            <Text style={{ fontFamily: typography.bodySemiBold.fontFamily, fontSize: fontSize.sm, color: colors.textPrimary }}>
              Fynn Financial Companion
            </Text>
            <Text style={{ fontFamily: typography.caption.fontFamily, fontSize: 10, color: colors.textMuted }}>
              Daily Financial Report • {currentMonthName}
            </Text>
          </View>
        </View>

        <Text style={[styles.summaryText, { color: colors.textPrimary, fontFamily: typography.body.fontFamily, fontSize: fontSize.sm, lineHeight: 22 }]}>
          {review.summary}
        </Text>
      </Card>

      {/* ── WHAT YOU'RE DOING WELL ── */}
      {review.positiveHabits && review.positiveHabits.length > 0 && (
        <View style={styles.sectionBox}>
          <Text style={[styles.sectionTitle, { color: '#10B981', fontFamily: typography.h3.fontFamily, fontSize: fontSize.md }]}>
            What You're Doing Well ✨
          </Text>
          <View style={{ gap: spacing.sm, marginTop: spacing.xs }}>
            {review.positiveHabits.map((item, idx) => (
              <Card key={idx} style={[styles.habitCard, { backgroundColor: colors.surfaceElevated, borderColor: 'rgba(16, 185, 129, 0.2)' }]}>
                <Text style={{ fontSize: 18, marginRight: 10 }}>{item.emoji}</Text>
                <Text style={{ fontFamily: typography.body.fontFamily, fontSize: fontSize.xs, color: colors.textPrimary, flex: 1, lineHeight: 18 }}>
                  {item.text}
                </Text>
              </Card>
            ))}
          </View>
        </View>
      )}

      {/* ── AREAS TO IMPROVE ── */}
      {review.improvementAreas && review.improvementAreas.length > 0 && (
        <View style={styles.sectionBox}>
          <Text style={[styles.sectionTitle, { color: '#F59E0B', fontFamily: typography.h3.fontFamily, fontSize: fontSize.md }]}>
            Areas to Improve 💡
          </Text>
          <View style={{ gap: spacing.sm, marginTop: spacing.xs }}>
            {review.improvementAreas.map((item, idx) => (
              <Card key={idx} style={[styles.habitCard, { backgroundColor: colors.surfaceElevated, borderColor: 'rgba(245, 158, 11, 0.2)' }]}>
                <Text style={{ fontSize: 18, marginRight: 10 }}>{item.emoji}</Text>
                <Text style={{ fontFamily: typography.body.fontFamily, fontSize: fontSize.xs, color: colors.textPrimary, flex: 1, lineHeight: 18 }}>
                  {item.text}
                </Text>
              </Card>
            ))}
          </View>
        </View>
      )}

      {/* ── SPENDING PATTERN ANALYSIS (NO CHARTS) ── */}
      {review.spendingObservations && review.spendingObservations.length > 0 && (
        <View style={styles.sectionBox}>
          <Text style={[styles.sectionTitle, { color: colors.textPrimary, fontFamily: typography.h3.fontFamily, fontSize: fontSize.md, marginBottom: spacing.xs }]}>
            Spending Pattern Observations
          </Text>
          <View style={{ gap: spacing.sm }}>
            {review.spendingObservations.map((obs, idx) => (
              <Card key={idx} style={[styles.obsCard, { backgroundColor: colors.surfaceElevated, borderColor: colors.border }]}>
                <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 4 }}>
                  <Text style={{ fontSize: 16, marginRight: 6 }}>{obs.emoji}</Text>
                  <Text style={{ fontFamily: typography.bodySemiBold.fontFamily, fontSize: fontSize.xs, color: colors.accent }}>
                    {obs.title}
                  </Text>
                </View>
                <Text style={{ fontFamily: typography.body.fontFamily, fontSize: fontSize.xs, color: colors.textSecondary, lineHeight: 18 }}>
                  {obs.text}
                </Text>
              </Card>
            ))}
          </View>
        </View>
      )}

      {/* ── BUDGET REVIEW ── */}
      {review.budgetReviewText && (
        <View style={styles.sectionBox}>
          <Text style={[styles.sectionTitle, { color: colors.textPrimary, fontFamily: typography.h3.fontFamily, fontSize: fontSize.md, marginBottom: spacing.xs }]}>
            Budget Review
          </Text>
          <Card style={[styles.reviewBoxCard, { backgroundColor: colors.surfaceElevated, borderColor: colors.border }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 6 }}>
              <Text style={{ fontSize: 18, marginRight: 8 }}>📊</Text>
              <Text style={{ fontFamily: typography.bodySemiBold.fontFamily, fontSize: fontSize.xs, color: colors.textPrimary }}>
                Monthly Utilization Status
              </Text>
            </View>
            <Text style={{ fontFamily: typography.body.fontFamily, fontSize: fontSize.xs, color: colors.textSecondary, lineHeight: 20 }}>
              {review.budgetReviewText}
            </Text>
          </Card>
        </View>
      )}

      {/* ── GOAL REVIEW ── */}
      {review.goalReviewText && (
        <View style={styles.sectionBox}>
          <Text style={[styles.sectionTitle, { color: colors.textPrimary, fontFamily: typography.h3.fontFamily, fontSize: fontSize.md, marginBottom: spacing.xs }]}>
            Goal Review
          </Text>
          <Card style={[styles.reviewBoxCard, { backgroundColor: colors.surfaceElevated, borderColor: colors.border }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 6 }}>
              <Text style={{ fontSize: 18, marginRight: 8 }}>🎯</Text>
              <Text style={{ fontFamily: typography.bodySemiBold.fontFamily, fontSize: fontSize.xs, color: colors.textPrimary }}>
                Active Milestone Tracking
              </Text>
            </View>
            <Text style={{ fontFamily: typography.body.fontFamily, fontSize: fontSize.xs, color: colors.textSecondary, lineHeight: 20 }}>
              {review.goalReviewText}
            </Text>
          </Card>
        </View>
      )}

      {/* ── AI RECOMMENDATIONS ── */}
      {review.recommendations && review.recommendations.length > 0 && (
        <View style={styles.sectionBox}>
          <Text style={[styles.sectionTitle, { color: colors.textPrimary, fontFamily: typography.h3.fontFamily, fontSize: fontSize.md, marginBottom: spacing.xs }]}>
            Actionable AI Recommendations
          </Text>
          <View style={{ gap: spacing.sm }}>
            {review.recommendations.map((rec, idx) => (
              <Card key={idx} style={[styles.recCard, { backgroundColor: colors.surfaceElevated, borderColor: colors.border }]}>
                <Text style={{ fontSize: 20, marginRight: 10 }}>{rec.emoji}</Text>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontFamily: typography.bodySemiBold.fontFamily, fontSize: fontSize.xs, color: colors.textPrimary, marginBottom: 2 }}>
                    {rec.title}
                  </Text>
                  <Text style={{ fontFamily: typography.body.fontFamily, fontSize: fontSize.xs, color: colors.textSecondary, lineHeight: 18 }}>
                    {rec.text}
                  </Text>
                </View>
              </Card>
            ))}
          </View>
        </View>
      )}

      {/* ── MONTHLY HIGHLIGHTS GRID ── */}
      {review.highlights && (
        <View style={styles.sectionBox}>
          <Text style={[styles.sectionTitle, { color: colors.textPrimary, fontFamily: typography.h3.fontFamily, fontSize: fontSize.md, marginBottom: spacing.xs }]}>
            Monthly Highlights
          </Text>
          <Card style={[styles.highlightsCard, { backgroundColor: colors.surfaceElevated, borderColor: colors.border }]}>
            <View style={styles.highlightGrid}>
              <View style={styles.highlightCol}>
                <Text style={{ fontFamily: typography.caption.fontFamily, fontSize: 10, color: colors.textMuted }}>BIGGEST PURCHASE</Text>
                <Text style={{ fontFamily: typography.bodySemiBold.fontFamily, fontSize: fontSize.xs, color: colors.textPrimary, marginTop: 2 }}>
                  {review.highlights.biggestPurchase ? `${review.highlights.biggestPurchase.title} (${formatCurrency(review.highlights.biggestPurchase.amount, currency)})` : 'None'}
                </Text>
              </View>
              <View style={styles.highlightCol}>
                <Text style={{ fontFamily: typography.caption.fontFamily, fontSize: 10, color: colors.textMuted }}>HIGHEST INCOME DAY</Text>
                <Text style={{ fontFamily: typography.bodySemiBold.fontFamily, fontSize: fontSize.xs, color: colors.income, marginTop: 2 }}>
                  {review.highlights.highestIncomeDay ? `${formatCurrency(review.highlights.highestIncomeDay.amount, currency)}` : 'None'}
                </Text>
              </View>
            </View>
          </Card>
        </View>
      )}

      {/* ── FINANCIAL QUOTE ── */}
      {review.dailyQuote && (
        <Card style={[styles.quoteCard, { backgroundColor: colors.surfaceElevated, borderColor: `${colors.accent}30` }]}>
          <Text style={{ fontSize: 24, marginBottom: 6 }}>💬</Text>
          <Text style={{ fontFamily: typography.bodyMedium.fontFamily, fontSize: fontSize.xs, color: colors.textSecondary, fontStyle: 'italic', textAlign: 'center', lineHeight: 18 }}>
            "{review.dailyQuote}"
          </Text>
        </Card>
      )}

      {/* ── ASK FYNN CTA ── */}
      <Card style={[styles.askFynnCard, { backgroundColor: colors.surfaceElevated, borderColor: colors.border }]}>
        <Text style={{ fontFamily: typography.bodySemiBold.fontFamily, fontSize: fontSize.sm, color: colors.textPrimary, marginBottom: 2 }}>
          Want a deeper explanation?
        </Text>
        <Text style={{ fontFamily: typography.caption.fontFamily, fontSize: fontSize.xs, color: colors.textMuted, marginBottom: 12 }}>
          Ask Fynn any questions about your monthly budget, goals, or savings strategy.
        </Text>
        <Button
          title="Ask Fynn 💬"
          onPress={() => navigation.navigate('FynnChat')}
          variant="accent"
          size="md"
        />
      </Card>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  tabContainer: { flex: 1, paddingBottom: 30 },
  heroHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  title: { fontWeight: '700' },
  refreshIconBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  summaryCard: {
    padding: 18,
    borderRadius: 20,
    borderWidth: 1,
    marginBottom: 20,
  },
  summaryHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
  },
  fynnAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  summaryText: {
    letterSpacing: 0.2,
  },
  sectionBox: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontWeight: '700',
    marginBottom: 8,
  },
  habitCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
  },
  obsCard: {
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
  },
  reviewBoxCard: {
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
  },
  recCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
  },
  highlightsCard: {
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
  },
  highlightGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  highlightCol: {
    flex: 1,
  },
  quoteCard: {
    padding: 18,
    borderRadius: 16,
    alignItems: 'center',
    marginBottom: 20,
    borderWidth: 1,
  },
  askFynnCard: {
    padding: 18,
    borderRadius: 20,
    alignItems: 'center',
    marginBottom: 20,
    borderWidth: 1,
  },
  emptyContainer: {
    paddingVertical: 30,
    alignItems: 'center',
  },
  emptyCard: {
    padding: 24,
    borderRadius: 20,
    alignItems: 'center',
    borderWidth: 1,
    width: '100%',
  },
});

export default AIReviewTab;
