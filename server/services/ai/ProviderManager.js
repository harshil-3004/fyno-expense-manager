const GeminiProvider = require('./GeminiProvider');
const OpenRouterProvider = require('./OpenRouterProvider');
const CircuitBreaker = require('./CircuitBreaker');
const config = require('../../config');

/**
 * Provider Manager
 * Orchestrates AI calls between primary (Gemini) and fallback (OpenRouter) providers.
 * Integrates CircuitBreaker for rate-limit protection and automatic failover.
 */
class ProviderManager {
  constructor() {
    this.gemini = new GeminiProvider({
      apiKey: config.geminiApiKey,
      modelName: 'gemini-2.0-flash'
    });

    this.openrouter = new OpenRouterProvider({
      apiKey: config.openrouterApiKey,
      modelName: config.openrouterModel || 'qwen/qwen-2.5-7b-instruct'
    });
  }

  /**
   * Execute a structured JSON request with automatic provider fallback.
   * @param {string} prompt 
   * @param {string} systemInstruction 
   * @param {object} [options] 
   * @returns {Promise<{ providerUsed: string, modelUsed: string, fallbackTriggered: boolean, response: object }>}
   */
  async generateStructured(prompt, systemInstruction, options = {}) {
    const startTime = Date.now();
    const canUseGemini = CircuitBreaker.canUseGemini();

    if (canUseGemini && config.geminiApiKey) {
      try {
        console.log(`[ProviderManager] Executing structured call via Primary Provider (Gemini)`);
        const result = await this.gemini.generateStructured(prompt, systemInstruction, options);
        CircuitBreaker.recordSuccess();
        const duration = Date.now() - startTime;

        console.log(`[ProviderManager] Gemini success (${duration}ms). Provider: gemini, Fallback: false`);
        return {
          providerUsed: 'gemini',
          modelUsed: this.gemini.modelName,
          fallbackTriggered: false,
          response: result
        };
      } catch (err) {
        console.warn(`[ProviderManager] Gemini structured call failed: ${err.message}`);
        CircuitBreaker.recordError(err);
        console.log(`[ProviderManager] Triggering automatic fallback to OpenRouter...`);
      }
    } else {
      console.log(`[ProviderManager] Bypassing Gemini (Status: ${CircuitBreaker.getStatus()}). Direct routing to OpenRouter.`);
    }

    // Fallback: OpenRouter
    try {
      console.log(`[ProviderManager] Executing structured call via Fallback Provider (OpenRouter - ${this.openrouter.modelName})`);
      const result = await this.openrouter.generateStructured(prompt, systemInstruction, options);
      const duration = Date.now() - startTime;

      console.log(`[ProviderManager] OpenRouter success (${duration}ms). Provider: openrouter, Fallback: true`);
      return {
        providerUsed: 'openrouter',
        modelUsed: this.openrouter.modelName,
        fallbackTriggered: true,
        response: result
      };
    } catch (openrouterErr) {
      console.error(`[ProviderManager] OpenRouter fallback also failed: ${openrouterErr.message}`);
      throw openrouterErr;
    }
  }

