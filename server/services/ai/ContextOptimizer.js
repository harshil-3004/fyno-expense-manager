/**
 * Context Optimizer
 * Reduces and optimizes prompt context to maximize token efficiency (<3000 tokens).
 * Limits context window:
 * - last 3 conversation messages
 * - last 10 transactions (titles trimmed to max 30 chars)
 * - top 5 relevant memories (deduplicated)
 * - compact financial summary (max 400 characters)
 */
class ContextOptimizer {
  /**
   * Optimize raw context before building prompt for AI calls.
   * @param {object} rawContext - Context from MemoryContextBuilder
   * @returns {object} { optimizedContext, estimatedTokens }
   */
  optimize(rawContext) {
    if (!rawContext) {
      return { optimizedContext: {}, estimatedTokens: 0 };
    }

    // 1. Reduce Conversation History to last 3 messages
    const history = rawContext.conversationHistory || [];
    const optimizedHistory = history.slice(-3).map(msg => ({
      user: (msg.user || '').slice(0, 150),
      assistant: (msg.assistant || '').slice(0, 200),
      intent: msg.intent || 'conversation'
    }));

    // 2. Reduce Transactions to last 10 items & trim titles to max 30 chars
    const transactions = rawContext.recentTransactions || [];
    const optimizedTransactions = transactions.slice(0, 10).map(tx => ({
      id: tx.id,
      type: tx.type,
      title: (tx.title || '').slice(0, 30),
      amount: tx.amount,
      category: tx.category,
      date: tx.date ? tx.date.split('T')[0] : null
    }));

    // 3. Reduce Memories to top 5 deduplicated items
    const memories = rawContext.relevantMemories || [];
    const memoryMap = new Map();
    for (const mem of memories) {
      if (mem && mem.key && !memoryMap.has(mem.key)) {
        memoryMap.set(mem.key, {
          category: mem.category || 'fact',
          key: (mem.key || '').slice(0, 30),
          value: (mem.value || '').slice(0, 100)
        });
      }
      if (memoryMap.size >= 5) break;
    }
    const optimizedMemories = Array.from(memoryMap.values());

    // 4. Create Compact Financial Summary (max 400 characters)
    const fc = rawContext.financialContext || {};
    const sym = rawContext.currencySymbol || '₹';
    
    let compactSummary = `Inc: ${sym}${(fc.monthlyIncome || 0).toLocaleString()} | Exp: ${sym}${(fc.monthlyExpense || 0).toLocaleString()} | Sav: ${sym}${(fc.savings || 0).toLocaleString()} | Top: ${fc.topCategory || 'None'} (${sym}${(fc.topCategoryAmount || 0).toLocaleString()}) | Streak: ${fc.streak || 0}d`;
    
    if (fc.categorySpending) {
      const topCats = Object.entries(fc.categorySpending)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3)
        .map(([c, a]) => `${c}:${sym}${a}`)
        .join(', ');
      if (topCats) {
        compactSummary += ` | Breakdown: ${topCats}`;
      }
    }
    
    if (compactSummary.length > 400) {
      compactSummary = compactSummary.slice(0, 397) + '...';
    }

    const optimizedContext = {
      currencySymbol: sym,
      financialSummary: compactSummary,
      financialContext: fc,
      relevantMemories: optimizedMemories,
      recentTransactions: optimizedTransactions,
      conversationHistory: optimizedHistory,
      currentDateTime: rawContext.currentDateTime || new Date().toISOString()
    };

    // 5. Estimate token size (~4 chars per token)
    const jsonStr = JSON.stringify(optimizedContext);
    const estimatedTokens = Math.ceil(jsonStr.length / 4);

    return {
      optimizedContext,
      estimatedTokens
    };
  }
}

module.exports = new ContextOptimizer();
