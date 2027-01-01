/**
 * Receipt Validator
 * Validates and sanitizes the parsed JSON data returned by Gemini Vision.
 */

const SUPPORTED_CURRENCIES = ['INR', 'USD', 'EUR', 'GBP', 'JPY', 'AUD', 'CAD', 'SGD', 'AED'];

const validate = (rawData) => {
  const data = rawData || {};
  const errors = [];
  const warnings = [];

  // 1. Merchant / Title
  let merchant = null;
  if (data.merchant && typeof data.merchant === 'string') {
    merchant = data.merchant.trim();
  } else {
    warnings.push('Merchant name was not found or was invalid.');
  }

  // 2. Date
  let date = null;
  if (data.date) {
    const parsedDate = new Date(data.date);
    if (!isNaN(parsedDate.getTime())) {
      date = parsedDate.toISOString();
    } else {
      warnings.push('Date could not be parsed to a valid format.');
    }
  } else {
    warnings.push('Date was not found.');
  }

  // 3. Currency
  let currency = 'INR';
  if (data.currency && typeof data.currency === 'string') {
    const curUpper = data.currency.toUpperCase();
    if (SUPPORTED_CURRENCIES.includes(curUpper)) {
      currency = curUpper;
    } else {
      warnings.push(`Currency "${curUpper}" is not explicitly supported. Defaulting to INR.`);
    }
  }

  // 4. Secondary numeric values (subtotal, tax, discount, serviceCharge, roundOff)
  const sanitizeNumber = (val) => {
    if (val === undefined || val === null) return 0;
    const num = parseFloat(val);
    return isNaN(num) ? 0 : Math.max(0, num);
  };

  const subtotal = sanitizeNumber(data.subtotal);
  const tax = sanitizeNumber(data.tax);
  const discount = sanitizeNumber(data.discount);
  const serviceCharge = sanitizeNumber(data.serviceCharge);
  const roundOff = parseFloat(data.roundOff) || 0;

  // 5. Total Amount (with fallback calculation)
  let total = null;
  if (data.total !== undefined && data.total !== null) {
    const num = parseFloat(data.total);
    if (!isNaN(num) && num > 0) {
      total = num;
    }
  }

  // Fallback total calculation if total is missing
  if (total === null) {
    if (subtotal > 0) {
      total = Math.max(0, subtotal + tax + serviceCharge - discount);
    } else if (Array.isArray(data.items) && data.items.length > 0) {
      let itemsSum = 0;
      for (const item of data.items) {
        if (item && typeof item === 'object') {
          const q = parseInt(item.quantity) || 1;
          const up = parseFloat(item.unitPrice) || 0;
          const tp = parseFloat(item.totalPrice) || (q * up);
          itemsSum += tp;
        }
      }
      if (itemsSum > 0) {
        total = Math.max(0, itemsSum + tax + serviceCharge - discount);
      }
    }
  }

  if (total === null || total <= 0) {
    warnings.push('Total amount was not found or was invalid.');
  }

  // 6. Payment Method
  let paymentMethod = null;
  if (data.paymentMethod && typeof data.paymentMethod === 'string') {
    paymentMethod = data.paymentMethod.trim();
  }

  // 7. Category
  let category = null;
  if (data.category && typeof data.category === 'string') {
    category = data.category.trim();
  }

  // 8. Items array
  const items = [];
  if (Array.isArray(data.items)) {
    for (const item of data.items) {
      if (item && typeof item === 'object') {
        const name = item.name ? String(item.name).trim() : '';
        if (name) {
          const quantity = parseInt(item.quantity) || 1;
          const unitPrice = parseFloat(item.unitPrice) || 0;
          const totalPrice = parseFloat(item.totalPrice) || (quantity * unitPrice);

          items.push({
            name,
            quantity: Math.max(1, quantity),
            unitPrice: Math.max(0, unitPrice),
            totalPrice: Math.max(0, totalPrice),
          });
        }
      }
    }
  }

  // 9. Confidence
  let confidence = 0.5;
  if (data.confidence !== undefined && data.confidence !== null) {
    const confNum = parseFloat(data.confidence);
    if (!isNaN(confNum)) {
      confidence = Math.max(0, Math.min(1, confNum));
    }
  }

  // Only consider completely invalid if NO useful receipt information was extracted at all
  if (!merchant && (total === null || total <= 0) && items.length === 0 && !date) {
    errors.push('No readable details could be extracted from this receipt image. Please try taking a clearer photo.');
  }

  const isValid = errors.length === 0;

  return {
    isValid,
    data: {
      merchant,
      date,
      currency,
      total,
      subtotal,
      tax,
      discount,
      serviceCharge,
      roundOff,
      paymentMethod,
      category,
      items,
      confidence,
    },
    errors,
    warnings,
  };
};

module.exports = { validate };
