'use strict';

const { ValidationError } = require('../errors/AppError');

/**
 * Validates that a text value is a non-empty string within the 10,000-character limit.
 *
 * Satisfies Requirements 1.2 and 1.4:
 * - Returns HTTP 400 when the `text` field is absent or empty
 * - Returns HTTP 400 when `text` exceeds 10,000 characters
 *
 * @param {*} text - The value to validate
 * @throws {ValidationError} If `text` is not a non-empty string ≤ 10,000 characters
 */
function validateText(text) {
  if (text === undefined || text === null || typeof text !== 'string') {
    throw new ValidationError('Text is required');
  }

  if (text.trim().length === 0) {
    throw new ValidationError('Text is required and cannot be empty or whitespace');
  }

  if (text.length > 10000) {
    throw new ValidationError('Text exceeds 10,000 character limit');
  }
}

/**
 * Validates that a URL value is a well-formed HTTP or HTTPS URL.
 *
 * Satisfies Requirement 4.2:
 * - Returns HTTP 400 when the `url` field is absent or not a well-formed HTTP/HTTPS URL
 *
 * @param {*} url - The value to validate
 * @throws {ValidationError} If `url` is not a valid HTTP or HTTPS URL
 */
function validateUrl(url) {
  if (url === undefined || url === null || typeof url !== 'string') {
    throw new ValidationError('A valid HTTP or HTTPS URL is required');
  }

  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      throw new ValidationError('A valid HTTP or HTTPS URL is required');
    }
  } catch (err) {
    if (err instanceof ValidationError) {
      throw err;
    }
    // new URL() threw a TypeError — the string is not a valid URL at all
    throw new ValidationError('A valid HTTP or HTTPS URL is required');
  }
}

/**
 * Validates that a file object is present (i.e. was uploaded by the client).
 *
 * Satisfies Requirements 2.5 and 3.5 (via Requirement 7.3):
 * - Returns HTTP 400 when the file field is absent from a multipart request
 *
 * @param {*} file - The file object from multer (req.file)
 * @throws {ValidationError} If `file` is falsy
 */
function validateFilePresent(file) {
  if (!file) {
    throw new ValidationError('No file was uploaded');
  }
}

module.exports = { validateText, validateUrl, validateFilePresent };
