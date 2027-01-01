const Expense = require('../models/Expense');
const Income = require('../models/Income');
const DailyReflection = require('../models/DailyReflection');
const Budget = require('../models/Budget');
const Goal = require('../models/Goal');
const asyncHandler = require('../middleware/asyncHandler');
const { getStreak } = require('../services/streak.service');
const financialCalculationService = require('../services/financialCalculation.service');
const mongoose = require('mongoose');

/**
 * @desc    Get dashboard summary
 * @route   GET /api/dashboard/summary
 * @access  Private
 */
const getSummary = asyncHandler(async (req, res) => {
  const userId = req.user._id;

  // Single Source of Truth: All Time & Monthly summaries from FinancialCalculationService
  const allTimeSummary = await financialCalculationService.calculateSummary(userId, { timeframe: 'all' });
  const monthlySummary = await financialCalculationService.calculateSummary(userId, { timeframe: 'thisMonth' });

  // Recent 5 transactions (expenses + income merged and sorted)
  const recentExpenses = await Expense.find({ userId })
    .sort({ date: -1 })
    .limit(5)
    .lean();

  const recentIncomes = await Income.find({ userId })
    .sort({ date: -1 })
    .limit(5)
    .lean();

  const recentTransactions = [
    ...recentExpenses.map((e) => ({ ...e, type: 'expense' })),
    ...recentIncomes.map((i) => ({ ...i, type: 'income', title: i.sourceName })),
  ]
    .sort((a, b) => new Date(b.date) - new Date(a.date))
    .slice(0, 5);

  // Tracking streak
  const streak = await getStreak(userId);

  // Today's reflection
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  const todayReflection = await DailyReflection.findOne({
    userId,
    date: { $gte: today, $lt: tomorrow },
  });

  // Active goals count
  const activeGoalsCount = await Goal.countDocuments({
    userId,
    $expr: { $lt: ['$currentAmount', '$targetAmount'] },
  });

  // Near limit budgets count
  const now = new Date();
  const budgets = await Budget.find({
    userId,
    month: now.getMonth() + 1,
    year: now.getFullYear(),
  });

  const spentMap = {};
  monthlySummary.categoryBreakdown.forEach((item) => {
    spentMap[item.category.toLowerCase()] = item.amount;
  });

  let nearLimitBudgets = 0;
  budgets.forEach((budget) => {
    const spent = spentMap[budget.category.toLowerCase()] || 0;
    const usagePercent = budget.monthlyLimit > 0 ? (spent / budget.monthlyLimit) * 100 : 0;
    if (usagePercent >= 75) {
      nearLimitBudgets++;
    }
  });

  res.json({
    balance: allTimeSummary.netBalance,
    totalIncome: allTimeSummary.totalIncome,
    totalExpenses: allTimeSummary.totalExpense,
    savings: allTimeSummary.netBalance,
    savingsRate: allTimeSummary.savingsRate,
    monthly: {
      income: monthlySummary.totalIncome,
      expenses: monthlySummary.totalExpense,
      savings: monthlySummary.netBalance,
      savingsRate: monthlySummary.savingsRate,
    },
    categoryBreakdown: monthlySummary.categoryBreakdown,
    recentTransactions,
    streak,
    todayReflection: todayReflection || null,
    planningSummary: {
      activeGoals: activeGoalsCount,
      nearLimitBudgets,
    },
  });
});

/**
 * @desc    Submit daily reflection
 * @route   POST /api/dashboard/reflection
 * @access  Private
 */
const submitReflection = asyncHandler(async (req, res) => {
  const { mood, note } = req.body;

  if (!mood || !['controlled', 'average', 'overspent'].includes(mood)) {
    return res.status(400).json({ message: 'Valid mood is required (controlled, average, overspent)' });
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const reflection = await DailyReflection.findOneAndUpdate(
    {
      userId: req.user._id,
      date: today,
    },
    {
      userId: req.user._id,
      mood,
      note: note || '',
      date: today,
    },
    {
      upsert: true,
      new: true,
      setDefaultsOnInsert: true,
    }
  );

  res.json(reflection);
});

/**
 * @desc    Get today's reflection
 * @route   GET /api/dashboard/reflection
 * @access  Private
 */
const getReflection = asyncHandler(async (req, res) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  const reflection = await DailyReflection.findOne({
    userId: req.user._id,
    date: { $gte: today, $lt: tomorrow },
  });

  res.json(reflection || { mood: null, note: null });
});

module.exports = { getSummary, submitReflection, getReflection };
