'use strict';

/**
 * /analyze router
 *
 * Mounts all four analysis endpoints with their respective file-upload
 * middleware. The rate limiter is applied at the router level in app.js
 * (not per-route here), so every request to /analyze/* is counted once.
 *
 * This router is mounted at /analyze in app.js, so the full paths are:
 *   POST /analyze/text
 *   POST /analyze/image
 *   POST /analyze/audio
 *   POST /analyze/url
 *
 * Requirements: 1.1, 2.1, 3.1, 4.1, 8.1
 */

const { Router } = require('express');
const { imageUpload, audioUpload } = require('../utils/multerConfig');
const { analyzeText } = require('../controllers/textController');
const { analyzeImage } = require('../controllers/imageController');
const { analyzeAudio } = require('../controllers/audioController');
const { analyzeUrl } = require('../controllers/urlController');

const router = Router();

/**
 * POST /analyze/text
 *
 * Body: { "text": "<string>" }
 */
router.post('/text', analyzeText);

/**
 * POST /analyze/image
 *
 * Multipart/form-data with an `image` field (jpeg/png/webp, ≤ 10 MB).
 * Multer handles MIME type filtering and size limits before the controller runs.
 */
router.post('/image', imageUpload.single('image'), analyzeImage);

/**
 * POST /analyze/audio
 *
 * Multipart/form-data with an `audio` field (mpeg/wav/ogg/mp4, ≤ 25 MB).
 * Multer handles MIME type filtering and size limits before the controller runs.
 */
router.post('/audio', audioUpload.single('audio'), analyzeAudio);

/**
 * POST /analyze/url
 *
 * Body: { "url": "<http|https URL>" }
 */
router.post('/url', analyzeUrl);

module.exports = router;
