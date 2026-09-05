'use strict';

/**
 * Text Controller — handles POST /analyze/text
 *
 * Flow:
 *   1. Validate req.body.text via validateText (throws ValidationError on failure)
 *   2. Send text to Bedrock for threat analysis
 *   3. Assemble the full AnalysisResult and return HTTP 200
 *
 * All thrown errors (ValidationError, BedrockParseError, AppError) propagate to
 * the global error handler via next(err).
 *
 * Requirements: 1.1, 1.2, 1.3, 1.4, 1.5
 */

const { validateText } = require('../utils/validators');
const { analyze } = require('../services/bedrockService');
const { buildAnalysisResult } = require('../utils/analysisResult');

/**
 * POST /analyze/text
 *
 * Request body (JSON):
 *   { "text": "<string, 1–10,000 chars>" }
 *
 * Success response (HTTP 200):
 *   AnalysisResult JSON object
 *
 * @type {import('express').RequestHandler}
 */
const analyzeText = async (req, res, next) => {
  try {
    const { text } = req.body;

    // Throws ValidationError (HTTP 400) if text is absent, empty,
    // whitespace-only, or exceeds the 10,000-character limit.
    validateText(text);

    // Invoke Bedrock (or mock) — returns the seven Bedrock-specific fields.
    const partial = await analyze('text', text);

    // Attach id, timestamp, and inputType to form the full AnalysisResult.
    const result = buildAnalysisResult(partial, 'text');

    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
};

module.exports = { analyzeText };
