'use strict';

const rateLimit = require('express-rate-limit');

/**
 * Per-IP rate limiter applied to all /analyze/* endpoints.
 *
 * Window  : 15 minutes
 * Limit   : 30 requests per window
 * Headers : X-RateLimit-Limit, X-RateLimit-Remaining, X-RateLimit-Reset
 *           (RFC draft-7 standard headers — no legacy X-RateLimit-* headers)
 *
 * On limit exceeded the handler returns:
 *   HTTP 429
 *   { message, error: 'RATE_LIMIT_EXCEEDED', retryAfter: <seconds> }
 *
 * Requirements: 8.1, 8.2, 8.3
 */
const rateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes in milliseconds
  limit: 30,                 // max requests per window per IP
  standardHeaders: 'draft-7', // emit X-RateLimit-Limit/Remaining/Reset
  legacyHeaders: false,       // suppress deprecated X-RateLimit-* headers

  /**
   * Custom handler so the response body matches the unified error schema.
   * `req.rateLimit.resetTime` is a Date object set by express-rate-limit;
   * fall back to the full window length when it is unavailable.
   *
   * @param {import('express').Request}  req
   * @param {import('express').Response} res
   */
  handler(req, res) {
    const resetTime = req.rateLimit && req.rateLimit.resetTime instanceof Date
      ? req.rateLimit.resetTime
      : null;

    const retryAfter = resetTime
      ? Math.ceil((resetTime.getTime() - Date.now()) / 1000)
      : Math.ceil((15 * 60 * 1000) / 1000); // fallback: full window in seconds

    res.status(429).json({
      message: 'Too many requests, please try again later.',
      error: 'RATE_LIMIT_EXCEEDED',
      retryAfter,
    });
  },
});

module.exports = rateLimiter;
