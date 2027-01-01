const mongoose = require('mongoose');
const config = require('../../config');
const FynnConversation = require('../../models/FynnConversation');
const FynnState = require('../../models/FynnState');
const FynnIdempotency = require('../../models/FynnIdempotency');
const FynnSession = require('../../models/FynnSession');

const MemoryContextBuilder = require('./MemoryContextBuilder');
const ContextOptimizer = require('./ContextOptimizer');
const LocalTransactionParser = require('./LocalTransactionParser');
const AIResponseCache = require('./AIResponseCache');
const GeminiStructuredProvider = require('./GeminiStructuredProvider');
const ProviderManager = require('./ProviderManager');
const { validateGeminiResponse } = require('./transactionSchema');
const TransactionExecutor = require('./TransactionExecutor');
const ResponseComposer = require('./ResponseComposer');
const ConversationStateManager = require('./ConversationStateManager');
const FinancialContextBuilder = require('./FinancialContextBuilder');

const FALLBACK_RESPONSE = "Gemini AI quota limit reached! ⚡ You can still log expenses/income directly using simple commands like 'spent 50 on tea' or 'salary 20000'. Add OPENROUTER_API_KEY to server/.env for continuous AI fallback!";

/**
 * Streaming Reply Extractor
 * Extracts the "reply" field from a streaming JSON response and emits it incrementally.
 */
class StreamingReplyExtractor {
  constructor(onChunk) {
    this.onChunk = onChunk;
    this.buffer = '';
    this.capturing = false;
    this.hasEnded = false;
  }

  push(chunk) {
    this.buffer += chunk;
    if (!this.capturing) {
      const replyIdx = this.buffer.indexOf('"reply"');
      if (replyIdx !== -1) {
        const colonIdx = this.buffer.indexOf(':', replyIdx);
        if (colonIdx !== -1) {
          const quoteIdx = this.buffer.indexOf('"', colonIdx);
          if (quoteIdx !== -1) {
            this.capturing = true;
            this.buffer = this.buffer.slice(quoteIdx + 1);
          }
        }
      }
    }

    if (this.capturing && !this.hasEnded) {
      let endQuoteIdx = -1;
      for (let i = 0; i < this.buffer.length; i++) {
        if (this.buffer[i] === '"' && (i === 0 || this.buffer[i - 1] !== '\\')) {
          endQuoteIdx = i;
          break;
        }
      }

      if (endQuoteIdx !== -1) {
        const emitText = this.buffer.slice(0, endQuoteIdx);
        if (emitText && this.onChunk) this.onChunk(emitText);
        this.hasEnded = true;
      } else {
        const emitText = this.buffer.slice(0, Math.max(0, this.buffer.length - 1));
        if (emitText && this.onChunk) {
          this.onChunk(emitText);
          this.buffer = this.buffer.slice(Math.max(0, this.buffer.length - 1));
        }
      }
    }
  }

