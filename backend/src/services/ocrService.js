'use strict';

/**
 * OCR Service — extracts text from image buffers using Tesseract.js.
 *
 * In test environment (NODE_ENV === 'test' or OCR_MOCK === 'true'), returns
 * the deterministic mock string so unit and integration tests run fast without
 * downloading Tesseract language models.
 *
 * @param {Buffer} fileBuffer - Raw binary content of the uploaded image file
 * @param {string} mimeType   - MIME type of the image (e.g. 'image/jpeg')
 * @returns {Promise<string>} Extracted text content from the image
 */

const { createWorker } = require('tesseract.js');

async function extractText(fileBuffer, mimeType) {
  // Test / mock mode bypass for fast automated testing
  if (process.env.NODE_ENV === 'test' || process.env.OCR_MOCK === 'true') {
    return 'This is a placeholder text extracted from the uploaded image by the OCR service.';
  }

  try {
    const worker = await createWorker('eng');
    try {
      const { data } = await worker.recognize(fileBuffer);
      return data && data.text ? data.text.trim() : '';
    } finally {
      await worker.terminate();
    }
  } catch (err) {
    console.error('Tesseract OCR error:', err);
    throw err;
  }
}

module.exports = { extractText };
