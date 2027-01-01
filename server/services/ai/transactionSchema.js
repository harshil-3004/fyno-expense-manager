/**
 * Transaction Schema Validator
 * Pure JavaScript validation for the Gemini structured JSON response.
 * Replaces AiValidationLayer.js with the new orchestrator schema.
 */

const VALID_INTENTS = [
  'transaction_add',
  'transaction_update',
  'transaction_delete',
  'bulk_transaction_operation',
  'finance_query',
  'casual_chat',
  'clarification_needed',
  'unsupported'
];

const VALID_OPERATION_TYPES = ['add', 'update', 'delete'];
const VALID_TRANSACTION_TYPES = ['expense', 'income'];

// DB-compatible categories (must match Mongoose schema enums)
const VALID_EXPENSE_CATEGORIES = ['food', 'travel', 'shopping', 'bills', 'entertainment', 'health', 'education', 'other'];
const VALID_INCOME_CATEGORIES = ['Salary', 'Investment', 'Transfer', 'Other'];

const VALID_MEMORY_UPDATE_TYPES = ['habit', 'preference', 'profile'];

// Maps AI-generated category names to DB-compatible categories
const EXPENSE_CATEGORY_MAP = {
  'food & dining': 'food',
  'food and dining': 'food',
  'food & drinks': 'food',
  'food and drinks': 'food',
  'food': 'food',
  'dining': 'food',
  'groceries': 'food',
  'grocery': 'food',
  'restaurant': 'food',
  'cafe': 'food',
  'snacks': 'food',
  'meal': 'food',
  'transportation': 'travel',
  'transport': 'travel',
  'travel': 'travel',
  'fuel': 'travel',
  'petrol': 'travel',
  'diesel': 'travel',
  'cab': 'travel',
  'uber': 'travel',
  'ola': 'travel',
  'taxi': 'travel',
  'bus': 'travel',
  'train': 'travel',
  'flight': 'travel',
  'metro': 'travel',
  'shopping': 'shopping',
  'clothes': 'shopping',
  'clothing': 'shopping',
  'shoes': 'shopping',
  'fashion': 'shopping',
  'amazon': 'shopping',
  'flipkart': 'shopping',
  'zudio': 'shopping',
  'electronics': 'shopping',
  'bills & utilities': 'bills',
  'bills and utilities': 'bills',
  'bills': 'bills',
  'utilities': 'bills',
  'utility': 'bills',
  'recharge': 'bills',
  'mobile': 'bills',
  'wifi': 'bills',
  'electricity': 'bills',
  'water': 'bills',
  'rent': 'bills',
  'broadband': 'bills',
  'entertainment': 'entertainment',
  'subscriptions': 'entertainment',
  'subscription': 'entertainment',
  'movie': 'entertainment',
  'movies': 'entertainment',
  'netflix': 'entertainment',
  'spotify': 'entertainment',
  'game': 'entertainment',
  'games': 'entertainment',
  'health': 'health',
  'healthcare': 'health',
  'medicine': 'health',
  'medicines': 'health',
  'doctor': 'health',
  'hospital': 'health',
  'pharmacy': 'health',
  'medical': 'health',
  'gym': 'health',
  'personal care': 'health',
  'education': 'education',
  'books': 'education',
  'book': 'education',
  'school': 'education',
  'college': 'education',
  'tuition': 'education',
  'course': 'education',
  'other': 'other',
  'other expense': 'other',
};

const INCOME_CATEGORY_MAP = {
  'salary': 'Salary',
  'stipend': 'Salary',
  'paycheck': 'Salary',
  'wages': 'Salary',
  'monthly salary': 'Salary',
  'freelance': 'Other',
  'freelance income': 'Other',
  'client payment': 'Other',
  'project payment': 'Other',
  'investment': 'Investment',
  'dividend': 'Investment',
  'interest': 'Investment',
  'stock': 'Investment',
  'crypto': 'Investment',
  'transfer': 'Transfer',
  'friend repayment': 'Transfer',
  'repayment': 'Transfer',
  'returned money': 'Transfer',
  'wire': 'Transfer',
  'remittance': 'Transfer',
  'other': 'Other',
  'other income': 'Other',
};

/**
 * Normalize a category string to its DB-compatible form.
 * @param {string} category - Raw category from Gemini
 * @param {string} transactionType - 'expense' or 'income'
 * @returns {string} Normalized category
 */
function normalizeCategory(category, transactionType) {
  if (!category || typeof category !== 'string') {
    return transactionType === 'income' ? 'Other' : 'other';
  }

  const lower = category.toLowerCase().trim();

  if (transactionType === 'income') {
    return INCOME_CATEGORY_MAP[lower] || 'Other';
  }

  return EXPENSE_CATEGORY_MAP[lower] || 'other';
}

/**
 * Sanitize a string: trim whitespace, limit length.
 * @param {string} str 
 * @param {number} maxLen 
 * @returns {string}
 */
function sanitizeString(str, maxLen = 100) {
  if (!str || typeof str !== 'string') return '';
  return str.trim().slice(0, maxLen);
}

/**
 * Validate the full Gemini structured response.
 * @param {object} response - Parsed JSON from Gemini
 * @returns {{ isValid: boolean, data: object|null, errors: string[] }}
 */