  flush() {
    if (this.capturing && !this.hasEnded && this.buffer) {
      const clean = this.buffer.replace(/"?\s*\}?\s*$/, '');
      if (clean && this.onChunk) this.onChunk(clean);
      this.hasEnded = true;
    }
  }
}

/**
 * Generate a short title for a new session based on the first message.
 */
function generateSessionTitle(message) {
  const msg = message.toLowerCase().trim();
  if (msg.includes('coffee') || msg.includes('starbucks') || msg.includes('cafe')) return 'Coffee Expense';
  if (msg.includes('food') || msg.includes('eat') || msg.includes('swiggy') || msg.includes('zomato') || msg.includes('restaurant') || msg.includes('lunch') || msg.includes('dinner') || msg.includes('pizza') || msg.includes('burger')) return 'Food Spending';
  if (msg.includes('budget') || msg.includes('limit')) return 'Monthly Budget';
  if (msg.includes('salary') || msg.includes('pay') || msg.includes('income') || msg.includes('earned') || msg.includes('received')) return 'Salary Discussion';
  if (msg.includes('invest') || msg.includes('stock') || msg.includes('mutual') || msg.includes('portfolio') || msg.includes('crypto')) return 'Investment Advice';
  if (msg.includes('uber') || msg.includes('ola') || msg.includes('cab') || msg.includes('travel') || msg.includes('flight') || msg.includes('trip') || msg.includes('hotel')) return 'Travel Expense';
  if (msg.includes('shopping') || msg.includes('clothes') || msg.includes('amazon') || msg.includes('flipkart') || msg.includes('myntra')) return 'Shopping Purchase';
  if (msg.includes('bill') || msg.includes('rent') || msg.includes('electricity') || msg.includes('netflix') || msg.includes('wifi') || msg.includes('subscription')) return 'Bills & Subscriptions';

  const words = message.trim().split(/\s+/).slice(0, 4);
  const title = words.map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(' ');
  return title.length > 25 ? title.substring(0, 25) + '...' : title || 'New Conversation';
}

/**
 * FynnOrchestrator
 * Single entry point for all Fynn AI chat interactions.
 * Integrates LocalTransactionParser, AIResponseCache, ContextOptimizer, and ProviderManager (Gemini + OpenRouter fallback).
 */
class FynnOrchestrator {
  /**
   * Process a non-streaming chat message.
   * @param {string} userId 
   * @param {string} message 
   * @param {string|null} requestId 
   * @param {string|null} sessionId 
   * @returns {Promise<object>}
   */
  async processMessage(userId, message, requestId = null, sessionId = null) {
    const processStartTime = Date.now();
    console.log(`[FynnOrchestrator] Request: userId="${userId}", message="${message}", requestId="${requestId}", sessionId="${sessionId}"`);

    // Track active session
    if (sessionId) {
      try {
        await FynnState.findOneAndUpdate(
          { userId },
          { lastActiveSessionId: sessionId },
          { upsert: true }
        );
      } catch (err) {
        console.error('[FynnOrchestrator] Failed to update lastActiveSessionId:', err.message);
      }
    }

    // 1. Idempotency check
    const idempotencyResult = await this._checkIdempotency(userId, requestId, message);
    if (idempotencyResult) return idempotencyResult;

    // Helper to persist result
    const finalize = async (resBody, transactionIds = []) => {
      return this._finalizeResponse(userId, message, sessionId, requestId, resBody, transactionIds);
    };

    try {
      // 2. Check for pending confirmation state (delete/update)
      const pendingState = await ConversationStateManager.getState(userId);
      if (pendingState) {
        console.log(`[FynnOrchestrator] Pending state found: ${pendingState.type}`);
        const stateResult = await this._resolvePendingState(userId, message, pendingState, sessionId);
        if (stateResult) {
          AIResponseCache.invalidate(userId);
          return await finalize(stateResult);
        }
      }

      // 3. Local Deterministic Parser (Skip AI call for simple commands)
      const localResult = LocalTransactionParser.parse(message);
      if (localResult && localResult.matched) {
        console.log(`[LocalParser] HIT: message="${message}" | Local parsing succeeded. Bypassing AI providers.`);
        
        let executionResult = null;
        let transactionIds = [];
        const isAddOnly = localResult.operations.every(op => op.type === 'add');

        if (isAddOnly) {
          executionResult = await TransactionExecutor.execute(userId, localResult.operations, []);
          transactionIds = executionResult.succeeded.filter(op => op.result?.id).map(op => op.result.id);

          if (executionResult.succeeded.length > 0) {
            const lastOp = executionResult.succeeded[executionResult.succeeded.length - 1];
            await this._updateLastTransactionState(userId, lastOp);
          }
        }

        AIResponseCache.invalidate(userId);
        const finalReply = ResponseComposer.compose(localResult, executionResult, '₹');
        const updatedContext = await FinancialContextBuilder.buildContext(userId);

        const duration = Date.now() - processStartTime;
        console.log(`[FynnOrchestrator] Local execution completed in ${duration}ms | LocalParser: HIT`);

        return await finalize({
          success: true,
          response: finalReply,
          intent: localResult.intent,
          transactions: executionResult?.succeeded || [],
          summary: {
            monthlyIncome: updatedContext?.monthlyIncome || 0,
            monthlyExpense: updatedContext?.monthlyExpense || 0,
            savings: updatedContext?.savings || 0,
            streak: updatedContext?.streak || 0
          }
        }, transactionIds);
      } else {
        console.log(`[LocalParser] MISS for message="${message}"`);
      }

      // 4. Check Response Cache for Finance Queries
      const cachedResponse = AIResponseCache.get(userId, message);
      if (cachedResponse) {
        const duration = Date.now() - processStartTime;
        console.log(`[AICache] HIT in ${duration}ms for query="${message}"`);
        return await finalize({
          ...cachedResponse,
          cached: true
        });
      } else {
        console.log(`[AICache] MISS for query="${message}"`);
      }

      // 5. Build raw context
      const contextStartTime = Date.now();
      const rawContext = await MemoryContextBuilder.buildContext(userId, message, sessionId);
      console.log(`[FynnOrchestrator] Raw context built in ${Date.now() - contextStartTime}ms`);

      // 6. Intelligent Context Reduction (<3000 tokens)
      const { optimizedContext, estimatedTokens } = ContextOptimizer.optimize(rawContext);
      console.log(`[ContextOptimizer] Prompt size estimate: ~${estimatedTokens} tokens`);

      // 7. ProviderManager Call (Gemini primary with automatic OpenRouter fallback & CircuitBreaker)
      const aiStartTime = Date.now();
      let managerResult;
      try {
        managerResult = await GeminiStructuredProvider.generateStructuredResponse(message, optimizedContext);
      } catch (err) {
        console.error('[FynnOrchestrator] All AI providers failed:', err.message);
        return await finalize({
          response: FALLBACK_RESPONSE,
          intent: 'fallback'
        });
      }

      const aiDuration = Date.now() - aiStartTime;
      const { providerUsed, modelUsed, fallbackTriggered, response: rawResponse } = managerResult;
      console.log(`[FynnOrchestrator] AI Call Completed in ${aiDuration}ms | Provider: ${providerUsed} (${modelUsed}) | Fallback: ${fallbackTriggered} | CircuitBreaker: ${ProviderManager.getCircuitStatus()}`);

      // 8. Validate response schema
      const validation = validateGeminiResponse(rawResponse);
      if (!validation.isValid) {
        console.warn('[FynnOrchestrator] Schema validation failed:', validation.errors);
        const fallbackReply = rawResponse?.reply || FALLBACK_RESPONSE;
        return await finalize({
          response: fallbackReply,
          intent: 'conversation'
        });
      }

      const validated = validation.data;

      // 9. Cache finance query response if applicable
      if (validated.intent === 'finance_query') {
        const cachePayload = {
          success: true,
          response: validated.reply,
          intent: validated.intent,
          summary: {
            monthlyIncome: rawContext.financialContext?.monthlyIncome || 0,
            monthlyExpense: rawContext.financialContext?.monthlyExpense || 0,
            savings: rawContext.financialContext?.savings || 0,
            streak: rawContext.financialContext?.streak || 0
          }
        };
        AIResponseCache.set(userId, message, cachePayload);
      }

      // 10. Process memory updates (async, non-blocking)
      if (validated.memoryUpdates && validated.memoryUpdates.length > 0) {
        this._processMemoryUpdates(userId, validated.memoryUpdates).catch(err => {
          console.error('[FynnOrchestrator] Memory update error:', err.message);
        });
      }

      // 11. Execute operations based on intent
      const hasOperations = validated.operations && validated.operations.length > 0;
      const isDestructive = hasOperations && validated.operations.some(op => op.type === 'update' || op.type === 'delete');
      const isAddOnly = hasOperations && validated.operations.every(op => op.type === 'add');

      // For destructive operations, set pending state and ask confirmation
      if (isDestructive && !validated.needsClarification) {
        const confirmReply = await this._requestConfirmation(userId, validated, rawContext.currencySymbol, rawContext.recentTransactions);
        return await finalize({
          response: confirmReply,
          intent: 'clarification_needed'
        });
      }

      // For add operations, execute immediately
      let executionResult = null;
      let transactionIds = [];

      if (isAddOnly) {
        executionResult = await TransactionExecutor.execute(
          userId,
          validated.operations,
          rawContext.recentTransactions
        );
        transactionIds = executionResult.succeeded
          .filter(op => op.result?.id)
          .map(op => op.result.id);

        if (executionResult.succeeded.length > 0) {
          AIResponseCache.invalidate(userId);
          const lastOp = executionResult.succeeded[executionResult.succeeded.length - 1];
          await this._updateLastTransactionState(userId, lastOp);
        }
      }

      // 12. Compose final reply
      const finalReply = ResponseComposer.compose(validated, executionResult, rawContext.currencySymbol);

      const updatedContext = executionResult?.succeeded.length > 0
        ? await FinancialContextBuilder.buildContext(userId)
        : rawContext.financialContext;

      const totalDuration = Date.now() - processStartTime;
      console.log(`[FynnOrchestrator] Total processing completed in ${totalDuration}ms`);

      return await finalize({
        success: true,
        response: finalReply,
        intent: validated.intent,
        providerUsed,
        modelUsed,
        fallbackTriggered,
        transactions: executionResult?.succeeded || [],
        summary: {
          monthlyIncome: updatedContext?.monthlyIncome || 0,
          monthlyExpense: updatedContext?.monthlyExpense || 0,
          savings: updatedContext?.savings || 0,
          streak: updatedContext?.streak || 0
        }
      }, transactionIds);

    } catch (error) {
      console.error('[FynnOrchestrator] Unhandled error:', error.message, error.stack);
      if (requestId) {
        try {
          await FynnIdempotency.deleteOne({ userId, requestId });
        } catch (_) {}
      }
      return await finalize({
        response: FALLBACK_RESPONSE,
        intent: 'error'
      });
    }
  }

