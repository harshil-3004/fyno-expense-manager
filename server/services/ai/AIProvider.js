/**
 * AI Provider Base Interface
 * Defines the standard methods that any LLM provider must implement.
 */
class AIProvider {
  /**
   * Generates a plain text completion from a prompt.
   * @param {string} prompt 
   * @param {object} [options] 
   * @returns {Promise<string>}
   */
  async generate(prompt, options = {}) {
    throw new Error('generate method not implemented');
  }

  /**
   * Generates a structured JSON response from a prompt and system instruction.
   * @param {string} prompt 
   * @param {string} systemInstruction 
   * @param {object} [options] 
   * @returns {Promise<object>}
   */
  async generateStructured(prompt, systemInstruction, options = {}) {
    throw new Error('generateStructured method not implemented');
  }

  /**
   * Streams a structured JSON response with incremental tokens via onChunk callback.
   * @param {string} prompt 
   * @param {string} systemInstruction 
   * @param {function} onChunk 
   * @param {object} [options] 
   * @returns {Promise<object>}
   */
  async streamStructured(prompt, systemInstruction, onChunk, options = {}) {
    throw new Error('streamStructured method not implemented');
  }

  /**
   * Generates a conversational chat response from a model.
   * @param {Array} history - Thread history mapped as { role, parts: [{ text }] }
   * @param {string} systemInstruction - The central system instructions
   * @returns {Promise<string>} - Resolves to the textual reply
   */
  async generateChatResponse(history, systemInstruction) {
    throw new Error('generateChatResponse method not implemented');
  }

  /**
   * Generates a structured JSON response from a model.
   * @param {string} prompt - User request or evaluation prompt
   * @param {string} systemInstruction - Instructions constraining output schema/behavior
   * @returns {Promise<object>} - Resolves to the parsed JSON object response
   */
  async generateStructuredResponse(prompt, systemInstruction) {
    throw new Error('generateStructuredResponse method not implemented');
  }

  /**
   * Generates a structured JSON response from an image.
   * @param {string} imageBase64 - Base64 encoded image content
   * @param {string} mimeType - The mime type of the image (e.g. image/jpeg, image/png)
   * @param {string} prompt - User instruction prompt
   * @param {string} systemInstruction - System rules constraints
   * @returns {Promise<object>} - Resolves to the parsed JSON object response
   */
  async generateVisionResponse(imageBase64, mimeType, prompt, systemInstruction) {
    throw new Error('generateVisionResponse method not implemented');
  }
}

module.exports = AIProvider;
