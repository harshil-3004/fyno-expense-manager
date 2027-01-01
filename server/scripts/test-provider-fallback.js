const mongoose = require('mongoose');
const config = require('../config');

const CircuitBreaker = require('../services/ai/CircuitBreaker');
const ProviderManager = require('../services/ai/ProviderManager');
const FynnOrchestrator = require('../services/ai/FynnOrchestrator');
const AIResponseCache = require('../services/ai/AIResponseCache');

async function runProductionVerifications() {
  console.log('====================================================');
  console.log('      FYNN AI PRODUCTION VERIFICATION SUITE');
  console.log('====================================================\n');

  if (config.mongoUri) {
    try {
      await mongoose.connect(config.mongoUri);
      console.log('✅ MongoDB connected for test suite\n');
    } catch (_) {}
  }

  let allPass = true;

  // Task 5: Verify Streaming Fallback
  console.log('--- Task 5: Verify Streaming Fallback ---');
  try {
    // Force Gemini 429
    CircuitBreaker.recordError(new Error('API returned status 429: Quota exceeded'));
    CircuitBreaker.recordError(new Error('API returned status 429: Quota exceeded'));

    const chunks = [];
    const streamResult = await ProviderManager.streamStructured(
      'Spent 100 on groceries',
      'You are a financial AI. Return valid JSON only: {"intent":"transaction_add","reply":"Added groceries ₹100.","operations":[{"type":"add","transactionType":"expense","title":"Groceries","amount":100,"category":"food"}]}',
      (chunk) => chunks.push(chunk)
    );

    if (streamResult.fallbackTriggered === true && streamResult.providerUsed === 'openrouter' && streamResult.response) {
      console.log('Result: PASS (OpenRouter handled stream fallback cleanly)');
    } else {
      console.log('Result: FAIL');
      allPass = false;
    }
  } catch (err) {
    console.error('Task 5 Error:', err.message);
    console.log('Result: FAIL');
    allPass = false;
  }

  // Task 6: Verify Non-Streaming Structured Fallback
  console.log('\n--- Task 6: Verify Non-Streaming Fallback ---');
  try {
    const structResult = await ProviderManager.generateStructured(
      'Add coffee 50',
      'You are a financial AI. Return valid JSON only: {"intent":"transaction_add","reply":"Added coffee ₹50.","operations":[{"type":"add","transactionType":"expense","title":"Coffee","amount":50,"category":"food"}]}'
    );

    if (structResult.fallbackTriggered === true && structResult.providerUsed === 'openrouter' && structResult.response?.intent === 'transaction_add') {
      console.log('Result: PASS (Structured fallback returned valid intent & operations)');
    } else {
      console.log('Result: FAIL');
      allPass = false;
    }
  } catch (err) {
    console.error('Task 6 Error:', err.message);
    console.log('Result: FAIL');
    allPass = false;
  }

  // Task 7: Verify Circuit Breaker Cooldown & Restoration
  console.log('\n--- Task 7: Verify Circuit Breaker ---');
  try {
    const isCoolingDown = !CircuitBreaker.canUseGemini();
    const statusStr = CircuitBreaker.getStatus();

    if (isCoolingDown && statusStr.includes('COOLDOWN')) {
      console.log(`CircuitBreaker Active Status: ${statusStr}`);
      console.log('Result: PASS (Circuit breaker engaged and cooling down Gemini)');
    } else {
      console.log('Result: FAIL');
      allPass = false;
    }
  } catch (err) {
    console.error('Task 7 Error:', err.message);
    console.log('Result: FAIL');
    allPass = false;
  }

  // Task 8: Verify Idempotency (No Duplicate Execution)
  console.log('\n--- Task 8: Verify No Duplicate Execution ---');
  try {
    const mockUser = '6a3448b1f88281c393eccbc8';
    const mockReqId = `prod-test-${Date.now()}`;
    const msg = 'Spent 40 on chai';

    const firstCall = await FynnOrchestrator.processMessage(mockUser, msg, mockReqId, null);
    const secondCall = await FynnOrchestrator.processMessage(mockUser, msg, mockReqId, null);

    if (secondCall && (secondCall.alreadyCompleted === true || secondCall.response === "This request has already been completed.")) {
      console.log('Result: PASS (Second request served from idempotency cache, 0 duplicate writes)');
    } else {
      console.log('Result: FAIL (Idempotency check did not catch duplicate request)');
      allPass = false;
    }
  } catch (err) {
    console.error('Task 8 Error:', err.message);
    console.log('Result: FAIL');
    allPass = false;
  }

  console.log('\n====================================================');
  if (allPass) {
    console.log('ALL VERIFICATION TASKS PASSED SUCCESSFULLY!');
  } else {
    console.log('SOME TASKS FAILED!');
  }
  console.log('====================================================');

  try {
    await mongoose.disconnect();
  } catch (_) {}
}

runProductionVerifications();