  /**
   * Process a streaming chat message (SSE).
   * @param {string} userId 
   * @param {string} message 
   * @param {string|null} requestId 
   * @param {string|null} sessionId 
   * @param {function|null} onReplyChunk - SSE callback for incremental reply text
   * @returns {Promise<object>}
   */
  async processStreamingMessage(userId, message, requestId = null, sessionId = null, onReplyChunk = null) {
    const startTime = Date.now();

    if (sessionId) {
      try {
        await FynnState.findOneAndUpdate(
          { userId },
          { lastActiveSessionId: sessionId },
          { upsert: true }
        );
      } catch (_) {}
    }

    // Check pending state — delegate to non-streaming
    const pendingState = await ConversationStateManager.getState(userId);
    if (pendingState) {
      console.log('[FynnOrchestrator Stream] Pending state — delegating to processMessage');
      const result = await this.processMessage(userId, message, requestId, sessionId);
      if (onReplyChunk && result.response) onReplyChunk(result.response);
      return result;
    }

    // Check Local Parser
    const localResult = LocalTransactionParser.parse(message);
    if (localResult && localResult.matched) {
      console.log(`[LocalParser Stream] HIT for message="${message}"`);
      const result = await this.processMessage(userId, message, requestId, sessionId);
      if (onReplyChunk && result.response) onReplyChunk(result.response);
      return result;
    }

    // Check Cache
    const cachedResponse = AIResponseCache.get(userId, message);
    if (cachedResponse) {
      console.log(`[AICache Stream] HIT for query="${message}"`);
      if (onReplyChunk && cachedResponse.response) onReplyChunk(cachedResponse.response);
      return cachedResponse;
    }

    try {
      // Build and optimize context
      const rawContext = await MemoryContextBuilder.buildContext(userId, message, sessionId);
      const { optimizedContext, estimatedTokens } = ContextOptimizer.optimize(rawContext);
      console.log(`[FynnOrchestrator Stream] Prompt size estimate: ~${estimatedTokens} tokens`);

      let ttftMs = 0;
      let firstTokenTime = null;
      const extractor = new StreamingReplyExtractor((cleanChunk) => {
        if (!firstTokenTime) {
          firstTokenTime = Date.now();
          ttftMs = firstTokenTime - startTime;
          console.log(`[FynnOrchestrator Stream] TTFT: ${ttftMs}ms`);
        }
        if (onReplyChunk) onReplyChunk(cleanChunk);
      });

      let managerResult;
      try {
        managerResult = await GeminiStructuredProvider.generateStreamingResponse(
          message, optimizedContext, (chunk) => extractor.push(chunk)
        );
        extractor.flush();
      } catch (err) {
        console.warn('[FynnOrchestrator Stream] Streaming failed, delegating to non-streaming processMessage:', err.message);
        const result = await this.processMessage(userId, message, requestId, sessionId);
        if (onReplyChunk && result.response) onReplyChunk(result.response);
        return result;
      }

      const { providerUsed, modelUsed, fallbackTriggered, response: parsedResult } = managerResult;
      console.log(`[FynnOrchestrator Stream] Provider: ${providerUsed} (${modelUsed}) | Fallback: ${fallbackTriggered}`);

      // Validate
      const validation = validateGeminiResponse(parsedResult);
      if (!validation.isValid) {
        const reply = parsedResult?.reply || FALLBACK_RESPONSE;
        await this._saveConversation(userId, message, 'conversation', reply, sessionId);
        return { success: true, response: reply, intent: 'conversation' };
      }

      const validated = validation.data;

      // Cache finance queries
      if (validated.intent === 'finance_query') {
        AIResponseCache.set(userId, message, {
          success: true,
          response: validated.reply,
          intent: validated.intent
        });
      }

      // Execute add operations
      let executionResult = null;
      const isAddOnly = validated.operations?.length > 0 && validated.operations.every(op => op.type === 'add');

      if (isAddOnly) {
        executionResult = await TransactionExecutor.execute(
          userId, validated.operations, rawContext.recentTransactions
        );
        if (executionResult.succeeded.length > 0) {
          AIResponseCache.invalidate(userId);
          const lastOp = executionResult.succeeded[executionResult.succeeded.length - 1];
          await this._updateLastTransactionState(userId, lastOp);
        }
      }

      // Compose final reply
      const finalReply = ResponseComposer.compose(validated, executionResult, rawContext.currencySymbol);

      if (validated.memoryUpdates?.length > 0) {
        this._processMemoryUpdates(userId, validated.memoryUpdates).catch(() => {});
      }

      await this._saveConversation(userId, message, validated.intent, finalReply, sessionId);
      this._triggerBackgroundProcessing(userId, message);

      return {
        success: true,
        response: finalReply,
        intent: validated.intent,
        providerUsed,
        modelUsed,
        fallbackTriggered,
        metrics: {
          ttftMs: ttftMs || 0,
          totalMs: Date.now() - startTime
        }
      };
    } catch (err) {
      console.error('[FynnOrchestrator Stream] Error:', err.message);
      const fallback = FALLBACK_RESPONSE;
      if (onReplyChunk) onReplyChunk(fallback);
      return { response: fallback, intent: 'error' };
    }
  }

