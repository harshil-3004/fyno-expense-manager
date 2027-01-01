const FynnState = require('../../models/FynnState');

/**
 * Conversation State Manager (Simplified)
 * Handles only pending confirmation states for destructive operations (delete/update).
 * Uses keyword-based intent detection instead of an extra Gemini call — 
 * maintaining the "one Gemini call per user message" principle.
 */
class ConversationStateManager {
  /**
   * Sets the pending state for a user.
   * @param {string} userId 
   * @param {string} type - 'awaiting_delete_confirmation' | 'awaiting_update_confirmation'
   * @param {object} data - state payload (operations, currencySymbol, recentTransactions, response)
   * @param {number} ttlSeconds - seconds before state expires (default 600 = 10 minutes)
   */
  async setState(userId, type, data, ttlSeconds = 600) {
    const expiresAt = new Date(Date.now() + ttlSeconds * 1000);
    await FynnState.findOneAndUpdate(
      { userId },
      {
        pendingAction: { type, data, expiresAt }
      },
      { upsert: true, new: true }
    );
    console.log(`[ConversationStateManager] State set: ${type}, expires ${expiresAt.toISOString()}`);
  }

  /**
   * Retrieves active, non-expired pending state.
   * @param {string} userId 
   * @returns {Promise<object|null>}
   */
  async getState(userId) {
    const stateDoc = await FynnState.findOne({ userId });
    if (!stateDoc || !stateDoc.pendingAction || !stateDoc.pendingAction.type) {
      return null;
    }

    const { type, data, expiresAt } = stateDoc.pendingAction;

    // Check expiry
    if (expiresAt && new Date(expiresAt) < new Date()) {
      console.log(`[ConversationStateManager] State expired: ${type}`);
      await this.clearState(userId);
      return null;
    }

    return { type, data, expiresAt };
  }

  /**
   * Clears the pending state for a user.
   * @param {string} userId 
   */
  async clearState(userId) {
    await FynnState.findOneAndUpdate(
      { userId },
      { $unset: { pendingAction: 1 } }
    );
    console.log(`[ConversationStateManager] State cleared for user ${userId}`);
  }

  /**
   * Resolve user input against active pending state using keyword matching.
   * No Gemini call — purely deterministic.
   * @param {string} message - User's latest message
   * @param {object} state - Active pending state
   * @returns {{ resolved: boolean, confirmed?: boolean, cancelled?: boolean, intent: string }}
   */
  async resolveInput(message, state) {
    const cleanMsg = message.toLowerCase().trim().replace(/[.,!?;:'"]/g, '');

    // Positive confirmation keywords
    const confirmWords = [
      'yes', 'yeah', 'yep', 'yup', 'sure', 'ok', 'okay', 'go ahead',
      'do it', 'confirm', 'confirmed', 'proceed', 'delete it', 'update it',
      'correct', 'right', 'y', 'ha', 'haa', 'haan', 'han',
      'kar do', 'kardo', 'haa karo', 'delete karo', 'delete kar do'
    ];

    // Negative/cancel keywords
    const cancelWords = [
      'no', 'nope', 'nah', 'cancel', 'stop', 'abort', 'never mind',
      'nevermind', 'dont', "don't", 'do not', 'n', 'nahi', 'mat',
      'mat karo', 'cancel karo', 'ruk', 'rehne do'
    ];

    // Check for confirmation
    for (const word of confirmWords) {
      if (cleanMsg === word || cleanMsg.startsWith(word + ' ') || cleanMsg.endsWith(' ' + word)) {
        return { resolved: true, confirmed: true, intent: 'confirm' };
      }
    }

    // Check for cancellation
    for (const word of cancelWords) {
      if (cleanMsg === word || cleanMsg.startsWith(word + ' ') || cleanMsg.endsWith(' ' + word)) {
        return { resolved: true, cancelled: true, intent: 'cancel' };
      }
    }

    // If the message is clearly a new command (contains numbers, transaction keywords), 
    // treat it as unrelated — clear state and let the orchestrator handle it
    const isNewCommand = /\b(?:add|spent|bought|paid|received|earned|delete|remove|update|change|make)\b/i.test(message);
    if (isNewCommand) {
      return { resolved: false, intent: 'new_command' };
    }

    // Default: treat as conversation (don't resolve, keep state active)
    return { resolved: false, intent: 'conversation' };
  }
}

module.exports = new ConversationStateManager();
