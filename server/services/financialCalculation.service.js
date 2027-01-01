const mongoose = require('mongoose');
const Expense = require('../models/Expense');
const Income = require('../models/Income');

/**
 * Unified Financial Calculation Engine (Single Source of Truth)
 * Centralizes all financial math, aggregations, timeframes, and category calculations.
 * Ensures Dashboard, Analytics, AI (Fynn), Export, and Reports return identical numbers.
 */
class FinancialCalculationService {
  /**
   * Helper to build standardized date range boundaries
   */
  getDateRangeBoundaries(timeframe = 'thisMonth', customStart = null, customEnd = null) {
    const now = new Date();
    let start = null;
    let end = null;

    if (timeframe === 'today') {
      start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
      end = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
    } else if (timeframe === 'thisWeek' || timeframe === '7d' || timeframe === 'weekly') {
      start = new Date(now);
      start.setDate(now.getDate() - now.getDay()); // Sunday
      start.setHours(0, 0, 0, 0);
      end = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
    } else if (timeframe === 'thisMonth' || timeframe === 'monthly') {
      start = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
      end = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);
    } else if (timeframe === 'lastMonth') {
      start = new Date(now.getFullYear(), now.getMonth() - 1, 1, 0, 0, 0, 0);
      end = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59, 999);
    } else if (timeframe === 'thisYear' || timeframe === 'yearly' || timeframe === 'year') {
      start = new Date(now.getFullYear(), 0, 1, 0, 0, 0, 0);
      end = new Date(now.getFullYear(), 11, 31, 23, 59, 59, 999);
    } else if (timeframe === 'custom' && customStart && customEnd) {
      start = new Date(customStart);
      start.setHours(0, 0, 0, 0);
      end = new Date(customEnd);
      end.setHours(23, 59, 59, 999);
    }

    return { start, end };
  }

  /**
   * Primary Summary Calculation (Single Source of Truth)
   * Calculates Total Income, Total Expense, Net Balance, Savings Rate & Counts
   */
  async calculateSummary(userId, options = {}) {
    const userObjectId = new mongoose.Types.ObjectId(userId);
    const { timeframe = 'all', customStart, customEnd, categories = [] } = options;
    const { start, end } = this.getDateRangeBoundaries(timeframe, customStart, customEnd);

    // Build Match Criteria
    const expenseMatch = { userId: userObjectId };
    const incomeMatch = { userId: userObjectId };

    if (start || end) {
      const dateQuery = {};
      if (start) dateQuery.$gte = start;
      if (end) dateQuery.$lte = end;
      expenseMatch.date = dateQuery;
      incomeMatch.date = dateQuery;
    }

    if (categories.length > 0) {
      expenseMatch.category = { $in: categories.map((c) => c.toLowerCase()) };
    }

    // Run Parallel MongoDB Aggregations over FULL dataset
    const [expenseAgg, incomeAgg, categoryAgg, expenseCount, incomeCount] = await Promise.all([
      Expense.aggregate([
        { $match: expenseMatch },
        { $group: { _id: null, total: { $sum: '$amount' } } },
      ]),
      Income.aggregate([
        { $match: incomeMatch },
        { $group: { _id: null, total: { $sum: '$amount' } } },
      ]),
      Expense.aggregate([
        { $match: expenseMatch },
        { $group: { _id: '$category', total: { $sum: '$amount' } } },
        { $sort: { total: -1 } },
      ]),
      Expense.countDocuments(expenseMatch),
      Income.countDocuments(incomeMatch),
    ]);

    const totalExpense = expenseAgg[0]?.total || 0;
    const totalIncome = incomeAgg[0]?.total || 0;
    const netBalance = totalIncome - totalExpense;

    // Standardized Savings Rate Formula: (Net Balance / Total Income) * 100
    const savingsRate =
      totalIncome > 0
        ? Number(((netBalance / totalIncome) * 100).toFixed(1))
        : 0;

    // Standardized Category Breakdown
    const categoryBreakdown = categoryAgg.map((item) => ({
      category: item._id,
      amount: item.total,
      percentage:
        totalExpense > 0
          ? Number(((item.total / totalExpense) * 100).toFixed(1))
          : 0,
    }));

    const topCategory = categoryBreakdown.length > 0 ? categoryBreakdown[0] : null;

    return {
      totalIncome,
      totalExpense,
      netBalance,
      savings: netBalance,
      savingsRate,
      transactionCount: expenseCount + incomeCount,
      expenseCount,
      incomeCount,
      categoryBreakdown,
      topCategory,
      timeframe,
    };
  }
}

module.exports = new FinancialCalculationService();