  // ─────────────── IDEMPOTENCY ───────────────

  async _checkIdempotency(userId, requestId, message) {
    if (!requestId) return null;

    try {
      let cached = await FynnIdempotency.findOne({ userId, requestId });
      if (cached) {
        if (cached.status === 'completed') {
          const elapsedMs = Date.now() - new Date(cached.createdAt).getTime();
          if (elapsedMs <= 120000) {
            console.log(`[FynnOrchestrator] Idempotency cache hit: ${requestId}`);
            return {
              response: "This request has already been completed.",
              intent: cached.response?.intent || 'transaction_added',
              transactionIds: cached.transactionIds || [],
              alreadyCompleted: true
            };
          }
          return cached.response;
        }
        if (cached.status === 'processing') {
          let pollCount = 0;
          while (pollCount < 20) {
            await new Promise(resolve => setTimeout(resolve, 250));
            cached = await FynnIdempotency.findOne({ userId, requestId });
            if (cached?.status === 'completed') return cached.response;
            pollCount++;
          }
          return { response: "This request is already being processed.", intent: 'error' };
        }
      } else {
        try {
          await FynnIdempotency.create({
            userId, requestId,
            status: 'processing',
            response: { response: 'Processing...', intent: 'processing' }
          });
          console.log(`[FynnOrchestrator] Idempotency lock acquired: ${requestId}`);
        } catch (err) {
          if (err.code === 11000) {
            let pollCount = 0;
            while (pollCount < 20) {
              await new Promise(resolve => setTimeout(resolve, 250));
              const c = await FynnIdempotency.findOne({ userId, requestId });
              if (c?.status === 'completed') return c.response;
              pollCount++;
            }
            return { response: "This request is already being processed.", intent: 'error' };
          }
          throw err;
        }
      }
    } catch (err) {
      console.error('[FynnOrchestrator] Idempotency error:', err.message);
    }

    return null;
  }

