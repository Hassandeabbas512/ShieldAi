'use strict';

// Feature: backend-api, Property 15: Undefined routes always return HTTP 404
// Validates: Requirements 7.4

/**
 * Integration property test: any request path that does not match a defined
 * route (regardless of HTTP method) MUST return HTTP 404 with a JSON error
 * body containing a `message` field.
 *
 * Uses fast-check to generate arbitrary path segments to maximise coverage
 * of paths that could accidentally collide with a real route.
 */

process.env.BEDROCK_MOCK = 'true';

const request = require('supertest');
const fc = require('fast-check');
const app = require('../../src/app');

// ---------------------------------------------------------------------------
// Known real routes — exclude these from the "undefined" path generator so
// the property test only exercises genuinely unmatched paths.
// ---------------------------------------------------------------------------
const KNOWN_PREFIXES = ['/analyze/', '/health'];

/**
 * Returns true when a generated path does NOT start with a known route prefix.
 * @param {string} path
 * @returns {boolean}
 */
function isUnknownPath(path) {
  return !KNOWN_PREFIXES.some((prefix) => path.startsWith(prefix));
}

/**
 * Builds a URL path string from an array of web path segments.
 * e.g. ['foo', 'bar'] → '/foo/bar'
 *
 * @param {string[]} segments
 * @returns {string}
 */
function buildPath(segments) {
  if (segments.length === 0) return '/unknown-empty-path';
  return '/' + segments.join('/');
}

/**
 * Safe path segment generator — uses only alphanumeric chars and hyphens
 * so that supertest can construct valid HTTP paths without URL encoding issues.
 */
const safeSegment = fc.stringMatching(/^[a-z][a-z0-9-]{0,15}$/);

describe('Property 15: Undefined routes always return HTTP 404', () => {
  test('random undefined GET paths return 404 with JSON body containing message', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.array(safeSegment, { minLength: 1, maxLength: 5 }),
        async (segments) => {
          const path = buildPath(segments);

          // Skip paths that happen to match real routes
          fc.pre(isUnknownPath(path));

          const res = await request(app).get(path);

          expect(res.status).toBe(404);
          expect(res.headers['content-type']).toMatch(/application\/json/);
          expect(res.body).toHaveProperty('message');
          expect(typeof res.body.message).toBe('string');
        }
      ),
      { numRuns: 30 }
    );
  }, 30000);

  test('random undefined POST paths return 404 with JSON body containing message', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.array(safeSegment, { minLength: 1, maxLength: 5 }),
        async (segments) => {
          const path = buildPath(segments);

          fc.pre(isUnknownPath(path));

          const res = await request(app)
            .post(path)
            .set('Content-Type', 'application/json')
            .send({});

          expect(res.status).toBe(404);
          expect(res.headers['content-type']).toMatch(/application\/json/);
          expect(res.body).toHaveProperty('message');
          expect(typeof res.body.message).toBe('string');
        }
      ),
      { numRuns: 30 }
    );
  }, 30000);

  // Specific deterministic examples
  test('GET /totally/unknown/path returns 404', async () => {
    const res = await request(app).get('/totally/unknown/path');
    expect(res.status).toBe(404);
    expect(res.body).toHaveProperty('message');
    expect(res.body.message).toBeTruthy();
  });

  test('GET /random/path returns 404 with error field', async () => {
    const res = await request(app).get('/random/path');
    expect(res.status).toBe(404);
    expect(res.body).toHaveProperty('message');
    expect(res.body).toHaveProperty('error');
  });

  test('POST /nonexistent returns 404', async () => {
    const res = await request(app)
      .post('/nonexistent')
      .set('Content-Type', 'application/json')
      .send({ foo: 'bar' });
    expect(res.status).toBe(404);
    expect(res.body).toHaveProperty('message');
  });
});
