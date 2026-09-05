'use strict';

/**
 * Property-based tests for the text analysis controller.
 *
 * Feature: backend-api, Property 1: Valid text input always produces an Analysis_Result
 * Feature: backend-api, Property 2: Invalid text input is always rejected with HTTP 400
 *
 * Validates: Requirements 1.1, 1.2, 1.4, 7.1
 *
 * Strategy:
 *   A minimal Express app is assembled inline — just enough to exercise the
 *   textController through the error handler — so that app.js (task 8.1) is
 *   not a dependency of these tests.
 *
 *   BEDROCK_MOCK=true is set before any module is loaded, so no real AWS
 *   credentials are needed.
 */

// Set mock mode before any module that reads the env is required.
process.env.BEDROCK_MOCK = 'true';

const fc = require('fast-check');
const express = require('express');
const request = require('supertest');

const { analyzeText } = require('../../src/controllers/textController');
const errorHandler = require('../../src/middleware/errorHandler');

// ---------------------------------------------------------------------------
// Minimal app factory
// ---------------------------------------------------------------------------

/**
 * Creates a minimal Express app that wires:
 *   POST /analyze/text  →  textController.analyzeText
 *   global error handler (4-arg signature)
 *
 * This is intentionally thin — no rate limiter, no security middleware,
 * no routes file — because those belong to integration tests and to the
 * full app assembly (task 8.1).
 */
function buildTestApp() {
  const app = express();
  app.use(express.json());
  app.post('/analyze/text', analyzeText);
  app.use(errorHandler);
  return app;
}

// ---------------------------------------------------------------------------
// AnalysisResult schema validator
// ---------------------------------------------------------------------------

/**
 * Asserts that `body` conforms to the AnalysisResult schema.
 *
 * Required fields and expected types (from the design document):
 *   id            — non-empty string (UUID v4)
 *   threatLevel   — 'high' | 'medium' | 'low'
 *   confidenceScore — integer 0–100
 *   attackType    — non-empty string
 *   techniques    — non-empty array of { name, description }
 *   explanation   — non-empty string
 *   recommendations — non-empty array of strings
 *   summary       — non-empty string
 *   inputType     — 'text' | 'image' | 'audio' | 'url'
 *   timestamp     — ISO 8601 string
 *
 * @param {object} body - Parsed response body
 */
function assertAnalysisResultSchema(body) {
  // Top-level structure
  expect(typeof body).toBe('object');
  expect(body).not.toBeNull();

  // id — non-empty string
  expect(typeof body.id).toBe('string');
  expect(body.id.length).toBeGreaterThan(0);

  // threatLevel — one of the three valid values
  expect(['high', 'medium', 'low']).toContain(body.threatLevel);

  // confidenceScore — integer in [0, 100]
  expect(typeof body.confidenceScore).toBe('number');
  expect(Number.isInteger(body.confidenceScore)).toBe(true);
  expect(body.confidenceScore).toBeGreaterThanOrEqual(0);
  expect(body.confidenceScore).toBeLessThanOrEqual(100);

  // attackType — non-empty string
  expect(typeof body.attackType).toBe('string');
  expect(body.attackType.length).toBeGreaterThan(0);

  // techniques — non-empty array of objects with name + description
  expect(Array.isArray(body.techniques)).toBe(true);
  expect(body.techniques.length).toBeGreaterThan(0);
  for (const t of body.techniques) {
    expect(typeof t.name).toBe('string');
    expect(typeof t.description).toBe('string');
  }

  // explanation — non-empty string
  expect(typeof body.explanation).toBe('string');
  expect(body.explanation.length).toBeGreaterThan(0);

  // recommendations — non-empty array of strings
  expect(Array.isArray(body.recommendations)).toBe(true);
  expect(body.recommendations.length).toBeGreaterThan(0);
  for (const r of body.recommendations) {
    expect(typeof r).toBe('string');
  }

  // summary — non-empty string
  expect(typeof body.summary).toBe('string');
  expect(body.summary.length).toBeGreaterThan(0);

  // inputType — 'text' for this endpoint
  expect(body.inputType).toBe('text');

  // timestamp — valid ISO 8601 date string
  expect(typeof body.timestamp).toBe('string');
  const parsed = new Date(body.timestamp);
  expect(isNaN(parsed.getTime())).toBe(false);
}

/**
 * Asserts that `body` is a well-formed error response.
 *
 * All error responses must contain:
 *   message — non-empty string
 *   error   — non-empty string (machine-readable error type)
 *
 * @param {object} body - Parsed response body
 */
function assertErrorResponseSchema(body) {
  expect(typeof body).toBe('object');
  expect(body).not.toBeNull();

  expect(body).toHaveProperty('message');
  expect(typeof body.message).toBe('string');
  expect(body.message.length).toBeGreaterThan(0);

  expect(body).toHaveProperty('error');
  expect(typeof body.error).toBe('string');
  expect(body.error.length).toBeGreaterThan(0);
}

