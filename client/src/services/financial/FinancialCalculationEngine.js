/**
 * FinancialCalculationEngine.js
 * Centralized Client Financial Calculation Engine (Single Source of Truth)
 * Standardizes math, filtering, category aggregations, and metrics across all screens.
 */

class FinancialCalculationEngine {
  /**
   * Universal Date Filter Executor
   */
  filterByDateRange(transactions, timeframe = 'all', customStart = null, customEnd = null) {
    if (!transactions || !Array.isArray(transactions)) return [];
    if (timeframe === 'all') return transactions;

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

    return transactions.filter((tx) => {
      const d = new Date(tx.date);
      if (start && d < start) return false;
      if (end && d > end) return false;
      return true;
    });
  }

  /**
   * Universal Multi-Filter Executor
   */
  filterTransactions(transactions, filters = {}) {
    const {
      timeframe = 'all',
      customStart,
      customEnd,
      categories = [],
      type = 'all',
      search = '',
    } = filters;

    let result = this.filterByDateRange(transactions, timeframe, customStart, customEnd);

    // Type Filter
    if (type !== 'all') {
      result = result.filter((tx) => tx.type === type);
    }

    // Category Filter
    if (categories && categories.length > 0) {
      const lowerCats = categories.map((c) => c.toLowerCase());
      result = result.filter((tx) => {
        if (tx.type === 'income') return true;
        return lowerCats.includes((tx.category || 'other').toLowerCase());
      });
    }

    // Search Filter
    if (search && search.trim() !== '') {
      const term = search.trim().toLowerCase();
      result = result.filter((tx) => {
        const title = (tx.title || tx.sourceName || '').toLowerCase();
        const category = (tx.category || '').toLowerCase();
        const notes = (tx.notes || '').toLowerCase();
        return title.includes(term) || category.includes(term) || notes.includes(term);
      });
    }

    return result;
  }

  /**
   * Primary Pure Financial Summary Computation
   */
  computeSummary(transactions = []) {
    let totalIncome = 0;
    let totalExpense = 0;
    let incomeCount = 0;
    let expenseCount = 0;
    const categoryTotals = {};

    transactions.forEach((tx) => {
      const amount = tx.amount || 0;
      if (tx.type === 'income') {
        totalIncome += amount;
        incomeCount++;
      } else {
        totalExpense += amount;
        expenseCount++;
        const cat = (tx.category || 'other').toLowerCase();
        categoryTotals[cat] = (categoryTotals[cat] || 0) + amount;
      }
    });

    const netBalance = totalIncome - totalExpense;
    const savingsRate =
      totalIncome > 0
        ? Number(((netBalance / totalIncome) * 100).toFixed(1))
        : 0;

    const categoryBreakdown = Object.keys(categoryTotals)
      .map((cat) => ({
        category: cat,
        amount: categoryTotals[cat],
        percentage:
          totalExpense > 0
            ? Number(((categoryTotals[cat] / totalExpense) * 100).toFixed(1))
            : 0,
      }))
      .sort((a, b) => b.amount - a.amount);

    const topCategory = categoryBreakdown.length > 0 ? categoryBreakdown[0] : null;

    return {
      totalIncome,
      totalExpense,
      netBalance,
      savings: netBalance,
      savingsRate,
      transactionCount: transactions.length,
      incomeCount,
      expenseCount,
      categoryBreakdown,
      topCategory,
    };
  }

  /**
   * Dev Mode Parity Validator
   */
  validateFinancialSummary(componentName, clientSummary, serverSummary) {
    if (__DEV__ && serverSummary) {
      const incDiff = Math.abs(clientSummary.totalIncome - (serverSummary.monthly?.income || serverSummary.totalIncome || 0));
      const expDiff = Math.abs(clientSummary.totalExpense - (serverSummary.monthly?.expenses || serverSummary.totalExpenses || 0));

      if (incDiff > 1 || expDiff > 1) {
        console.warn(
          `[Financial Engine Discrepancy] in ${componentName}:`,
          `Client Income: ${clientSummary.totalIncome}, Server Income: ${serverSummary.monthly?.income || serverSummary.totalIncome}`,
          `Client Expense: ${clientSummary.totalExpense}, Server Expense: ${serverSummary.monthly?.expenses || serverSummary.totalExpenses}`
        );
      }
    }
  }
}

export default new FinancialCalculationEngine();
