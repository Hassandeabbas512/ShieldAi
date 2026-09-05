'use strict';

/**
 * Security middleware module.
 *
 * Provides two Express middleware functions:
 *   - corsMiddleware: enforces the CORS allowlist from CORS_ORIGINS
 *   - securityHeaders: sets X-Content-Type-Options and X-Frame-Options on every response
 *
 * Requirements: 10.1, 10.2
 */

const cors = require('cors');

/**
 * Parse the CORS_ORIGINS environment variable into a cors options object.
 *
 * - If CORS_ORIGINS is '*' (or not set), all origins are permitted.
 * - Otherwise, the value is treated as a comma-separated list of allowed origins.
 *   Requests whose Origin header is not in the list receive no CORS headers
 *   (the browser will block the request).
 *
 * @returns {import('cors').CorsOptions}
 */
function buildCorsOptions() {
  const raw = process.env.CORS_ORIGINS || '*';

  if (raw.trim() === '*') {
    return { origin: '*' };
  }

  const allowlist = raw
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);

  return {
    origin(requestOrigin, callback) {
      // Allow server-to-server requests (no Origin header) and listed origins.
      if (!requestOrigin || allowlist.includes(requestOrigin)) {
        callback(null, true);
      } else {
        // Returning false omits CORS headers; the browser enforces the block.
        callback(null, false);
      }
    },
  };
}

/**
 * CORS middleware configured from the CORS_ORIGINS environment variable.
 * Applied once in app.js so that the allowlist is evaluated at startup.
 *
 * Requirement 10.1
 */
const corsMiddleware = cors(buildCorsOptions());

/**
 * Middleware that attaches the two mandatory security headers to every response.
 *
 *   X-Content-Type-Options: nosniff
 *     Prevents MIME-type sniffing by the browser.
 *
 *   X-Frame-Options: DENY
 *     Blocks the API responses from being embedded in <iframe> elements.
 *
 * Requirement 10.2
 *
 * @param {import('express').Request}  _req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 */
function securityHeaders(_req, res, next) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  next();
}

module.exports = { corsMiddleware, securityHeaders };
