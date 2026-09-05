'use strict';

/**
 * Express app factory.
 *
 * Wires all middleware and routes in the required order and exports the
 * configured app instance. No `listen` call is made here — that lives in
 * server.js so that the app can be imported by tests without starting a
 * real HTTP server.
 *
 * Middleware order (per design document):
 *   1. express.json()        — parse JSON request bodies
 *   2. corsMiddleware        — CORS allowlist enforcement (Requirement 10.1)
 *   3. securityHeaders       — X-Content-Type-Options + X-Frame-Options (Requirement 10.2)
 *   4. rateLimiter           — applied at the /analyze router level (Requirement 8.1)
 *   5. /analyze router       — all four analysis endpoints
 *   6. /health router        — uptime + Bedrock reachability check
 *   7. 404 catch-all         — any unmatched route (Requirement 7.4)
 *   8. errorHandler          — global error middleware (must be last)
 *
 * Requirements: 7.4, 10.1, 10.2
 */

const express = require('express');
const { corsMiddleware, securityHeaders } = require('./middleware/security');
const rateLimiter = require('./middleware/rateLimiter');
const analyzeRouter = require('./routes/analyze');
const healthRouter = require('./routes/health');
const errorHandler = require('./middleware/errorHandler');

const app = express();

// ---------------------------------------------------------------------------
// 0. Trust proxy — required when running behind Render / Cloudflare / any
//    reverse proxy that adds X-Forwarded-For headers.
//    Without this, express-rate-limit throws ERR_ERL_UNEXPECTED_X_FORWARDED_FOR.
// ---------------------------------------------------------------------------
app.set('trust proxy', 1);

// ---------------------------------------------------------------------------
// 1. JSON body parser
// ---------------------------------------------------------------------------
app.use(express.json());

// ---------------------------------------------------------------------------
// 2. CORS — configured from CORS_ORIGINS environment variable
//    Must run before route handlers so pre-flight OPTIONS requests are handled.
// ---------------------------------------------------------------------------
app.use(corsMiddleware);

// ---------------------------------------------------------------------------
// 3. Custom security headers — X-Content-Type-Options + X-Frame-Options
// ---------------------------------------------------------------------------
app.use(securityHeaders);

// ---------------------------------------------------------------------------
// 4 + 5. Rate limiter applied at the /analyze router level.
//         Mounting rateLimiter before analyzeRouter means every request
//         to /analyze/* is counted, satisfying Requirement 8.1 without
//         repeating the middleware on each individual route.
// ---------------------------------------------------------------------------
app.use('/analyze', rateLimiter, analyzeRouter);

// ---------------------------------------------------------------------------
// 6. Health check route (not rate-limited per design)
// ---------------------------------------------------------------------------
app.use('/health', healthRouter);

// ---------------------------------------------------------------------------
// 7. 404 catch-all — must come after all defined routes.
//    Returns a JSON body with both `message` and `error` fields so the client
//    can handle it programmatically (Requirement 7.4).
// ---------------------------------------------------------------------------
app.use((_req, res) => {
  res.status(404).json({ message: 'Not found', error: 'NOT_FOUND' });
});

// ---------------------------------------------------------------------------
// 8. Global error handler — must be registered last (4-parameter signature)
// ---------------------------------------------------------------------------
app.use(errorHandler);

module.exports = app;
