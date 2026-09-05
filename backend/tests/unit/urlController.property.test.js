'use strict';

/**
 * Property-based tests for the URL Controller.
 *
 * Feature: backend-api, Property 5: Valid URL input always produces an Analysis_Result
 * Feature: backend-api, Property 6: Malformed URL input is always rejected
 *
 * Validates: Requirements 4.1, 4.2
 */

const fc = require('fast-check');
const express = require('express');
const request = require('supertest');

// ---------------------------------------------------------------------------
// Mock urlInspector BEFORE requiring the controller so the module-under-test
// picks up the mock.  Each test configures the mock's return value explicitly.
// ---------------------------------------------------------------------------
jest.mock('../../src/services/urlInspector');
const { inspect } = require('../../src/services/urlInspector');

const { analyzeUrl } = require('../../src/controllers/urlController');
const errorHandler = require('../../src/middleware/errorHandler');

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * Returns true when `s` is a well-formed HTTP or HTTPS URL.
 * Mirrors the logic inside validators.validateUrl() so the filter
 * for Property 6 is exactly complementary to the validator.
 *
 * @param {string} s
 * @returns {boolean}
 */
function isValidUrl(s) {
  if (typeof s !== 'string') return false;
  try {
    const parsed = new URL(s);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

/**
 * Build a valid URLContext object for a given URL.
 * Represents a successful page fetch with no redirect.
 *
 * @param {string} url
 * @returns {object} URLContext
 */
function buildValidUrlContext(url) {
  let domain = '';
  try {
    domain = new URL(url).hostname;
  } catch {
    domain = 'example.com';
  }
  return {
    originalUrl: url,
    finalUrl: url,
    domain,
    pageTitle: 'Test Page',
    bodyText: 'Some visible page text for analysis.',
    fetchFailed: false,
  };
}

/**
 * Build a minimal Express app that wires the URL controller and the global
 * error handler.  Re-created per test suite (not per property run) since the
 * mock is reset at the suite level.
 *
 * @returns {import('express').Express}
 */
function buildApp() {
  const app = express();
  app.use(express.json());
  app.post('/analyze/url', analyzeUrl);
  app.use(errorHandler);
  return app;
}

/**
 * Validate that a response body conforms to the AnalysisResult schema.
 *
 * @param {object} body
 */
function assertAnalysisResultSchema(body) {
  expect(typeof body.id).toBe('string');
  expect(body.id.length).toBeGreaterThan(0);

  expect(['high', 'medium', 'low']).toContain(body.threatLevel);

  expect(typeof body.confidenceScore).toBe('number');
  expect(body.confidenceScore).toBeGreaterThanOrEqual(0);
  expect(body.confidenceScore).toBeLessThanOrEqual(100);

  expect(typeof body.attackType).toBe('string');
  expect(body.attackType.length).toBeGreaterThan(0);

  expect(Array.isArray(body.techniques)).toBe(true);
  expect(body.techniques.length).toBeGreaterThan(0);

  expect(typeof body.explanation).toBe('string');
  expect(body.explanation.length).toBeGreaterThan(0);

  expect(Array.isArray(body.recommendations)).toBe(true);
  expect(body.recommendations.length).toBeGreaterThan(0);

  expect(typeof body.summary).toBe('string');
  expect(body.summary.length).toBeGreaterThan(0);

  expect(body.inputType).toBe('url');

  expect(typeof body.timestamp).toBe('string');
  expect(body.timestamp.length).toBeGreaterThan(0);
}

// ---------------------------------------------------------------------------
// Environment setup: BEDROCK_MOCK=true for all tests in this file
// ---------------------------------------------------------------------------
beforeAll(() => {
  process.env.BEDROCK_MOCK = 'true';
});

afterEach(() => {
  jest.clearAllMocks();
});

// ---------------------------------------------------------------------------
// Property 5: Valid URL input always produces an Analysis_Result (HTTP 200)
// ---------------------------------------------------------------------------
// Feature: backend-api, Property 5: Valid URL input always produces an Analysis_Result
describe('Property 5 — Valid URL input always produces an Analysis_Result', () => {
  test(
    'POST /analyze/url with a well-formed HTTP/HTTPS URL returns HTTP 200 and a valid AnalysisResult',
    async () => {
      const app = buildApp();

      await fc.assert(
        fc.asyncProperty(
          fc.webUrl(),
          async (url) => {
            // Configure inspect() to return a plausible URLContext for this URL.
            inspect.mockResolvedValueOnce(buildValidUrlContext(url));

            const res = await request(app)
              .post('/analyze/url')
              .set('Content-Type', 'application/json')
              .send({ url });

            expect(res.status).toBe(200);
            assertAnalysisResultSchema(res.body);
          },
        ),
        { numRuns: 100 },
      );
    },
  );

  test(
    'POST /analyze/url with a URL whose fetch fails (fetchFailed: true) still returns HTTP 200',
    async () => {
      const app = buildApp();

      await fc.assert(
        fc.asyncProperty(
          fc.webUrl(),
          async (url) => {
            // Simulate a network error — fetchFailed: true, empty text fields
            inspect.mockResolvedValueOnce({
              originalUrl: url,
              finalUrl: '',
              domain: '',
              pageTitle: '',
              bodyText: '',
              fetchFailed: true,
            });

            const res = await request(app)
              .post('/analyze/url')
              .set('Content-Type', 'application/json')
              .send({ url });

            expect(res.status).toBe(200);
            assertAnalysisResultSchema(res.body);
          },
        ),
        { numRuns: 50 },
      );
    },
  );
});

// ---------------------------------------------------------------------------
// Property 6: Malformed URL input is always rejected (HTTP 400)
// ---------------------------------------------------------------------------
// Feature: backend-api, Property 6: Malformed URL input is always rejected
describe('Property 6 — Malformed URL input is always rejected with HTTP 400', () => {
  test(
    'POST /analyze/url with a string that is not a valid HTTP/HTTPS URL returns HTTP 400',
    async () => {
      const app = buildApp();

      await fc.assert(
        fc.asyncProperty(
          fc.string().filter((s) => !isValidUrl(s)),
          async (malformedUrl) => {
            const res = await request(app)
              .post('/analyze/url')
              .set('Content-Type', 'application/json')
              .send({ url: malformedUrl });

            expect(res.status).toBe(400);
            expect(res.body).toHaveProperty('message');
            expect(res.body).toHaveProperty('error');
            expect(typeof res.body.message).toBe('string');
            expect(typeof res.body.error).toBe('string');
          },
        ),
        { numRuns: 100 },
      );
    },
  );

  test(
    'POST /analyze/url with a missing url field returns HTTP 400',
    async () => {
      const app = buildApp();

      const res = await request(app)
        .post('/analyze/url')
        .set('Content-Type', 'application/json')
        .send({});

      expect(res.status).toBe(400);
      expect(res.body).toHaveProperty('message');
      expect(res.body).toHaveProperty('error');
    },
  );

  test(
    'POST /analyze/url with a non-HTTP/HTTPS scheme is rejected with HTTP 400',
    async () => {
      const app = buildApp();

      const nonHttpSchemes = [
        'ftp://example.com/path',
        'file:///etc/passwd',
        'mailto:user@example.com',
        'javascript:alert(1)',
        'data:text/html,<h1>hello</h1>',
      ];

      for (const url of nonHttpSchemes) {
        const res = await request(app)
          .post('/analyze/url')
          .set('Content-Type', 'application/json')
          .send({ url });

        expect(res.status).toBe(400);
        expect(res.body).toHaveProperty('message');
        expect(res.body).toHaveProperty('error');
      }
    },
  );

  test(
    'POST /analyze/url with a non-string url value returns HTTP 400',
    async () => {
      const app = buildApp();

      const nonStringValues = [null, 123, true, [], {}];

      for (const url of nonStringValues) {
        const res = await request(app)
          .post('/analyze/url')
          .set('Content-Type', 'application/json')
          .send({ url });

        expect(res.status).toBe(400);
        expect(res.body).toHaveProperty('message');
        expect(res.body).toHaveProperty('error');
      }
    },
  );
});
