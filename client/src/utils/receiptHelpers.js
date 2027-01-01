/**
 * Receipt Scanning Utility Helpers
 */

/**
 * Normalizes and parses receipt dates to ISO string format.
 */
export const formatReceiptDate = (dateString) => {
  if (!dateString) return new Date().toISOString();

  try {
    const parsed = new Date(dateString);
    if (!isNaN(parsed.getTime())) {
      return parsed.toISOString();
    }
  } catch (_) {
    // Fail silently, fallback below
  }

  return new Date().toISOString();
};

/**
 * Maps the AI raw category name (e.g. "Food", "Supermarket") to Fyno Category IDs.
 * Note: Should match the category list in constants/categories.js
 */
export const mapCategoryToFyno = (aiCategory, merchantName) => {
  const cat = String(aiCategory || '').toLowerCase();
  const merchant = String(merchantName || '').toLowerCase();

  // Food
  if (
    /food|restaurant|cafe|dining|bakery|coffee|starbucks|mcdonald|burger|pizza|eats|canteen|zomato|swiggy/.test(cat) ||
    /restaurant|cafe|bakery|canteen|zomato|swiggy|burger|pizza|starbucks|subway|diner|kitchen|food/.test(merchant)
  ) {
    return 'food';
  }

  // Travel / Transport
  if (
    /travel|transport|cab|uber|ola|taxi|flight|train|rail|airline|fuel|petrol|diesel|gasoline|pump/.test(cat) ||
    /uber|ola|taxi|cab|airline|railways|metro|petrol|pump|shell|hp|bpcl|iocl|speedway/.test(merchant)
  ) {
    return 'travel';
  }

  // Shopping / Groceries
  if (
    /shopping|grocery|groceries|supermarket|mart|d-mart|dmart|amazon|flipkart|reliance|digital|electronics|clothing|fashion|mall|retail/.test(cat) ||
    /dmart|d-mart|amazon|flipkart|reliance|target|walmart|ikea|mall|bazaar|grocer|store|shop|clothes|nike|adidas/.test(merchant)
  ) {
    return 'shopping';
  }

  // Entertainment
  if (
    /entertainment|movie|cinema|netflix|game|gaming|show|concert|spotify|music|theatre|booking/.test(cat) ||
    /netflix|spotify|cinema|theatre|pvr|inox|steam|playstation|xbox|nintendo|bookmyshow/.test(merchant)
  ) {
    return 'entertainment';
  }

  // Health
  if (
    /health|medical|healthcare|doctor|pharmacy|medicine|hospital|clinic/.test(cat) ||
    /medical|pharmacy|chemist|hospital|clinic|doctor|apollo|medplus/.test(merchant)
  ) {
    return 'health';
  }

  // Education
  if (
    /education|book|books|course|school|tuition|college|university|class/.test(cat) ||
    /school|college|university|coursera|udemy|edx|bookstore|library/.test(merchant)
  ) {
    return 'education';
  }

  // Bills
  if (
    /bill|bills|electricity|water|gas|rent|subscription|phone|internet|mobile|broadband|recharge/.test(cat) ||
    /airtel|jio|vi|power|electricity|water|state gas|insurance|lic|act fibernet/.test(merchant)
  ) {
    return 'bills';
  }

  return 'other';
};

/**
 * Builds an expense draft structure compatible with Fyno's Redux createExpense action.
 */
export const buildExpenseDraft = (receiptData) => {
  const data = receiptData || {};
  return {
    title: data.merchant || '',
    amount: data.total || 0,
    category: mapCategoryToFyno(data.category, data.merchant),
    notes: '', // user can append notes manually
    date: formatReceiptDate(data.date),
    source: 'receipt',
    paymentMethod: data.paymentMethod || null,
    items: Array.isArray(data.items) ? data.items : [],
  };
};
