'use strict';

// Feature: backend-api, Property 12: Content-Type header on all responses
// Feature: backend-api, Property 17: Security headers on all responses
// Validates: Requirements 6.2, 10.2

/**
 * Integration tests for HTTP response headers.
 *
 * Property 12: Every response (success or error) MUST include
 *   Content-Type: application/json
 *
 * Property 17: Every response MUST include
 *   X-Content-Type-Options: nosniff
 *   X-Frame-Options: DENY
 *
 * Tests hit real Express app routes with BEDROCK_MOCK=true.
 */

process.env.BEDROCK_MOCK = 'true';

const request = require('supertest');
const fc = require('fast-check');
const app = require('../../src/app');

// ---------------------------------------------------------------------------
// Helpers — one valid and one invalid body per endpoint
// ---------------------------------------------------------------------------

const ENDPOINTS = [
  {
    label: 'POST /analyze/text (valid)',
    method: 'post',
    path: '/analyze/text',
    body: { text: 'Test phishing message for header validation' },
    contentType: 'application/json',
  },
  {
    label: 'POST /analyze/text (missing text → 400)',
    method: 'post',
    path: '/analyze/text',
    body: {},
    contentType: 'application/json',
  },
  {
    label: 'POST /analyze/url (valid)',
    method: 'post',
    path: '/analyze/url',
    body: { url: 'https://example.com' },
    contentType: 'application/json',
  },
  {
    label: 'POST /analyze/url (missing url → 400)',
    method: 'post',
    path: '/analyze/url',
    body: {},
    contentType: 'application/json',
  },
  {
    label: 'GET /health',
    method: 'get',
    path: '/health',
    body: null,
    contentType: null,
  },
  {
    label: 'GET /unknown-route → 404',
    method: 'get',
    path: '/this-route-does-not-exist',
    body: null,
    contentType: null,
  },
];

// ---------------------------------------------------------------------------
// Property 12: Content-Type: application/json on every response
// ---------------------------------------------------------------------------

describe('Property 12: Content-Type header on all responses', () => {
  test.each(ENDPOINTS)('$label includes content-type: application/json', async ({ method, path, body, contentType }) => {
    const req = request(app)[method](path);
    if (contentType) req.set('Content-Type', contentType);
    if (body) req.send(body);

    const res = await req;

    expect(res.headers['content-type']).toMatch(/application\/json/);
  });

  test('property: random valid text always returns content-type: application/json', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.string({ minLength: 1, maxLength: 500 }),
        async (text) => {
          const res = await request(app)
            .post('/analyze/text')
            .set('Content-Type', 'application/json')
            .send({ text });

          expect(res.headers['content-type']).toMatch(/application\/json/);
        }
      ),
      { numRuns: 20 }
    );
  });
});

// ---------------------------------------------------------------------------
// Property 17: Security headers on all responses
// ---------------------------------------------------------------------------

describe('Property 17: Security headers on all responses', () => {
  test.each(ENDPOINTS)('$label includes X-Content-Type-Options: nosniff', async ({ method, path, body, contentType }) => {
    const req = request(app)[method](path);
    if (contentType) req.set('Content-Type', contentType);
    if (body) req.send(body);

    const res = await req;

    expect(res.headers['x-content-type-options']).toBe('nosniff');
  });

  test.each(ENDPOINTS)('$label includes X-Frame-Options: DENY', async ({ method, path, body, contentType }) => {
    const req = request(app)[method](path);
    if (contentType) req.set('Content-Type', contentType);
    if (body) req.send(body);

    const res = await req;

    expect(res.headers['x-frame-options']).toBe('DENY');
  });

  test('property: random valid text requests always include both security headers', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.string({ minLength: 1, maxLength: 500 }),
        async (text) => {
          const res = await request(app)
            .post('/analyze/text')
            .set('Content-Type', 'application/json')
            .send({ text });

          expect(res.headers['x-content-type-options']).toBe('nosniff');
          expect(res.headers['x-frame-options']).toBe('DENY');
        }
      ),
      { numRuns: 20 }
    );
  });
});
