const ProviderManager = require('./ProviderManager');
const PromptBuilder = require('./PromptBuilder');

/**
 * Gemini Structured Provider
 * Delegates structured JSON generation and streaming to ProviderManager
 * which handles automatic failover to OpenRouter and circuit breaker management.
 */
class GeminiStructuredProvider {
  /**
   * Send a structured request via ProviderManager.
   * @param {string} userMessage - The current user message
   * @param {object} context - Context object (optimized or raw)
   * @param {object} [options]
   * @returns {Promise<{ providerUsed: string, modelUsed: string, fallbackTriggered: boolean, response: object }>}
   */
  async generateStructuredResponse(userMessage, context, options = {}) {
    const systemPrompt = PromptBuilder.getOrchestratorSystemPrompt(context);
    const userPrompt = this._buildUserPrompt(userMessage, context);

    return await ProviderManager.generateStructured(userPrompt, systemPrompt, options);
  }

  /**
   * Send a streaming structured request via ProviderManager.
   * @param {string} userMessage 
   * @param {object} context 
   * @param {function} onChunk 
   * @param {object} [options]
   * @returns {Promise<{ providerUsed: string, modelUsed: string, fallbackTriggered: boolean, response: object }>}
   */
  async generateStreamingResponse(userMessage, context, onChunk, options = {}) {
    const systemPrompt = PromptBuilder.getOrchestratorSystemPrompt(context);
    const userPrompt = this._buildUserPrompt(userMessage, context);

    return await ProviderManager.streamStructured(userPrompt, systemPrompt, onChunk, options);
  }

  /**
   * Build the user prompt that includes the message and injected context data.
   * @param {string} userMessage 
   * @param {object} context 
   * @returns {string}
   */
  _buildUserPrompt(userMessage, context) {
    const parts = [`User message: "${userMessage}"`];

    // Inject conversation history for pronoun resolution
    if (context.conversationHistory && context.conversationHistory.length > 0) {
      const historyStr = context.conversationHistory.map(h =>
        `User: "${h.user}"\nAssistant: "${h.assistant}"`
      ).join('\n---\n');
      parts.push(`\nRecent conversation:\n${historyStr}`);
    }

    // Inject recent transactions for update/delete matching
    if (context.recentTransactions && context.recentTransactions.length > 0) {
      const txStr = context.recentTransactions.map(tx =>
        `[${tx.id}] ${tx.type}: "${tx.title}" ${tx.amount} (${tx.category}) on ${tx.date ? tx.date.split('T')[0] : 'unknown'}`
      ).join('\n');
      parts.push(`\nRecent transactions (use these IDs for update/delete):\n${txStr}`);
    }

    // Inject user memories
    if (context.relevantMemories && context.relevantMemories.length > 0) {
      const memStr = context.relevantMemories.map(m =>
        `- ${m.category}: ${m.key} = ${m.value}`
      ).join('\n');
      parts.push(`\nRelevant user memories:\n${memStr}`);
    }

    parts.push(`\nCurrent date/time: ${context.currentDateTime}`);

    return parts.join('\n');
  }
}

module.exports = new GeminiStructuredProvider();
