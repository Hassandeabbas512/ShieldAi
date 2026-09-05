'use strict';

/**
 * Audio Controller
 *
 * Handles POST /analyze/audio requests.
 *
 * Pipeline:
 *   1. Assert req.file is present (multer populates this after MIME/size checks)
 *   2. Transcribe audio buffer via STT service
 *   3. Reject empty/whitespace transcripts with HTTP 422 EXTRACTION_FAILED
 *   4. Send transcript to Bedrock service for threat analysis
 *   5. Build and return a fully-formed AnalysisResult (HTTP 200)
 *
 * Requirements: 3.1, 3.5, 3.6, 3.7
 */

const { AppError, ValidationError } = require('../errors/AppError');
const { transcribe } = require('../services/sttService');
const { analyze } = require('../services/bedrockService');
const { buildAnalysisResult } = require('../utils/analysisResult');

/**
 * POST /analyze/audio
 *
 * @param {import('express').Request}  req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 */
async function analyzeAudio(req, res, next) {
  try {
    // ------------------------------------------------------------------
    // 1. Validate file presence
    //    multer populates req.file when a valid audio file is uploaded.
    //    If the field is missing entirely, return 400 VALIDATION_ERROR.
    // ------------------------------------------------------------------
    if (!req.file) {
      throw new ValidationError('No audio file provided. Upload an audio file in the "audio" field.');
    }

    // ------------------------------------------------------------------
    // 2. Transcribe audio buffer → text
    // ------------------------------------------------------------------
    const transcript = await transcribe(req.file.buffer, req.file.mimetype);

    // ------------------------------------------------------------------
    // 3. Reject empty / whitespace-only transcripts
    //    A real STT service may return a blank string for silent audio.
    //    This is treated as an unprocessable entity (HTTP 422).
    // ------------------------------------------------------------------
    if (!transcript || transcript.trim() === '') {
      throw new AppError(
        'No transcript could be extracted from the audio',
        422,
        'EXTRACTION_FAILED'
      );
    }

    // ------------------------------------------------------------------
    // 4. Bedrock threat analysis
    // ------------------------------------------------------------------
    const partial = await analyze('audio', transcript);

    // ------------------------------------------------------------------
    // 5. Build and return the unified AnalysisResult
    // ------------------------------------------------------------------
    const result = buildAnalysisResult(partial, 'audio');
    return res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}

module.exports = { analyzeAudio };
