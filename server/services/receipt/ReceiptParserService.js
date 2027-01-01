const ProviderManager = require('../ai/ProviderManager');
const config = require('../../config');
const { validate } = require('./receiptValidator');

// Simple mapping from parsed raw category or merchant keywords to Fyno category IDs
const mapCategory = (categoryStr, merchantStr) => {
  const normalizedCategory = String(categoryStr || '').toLowerCase();
  const normalizedMerchant = String(merchantStr || '').toLowerCase();

  // Food indicators
  if (
    /food|restaurant|cafe|dining|bakery|coffee|starbucks|mcdonald|burger|pizza|eats|canteen|zomato|swiggy/.test(normalizedCategory) ||
    /restaurant|cafe|bakery|canteen|zomato|swiggy|burger|pizza|starbucks|subway|diner|kitchen|food/.test(normalizedMerchant)
  ) {
    return 'food';
  }

  // Travel / Transport indicators
  if (
    /travel|transport|cab|uber|ola|taxi|flight|train|rail|airline|fuel|petrol|diesel|gasoline|pump/.test(normalizedCategory) ||
    /uber|ola|taxi|cab|airline|railways|metro|petrol|pump|shell|hp|bpcl|iocl|speedway/.test(normalizedMerchant)
  ) {
    return 'travel';
  }

  // Shopping / Grocery indicators
  if (
    /shopping|grocery|groceries|supermarket|mart|d-mart|dmart|amazon|flipkart|reliance|digital|electronics|clothing|fashion|mall|retail/.test(normalizedCategory) ||
    /dmart|d-mart|amazon|flipkart|reliance|target|walmart|ikea|mall|bazaar|grocer|store|shop|clothes|nike|adidas/.test(normalizedMerchant)
  ) {
    return 'shopping';
  }

  // Entertainment indicators
  if (
    /entertainment|movie|cinema|netflix|game|gaming|show|concert|spotify|music|theatre|booking/.test(normalizedCategory) ||
    /netflix|spotify|cinema|theatre|pvr|inox|steam|playstation|xbox|nintendo|bookmyshow/.test(normalizedMerchant)
  ) {
    return 'entertainment';
  }

  // Health / Pharmacy indicators
  if (
    /health|medical|healthcare|doctor|pharmacy|medicine|hospital|clinic/.test(normalizedCategory) ||
    /medical|pharmacy|chemist|hospital|clinic|doctor|apollo|medplus/.test(normalizedMerchant)
  ) {
    return 'health';
  }

  // Education indicators
  if (
    /education|book|books|course|school|tuition|college|university|class/.test(normalizedCategory) ||
    /school|college|university|coursera|udemy|edx|bookstore|library/.test(normalizedMerchant)
  ) {
    return 'education';
  }

  // Bills / Utilities indicators
  if (
    /bill|bills|electricity|water|gas|rent|subscription|phone|internet|mobile|broadband|recharge/.test(normalizedCategory) ||
    /airtel|jio|vi|power|electricity|water|state gas|insurance|lic|act fibernet/.test(normalizedMerchant)
  ) {
    return 'bills';
  }

  return 'other';
};

class ReceiptParserService {
  constructor() {
    this.prompt = `You are an AI receipt parser.
Analyze this receipt carefully.
Extract every available detail.
If a field is missing, return null.
Return ONLY valid JSON.
Do not explain anything.
Do not use markdown.
Never wrap JSON inside code blocks.`;

    this.systemInstruction = `You must analyze the provided receipt image and extract structured data into the following JSON format:
{
  "merchant": "Merchant/Store Name",
  "branch": "Branch address or location",
  "invoiceNumber": "Invoice/Receipt number",
  "date": "YYYY-MM-DD",
  "time": "HH:MM",
  "currency": "INR",
  "subtotal": 0,
  "tax": 0,
  "discount": 0,
  "serviceCharge": 0,
  "roundOff": 0,
  "total": 0,
  "paymentMethod": "UPI, Cash, Card, etc.",
  "category": "Food, Travel, Shopping, Bills, Entertainment, Health, Education, or Other",
  "gstNumber": "GSTIN number if available",
  "items": [
    {
      "name": "Item Name",
      "quantity": 1,
      "unitPrice": 0,
      "totalPrice": 0
    }
  ],
  "confidence": 0.95
}

Rules:
- Detect merchant name.
- Detect date (format as YYYY-MM-DD). If year is not mentioned, use current year (2026).
- Detect total (must be a positive number).
- Detect tax.
- Detect GST number if available.
- Detect payment method.
- Detect all purchased items with quantities and prices.
- Detect subtotal separately from total.
- Do not invent values; return null if uncertain.
- Confidence should be between 0.0 and 1.0.`;
  }

  /**
   * Parse a receipt image (base64) using ProviderManager with automatic failover
   * @param {string} imageBase64 - Base64 encoded string of the receipt image
   * @param {string} mimeType - Image mime type, e.g. "image/jpeg"
   * @returns {Promise<object>} - Resolves to validated structured receipt data
   */
  async parse(imageBase64, mimeType) {
    try {
      console.log(`ReceiptParserService: Parsing receipt via ProviderManager...`);
      const managerResult = await ProviderManager.generateVision(
        imageBase64,
        mimeType,
        this.prompt,
        this.systemInstruction
      );

      const rawJson = managerResult.response;
      if (!rawJson) {
        throw new Error('AI Vision returned empty response');
      }

      // Validate and sanitize the structured response
      const validationResult = validate(rawJson);

      if (!validationResult.isValid) {
        throw new Error(`Validation failed: ${validationResult.errors.join(', ')}`);
      }

      // Automatically map category to Fyno's categories
      const mappedCat = mapCategory(
        validationResult.data.category,
        validationResult.data.merchant
      );

      validationResult.data.category = mappedCat;

      return {
        success: true,
        data: validationResult.data,
        warnings: validationResult.warnings,
        providerUsed: managerResult.providerUsed,
        fallbackTriggered: managerResult.fallbackTriggered
      };
    } catch (err) {
      console.warn(`ReceiptParserService: Error parsing receipt:`, err.message);
      return {
        success: false,
        error: err.message || 'Failed to parse receipt image',
      };
    }
  }
}

module.exports = new ReceiptParserService();
