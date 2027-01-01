const config = require('../../config');

/**
 * AI Response Cache
 * In-memory TTL cache for finance query responses (60s default).
 * Does NOT cache transaction mutations (add, update, delete).
 * Keys are scoped by userId and normalized query string.
 */
class AIResponseCache {
  constructor() {
    this.cache = new Map();
    this.ttlMs = (config.aiCacheTtlSeconds || 60) * 1000;
  }

  /**
   * Normalize user query into a clean cache key part.
   * @param {string} query 
   * @returns {string}
   */
  _normalizeKey(userId, query) {
    if (!query) return `${userId}:empty`;
    const clean = query.toLowerCase().trim().replace(/[^\w]/g, '');
    return `${userId}:${clean}`;
  }

  /**
   * Retrieve cached response if valid and not expired.
   * @param {string} userId 
   * @param {string} query 
   * @returns {object|null}
   */
  get(userId, query) {
    const key = this._normalizeKey(userId, query);
    const entry = this.cache.get(key);

    if (!entry) {
      return null;
    }

    if (Date.now() - entry.timestamp > this.ttlMs) {
      this.cache.delete(key);
      return null;
    }

    console.log(`[AICache] HIT for key "${key}"`);
    return entry.response;
  }

  /**
   * Cache a response if it is a finance query.
   * @param {string} userId 
   * @param {string} query 
   * @param {object} response 
   */
  set(userId, query, response) {
    if (!response || response.intent !== 'finance_query') {
      return; // Do NOT cache non-finance queries or transaction operations!
    }

    const key = this._normalizeKey(userId, query);
    this.cache.set(key, {
      response,
      timestamp: Date.now()
    });

    console.log(`[AICache] SET for key "${key}" (TTL: ${this.ttlMs / 1000}s)`);
  }

  /**
   * Invalidate all cached finance queries for a user (e.g. after adding/editing/deleting transactions).
   * @param {string} userId 
   */
  invalidate(userId) {
    const prefix = `${userId}:`;
    for (const key of this.cache.keys()) {
      if (key.startsWith(prefix)) {
        this.cache.delete(key);
      }
    }
    console.log(`[AICache] INVALIDATED for userId ${userId}`);
  }
}

module.exports = new AIResponseCache();
