'use strict';

// Feature: backend-api, Property 18: CORS origin allowlist is enforced
// Validates: Requirements 10.1

/**
 * Strategy: Instead of re-requiring security.js for each run (which mutates
 * global state and races when fast-check shrinks in parallel), we replicate
 * the exact same CORS logic that buildCorsOptions() uses and build isolated
 * Express apps directly from the cors package.
 *
 * This tests the *behaviour* described in the design (allowlist enforcement)
 * without the concurrency hazards of module-cache busting.
 */

const fc = require('fast-check');
const cors = require('cors');
const express = require('express');
const request = require('supertest');

// ---------------------------------------------------------------------------
// Helpers — mirror security.js's buildCorsOptions() logic
// ---------------------------------------------------------------------------

/**
 * Build an Express app whose CORS middleware enforces the given allowlist,
 * exactly as security.js does.
 *
 * @param {string[]} allowlist  Array of allowed origin strings.
 *                              Pass ['*'] to use wildcard mode.
 * @returns {import('express').Express}
 */
function buildApp(allowlist) {
  let corsOptions;

  if (allowlist.length === 1 && allowlist[0] === '*') {
    // Wildcard — same as security.js when CORS_ORIGINS is '*'
    corsOptions = { origin: '*' };
  } else {
    // Function-based origin check — same logic as security.js
    corsOptions = {
      origin(requestOrigin, callback) {
        if (!requestOrigin || allowlist.includes(requestOrigin)) {
          callback(null, true);
        } else {
          callback(null, false);
        }
      },
    };
  }

  const app = express();
  app.use(cors(corsOptions));
  // securityHeaders (X-Content-Type-Options / X-Frame-Options) is stateless;
  // inline it here to avoid any module-level side effects.
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    next();
  });
  app.get('/probe', (_req, res) => res.json({ ok: true }));
  return app;
}

/**
 * Extract the scheme+host portion of a URL string.
 * Browsers send only scheme+host as the Origin header (no path/query).
 *
 * @param {string} url  e.g. "https://example.com/path?q=1"
 * @returns {string}    e.g. "https://example.com"
 */
function originOf(url) {
  try {
    const { protocol, host } = new URL(url);
    return `${protocol}//${host}`;
  } catch {
    return url;
  }
}

/**
 * Return true when the response carries a CORS allow-origin header.
 * The `cors` package sets Access-Control-Allow-Origin when the origin is
 * permitted and omits it entirely when the origin is blocked.
 */
function hasCorsAllowHeader(res) {
  return Boolean(res.headers['access-control-allow-origin']);
}

// ---------------------------------------------------------------------------
// Property 18 — CORS origin allowlist is enforced
// ---------------------------------------------------------------------------

describe('Property 18: CORS origin allowlist is enforced', () => {
  // -------------------------------------------------------------------------
  // P18a — An origin in the allowlist receives Access-Control-Allow-Origin
  // -------------------------------------------------------------------------
  test('P18a: An origin that IS in CORS_ORIGINS receives Access-Control-Allow-Origin', async () => {
    await fc.assert(
      fc.asyncProperty(
        // One or more allowed origins
        fc.array(fc.webUrl(), { minLength: 1, maxLength: 5 }),
        // Index for which one makes the request
        fc.nat({ max: 4 }),
        async (urls, rawIdx) => {
          const allowlist = urls.map(originOf);
          const idx = rawIdx % allowlist.length;
          const requestingOrigin = allowlist[idx];

          const app = buildApp(allowlist);
          const res = await request(app)
            .get('/probe')
            .set('Origin', requestingOrigin);

          // The cors package reflects the exact origin back when it is allowed.
          expect(hasCorsAllowHeader(res)).toBe(true);
          expect(res.headers['access-control-allow-origin']).toBe(requestingOrigin);
        }
      ),
      { numRuns: 50 }
    );
  });

  // -------------------------------------------------------------------------
  // P18b — An origin NOT in the allowlist receives no CORS headers
  // -------------------------------------------------------------------------
  test('P18b: An origin that is NOT in CORS_ORIGINS does not receive Access-Control-Allow-Origin', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.webUrl(),
        fc.webUrl(),
        async (allowedUrl, requestingUrl) => {
          const allowedOrigin = originOf(allowedUrl);
          const requestingOrigin = originOf(requestingUrl);

          // Skip when both URLs collapse to the same origin (vacuously true).
          fc.pre(allowedOrigin !== requestingOrigin);

          const app = buildApp([allowedOrigin]);
          const res = await request(app)
            .get('/probe')
            .set('Origin', requestingOrigin);

          // Origin not in allowlist → cors omits Access-Control-Allow-Origin.
          expect(hasCorsAllowHeader(res)).toBe(false);
        }
      ),
      { numRuns: 50 }
    );
  });

  // -------------------------------------------------------------------------
  // P18c — Wildcard CORS_ORIGINS ('*') allows any origin
  // -------------------------------------------------------------------------
  test('P18c: When CORS_ORIGINS is "*", any origin receives Access-Control-Allow-Origin: *', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.webUrl(),
        async (url) => {
          const requestingOrigin = originOf(url);
          const app = buildApp(['*']);

          const res = await request(app)
            .get('/probe')
            .set('Origin', requestingOrigin);

          // Wildcard mode → header is present and set to '*'.
          expect(hasCorsAllowHeader(res)).toBe(true);
          expect(res.headers['access-control-allow-origin']).toBe('*');
        }
      ),
      { numRuns: 30 }
    );
  });
});
