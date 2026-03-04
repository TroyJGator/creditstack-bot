/**
 * Token bucket rate limiter for Reddit API compliance
 *
 * Reddit allows 60 requests/minute for OAuth apps.
 * We target 55/min to leave headroom.
 */

const { createLogger } = require('./logger');
const logger = createLogger('rate-limiter');

class RateLimiter {
  constructor(options = {}) {
    this.maxRequests = options.maxRequests || 55;
    this.windowMs = options.windowMs || 60000;
    this.tokens = this.maxRequests;
    this.lastRefill = Date.now();
    this.queue = [];
  }

  refill() {
    const now = Date.now();
    const elapsed = now - this.lastRefill;
    const refillAmount = Math.floor((elapsed / this.windowMs) * this.maxRequests);
    if (refillAmount > 0) {
      this.tokens = Math.min(this.maxRequests, this.tokens + refillAmount);
      this.lastRefill = now;
    }
  }

  async acquire() {
    this.refill();

    if (this.tokens > 0) {
      this.tokens--;
      return;
    }

    // Wait for next token
    const waitMs = Math.ceil(this.windowMs / this.maxRequests);
    logger.debug(`Rate limited — waiting ${waitMs}ms`);
    await new Promise(resolve => setTimeout(resolve, waitMs));
    this.refill();
    this.tokens--;
  }

  getRemaining() {
    this.refill();
    return this.tokens;
  }
}

module.exports = { RateLimiter };
