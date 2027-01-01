const config = require('../../config');

/**
 * Circuit Breaker Protection for AI Providers
 * Tracks error frequency for Gemini provider.
 * If 5 rate-limit/quota errors occur within 2 minutes:
 * - Mark Gemini as cooling down for GEMINI_COOLDOWN_MINUTES (default 5 mins)
 * - Automatically restore Gemini when cooldown expires.
 */
class CircuitBreaker {
  constructor() {
    this.maxFailures = 2;
    this.failureWindowMs = 2 * 60 * 1000; // 2 minutes window
    this.cooldownDurationMs = (config.geminiCooldownMinutes || 5) * 60 * 1000; // default 5 minutes
    
    this.failures = []; // Array of timestamps
    this.coolingDown = false;
    this.cooldownEndsAt = null;
  }

  /**
   * Check if Gemini is available to be called.
   * @returns {boolean}
   */
  canUseGemini() {
    if (this.coolingDown) {
      if (Date.now() >= this.cooldownEndsAt) {
        // Cooldown period expired — restore Gemini
        this.coolingDown = false;
        this.cooldownEndsAt = null;
        this.failures = [];
        console.log(`[CircuitBreaker] Gemini cooldown expired. Restoring Gemini provider as available.`);
        return true;
      }
      return false;
    }
    return true;
  }

  /**
   * Check if an error is a rate limit or quota exceeded error.
   * @param {Error} err 
   * @returns {boolean}
   */
  isRateLimitError(err) {
    if (!err) return false;
    const msg = String(err.message || err).toLowerCase();
    const status = err.statusCode || err.status || '';

    return (
      status === 429 ||
      msg.includes('429') ||
      msg.includes('resource_exhausted') ||
      msg.includes('quota exceeded') ||
      msg.includes('rate limit') ||
      msg.includes('requests per minute') ||
      msg.includes('daily limit') ||
      msg.includes('too_many_requests') ||
      msg.includes('over capacity')
    );
  }

  /**
   * Record an error from Gemini. If rate-limit error, add to window.
   * @param {Error} err 
   */
  recordError(err) {
    if (!this.isRateLimitError(err)) {
      return;
    }

    const now = Date.now();
    const msg = String(err?.message || '').toLowerCase();

    // Prune failures older than window
    this.failures = this.failures.filter(t => now - t <= this.failureWindowMs);
    this.failures.push(now);

    console.warn(`[CircuitBreaker] Gemini rate limit/quota error detected (${this.failures.length}/${this.maxFailures} in 2m window).`);

    const isQuotaExceeded = msg.includes('quota') || msg.includes('daily limit');

    if (this.failures.length >= this.maxFailures || isQuotaExceeded) {
      this.coolingDown = true;
      this.cooldownEndsAt = now + this.cooldownDurationMs;
      const cooldownSecs = Math.round(this.cooldownDurationMs / 1000);
      console.error(`[CircuitBreaker] TRIP TRIGGERED: Gemini rate/quota limit reached. Cooldown active for ${cooldownSecs}s.`);
    }
  }

  /**
   * Record successful call to Gemini.
   */
  recordSuccess() {
    // Optionally clear failures on success to avoid false trips
    if (this.failures.length > 0 && !this.coolingDown) {
      this.failures = [];
    }
  }

  /**
   * Get human-readable status for logging.
   * @returns {string}
   */
  getStatus() {
    if (this.coolingDown) {
      const remainingSecs = Math.max(0, Math.round((this.cooldownEndsAt - Date.now()) / 1000));
      return `COOLDOWN (remaining ${remainingSecs}s)`;
    }
    return 'AVAILABLE';
  }
}

module.exports = new CircuitBreaker();
