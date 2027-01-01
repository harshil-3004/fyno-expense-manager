/**
 * Simple in-memory rate limiter middleware.
 * For production, replace with Redis-backed solution (e.g., rate-limiter-flexible).
 *
 * @param {Object} options
 * @param {number} options.windowMs - Time window in milliseconds
 * @param {number} options.maxRequests - Max requests per window per IP
 * @param {string} [options.message] - Error message when limit is exceeded
 */
const rateLimiter = ({ windowMs = 60000, maxRequests = 10, message = 'Too many requests. Please try again later.' } = {}) => {
  const requests = new Map();

  // Periodic cleanup of expired entries
  const cleanupInterval = setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of requests) {
      if (now - entry.startTime > windowMs) {
        requests.delete(key);
      }
    }
  }, windowMs);

  // Prevent the interval from keeping the process alive
  if (cleanupInterval.unref) {
    cleanupInterval.unref();
  }

  return (req, res, next) => {
    const key = req.ip;
    const now = Date.now();
    const entry = requests.get(key);

    if (!entry || now - entry.startTime > windowMs) {
      requests.set(key, { count: 1, startTime: now });
      return next();
    }

    entry.count += 1;

    if (entry.count > maxRequests) {
      return res.status(429).json({ message });
    }

    next();
  };
};

// Pre-configured limiters for OTP endpoints
const otpRequestLimiter = rateLimiter({
  windowMs: 15 * 60 * 1000, // 15 minutes
  maxRequests: 5,
  message: 'Too many OTP requests. Please try again after 15 minutes.',
});

const otpResendLimiter = rateLimiter({
  windowMs: 5 * 60 * 1000, // 5 minutes
  maxRequests: 3,
  message: 'Too many resend requests. Please try again after 5 minutes.',
});

module.exports = { rateLimiter, otpRequestLimiter, otpResendLimiter };
