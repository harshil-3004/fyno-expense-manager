/**
 * Finance Transcript Normalizer & Indian English / Gujarati Speech Converter
 *
 * Normalizes voice-recognized text:
 *   - Indian English number phrases ("two fifty" -> 250, "twelve hundred" -> 1200, "two lakh" -> 200000)
 *   - Gujarati-English / Hinglish financial phrases ("cha pe 20 gaya" -> "Spent 20 on Tea")
 *   - Finance-specific brand/term replacements (GPay, PhonePe, Swiggy, etc.)
 */

// Gujarati & Hinglish Common Speech Patterns
const GUJARATI_PATTERNS = [
  { pattern: /(?:cha|chai)\s*(?:pe|ma)?\s*(\d+)\s*(?:gaya|apiya|kharch)/i, replacement: 'Spent $1 on Tea' },
  { pattern: /petrol\s*(?:ma|pe)?\s*(\d+)\s*(?:aapiya|gaya)?/i, replacement: 'Spent $1 on Fuel' },
  { pattern: /salary\s*(?:aavi|aavyo|mali)\s*(\d+)/i, replacement: 'Received salary $1' },
  { pattern: /pagar\s*(?:aavyo|aavi)\s*(\d+)/i, replacement: 'Received salary $1' },
  { pattern: /(\d+)\s*(?:nu|naw)\s*(?:petrol|fuel)/i, replacement: 'Spent $1 on Fuel' },
  { pattern: /(\d+)\s*(?:nu|naw)\s*(?:chai|tea)/i, replacement: 'Spent $1 on Tea' },
];

// Indian Number Speech Words to Numerics
const NUMBER_WORD_MAP = [
  { pattern: /\btwo\s+fifty\b/gi, replacement: '250' },
  { pattern: /\bthree\s+fifty\b/gi, replacement: '350' },
  { pattern: /\bfour\s+fifty\b/gi, replacement: '450' },
  { pattern: /\bfive\s+hundred\b/gi, replacement: '500' },
  { pattern: /\bone\s+thousand\b/gi, replacement: '1000' },
  { pattern: /\btwo\s+thousand\b/gi, replacement: '2000' },
  { pattern: /\bfive\s+thousand\b/gi, replacement: '5000' },
  { pattern: /\bten\s+thousand\b/gi, replacement: '10000' },
  { pattern: /\btwelve\s+hundred\b/gi, replacement: '1200' },
  { pattern: /\bfifteen\s+hundred\b/gi, replacement: '1500' },
  { pattern: /\beighteen\s+hundred\b/gi, replacement: '1800' },
  { pattern: /\btwenty\s+five\s+hundred\b/gi, replacement: '2500' },
  { pattern: /\bforty\s+five\s+thousand\b/gi, replacement: '45000' },
  { pattern: /\bfifty\s+thousand\b/gi, replacement: '50000' },
  { pattern: /\bone\s+lakh\b/gi, replacement: '100000' },
  { pattern: /\btwo\s+lakh\b/gi, replacement: '200000' },
  { pattern: /\bfive\s+lakh\b/gi, replacement: '500000' },
  { pattern: /(\d+(?:\.\d+)?)\s*k\b/gi, replacement: (match, p1) => String(parseFloat(p1) * 1000) },
  { pattern: /(\d+(?:\.\d+)?)\s*lakh\b/gi, replacement: (match, p1) => String(parseFloat(p1) * 100000) },
];

const FINANCE_WORD_MAP = {
  'g pay': 'GPay',
  'gpay': 'GPay',
  'google pay': 'GPay',
  'phone pay': 'PhonePe',
  'phone pe': 'PhonePe',
  'phonepe': 'PhonePe',
  'pay tm': 'Paytm',
  'paytm': 'Paytm',
  'upi': 'UPI',
  'neft': 'NEFT',
  'imps': 'IMPS',
  'emi': 'EMI',
  'sip': 'SIP',
  'rupes': 'rupees',
  'rupay': 'rupees',
  'rupaye': 'rupees',
  'petrol pump': 'Fuel',
  'chai': 'Tea',
  'groceries': 'Groceries',
  'zomato': 'Zomato',
  'swiggy': 'Swiggy',
  'amazon': 'Amazon',
  'flipkart': 'Flipkart',
};

export function normalizeFinanceTranscript(rawText) {
  if (!rawText || typeof rawText !== 'string') return rawText || '';

  let text = rawText.trim();

  // 1. Convert Gujarati / Hinglish phrases
  for (const { pattern, replacement } of GUJARATI_PATTERNS) {
    if (pattern.test(text)) {
      text = text.replace(pattern, replacement);
      break;
    }
  }

  // 2. Convert Indian speech number words
  for (const { pattern, replacement } of NUMBER_WORD_MAP) {
    text = text.replace(pattern, replacement);
  }

  // 3. Convert finance brand words
  for (const key of Object.keys(FINANCE_WORD_MAP)) {
    const escaped = key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`\\b${escaped}\\b`, 'gi');
    text = text.replace(regex, FINANCE_WORD_MAP[key]);
  }

  return text.replace(/\s{2,}/g, ' ').trim();
}

export default normalizeFinanceTranscript;
