import { useState, useCallback } from 'react';
import ImageCompressionService from '../services/receipt/ImageCompressionService';
import receiptService from '../services/receiptService';
import { validateReceipt } from '../services/receipt/receiptValidator';
import { buildExpenseDraft } from '../utils/receiptHelpers';

export const useReceiptScanner = () => {
  const [scanState, setScanState] = useState('idle'); // idle | compressing | scanning | success | partial | error
  const [receiptData, setReceiptData] = useState(null);
  const [warnings, setWarnings] = useState([]);
  const [error, setError] = useState(null);

  const captureReceipt = useCallback(async (imageUri) => {
    if (!imageUri) {
      setError('No receipt image was selected.');
      setScanState('error');
      return null;
    }

    try {
      // 1. Compress Image
      setScanState('compressing');
      setError(null);
      console.log('useReceiptScanner: Compressing image...');
      const compressed = await ImageCompressionService.compress(imageUri);

      // 2. Call scan API
      setScanState('scanning');
      console.log('useReceiptScanner: Sending compressed image to server (Gemini)...');
      const response = await receiptService.scan(compressed.base64, compressed.mimeType);

      // 3. Process result
      const parsedData = response.data?.data;
      if (!parsedData) {
        throw new Error('No readable data returned from the parser.');
      }

      // 4. Validate output
      const validation = validateReceipt(parsedData);
      const draft = buildExpenseDraft(parsedData);

      setReceiptData(draft);
      setWarnings(validation.warnings);

      // If it doesn't have a total amount, it's a partial match (needs manual input)
      if (validation.isValid) {
        setScanState('success');
        return draft;
      } else {
        setScanState('partial');
        return draft;
      }
    } catch (err) {
      console.error('useReceiptScanner: Error scanning receipt', err);
      let errMsg = 'Failed to read receipt. Please try taking a clearer photo.';
      
      if (err.response) {
        if (err.response.status === 422) {
          errMsg = err.response.data?.message || "We couldn't fully read this receipt. Try manual entry.";
        } else if (err.response.status === 504) {
          errMsg = 'Request timed out. Please check your internet connection and try again.';
        } else {
          errMsg = err.response.data?.message || errMsg;
        }
      } else if (err.message) {
        errMsg = err.message;
      }

      setError(errMsg);
      setScanState('error');
      return null;
    }
  }, []);

  const retakeReceipt = useCallback(() => {
    setScanState('idle');
    setReceiptData(null);
    setWarnings([]);
    setError(null);
  }, []);

  const resetScanner = useCallback(() => {
    setScanState('idle');
    setReceiptData(null);
    setWarnings([]);
    setError(null);
  }, []);

  return {
    scanState,
    receiptData,
    warnings,
    error,
    captureReceipt,
    retakeReceipt,
    resetScanner,
  };
};

export default useReceiptScanner;