  /**
   * Stream a structured JSON response with automatic provider fallback.
   * @param {string} prompt 
   * @param {string} systemInstruction 
   * @param {function} onChunk 
   * @param {object} [options] 
   * @returns {Promise<{ providerUsed: string, modelUsed: string, fallbackTriggered: boolean, response: object }>}
   */
  async streamStructured(prompt, systemInstruction, onChunk, options = {}) {
    const startTime = Date.now();
    const canUseGemini = CircuitBreaker.canUseGemini();

    if (canUseGemini && config.geminiApiKey) {
      try {
        console.log(`[ProviderManager] Streaming structured call via Primary Provider (Gemini)`);
        const result = await this.gemini.streamStructured(prompt, systemInstruction, onChunk, options);
        CircuitBreaker.recordSuccess();
        const duration = Date.now() - startTime;

        console.log(`[ProviderManager] Gemini stream success (${duration}ms). Provider: gemini, Fallback: false`);
        return {
          providerUsed: 'gemini',
          modelUsed: this.gemini.modelName,
          fallbackTriggered: false,
          response: result
        };
      } catch (err) {
        console.warn(`[ProviderManager] Gemini stream failed before completion: ${err.message}`);
        CircuitBreaker.recordError(err);
        console.log(`[ProviderManager] Triggering fallback stream to OpenRouter...`);
      }
    } else {
      console.log(`[ProviderManager] Bypassing Gemini stream (Status: ${CircuitBreaker.getStatus()}). Routing to OpenRouter.`);
    }

    // Fallback: OpenRouter Stream
    try {
      console.log(`[ProviderManager] Streaming structured call via Fallback Provider (OpenRouter)`);
      const result = await this.openrouter.streamStructured(prompt, systemInstruction, onChunk, options);
      const duration = Date.now() - startTime;

      console.log(`[ProviderManager] OpenRouter stream success (${duration}ms). Provider: openrouter, Fallback: true`);
      return {
        providerUsed: 'openrouter',
        modelUsed: this.openrouter.modelName,
        fallbackTriggered: true,
        response: result
      };
    } catch (openrouterErr) {
      console.error(`[ProviderManager] OpenRouter streaming fallback also failed: ${openrouterErr.message}`);
      throw openrouterErr;
    }
  }

  /**
   * Execute a vision request (receipt scan) with automatic provider fallback.
   * @param {string} imageBase64 
   * @param {string} mimeType 
   * @param {string} prompt 
   * @param {string} systemInstruction 
   * @param {object} [options] 
   * @returns {Promise<{ providerUsed: string, modelUsed: string, fallbackTriggered: boolean, response: object }>}
   */
  async generateVision(imageBase64, mimeType, prompt, systemInstruction, options = {}) {
    const startTime = Date.now();
    const canUseGemini = CircuitBreaker.canUseGemini();

    if (canUseGemini && config.geminiApiKey) {
      try {
        console.log(`[ProviderManager] Executing Vision request via Primary Provider (Gemini)`);
        const result = await this.gemini.generateVisionResponse(imageBase64, mimeType, prompt, systemInstruction);
        CircuitBreaker.recordSuccess();
        const duration = Date.now() - startTime;

        console.log(`[ProviderManager] Gemini Vision success (${duration}ms)`);
        return {
          providerUsed: 'gemini',
          modelUsed: this.gemini.modelName,
          fallbackTriggered: false,
          response: result
        };
      } catch (err) {
        console.warn(`[ProviderManager] Gemini Vision failed: ${err.message}`);
        CircuitBreaker.recordError(err);
        console.log(`[ProviderManager] Triggering automatic Vision fallback to OpenRouter...`);
      }
    } else {
      console.log(`[ProviderManager] Bypassing Gemini Vision (Status: ${CircuitBreaker.getStatus()}). Routing to OpenRouter Vision.`);
    }

    // Fallback: OpenRouter Vision
    try {
      console.log(`[ProviderManager] Executing Vision request via Fallback Provider (OpenRouter)`);
      const result = await this.openrouter.generateVisionResponse(imageBase64, mimeType, prompt, systemInstruction, options);
      const duration = Date.now() - startTime;

      console.log(`[ProviderManager] OpenRouter Vision success (${duration}ms)`);
      return {
        providerUsed: 'openrouter',
        modelUsed: this.openrouter.modelName,
        fallbackTriggered: true,
        response: result
      };
    } catch (openrouterErr) {
      console.error(`[ProviderManager] OpenRouter Vision fallback also failed: ${openrouterErr.message}`);
      throw openrouterErr;
    }
  }

  /**
   * Get current CircuitBreaker status
   */
  getCircuitStatus() {
    return CircuitBreaker.getStatus();
  }
}

module.exports = new ProviderManager();
