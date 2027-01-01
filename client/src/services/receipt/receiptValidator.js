/**
 * Client Receipt Validator
 * Evaluates parsed receipt data and flags fields requiring user verification.
 */
const validateReceipt = (receiptData) => {
  const data = receiptData || {};
  const warnings = [];

  // 1. Total (Critical field)
  let isTotalValid = false;
  if (data.total !== undefined && data.total !== null) {
    const num = parseFloat(data.total);
    if (!isNaN(num) && num > 0) {
      isTotalValid = true;
    }
  }

  if (!isTotalValid) {
    warnings.push('amount');
  }

  // 2. Merchant / Title
  if (!data.merchant || typeof data.merchant !== 'string' || data.merchant.trim().length === 0) {
    warnings.push('title');
  }

  // 3. Date
  if (!data.date) {
    warnings.push('date');
  } else {
    const parsedDate = new Date(data.date);
    if (isNaN(parsedDate.getTime())) {
      warnings.push('date');
    }
  }

  // 4. Category
  if (!data.category) {
    warnings.push('category');
  }

  return {
    isValid: isTotalValid, // We consider it "valid" as long as the total exists, other fields can be manually corrected
    warnings, // Array of field names that need warnings highlighted in the UI
  };
};

export { validateReceipt };
export default validateReceipt;