  // ─────────────── PENDING STATE ───────────────

  async _resolvePendingState(userId, message, pendingState, sessionId) {
    const resolved = await ConversationStateManager.resolveInput(message, pendingState);

    if (!resolved.resolved) {
      if (resolved.intent !== 'conversation') {
        await ConversationStateManager.clearState(userId);
      }
      return null;
    }

    if (resolved.cancelled) {
      await ConversationStateManager.clearState(userId);
      return { response: "Operation cancelled. ❌", intent: 'transaction_cancelled' };
    }

    if (resolved.confirmed) {
      await ConversationStateManager.clearState(userId);

      const { operations, recentTransactions } = pendingState.data;
      if (!operations || operations.length === 0) {
        return { response: "No operations to execute.", intent: 'error' };
      }

      const executionResult = await TransactionExecutor.execute(userId, operations, recentTransactions || []);

      if (executionResult.succeeded.length > 0) {
        const lastOp = executionResult.succeeded[executionResult.succeeded.length - 1];
        await this._updateLastTransactionState(userId, lastOp);
      }

      const currencySymbol = pendingState.data.currencySymbol || '₹';
      const finalReply = ResponseComposer.compose(
        { intent: operations[0]?.type === 'delete' ? 'transaction_delete' : 'transaction_update', reply: '', operations, needsClarification: false, clarificationQuestion: null, memoryUpdates: [] },
        executionResult,
        currencySymbol
      );

      const updatedContext = await FinancialContextBuilder.buildContext(userId);
      return {
        success: true,
        response: finalReply,
        intent: operations[0]?.type === 'delete' ? 'transaction_deleted' : 'transaction_updated',
        summary: {
          monthlyIncome: updatedContext.monthlyIncome || 0,
          monthlyExpense: updatedContext.monthlyExpense || 0,
          savings: updatedContext.savings || 0,
          streak: updatedContext.streak || 0
        }
      };
    }

    return null;
  }

