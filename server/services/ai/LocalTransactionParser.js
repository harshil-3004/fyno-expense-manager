/**
 * Local Transaction Parser
 * Deterministic local parser for simple transaction commands.
 * Bypasses AI providers completely for fast, 0-latency execution (<5ms).
 */

const EXPENSE_CATEGORY_KEYWORDS = {
  food: ['tea', 'chai', 'coffee', 'paneer', 'food', 'lunch', 'dinner', 'breakfast', 'pizza', 'burger', 'snacks', 'biscuit', 'biscuits', 'milk', 'groceries', 'restaurant', 'cafe', 'swiggy', 'zomato'],
  travel: ['uber', 'ola', 'cab', 'petrol', 'diesel', 'fuel', 'auto', 'travel', 'bus', 'train', 'flight', 'metro', 'parking', 'toll'],
  shopping: ['amazon', 'flipkart', 'clothes', 'shoes', 'shopping', 'zudio', 'electronics'],
  bills: ['rent', 'wifi', 'recharge', 'bill', 'bills', 'electricity', 'water', 'gas', 'mobile', 'broadband'],
  entertainment: ['movie', 'movies', 'netflix', 'spotify', 'game', 'games', 'cinema', 'concert'],
  health: ['medicine', 'medicines', 'doctor', 'hospital', 'pharmacy', 'health', 'gym'],
  education: ['book', 'books', 'course', 'school', 'tuition', 'college', 'udemy']
};

class LocalTransactionParser {
  /**
   * Attempt local deterministic parsing on simple commands.
   * @param {string} userMessage 
   * @returns {object|null} Orchestrator-compatible result or null if not matched
   */
  parse(userMessage) {
    if (!userMessage || typeof userMessage !== 'string') {
      return null;
    }

    const text = userMessage.trim();
    const clean = text.toLowerCase().replace(/[?,!.]/g, '').replace(/\s+/g, ' ');

    // Do NOT local parse if user is asking questions, doing comparisons, or expressing corrections
    if (/\b(?:what|how|why|when|where|which|should|instead|change|update|make\|was|not|show|list|biggest|highest|total|spent this|my balance|my savings)\b/i.test(clean)) {
      return null;
    }

    // 1. Delete Last Expense / Income
    if (/^(?:delete|remove|cancel)\s+(?:the\s+)?(?:last|recent)\s+expense$/i.test(clean)) {
      return this._buildResult('transaction_delete', 'Deleted last expense.', [
        {
          type: 'delete',
          transactionType: 'expense',
          title: 'last expense',
          amount: null,
          category: null,
          date: null,
          transactionId: 'RECENT_MATCH',
          confidence: 1.0
        }
      ]);
    }

    if (/^(?:delete|remove|cancel)\s+(?:the\s+)?(?:last|recent)\s+income$/i.test(clean)) {
      return this._buildResult('transaction_delete', 'Deleted last income.', [
        {
          type: 'delete',
          transactionType: 'income',
          title: 'last income',
          amount: null,
          category: null,
          date: null,
          transactionId: 'RECENT_MATCH',
          confidence: 1.0
        }
      ]);
    }

    // 2. Simple Add Income: "salary 20000", "received 5000", "earned 5000", "got salary 50000"
    const incomeMatch = clean.match(/^(?:got\s+)?(?:salary|received|earned|credited)\s*(?:of\s*)?(\d+(?:\.\d{1,2})?)$/i) ||
                        clean.match(/^(\d+(?:\.\d{1,2})?)\s*(?:salary|income|received|earned)$/i);
    if (incomeMatch) {
      const amount = parseFloat(incomeMatch[1]);
      if (!isNaN(amount) && amount > 0) {
        const isSalary = clean.includes('salary');
        const title = isSalary ? 'Salary' : 'Income';
        const category = isSalary ? 'Salary' : 'Other';

        return this._buildResult('transaction_add', `Added ₹${amount.toLocaleString()} ${title}.`, [
          {
            type: 'add',
            transactionType: 'income',
            title,
            amount,
            category,
            date: null,
            transactionId: null,
            confidence: 1.0
          }
        ]);
      }
    }

    // 3. Simple Add Expense:
    // - "spent 50 on tea" / "paid 50 for coffee" / "add coffee 30" / "tea 50" / "chai 50" / "50 for tea"
    let amount = null;
    let item = null;

    // Pattern A: "spent 50 on tea", "paid 100 for petrol", "add coffee 30", "add 50 tea"
    let m = clean.match(/^(?:spent|paid|add)\s+(\d+(?:\.\d{1,2})?)\s+(?:on|for\s+)?([a-z\s]+)$/i) ||
            clean.match(/^(?:spent|paid|add)\s+([a-z\s]+)\s+(\d+(?:\.\d{1,2})?)$/i);

    if (m) {
      if (/^\d/.test(m[1])) {
        amount = parseFloat(m[1]);
        item = m[2].trim();
      } else {
        item = m[1].trim();
        amount = parseFloat(m[2]);
      }
    }

    // Pattern B: "tea 50", "chai 50", "coffee 30"
    if (!amount) {
      m = clean.match(/^([a-z]+)\s+(\d+(?:\.\d{1,2})?)$/i) ||
          clean.match(/^(\d+(?:\.\d{1,2})?)\s+(?:for\s+)?([a-z]+)$/i);
      if (m) {
        if (/^\d/.test(m[1])) {
          amount = parseFloat(m[1]);
          item = m[2].trim();
        } else {
          item = m[1].trim();
          amount = parseFloat(m[2]);
        }
      }
    }

    if (amount && item && !isNaN(amount) && amount > 0 && item.length >= 2) {
      // Deduce category
      let category = 'other';
      for (const [cat, keywords] of Object.entries(EXPENSE_CATEGORY_KEYWORDS)) {
        if (keywords.includes(item)) {
          category = cat;
          break;
        }
      }

      const formattedTitle = item.charAt(0).toUpperCase() + item.slice(1);
      return this._buildResult('transaction_add', `Added ₹${amount.toLocaleString()} for ${formattedTitle}.`, [
        {
          type: 'add',
          transactionType: 'expense',
          title: formattedTitle,
          amount,
          category,
          date: null,
          transactionId: null,
          confidence: 1.0
        }
      ]);
    }

    return null;
  }

  _buildResult(intent, reply, operations) {
    return {
      matched: true,
      intent,
      reply,
      operations,
      needsClarification: false,
      clarificationQuestion: null,
      memoryUpdates: []
    };
  }
}

module.exports = new LocalTransactionParser();
