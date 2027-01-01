/**
 * Smart Local Finance Command Parser
 * Bypasses AI round-trip for simple transaction logging commands.
 * Achieves instant (< 300ms) execution and voice confirmation.
 */

// Category Mapper
const CATEGORY_MAP = {
  // Food
  food: 'food',
  paneer: 'food',
  coffee: 'food',
  tea: 'food',
  chai: 'food',
  dinner: 'food',
  lunch: 'food',
  breakfast: 'food',
  pizza: 'food',
  burger: 'food',
  zomato: 'food',
  swiggy: 'food',
  restaurant: 'food',
  milk: 'food',
  vegetables: 'food',
  curd: 'food',
  cheese: 'food',

  // Groceries / Shopping
  groceries: 'shopping',
  grocery: 'shopping',
  dmart: 'shopping',
  amazon: 'shopping',
  flipkart: 'shopping',
  clothes: 'shopping',

  // Travel / Fuel
  fuel: 'travel',
  petrol: 'travel',
  diesel: 'travel',
  cab: 'travel',
  uber: 'travel',
  ola: 'travel',
  travel: 'travel',
  flight: 'travel',
  auto: 'travel',

  // Bills
  bill: 'bills',
  bills: 'bills',
  rent: 'bills',
  electricity: 'bills',
  recharge: 'bills',
  wifi: 'bills',
};

export const parseLocalFinanceCommand = (text) => {
  if (!text || typeof text !== 'string') return { isLocalCommand: false };

  const input = text.trim();

  // Helper to extract clean title and category from raw string
  const cleanTitleAndCategory = (rawStr, isIncome = false) => {
    if (!rawStr) return { title: isIncome ? 'Income' : 'General', categoryKey: isIncome ? 'Other' : 'other' };
    let str = rawStr.trim();
    
    // Extract custom name if user explicitly said "and name it X", "named X", "titled X", "called X", "title X"
    const nameMatch = str.match(/(?:and\s+)?(?:name|named|title|titled|call|called)\s+(?:it\s+)?([a-zA-Z0-9\s]+)/i);
    let customTitle = null;
    if (nameMatch) {
      customTitle = nameMatch[1].trim();
      str = str.replace(nameMatch[0], '').trim();
    }

    // Strip noise words
    str = str.replace(/^(?:rs\.?|rupees|rupee|income|as\s+income|to|for|on|under|in)\s+/gi, '').trim();
    str = str.replace(/\s+(?:income|as\s+income)$/gi, '').trim();

    if (isIncome) {
      let incomeCategory = 'Other';
      const norm = str.toLowerCase();
      if (['salary', 'stipend', 'paycheck', 'wages'].includes(norm)) incomeCategory = 'Salary';
      else if (['investment', 'stock', 'dividend', 'interest', 'crypto'].includes(norm)) incomeCategory = 'Investment';
      else if (['transfer', 'repayment', 'wire'].includes(norm)) incomeCategory = 'Transfer';

      const rawTitle = customTitle || str || 'Income';
      const finalTitle = rawTitle.split(' ').map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(' ');
      return { title: finalTitle, categoryKey: incomeCategory };
    } else {
      const categoryKey = CATEGORY_MAP[str.toLowerCase()] || 'other';
      const rawTitle = customTitle || str || 'General';
      const finalTitle = rawTitle.split(' ').map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(' ');
      return { title: finalTitle, categoryKey };
    }
  };

  // 1. Income Patterns (Prioritize income when explicitly mentioned)
  const isIncomeCommand = /\b(?:income|received|earned|got|credited|salary)\b/i.test(input);
  if (isIncomeCommand) {
    const incomeRegex = /(?:received|income|earned|got|credited|salary|add|added)\s*(?:salary|income)?\s*(?:of|is)?\s*(?:₹|INR|Rs\.?)?\s*(\d+(?:\.\d{1,2})?)\s*(?:rs\.?|rupees|rupee)?\s*(?:from|for|on|as|under|in)?\s*([a-zA-Z0-9\s]+)?/i;
    const incomeMatch = input.match(incomeRegex);
    if (incomeMatch) {
      const amount = parseFloat(incomeMatch[1]);
      if (!isNaN(amount) && amount > 0) {
        const { title, categoryKey } = cleanTitleAndCategory(incomeMatch[2] || '', true);
        return {
          isLocalCommand: true,
          type: 'income',
          amount,
          category: categoryKey,
          sourceName: title,
          title,
          confirmationText: `Income of ${amount} rupees added for ${title}.`,
        };
      }
    }
  }

  // 2. Expense Patterns: "spent 250 on food", "add 120 for coffee", "add 80 rs to paneer"
  const expenseRegex = /(?:spent|paid|add|added|debit|debited|gave)\s+(?:₹|INR|Rs\.?)?\s*(\d+(?:\.\d{1,2})?)\s*(?:rs\.?|rupees|rupee)?\s*(?:on|for|under|in|to)?\s*([a-zA-Z0-9\s]+)?/i;
  const expenseMatch = input.match(expenseRegex);
  if (expenseMatch) {
    const amount = parseFloat(expenseMatch[1]);
    if (!isNaN(amount) && amount > 0) {
      const { title, categoryKey } = cleanTitleAndCategory(expenseMatch[2] || '', false);
      return {
        isLocalCommand: true,
        type: 'expense',
        amount,
        category: categoryKey,
        title,
        confirmationText: `Added ${amount} rupees for ${title}.`,
      };
    }
  }

  // 3. Fallback Pattern: "250 for tea", "1200 on groceries", "80 rs paneer"
  const directMatch = input.match(/(?:₹|INR|Rs\.?)?\s*(\d+(?:\.\d{1,2})?)\s*(?:rs\.?|rupees|rupee)?\s*(?:for|on|to)?\s*([a-zA-Z0-9\s]+)/i);
  if (directMatch) {
    const amount = parseFloat(directMatch[1]);
    if (!isNaN(amount) && amount > 0) {
      const { title, categoryKey } = cleanTitleAndCategory(directMatch[2] || '', false);
      return {
        isLocalCommand: true,
        type: 'expense',
        amount,
        category: categoryKey,
        title,
        confirmationText: `Added ${amount} rupees for ${title}.`,
      };
    }
  }

  return { isLocalCommand: false };
};

export default parseLocalFinanceCommand;
