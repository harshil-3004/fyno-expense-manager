const mongoose = require('mongoose');
const Expense = require('../../models/Expense');
const Income = require('../../models/Income');
const FinancialContextBuilder = require('./FinancialContextBuilder');

/**
 * Transaction Executor
 * Deterministic executor that takes validated operations and executes them against MongoDB.
 * Never trusts Gemini blindly — all inputs are pre-validated by transactionSchema.js.
 * Uses MongoDB transactions for atomic bulk operations.
 */
class TransactionExecutor {
  /**
   * Execute a list of validated operations.
   * @param {string} userId 
   * @param {Array<object>} operations - Validated and normalized operations from transactionSchema
   * @param {Array<object>} recentTransactions - Recent transactions for ID matching
   * @returns {Promise<{ succeeded: Array, failed: Array }>}
   */
  async execute(userId, operations, recentTransactions = []) {
    if (!operations || operations.length === 0) {
      return { succeeded: [], failed: [] };
    }

    const succeeded = [];
    const failed = [];

    // Use MongoDB session for atomicity on bulk operations
    let session = null;
    let useTransaction = false;
    if (operations.length > 1) {
      try {
        session = await mongoose.startSession();
        session.startTransaction();
        useTransaction = true;
        console.log('[TransactionExecutor] MongoDB session started for bulk operation');
      } catch (_) {
        // Standalone MongoDB doesn't support transactions — proceed without
        useTransaction = false;
      }
    }

    try {
      for (const op of operations) {
        try {
          let result;
          switch (op.type) {
            case 'add':
              result = await this._addTransaction(userId, op, session);
              break;
            case 'update':
              result = await this._updateTransaction(userId, op, recentTransactions, session);
              break;
            case 'delete':
              result = await this._deleteTransaction(userId, op, recentTransactions, session);
              break;
            default:
              throw new Error(`Unknown operation type: ${op.type}`);
          }
          succeeded.push({ ...op, result });
        } catch (err) {
          console.error(`[TransactionExecutor] Operation failed:`, op.type, op.title, err.message);
          failed.push({ ...op, error: err.message });
        }
      }

      if (useTransaction && session) {
        if (failed.length > 0 && succeeded.length === 0) {
          // All failed — abort
          await session.abortTransaction();
          console.log('[TransactionExecutor] All operations failed — transaction aborted');
        } else {
          await session.commitTransaction();
          console.log('[TransactionExecutor] Transaction committed successfully');
        }
      }
    } catch (err) {
      console.error('[TransactionExecutor] Fatal execution error:', err.message);
      if (useTransaction && session) {
        try { await session.abortTransaction(); } catch (_) {}
      }
      // If we had a fatal error, push all remaining ops as failed
      for (const op of operations) {
        if (!succeeded.find(s => s === op) && !failed.find(f => f === op)) {
          failed.push({ ...op, error: err.message });
        }
      }
    } finally {
      if (session) {
        session.endSession();
      }
    }

    // Invalidate financial context cache after any mutations
    if (succeeded.length > 0) {
      FinancialContextBuilder.invalidateCache(userId);
    }

    return { succeeded, failed };
  }

  /**
   * Add a new transaction (expense or income).
   */
  async _addTransaction(userId, op, session = null) {
    const saveOpts = session ? { session } : {};

    let savedDoc;
    if (op.transactionType === 'expense') {
      const expense = new Expense({
        userId,
        title: op.title,
        amount: op.amount,
        category: op.category,
        notes: '',
        source: 'ai',
        confidence: op.confidence || 1.0,
        date: op.date ? new Date(op.date) : new Date()
      });
      savedDoc = await expense.save(saveOpts);

      // Verification read-back
      const verified = await Expense.findOne({ _id: savedDoc._id, userId })
        .session(session || null);
      if (!verified) {
        throw new Error('Add verification failed: expense not found after insert');
      }
    } else {
      const income = new Income({
        userId,
        sourceName: op.title,
        amount: op.amount,
        category: op.category,
        notes: '',
        source: 'ai',
        confidence: op.confidence || 1.0,
        date: op.date ? new Date(op.date) : new Date()
      });
      savedDoc = await income.save(saveOpts);

      // Verification read-back
      const verified = await Income.findOne({ _id: savedDoc._id, userId })
        .session(session || null);
      if (!verified) {
        throw new Error('Add verification failed: income not found after insert');
      }
    }

    console.log(`[TransactionExecutor] Added ${op.transactionType}: "${op.title}" ${op.amount}`);
    return { id: savedDoc._id, type: op.transactionType };
  }

