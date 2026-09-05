'use strict';

/**
 * Image Controller — handles POST /analyze/image requests.
 *
 * Pipeline:
 *   1. Assert that a file was uploaded (multer populates req.file)
 *   2. Extract text from the image buffer via the OCR service
 *   3. Reject empty OCR results with HTTP 422
 *   4. Analyze the extracted text via the Bedrock service
 *   5. Build and return the AnalysisResult
 *
 * Satisfies Requirements 2.1, 2.5, 2.6, 2.7
 */

const { AppError, ValidationError } = require('../errors/AppError');
const { extractText } = require('../services/ocrService');
const { analyze } = require('../services/bedrockService');
const { buildAnalysisResult } = require('../utils/analysisResult');

/**
 * POST /analyze/image
 *
 * Expects a multipart/form-data request with an `image` field containing
 * a JPEG, PNG, or WebP file ≤ 10 MB (enforced upstream by multer middleware).
 *
 * @param {import('express').Request}  req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 */
async function analyzeImage(req, res, next) {
  try {
    // -----------------------------------------------------------------------
    // Step 1: Validate file presence (Requirement 2.5)
    // -----------------------------------------------------------------------
    if (!req.file) {
      throw new ValidationError('No image file was uploaded');
    }

    // -----------------------------------------------------------------------
    // Step 2: Extract text via OCR service (Requirement 2.1)
    // -----------------------------------------------------------------------
    const extractedText = await extractText(req.file.buffer, req.file.mimetype);

    // -----------------------------------------------------------------------
    // Step 3: Reject empty OCR results (Requirement 2.6)
    // -----------------------------------------------------------------------
    if (!extractedText || extractedText.trim().length === 0) {
      throw new AppError(
        'No text could be extracted from the image',
        422,
        'EXTRACTION_FAILED'
      );
    }

    // -----------------------------------------------------------------------
    // Step 4: Analyze extracted text via Bedrock (Requirement 2.7)
    // -----------------------------------------------------------------------
    const partial = await analyze('image', extractedText);

    // -----------------------------------------------------------------------
    // Step 5: Build and return AnalysisResult (Requirement 6.1)
    // -----------------------------------------------------------------------
    const result = buildAnalysisResult(partial, 'image');

    return res.status(200).json(result);
  } catch (err) {
    return next(err);
  }
}

module.exports = { analyzeImage };