function validateGeminiResponse(response) {
  const errors = [];

  if (!response || typeof response !== 'object') {
    return { isValid: false, data: null, errors: ['Response is not a valid object'] };
  }

  // Validate intent
  const intent = response.intent;
  if (!intent || !VALID_INTENTS.includes(intent)) {
    errors.push(`Invalid intent: "${intent}". Must be one of: ${VALID_INTENTS.join(', ')}`);
  }

  // Validate reply
  const reply = response.reply;
  if (!reply || typeof reply !== 'string' || reply.trim() === '') {
    errors.push('Missing or empty "reply" field');
  }

  // Validate operations array
  const operations = [];
  if (response.operations && Array.isArray(response.operations)) {
    for (let i = 0; i < response.operations.length; i++) {
      const op = response.operations[i];
      const opErrors = validateOperation(op, i);
      if (opErrors.length > 0) {
        errors.push(...opErrors);
      } else {
        operations.push(normalizeOperation(op));
      }
    }
  }

  // Validate needsClarification
  const needsClarification = response.needsClarification === true;

  // Validate clarificationQuestion
  const clarificationQuestion = needsClarification && response.clarificationQuestion
    ? sanitizeString(response.clarificationQuestion, 500)
    : null;

  // Validate memoryUpdates
  const memoryUpdates = [];
  if (response.memoryUpdates && Array.isArray(response.memoryUpdates)) {
    for (const mu of response.memoryUpdates) {
      if (mu && mu.key && mu.value && VALID_MEMORY_UPDATE_TYPES.includes(mu.type)) {
        memoryUpdates.push({
          key: sanitizeString(mu.key, 50),
          value: typeof mu.value === 'string' ? sanitizeString(mu.value, 200) : mu.value,
          type: mu.type
        });
      }
    }
  }

  if (errors.length > 0) {
    return { isValid: false, data: null, errors };
  }

  return {
    isValid: true,
    data: {
      intent,
      reply: reply.trim(),
      operations,
      needsClarification,
      clarificationQuestion,
      memoryUpdates
    },
    errors: []
  };
}

/**
 * Validate a single operation object.
 * @param {object} op 
 * @param {number} index 
 * @returns {string[]} Array of error messages
 */
function validateOperation(op, index) {
  const errors = [];
  const prefix = `operations[${index}]`;

  if (!op || typeof op !== 'object') {
    errors.push(`${prefix}: not a valid object`);
    return errors;
  }

  if (!VALID_OPERATION_TYPES.includes(op.type)) {
    errors.push(`${prefix}.type: must be one of ${VALID_OPERATION_TYPES.join(', ')}`);
  }

  if (!VALID_TRANSACTION_TYPES.includes(op.transactionType)) {
    errors.push(`${prefix}.transactionType: must be 'expense' or 'income'`);
  }

  if (op.type === 'add') {
    if (!op.title || typeof op.title !== 'string' || op.title.trim() === '') {
      errors.push(`${prefix}.title: required for add operations`);
    }
    const amount = Number(op.amount);
    if (isNaN(amount) || amount <= 0) {
      errors.push(`${prefix}.amount: must be a positive number`);
    }
    if (!op.category || typeof op.category !== 'string') {
      errors.push(`${prefix}.category: required for add operations`);
    }
  }

  if (op.type === 'update') {
    const amount = Number(op.amount);
    if (op.amount !== undefined && op.amount !== null && (isNaN(amount) || amount <= 0)) {
      errors.push(`${prefix}.amount: must be a positive number if provided`);
    }
  }

  if (op.type === 'delete') {
    // Delete operations need at least a transactionId or title for matching
    if (!op.transactionId && !op.title) {
      errors.push(`${prefix}: delete requires transactionId or title for matching`);
    }
  }

  return errors;
}

/**
 * Normalize a single validated operation.
 * @param {object} op 
 * @returns {object}
 */
function normalizeOperation(op) {
  const normalized = {
    type: op.type,
    transactionType: op.transactionType,
    title: sanitizeString(op.title || '', 100),
    amount: op.amount !== undefined && op.amount !== null ? Number(op.amount) : null,
    category: normalizeCategory(op.category, op.transactionType),
    date: op.date || null,
    transactionId: op.transactionId || null,
    confidence: typeof op.confidence === 'number' ? Math.min(1, Math.max(0, op.confidence)) : 0.9
  };

  // Validate date if provided
  if (normalized.date) {
    const parsed = Date.parse(normalized.date);
    if (isNaN(parsed)) {
      normalized.date = null;
    } else {
      normalized.date = new Date(parsed).toISOString();
    }
  }

  // Title case the title
  if (normalized.title) {
    normalized.title = normalized.title
      .split(' ')
      .map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
      .join(' ');
  }

  return normalized;
}

module.exports = {
  validateGeminiResponse,
  normalizeCategory,
  sanitizeString,
  VALID_EXPENSE_CATEGORIES,
  VALID_INCOME_CATEGORIES,
  EXPENSE_CATEGORY_MAP,
  INCOME_CATEGORY_MAP,
  VALID_INTENTS,
};