  /**
   * Update an existing transaction.
   */
  async _updateTransaction(userId, op, recentTransactions = [], session = null) {
    const queryOpts = session ? { session } : {};

    // Resolve the target transaction
    const target = this._resolveTransaction(op, recentTransactions);
    if (!target) {
      throw new Error(`Could not find transaction to update: "${op.title || op.transactionId}"`);
    }

    const updateFields = {};
    if (op.amount !== null && op.amount !== undefined && op.amount > 0) {
      updateFields.amount = op.amount;
    }
    if (op.title && op.title.trim() !== '') {
      if (target.type === 'expense') {
        updateFields.title = op.title;
      } else {
        updateFields.sourceName = op.title;
      }
    }
    if (op.category) {
      updateFields.category = op.category;
    }

    if (Object.keys(updateFields).length === 0) {
      throw new Error('No valid fields to update');
    }

    let verifiedDoc;
    if (target.type === 'expense') {
      const result = await Expense.updateOne(
        { _id: target.id, userId },
        { $set: updateFields },
        queryOpts
      );
      if (result.matchedCount === 0) {
        throw new Error(`Expense not found for update: ${target.id}`);
      }
      verifiedDoc = await Expense.findOne({ _id: target.id, userId })
        .session(session || null)
        .lean();
    } else {
      const result = await Income.updateOne(
        { _id: target.id, userId },
        { $set: updateFields },
        queryOpts
      );
      if (result.matchedCount === 0) {
        throw new Error(`Income not found for update: ${target.id}`);
      }
      verifiedDoc = await Income.findOne({ _id: target.id, userId })
        .session(session || null)
        .lean();
    }

    if (!verifiedDoc) {
      throw new Error('Update verification failed: document not found after update');
    }

    console.log(`[TransactionExecutor] Updated ${target.type}: "${target.title}" → amount=${updateFields.amount || 'unchanged'}`);
    return { id: target.id, type: target.type, updatedFields: updateFields };
  }

  /**
   * Delete an existing transaction.
   */
  async _deleteTransaction(userId, op, recentTransactions = [], session = null) {
    const queryOpts = session ? { session } : {};

    const target = this._resolveTransaction(op, recentTransactions);
    if (!target) {
      throw new Error(`Could not find transaction to delete: "${op.title || op.transactionId}"`);
    }

    if (target.type === 'expense') {
      const result = await Expense.deleteOne({ _id: target.id, userId }, queryOpts);
      if (result.deletedCount === 0) {
        throw new Error(`Expense not found for deletion: ${target.id}`);
      }
      // Verify deletion
      const check = await Expense.findOne({ _id: target.id, userId })
        .session(session || null);
      if (check) {
        throw new Error('Delete verification failed: expense still exists after deletion');
      }
    } else {
      const result = await Income.deleteOne({ _id: target.id, userId }, queryOpts);
      if (result.deletedCount === 0) {
        throw new Error(`Income not found for deletion: ${target.id}`);
      }
      // Verify deletion
      const check = await Income.findOne({ _id: target.id, userId })
        .session(session || null);
      if (check) {
        throw new Error('Delete verification failed: income still exists after deletion');
      }
    }

    console.log(`[TransactionExecutor] Deleted ${target.type}: "${target.title}" (${target.id})`);
    return { id: target.id, type: target.type, title: target.title };
  }

  /**
   * Resolve a transaction from an operation using transactionId or title/amount matching.
   * @param {object} op - The operation object with transactionId and/or title
   * @param {Array<object>} recentTransactions - Recent transactions from context
   * @returns {object|null} - { id, type, title } or null
   */
  _resolveTransaction(op, recentTransactions) {
    // 1. Direct ID match
    if (op.transactionId && op.transactionId !== 'RECENT_MATCH' && op.transactionId !== 'null') {
      const match = recentTransactions.find(tx => tx.id === op.transactionId);
      if (match) {
        return { id: match.id, type: match.type, title: match.title };
      }
    }

    // 2. Title + type matching (fuzzy)
    if (op.title) {
      const searchTitle = op.title.toLowerCase().trim();
      const typeFilter = op.transactionType || null;

      // Exact title match first
      let match = recentTransactions.find(tx => {
        const titleMatch = tx.title.toLowerCase().trim() === searchTitle;
        const typeMatch = !typeFilter || tx.type === typeFilter;
        return titleMatch && typeMatch;
      });

      if (match) {
        return { id: match.id, type: match.type, title: match.title };
      }

      // Substring match
      match = recentTransactions.find(tx => {
        const titleMatch = tx.title.toLowerCase().includes(searchTitle) ||
                          searchTitle.includes(tx.title.toLowerCase());
        const typeMatch = !typeFilter || tx.type === typeFilter;
        return titleMatch && typeMatch;
      });

      if (match) {
        return { id: match.id, type: match.type, title: match.title };
      }
    }

    // 3. If RECENT_MATCH or "last", return the most recent transaction of that type
    if (op.transactionId === 'RECENT_MATCH' || !op.transactionId) {
      const typeFilter = op.transactionType || null;
      const match = recentTransactions.find(tx =>
        !typeFilter || tx.type === typeFilter
      );
      if (match) {
        return { id: match.id, type: match.type, title: match.title };
      }
    }

    return null;
  }
}

module.exports = new TransactionExecutor();
