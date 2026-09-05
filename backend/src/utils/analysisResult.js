'use strict';

/**
 * Assembles the final AnalysisResult object returned by all /analyze/* endpoints.
 *
 * Responsibilities:
 * - Assigns a unique UUID v4 as the `id` (via crypto.randomUUID — Node 14.17+)
 * - Sets `timestamp` to the current UTC time in ISO 8601 format
 * - Attaches the `inputType` from the calling controller
 * - Clamps `confidenceScore` to the integer range [0, 100]
 * - Passes through all other Bedrock-provided fields unchanged
 *
 * Satisfies Requirements 6.1, 6.3, 6.4, 6.5
 *
 * @param {object} partial   - Fields returned by the Bedrock service
 * @param {string} inputType - One of 'text' | 'image' | 'audio' | 'url'
 * @returns {object} A fully-formed AnalysisResult object
 */
function buildAnalysisResult(partial, inputType) {
  const raw = partial.confidenceScore;
  const clamped = Math.min(100, Math.max(0, Math.round(raw)));

  return {
    id: crypto.randomUUID(),
    threatLevel: partial.threatLevel,
    confidenceScore: clamped,
    attackType: partial.attackType,
    techniques: partial.techniques,
    explanation: partial.explanation,
    recommendations: partial.recommendations,
    summary: partial.summary,
    inputType,
    timestamp: new Date().toISOString(),
  };
}

module.exports = { buildAnalysisResult };