  async _requestConfirmation(userId, validated, currencySymbol, recentTransactions) {
    const ops = validated.operations;
    const deleteOps = ops.filter(op => op.type === 'delete');
    const updateOps = ops.filter(op => op.type === 'update');
    const addOps = ops.filter(op => op.type === 'add');

    let confirmMsg = '⚠️ ';
    const descriptions = [];

    for (const op of deleteOps) {
      descriptions.push(`delete "${op.title}" (${currencySymbol}${op.amount || '?'})`);
    }
    for (const op of updateOps) {
      const changes = [];
      if (op.amount) changes.push(`amount to ${currencySymbol}${op.amount}`);
      if (op.title) changes.push(`"${op.title}"`);
      descriptions.push(`update ${op.title || 'transaction'}: ${changes.join(', ')}`);
    }

    if (descriptions.length === 1) {
      confirmMsg += `Are you sure you want to ${descriptions[0]}?`;
    } else {
      confirmMsg += `Are you sure you want to:\n${descriptions.map((d, i) => `${i + 1}. ${d}`).join('\n')}\n\nThis action cannot be undone.`;
    }

    if (addOps.length > 0) {
      const addDescs = addOps.map(op => `"${op.title}" ${currencySymbol}${op.amount}`).join(', ');
      confirmMsg += `\n\n(I'll also add: ${addDescs} after confirmation.)`;
    }

    await ConversationStateManager.setState(userId, 'awaiting_delete_confirmation', {
      operations: ops,
      currencySymbol,
      recentTransactions,
      response: confirmMsg
    });

    return confirmMsg;
  }

  // ─────────────── HELPERS ───────────────

  async _updateLastTransactionState(userId, lastOp) {
    try {
      await FynnState.findOneAndUpdate(
        { userId },
        {
          lastTransactionId: lastOp.result?.id,
          lastTransactionType: lastOp.transactionType,
          lastAmount: lastOp.amount,
          lastCategory: lastOp.category,
          lastDescription: lastOp.title
        },
        { upsert: true }
      );
    } catch (err) {
      console.error('[FynnOrchestrator] Failed to update last transaction state:', err.message);
    }
  }

  async _processMemoryUpdates(userId, memoryUpdates) {
    const FynnMemory = require('../../models/FynnMemory');
    for (const mu of memoryUpdates) {
      try {
        const categoryMap = { habit: 'fact', preference: 'preferences', profile: 'profile' };
        const category = categoryMap[mu.type] || 'fact';

        await FynnMemory.findOneAndUpdate(
          { userId, category, key: mu.key },
          {
            value: typeof mu.value === 'string' ? mu.value : JSON.stringify(mu.value),
            confidence: 0.9,
            importance: 2,
            lastUsedAt: new Date()
          },
          { upsert: true, new: true }
        );
      } catch (err) {
        console.error('[FynnOrchestrator] Memory update failed for key:', mu.key, err.message);
      }
    }
  }

