'use strict';

const multer = require('multer');
const { AppError } = require('../errors/AppError');

/** MIME types accepted by the image analysis endpoint */
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

/** MIME types accepted by the audio analysis endpoint */
const ALLOWED_AUDIO_TYPES = ['audio/mpeg', 'audio/wav', 'audio/ogg', 'audio/mp4'];

/**
 * Creates a multer fileFilter function that rejects files whose MIME type is
 * not in the provided allowlist.
 *
 * On rejection, passes an AppError(415) to the multer callback so the global
 * error middleware can translate it to a proper HTTP 415 response.
 *
 * @param {string[]} allowedTypes - Array of accepted MIME type strings
 * @returns {import('multer').Options['fileFilter']}
 */
function buildFileFilter(allowedTypes) {
  return function fileFilter(_req, file, cb) {
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new AppError('Unsupported media type', 415, 'UNSUPPORTED_MEDIA_TYPE'), false);
    }
  };
}

/**
 * Multer instance for image uploads.
 *
 * - Storage:   memory (buffer passed directly to OCR service, no disk I/O)
 * - Accepts:   image/jpeg, image/png, image/webp
 * - Size limit: 10 MB
 * - Rejection: unsupported MIME types result in HTTP 415 via AppError
 */
const imageUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: buildFileFilter(ALLOWED_IMAGE_TYPES),
});

/**
 * Multer instance for audio uploads.
 *
 * - Storage:   memory (buffer passed directly to STT service, no disk I/O)
 * - Accepts:   audio/mpeg, audio/wav, audio/ogg, audio/mp4
 * - Size limit: 25 MB
 * - Rejection: unsupported MIME types result in HTTP 415 via AppError
 */
const audioUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 25 * 1024 * 1024 },
  fileFilter: buildFileFilter(ALLOWED_AUDIO_TYPES),
});

module.exports = { imageUpload, audioUpload, ALLOWED_IMAGE_TYPES, ALLOWED_AUDIO_TYPES };
