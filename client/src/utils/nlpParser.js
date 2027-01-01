import { CATEGORIES } from '../constants/categories';

/**
 * Parses natural language input to prefill transaction parameters.
 * @param {string} text - The input statement (e.g., "Spent 450 on Swiggy lunch")
 * @returns {object} - Prefilled transaction fields { amount, type, category, title, notes }
 */
export const parseNaturalLanguageTransaction = (text) => {
  if (!text) return null;
  const lowerText = text.toLowerCase();

  // 1. Parse Amount (regex to find integers or floats)
  let amount = '';
  // Match numbers (including decimals) optionally preceded by currency symbols or RS/Rs
  const amountRegex = /(?:rs\.?|rupees|usd|\$|₹)?\s*(\d+(?:\.\d+)?)/i;
  const amountMatch = lowerText.match(amountRegex);
  if (amountMatch && amountMatch[1]) {
    amount = amountMatch[1];
  }

  // 2. Parse Type (Expense vs Income)
  let type = 'expense';
  const incomeKeywords = [
    'salary',
    'earn',
    'earned',
    'received',
    'income',
    'refund',
    'dividends',
    'freelance',
    'bonus',
    'gifted',
    'gift',
  ];
  if (incomeKeywords.some((word) => lowerText.includes(word))) {
    type = 'income';
  }

  // 3. Parse Category (Regex matching keywords)
  let category = type === 'expense' ? 'other' : 'Other';

  if (type === 'expense') {
    const categoryKeywords = {
      food: ['swiggy', 'zomato', 'food', 'lunch', 'dinner', 'breakfast', 'starbucks', 'coffee', 'pizza', 'burger', 'cafe', 'restaurant', 'eats', 'subway'],
      travel: ['uber', 'ola', 'cab', 'travel', 'flight', 'fuel', 'petrol', 'train', 'bus', 'metro', 'auto', 'taxi', 'ride'],
      shopping: ['amazon', 'shopping', 'myntra', 'groceries', 'flipkart', 'clothing', 'shoes', 'supermarket', 'walmart', 'target'],
      entertainment: ['netflix', 'spotify', 'game', 'movie', 'cinema', 'concert', 'entertainment', 'show', 'disney', 'prime'],
      health: ['medicine', 'doctor', 'pill', 'hospital', 'clinic', 'pharmacy', 'health', 'gym', 'fitness'],
      education: ['book', 'course', 'education', 'fees', 'college', 'school', 'udemy', 'coursera'],
      bills: ['electricity', 'rent', 'water', 'wifi', 'internet', 'recharge', 'bill', 'subscription', 'broadband'],
    };

    for (const [catId, keywords] of Object.entries(categoryKeywords)) {
      if (keywords.some((word) => lowerText.includes(word))) {
        category = catId;
        break;
      }
    }
  } else {
    const incomeKeywordsMap = {
      Salary: ['salary', 'paycheck', 'bonus'],
      Investment: ['investment', 'dividend', 'dividends', 'stock', 'shares', 'interest'],
      Transfer: ['transfer', 'wire', 'remittance', 'transferred'],
    };

    for (const [catId, keywords] of Object.entries(incomeKeywordsMap)) {
      if (keywords.some((word) => lowerText.includes(word))) {
        category = catId;
        break;
      }
    }
  }

  // 4. Heuristic Title / Source extraction
  let title = '';
  // Look for patterns like "on [Company/Thing]" or "for [Company/Thing]" or "from [Company]"
  const prepositions = ['on', 'for', 'at', 'from', 'to'];
  for (const prep of prepositions) {
    const prepRegex = new RegExp(`\\b${prep}\\s+([a-z0-9\\s]{3,20})\\b`, 'i');
    const prepMatch = text.match(prepRegex);
    if (prepMatch && prepMatch[1]) {
      // Capitalize first letters
      title = prepMatch[1]
        .split(' ')
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
        .join(' ')
        .trim();
      break;
    }
  }

  // Fallbacks for title
  if (!title) {
    if (type === 'income') {
      title = 'Income';
    } else {
      const catObj = CATEGORIES.find((c) => c.id === category);
      title = catObj ? catObj.label : 'Expense';
    }
  }

  return {
    amount,
    type,
    category,
    title,
    notes: text, // Store original input text in notes for verification
  };
};