  async _finalizeResponse(userId, message, sessionId, requestId, resBody, transactionIds = []) {
    if (resBody?.response && resBody.intent !== 'fallback' && resBody.intent !== 'error') {
      await this._saveConversation(userId, message, resBody.intent, resBody.response, sessionId);
    }

    if (requestId) {
      try {
        await FynnIdempotency.findOneAndUpdate(
          { userId, requestId },
          {
            response: resBody,
            message,
            status: 'completed',
            transactionIds
          },
          { upsert: true, new: true }
        );
      } catch (err) {
        console.error('[FynnOrchestrator] Idempotency save error:', err.message);
      }
    }

    this._triggerBackgroundProcessing(userId, message);

    console.log(`[FynnOrchestrator] Final Response: intent="${resBody.intent}"`);
    return resBody;
  }

  async _saveConversation(userId, message, intent, response, sessionId) {
    try {
      await FynnConversation.create({
        userId,
        message,
        intent: intent || 'conversation',
        response,
        sessionId
      });

      if (sessionId) {
        const sessionDoc = await FynnSession.findById(sessionId);
        if (sessionDoc && sessionDoc.title === 'New Conversation') {
          sessionDoc.title = generateSessionTitle(message);
          await sessionDoc.save();
        }
      }
    } catch (err) {
      console.error('[FynnOrchestrator] Failed to save conversation:', err.message);
    }
  }

  _triggerBackgroundProcessing(userId, message) {
    try {
      const MemoryDetectionService = require('./MemoryDetectionService');
      MemoryDetectionService.detectAndSave(userId, message).catch(err => {
        console.error('[FynnOrchestrator] Background memory detection error:', err.message);
      });
    } catch (_) {}

    this._triggerHabitAnalysis(userId).catch(() => {});
  }

  async _triggerHabitAnalysis(userId) {
    try {
      let state = await FynnState.findOne({ userId });
      if (!state) return;

      const now = Date.now();
      const twentyFourHours = 24 * 60 * 60 * 1000;
      if (!state.lastHabitAnalysisAt || (now - new Date(state.lastHabitAnalysisAt).getTime() > twentyFourHours)) {
        state.lastHabitAnalysisAt = new Date();
        await state.save();

        const HabitAnalyzerService = require('./HabitAnalyzerService');
        HabitAnalyzerService.analyze(userId).catch(() => {});
      }
    } catch (_) {}
  }

  // ─────────────── REVIEW METHODS (preserved) ───────────────

  async getWeeklyReview(userId) {
    try {
      const user = await require('../../models/User').findById(userId);
      const currencySymbol = user?.currency === 'USD' ? '$' : '₹';
      const rawContext = await MemoryContextBuilder.buildContext(userId, 'weekly review', null);
      const { optimizedContext } = ContextOptimizer.optimize(rawContext);
      const prompt = PromptBuilder.getWeeklyReviewPrompt(optimizedContext.financialContext, currencySymbol);
      const sysInst = PromptBuilder.getReviewSystemInstruction();

      const managerResult = await ProviderManager.generateStructured(prompt, sysInst);
      return managerResult.response;
    } catch (error) {
      console.error('[FynnOrchestrator] Weekly review error:', error.message);
      return this._getWeeklyReviewFallback();
    }
  }

  async getMonthlyReview(userId) {
    try {
      const user = await require('../../models/User').findById(userId);
      const currencySymbol = user?.currency === 'USD' ? '$' : '₹';
      const rawContext = await MemoryContextBuilder.buildContext(userId, 'monthly review', null);
      const { optimizedContext } = ContextOptimizer.optimize(rawContext);
      const prompt = PromptBuilder.getMonthlyReviewPrompt(optimizedContext.financialContext, currencySymbol);
      const sysInst = PromptBuilder.getReviewSystemInstruction();

      const managerResult = await ProviderManager.generateStructured(prompt, sysInst);
      return managerResult.response;
    } catch (error) {
      console.error('[FynnOrchestrator] Monthly review error:', error.message);
      return this._getMonthlyReviewFallback();
    }
  }

  _getWeeklyReviewFallback() {
    return {
      weeklySummary: "Weekly reviews are temporarily unavailable.",
      spendingChanges: "No weekly spending trends available.",
      savingsChanges: "No weekly savings updates available.",
      goalProgress: "Savings goals tracking is temporarily offline."
    };
  }

  _getMonthlyReviewFallback() {
    return {
      healthScore: null,
      bestHabit: "Monthly reviews are temporarily unavailable.",
      highestExpenseCategory: "Unavailable",
      savingsProgress: "No monthly savings details available.",
      budgetPerformance: "No budget performance details available.",
      improvements: ["Please check back later!"]
    };
  }
}

module.exports = new FynnOrchestrator();
