const Budget = require('../../models/Budget');
const Goal = require('../../models/Goal');
const smartInsightsService = require('../smartInsightsService');
const financialCalculationService = require('../financialCalculation.service');

// In-memory cache for user summaries
const cache = new Map();
const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes cache TTL

/**
 * Financial Context Builder
 * Gathers user financial details and formats them as a clean summary for prompt injection.
 * Implements in-memory caching to optimize performance.
 */
class FinancialContextBuilder {
  /**
   * Clears the summary cache for a specific user.
   * Useful when transactions are added, edited, or deleted.
   * @param {string} userId 
   */
  invalidateCache(userId) {
    cache.delete(userId.toString());
  }

  /**
   * Builds the context summary object for a user
   * @param {string} userId 
   * @returns {Promise<object>}
   */
  async buildContext(userId) {
    const cached = cache.get(userId.toString());
    const now = Date.now();

    if (cached && (now - cached.timestamp < CACHE_TTL_MS)) {
      return cached.data;
    }

    const data = await this._gatherContext(userId);
    cache.set(userId.toString(), {
      data,
      timestamp: now
    });

    return data;
  }

  /**
   * Internal method to pull and aggregate MongoDB records via single source of truth
   */
  async _gatherContext(userId) {
    const currentDate = new Date();
    const currentMonth = currentDate.getMonth() + 1;
    const currentYear = currentDate.getFullYear();

    // 1. Single Source of Truth: Core Monthly & All Time Summaries from FinancialCalculationService
    const monthlySummary = await financialCalculationService.calculateSummary(userId, { timeframe: 'thisMonth' });
    const allTimeSummary = await financialCalculationService.calculateSummary(userId, { timeframe: 'all' });

    const monthlyIncome = monthlySummary.totalIncome;
    const monthlyExpense = monthlySummary.totalExpense;
    const savings = monthlySummary.netBalance;

    // 2. Top Category
    const topCatObj = monthlySummary.topCategory;
    const topCategory = topCatObj ? topCatObj.category : 'None';
    const topCategoryAmount = topCatObj ? topCatObj.amount : 0;

    // 3. Streak & Reflections
    const streakData = await smartInsightsService.getCurrentStreak(userId);
    const streak = streakData ? streakData.currentStreak : 0;
    const reflectionSummary = await smartInsightsService.getReflectionSummary(userId);

    // 4. Goals
    const goals = await Goal.find({ userId }).sort({ createdAt: -1 }).lean();
    const activeGoals = goals.map(g => {
      const pct = g.targetAmount > 0 ? Math.round((g.currentAmount / g.targetAmount) * 100) : 0;
      return {
        title: g.title,
        type: g.type,
        targetAmount: g.targetAmount,
        currentAmount: g.currentAmount,
        percentComplete: pct,
        targetDate: g.targetDate
      };
    });

    // 5. Budgets
    const budgets = await Budget.find({ userId, month: currentMonth, year: currentYear }).lean();
    const spentMap = {};
    monthlySummary.categoryBreakdown.forEach(item => {
      spentMap[item.category.toLowerCase()] = item.amount;
    });

    const activeBudgets = [];
    const nearLimitBudgets = [];

    budgets.forEach(b => {
      const categoryLower = b.category.toLowerCase();
      const spent = spentMap[categoryLower] || 0;
      const pct = b.monthlyLimit > 0 ? Math.round((spent / b.monthlyLimit) * 100) : 0;

      const budgetInfo = {
        category: b.category,
        monthlyLimit: b.monthlyLimit,
        spent,
        percentUsed: pct,
        remaining: Math.max(0, b.monthlyLimit - spent)
      };

      activeBudgets.push(budgetInfo);
      if (pct >= 75) {
        nearLimitBudgets.push(budgetInfo);
      }
    });

    return {
      monthlyIncome,
      monthlyExpense,
      totalIncome: allTimeSummary.totalIncome,
      totalExpense: allTimeSummary.totalExpense,
      balance: allTimeSummary.netBalance,
      savings,
      savingsRate: monthlySummary.savingsRate,
      topCategory,
      topCategoryAmount,
      streak,
      reflectionSummary,
      activeGoals,
      activeBudgets,
      nearLimitBudgets,
      categorySpending: spentMap
    };
  }
}

module.exports = new FinancialContextBuilder();
