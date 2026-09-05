'use strict';

const multer = require('multer');
const { AppError } = require('../errors/AppError');

/**
 * Global Express error-handling middleware.
 *
 * Must be registered as the last middleware in the chain (4-parameter signature
 * signals to Express that this is an error handler).
 *
 * Error handling chain:
 *   1. AppError (operational errors)     → structured JSON with the error's own status code
 *   2. MulterError LIMIT_FILE_SIZE       → 413 FILE_TOO_LARGE
 *   3. Everything else (programmer errors / unexpected exceptions)
 *                                        → log full error to console, return 500 INTERNAL_ERROR
 *                                          (stack trace is NEVER included in the response body)
 *
 * @param {Error}             err
 * @param {import('express').Request}  req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next  - Required for Express to treat this as error middleware
 */
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  // 1. Known operational errors — use the typed error's own status code and error type
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      message: err.message,
      error: err.errorType,
    });
  }

  // 2a. Multer file-size limit exceeded → 413
  if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
    return res.status(413).json({
      message: 'File size exceeds the limit.',
      error: 'FILE_TOO_LARGE',
    });
  }

  // 2b. Other Multer errors (e.g. LIMIT_UNEXPECTED_FILE) → 400
  if (err instanceof multer.MulterError) {
    return res.status(400).json({
      message: err.message,
      error: 'VALIDATION_ERROR',
    });
  }

  // 2c. Busboy multipart parsing errors (e.g. "Boundary not found" when a
  //     client sends Content-Type: multipart/form-data without a valid body).
  //     These are bad-request conditions, not server errors.
  if (err && typeof err.message === 'string' && err.message.includes('Boundary not found')) {
    return res.status(400).json({
      message: 'Invalid multipart request: boundary not found.',
      error: 'VALIDATION_ERROR',
    });
  }

  // 3. Unexpected / unhandled errors — log full details server-side only
  //    Never expose stack traces or internal details in the response body.
  console.error(err);

  return res.status(500).json({
    message: 'Internal server error',
    error: 'INTERNAL_ERROR',
  });
}

module.exports = errorHandler;
