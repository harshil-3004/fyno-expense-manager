import api from './api';

const receiptService = {
  /**
   * Send compressed receipt image to server for parsing.
   * @param {string} imageBase64 - Base64 string of the compressed receipt
   * @param {string} mimeType - Image mime type (e.g. "image/jpeg")
   * @returns {Promise<object>} - Response with parsed receipt data
   */
  scan: (imageBase64, mimeType) => api.post('/receipt/scan', { image: imageBase64, mimeType }),
};

export default receiptService;