// ---------------------------------------------------------------------------
// Property 1: Valid text input always produces an Analysis_Result
// ---------------------------------------------------------------------------
// Feature: backend-api, Property 1: Valid text input always produces an Analysis_Result
describe('Property 1 — Valid text input always produces an Analysis_Result', () => {
  let app;

  beforeAll(() => {
    app = buildTestApp();
  });

  test(
    'any non-empty string ≤ 10,000 chars returns HTTP 200 with a valid AnalysisResult schema',
    async () => {
      await fc.assert(
        fc.asyncProperty(
          // Filter out whitespace-only strings — those are correctly rejected with 400 (covered by Property 2)
          fc.string({ minLength: 1, maxLength: 10000 }).filter(s => s.trim().length > 0),
          async (text) => {
            const res = await request(app)
              .post('/analyze/text')
              .set('Content-Type', 'application/json')
              .send({ text });

            expect(res.status).toBe(200);
            assertAnalysisResultSchema(res.body);
          },
        ),
        { numRuns: 100 },
      );
    },
  );

  test(
    'single-character non-whitespace strings return HTTP 200 with a valid AnalysisResult schema',
    async () => {
      await fc.assert(
        fc.asyncProperty(
          // fc.char() was removed in fast-check v4; use a 1-char string filtered
          // to exclude whitespace (which would correctly return 400, not 200)
          fc.string({ minLength: 1, maxLength: 1 }).filter(s => s.trim().length > 0),
          async (char) => {
            const res = await request(app)
              .post('/analyze/text')
              .set('Content-Type', 'application/json')
              .send({ text: char });

            expect(res.status).toBe(200);
            assertAnalysisResultSchema(res.body);
          },
        ),
        { numRuns: 50 },
      );
    },
  );

  test(
    'exactly 10,000 character string (boundary) returns HTTP 200',
    async () => {
      const text = 'a'.repeat(10000);
      const res = await request(app)
        .post('/analyze/text')
        .set('Content-Type', 'application/json')
        .send({ text });

      expect(res.status).toBe(200);
      assertAnalysisResultSchema(res.body);
    },
  );

  test(
    'inputType in response is always "text" regardless of input content',
    async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.string({ minLength: 1, maxLength: 1000 }).filter(s => s.trim().length > 0),
          async (text) => {
            const res = await request(app)
              .post('/analyze/text')
              .set('Content-Type', 'application/json')
              .send({ text });

            expect(res.status).toBe(200);
            expect(res.body.inputType).toBe('text');
          },
        ),
        { numRuns: 50 },
      );
    },
  );
});

// ---------------------------------------------------------------------------
// Property 2: Invalid text input is always rejected with HTTP 400
// ---------------------------------------------------------------------------
// Feature: backend-api, Property 2: Invalid text input is always rejected with HTTP 400
describe('Property 2 — Invalid text input is always rejected with HTTP 400', () => {
  let app;

  beforeAll(() => {
    app = buildTestApp();
  });

  test(
    'empty string always returns HTTP 400 with error response schema',
    async () => {
      const res = await request(app)
        .post('/analyze/text')
        .set('Content-Type', 'application/json')
        .send({ text: '' });

      expect(res.status).toBe(400);
      assertErrorResponseSchema(res.body);
    },
  );

  test(
    'whitespace-only strings always return HTTP 400 with error response schema',
    async () => {
      await fc.assert(
        fc.asyncProperty(
          // fc.stringOf() was removed in fast-check v4; use array + join instead
          fc.array(fc.constantFrom(' ', '\t', '\n', '\r', '\u00a0'), { minLength: 1 }).map(arr => arr.join('')),
          async (text) => {
            const res = await request(app)
              .post('/analyze/text')
              .set('Content-Type', 'application/json')
              .send({ text });

            expect(res.status).toBe(400);
            assertErrorResponseSchema(res.body);
          },
        ),
        { numRuns: 100 },
      );
    },
  );

  test(
    'strings exceeding 10,000 characters always return HTTP 400 with error response schema',
    async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.string({ minLength: 10001 }),
          async (text) => {
            const res = await request(app)
              .post('/analyze/text')
              .set('Content-Type', 'application/json')
              .send({ text });

            expect(res.status).toBe(400);
            assertErrorResponseSchema(res.body);
          },
        ),
        { numRuns: 100 },
      );
    },
  );

  test(
    'exactly 10,001 character string (boundary) returns HTTP 400',
    async () => {
      const text = 'a'.repeat(10001);
      const res = await request(app)
        .post('/analyze/text')
        .set('Content-Type', 'application/json')
        .send({ text });

      expect(res.status).toBe(400);
      assertErrorResponseSchema(res.body);
    },
  );

  test(
    'missing text field (no text property in body) returns HTTP 400',
    async () => {
      const res = await request(app)
        .post('/analyze/text')
        .set('Content-Type', 'application/json')
        .send({});

      expect(res.status).toBe(400);
      assertErrorResponseSchema(res.body);
    },
  );

  test(
    'null text value returns HTTP 400',
    async () => {
      const res = await request(app)
        .post('/analyze/text')
        .set('Content-Type', 'application/json')
        .send({ text: null });

      expect(res.status).toBe(400);
      assertErrorResponseSchema(res.body);
    },
  );

  test(
    'non-string text values (numbers, booleans, arrays, objects) always return HTTP 400',
    async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.oneof(
            fc.integer(),
            fc.float(),
            fc.boolean(),
            fc.array(fc.string()),
            fc.record({ key: fc.string() }),
          ),
          async (nonStringValue) => {
            const res = await request(app)
              .post('/analyze/text')
              .set('Content-Type', 'application/json')
              .send({ text: nonStringValue });

            expect(res.status).toBe(400);
            assertErrorResponseSchema(res.body);
          },
        ),
        { numRuns: 100 },
      );
    },
  );

  test(
    'error response always uses VALIDATION_ERROR as the error type for invalid text inputs',
    async () => {
      const invalidInputs = [
        { text: '' },
        { text: '   ' },
        { text: 'a'.repeat(10001) },
        {},
        { text: null },
      ];

      for (const body of invalidInputs) {
        const res = await request(app)
          .post('/analyze/text')
          .set('Content-Type', 'application/json')
          .send(body);

        expect(res.status).toBe(400);
        expect(res.body.error).toBe('VALIDATION_ERROR');
      }
    },
  );
});
