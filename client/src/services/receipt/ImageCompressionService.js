import * as ImageManipulator from 'expo-image-manipulator';

const ImageCompressionService = {
  /**
   * Resizes and compresses an image for OCR/Gemini upload.
   * @param {string} imageUri - Local URI of the captured image
   * @returns {Promise<object>} - Resolves to { base64, mimeType }
   */
  compress: async (imageUri) => {
    try {
      // Perform resize to maximum 1200px width (maintaining aspect ratio)
      // and compress to 70% quality JPEG. We also request base64 output.
      const result = await ImageManipulator.manipulateAsync(
        imageUri,
        [
          { resize: { width: 1200 } }
        ],
        {
          compress: 0.7,
          format: ImageManipulator.SaveFormat.JPEG,
          base64: true,
        }
      );

      return {
        base64: result.base64,
        mimeType: 'image/jpeg',
        width: result.width,
        height: result.height,
      };
    } catch (error) {
      console.error('ImageCompressionService: Failed to compress image', error);
      throw new Error('Image compression failed. Please try again.');
    }
  },
};

export default ImageCompressionService;
