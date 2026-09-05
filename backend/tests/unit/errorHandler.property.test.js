'use strict';

/**
 * Property-based tests for the global error handler middleware.
 *
 * Feature: backend-api, Property 13: All error responses include required fields
 * Feature: backend-api, Property 14: Unhandled exceptions never expose stack traces
 *
 * Validates: Requirements 7.1, 7.2
 */

const fc = require('fast-check');
const { AppError } = require('../../src/errors/AppError');
const errorHandler = require('../../src/middleware/errorHandler');

/**
 * Build a minimal mock Express response object that captures the
 * status code and JSON body written by the error handler.
 */
function buildMockRes() {
  const res = {
    _status: null,
    _body: null,
    status(code) {
      this._status = code;
      return this;
    },
    json(body) {
      this._body = body;
      return this;
    },
  };
  return res;
}

/** Minimal mock request — error handler does not read from req. */
const mockReq = {};

/** No-op next function — error handler never calls next(). */
const mockNext = () => {};

// ---------------------------------------------------------------------------
// Property 13: All error responses include required fields (`message` + `error`)
// ---------------------------------------------------------------------------
// Feature: backend-api, Property 13: All error responses include required fields
describe('Property 13 — All error responses include required fields', () => {
  test('AppError instances always produce a JSON body with message and error fields', () => {
    fc.assert(
      fc.property(
        fc.record({
          statusCode: fc.integer({ min: 400, max: 599 }),
          message: fc.string({ minLength: 1 }),
        }),
        ({ statusCode, message }) => {
          const errorType = 'SOME_ERROR';
          const err = new AppError(message, statusCode, errorType);
          const res = buildMockRes();

          errorHandler(err, mockReq, res, mockNext);

          // Status code must be preserved
          expect(res._status).toBe(statusCode);

          // Body must contain both required fields
          expect(res._body).toHaveProperty('message');
          expect(res._body).toHaveProperty('error');

          // Both fields must be non-empty strings
          expect(typeof res._body.message).toBe('string');
          expect(res._body.message.length).toBeGreaterThan(0);
          expect(typeof res._body.error).toBe('string');
          expect(res._body.error.length).toBeGreaterThan(0);
        },
      ),
    );
  });

  test('Unhandled (non-AppError) exceptions still produce a body with message and error fields', () => {
    fc.assert(
      fc.property(
        fc.string({ minLength: 0 }),
        (errorMessage) => {
          const err = new Error(errorMessage);
          const res = buildMockRes();

          errorHandler(err, mockReq, res, mockNext);

          expect(res._body).toHaveProperty('message');
          expect(res._body).toHaveProperty('error');
          expect(typeof res._body.message).toBe('string');
          expect(typeof res._body.error).toBe('string');
        },
      ),
    );
  });
});

// ---------------------------------------------------------------------------
// Property 14: Unhandled exceptions NEVER expose stack traces in the response body
// ---------------------------------------------------------------------------
// Feature: backend-api, Property 14: Unhandled exceptions never expose stack traces
describe('Property 14 — Unhandled exceptions never expose stack traces', () => {
  test('Response body does not contain "Error:" followed by a stack trace for arbitrary Error messages', () => {
    fc.assert(
      fc.property(
        fc.string({ minLength: 0 }),
        (errorMessage) => {
          const err = new Error(errorMessage);
          const res = buildMockRes();

          // Suppress console.error noise during tests
          const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
          errorHandler(err, mockReq, res, mockNext);
          consoleSpy.mockRestore();

          // Must return 500
          expect(res._status).toBe(500);

          const bodyStr = JSON.stringify(res._body);

          // The response body must NOT contain a stack trace pattern
          // (i.e. "Error:" followed by newline-indented "at " frames)
          expect(bodyStr).not.toMatch(/Error:.*\n\s+at /);

          // Also ensure the raw stack property is not leaked
          expect(res._body).not.toHaveProperty('stack');
        },
      ),
    );
  });

  test('Response body does not contain "Error:" followed by stack trace for Error subclasses', () => {
    fc.assert(
      fc.property(
        fc.string({ minLength: 0 }),
        (errorMessage) => {
          // Use a custom subclass to exercise the else-branch in the error handler
          class CustomError extends Error {
            constructor(msg) {
              super(msg);
              this.name = 'CustomError';
            }
          }
          const err = new CustomError(errorMessage);
          const res = buildMockRes();

          const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
          errorHandler(err, mockReq, res, mockNext);
          consoleSpy.mockRestore();

          expect(res._status).toBe(500);

          const bodyStr = JSON.stringify(res._body);
          expect(bodyStr).not.toMatch(/Error:.*\n\s+at /);
          expect(res._body).not.toHaveProperty('stack');
        },
      ),
    );
  });
});
