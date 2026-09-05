'use strict';

/**
 * Base application error class.
 * All operational errors thrown by route handlers and services should
 * extend this class so the global error middleware can identify them.
 */
class AppError extends Error {
  /**
   * @param {string} message      - Human-readable error description
   * @param {number} statusCode   - HTTP status code to send to the client
   * @param {string} errorType    - Machine-readable error identifier (e.g. 'VALIDATION_ERROR')
   */
  constructor(message, statusCode, errorType) {
    super(message);
    this.name = this.constructor.name;
    this.statusCode = statusCode;
    this.errorType = errorType;

    // Maintain a proper stack trace in V8 environments
    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, this.constructor);
    }
  }
}

/**
 * Thrown when the Bedrock service returns a response that cannot be parsed
 * or is missing required fields.
 * Maps to HTTP 502 Bad Gateway — the upstream (Claude / AWS) misbehaved.
 */
class BedrockParseError extends AppError {
  /**
   * @param {string} message - Description of what went wrong during parsing
   */
  constructor(message) {
    super(message, 502, 'UPSTREAM_ERROR');
    this.name = 'BedrockParseError';
  }
}

/**
 * Thrown when request input fails validation (missing fields, wrong types,
 * values out of range, etc.).
 * Maps to HTTP 400 Bad Request.
 */
class ValidationError extends AppError {
  /**
   * @param {string} message - Description of the validation failure
   */
  constructor(message) {
    super(message, 400, 'VALIDATION_ERROR');
    this.name = 'ValidationError';
  }
}

module.exports = { AppError, BedrockParseError, ValidationError };
