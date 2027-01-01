const ReceiptParserService = require('../services/receipt/ReceiptParserService');
const asyncHandler = require('../middleware/asyncHandler');

/**
 * @desc    Scan receipt image (transient) using Gemini Vision
 * @route   POST /api/receipt/scan
 * @access  Private
 */
const scanReceipt = asyncHandler(async (req, res) => {
  const { image, mimeType } = req.body;

  if (!image) {
    return res.status(400).json({ message: 'Receipt image content (base64) is required' });
  }

  if (!mimeType) {
    return res.status(400).json({ message: 'Image MIME type is required' });
  }

  // Parse receipt using Gemini Vision
  const result = await ReceiptParserService.parse(image, mimeType);

  if (!result.success) {
    // 422 Unprocessable Entity - Image was received but could not be parsed confidently
    return res.status(422).json({
      message: result.error || "We couldn't fully read this receipt.",
      error: result.error
    });
  }

  res.status(200).json({
    data: result.data,
    warnings: result.warnings || []
  });
});

module.exports = {
  scanReceipt
};
