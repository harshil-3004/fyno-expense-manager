/**
 * Response Composer
 * Generates the final user-facing reply from actual execution results.
 * Never returns Gemini's optimistic reply for transaction operations —
 * always constructs the reply from what actually happened in the database.
 */
class ResponseComposer {
  /**
   * Compose the final reply based on intent and execution results.
   * @param {object} validatedResponse - Validated Gemini response (from transactionSchema)
   * @param {{ succeeded: Array, failed: Array }} executionResult - From TransactionExecutor
   * @param {string} currencySymbol - '₹' or '$'
   * @returns {string} The final user-facing reply
   */
  compose(validatedResponse, executionResult, currencySymbol = '₹') {
    const { intent, reply, needsClarification, clarificationQuestion } = validatedResponse;

    // For clarification, return the AI's question directly
    if (needsClarification && clarificationQuestion) {
      return clarificationQuestion;
    }

    // For non-transaction intents, pass through Gemini's reply
    if (['finance_query', 'casual_chat', 'unsupported', 'clarification_needed'].includes(intent)) {
      return reply;
    }

    // For transaction operations, build from execution results
    if (!executionResult) {
      return reply; // Fallback if no execution happened
    }

    const { succeeded, failed } = executionResult;

    if (succeeded.length === 0 && failed.length === 0) {
      return reply; // No operations to report on
    }

    const parts = [];

    // Group succeeded operations by type
    const adds = succeeded.filter(op => op.type === 'add');
    const updates = succeeded.filter(op => op.type === 'update');
    const deletes = succeeded.filter(op => op.type === 'delete');

    // Report adds
    if (adds.length > 0) {
      if (adds.length === 1) {
        const op = adds[0];
        const catDisplay = this._formatCategory(op.category);
        parts.push(`Added ${op.title} ${currencySymbol}${op.amount.toLocaleString()} under ${catDisplay}.`);
      } else {
        const items = adds.map(op =>
          `${op.title} ${currencySymbol}${op.amount.toLocaleString()}`
        ).join(', ');
        parts.push(`Added ${adds.length} transactions: ${items}.`);
      }
    }

    // Report updates
    if (updates.length > 0) {
      for (const op of updates) {
        const updatedFields = op.result?.updatedFields || {};
        const changeDesc = [];
        if (updatedFields.amount) changeDesc.push(`amount to ${currencySymbol}${updatedFields.amount.toLocaleString()}`);
        if (updatedFields.category) changeDesc.push(`category to ${this._formatCategory(updatedFields.category)}`);
        if (updatedFields.title || updatedFields.sourceName) changeDesc.push(`name to "${updatedFields.title || updatedFields.sourceName}"`);
        
        const changeStr = changeDesc.length > 0 ? ` — changed ${changeDesc.join(', ')}` : '';
        parts.push(`Updated ${op.title || 'transaction'}${changeStr}.`);
      }
    }

    // Report deletes
    if (deletes.length > 0) {
      if (deletes.length === 1) {
        const op = deletes[0];
        const deletedTitle = op.result?.title || op.title || 'transaction';
        parts.push(`Deleted ${deletedTitle}.`);
      } else {
        parts.push(`Deleted ${deletes.length} transactions.`);
      }
    }

    // Report failures
    if (failed.length > 0) {
      for (const op of failed) {
        const desc = op.title || op.transactionId || 'unknown';
        parts.push(`Couldn't ${op.type} "${desc}": ${op.error}.`);
      }
    }

    return parts.join(' ') || reply;
  }

  /**
   * Format a category for user-facing display.
   * @param {string} category 
   * @returns {string}
   */
  _formatCategory(category) {
    if (!category) return 'Other';
    // Capitalize first letter
    return category.charAt(0).toUpperCase() + category.slice(1);
  }
}

module.exports = new ResponseComposer();
