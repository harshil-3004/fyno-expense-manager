const User = require('../../models/User');
const FynnConversation = require('../../models/FynnConversation');
const Expense = require('../../models/Expense');
const Income = require('../../models/Income');
const FinancialContextBuilder = require('./FinancialContextBuilder');
const MemorySearchService = require('./MemorySearchService');

/**
 * Memory Context Builder
 * Assembles the complete context payload for a single Gemini orchestrator call.
 * All fetches are parallelized for minimal latency.
 */
class MemoryContextBuilder {
  /**
   * Build the full context object for the Gemini orchestrator prompt.
   * @param {string} userId 
   * @param {string} message - Current user message (used for memory search relevance)
   * @param {string|null} sessionId - Active session ID for conversation history scoping
   * @returns {Promise<object>}
   */
  async buildContext(userId, message, sessionId = null) {
    const startTime = Date.now();

    // Parallelize all async lookups
    const [
      currencySymbol,
      financialContext,
      relevantMemories,
      recentTransactions,
      conversationHistory
    ] = await Promise.all([
      this._getCurrencySymbol(userId),
      FinancialContextBuilder.buildContext(userId),
      MemorySearchService.search(userId, message),
      this._getRecentTransactions(userId, 20),
      this._getConversationHistory(userId, sessionId, 8)
    ]);

    const elapsed = Date.now() - startTime;
    console.log(`[MemoryContextBuilder] Context assembled in ${elapsed}ms`);

    return {
      currencySymbol,
      financialContext,
      relevantMemories,
      recentTransactions,
      conversationHistory,
      currentDateTime: new Date().toISOString()
    };
  }

  /**
   * Get currency symbol for the user.
   * @param {string} userId 
   * @returns {Promise<string>}
   */
  async _getCurrencySymbol(userId) {
    try {
      const user = await User.findById(userId).select('currency').lean();
      if (!user) return '₹';
      return user.currency === 'USD' ? '$' : '₹';
    } catch (_) {
      return '₹';
    }
  }

  /**
   * Get the last N transactions (expenses + incomes) sorted by date desc.
   * These are provided to Gemini so it can match update/delete targets by ID.
   * @param {string} userId 
   * @param {number} limit 
   * @returns {Promise<Array<object>>}
   */
  async _getRecentTransactions(userId, limit = 20) {
    try {
      const [expenses, incomes] = await Promise.all([
        Expense.find({ userId })
          .sort({ date: -1, createdAt: -1 })
          .limit(limit)
          .select('_id title amount category date createdAt')
          .lean(),
        Income.find({ userId })
          .sort({ date: -1, createdAt: -1 })
          .limit(limit)
          .select('_id sourceName amount category date createdAt')
          .lean()
      ]);

      // Merge and sort by date desc, take top N
      const all = [
        ...expenses.map(e => ({
          id: e._id.toString(),
          type: 'expense',
          title: e.title,
          amount: e.amount,
          category: e.category,
          date: e.date ? e.date.toISOString() : null,
        })),
        ...incomes.map(i => ({
          id: i._id.toString(),
          type: 'income',
          title: i.sourceName,
          amount: i.amount,
          category: i.category,
          date: i.date ? i.date.toISOString() : null,
        }))
      ];

      all.sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0));
      return all.slice(0, limit);
    } catch (error) {
      console.error('[MemoryContextBuilder] Failed to fetch recent transactions:', error.message);
      return [];
    }
  }

  /**
   * Get the last N conversation messages for pronoun/context resolution.
   * @param {string} userId 
   * @param {string|null} sessionId 
   * @param {number} limit 
   * @returns {Promise<Array<object>>}
   */
  async _getConversationHistory(userId, sessionId = null, limit = 8) {
    try {
      const query = { userId };
      if (sessionId) {
        query.sessionId = sessionId;
      }

      const docs = await FynnConversation.find(query)
        .sort({ createdAt: -1 })
        .limit(limit)
        .select('message response intent createdAt')
        .lean();

      // Reverse to chronological order
      return docs.reverse().map(doc => ({
        user: doc.message,
        assistant: doc.response,
        intent: doc.intent || 'conversation',
      }));
    } catch (error) {
      console.error('[MemoryContextBuilder] Failed to fetch conversation history:', error.message);
      return [];
    }
  }
}

module.exports = new MemoryContextBuilder();
