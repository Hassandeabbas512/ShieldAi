'use strict';

/**
 * Property-based tests for multer MIME type validation.
 *
 * These tests wire imageUpload / audioUpload middleware into a minimal Express
 * app together with the global error handler so the full 415 response path is
 * exercised in isolation — no controllers or routes needed.
 */

const express = require('express');
const request = require('supertest');
const fc = require('fast-check');
const { imageUpload, audioUpload, ALLOWED_IMAGE_TYPES, ALLOWED_AUDIO_TYPES } = require('../../src/utils/multerConfig');
const errorHandler = require('../../src/middleware/errorHandler');

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * Build a minimal Express app that mounts a single multer middleware on
 * POST / and replies 200 when multer accepts the file.
 */
function buildApp(upload, fieldName) {
  const app = express();

  app.post('/', upload.single(fieldName), (req, res) => {
    // If multer accepted the file it will be on req.file
    res.status(200).json({ accepted: true, mimetype: req.file ? req.file.mimetype : null });
  });

  // Global error handler must come last
  app.use(errorHandler);

  return app;
}

/**
 * Send a multipart POST with a tiny dummy file whose Content-Type is set to
 * the given mimeType.
 */
async function uploadFile(app, fieldName, mimeType) {
  const dummyBuffer = Buffer.from('dummy');
  return request(app)
    .post('/')
    .attach(fieldName, dummyBuffer, { filename: 'test', contentType: mimeType });
}

// A broad set of MIME types that are clearly not in either allowlist, covering
// common categories so the property has good coverage of the "disallowed" space.
const DISALLOWED_MIME_TYPES = [
  'application/pdf',
  'application/json',
  'application/octet-stream',
  'application/zip',
  'application/xml',
  'text/plain',
  'text/html',
  'text/csv',
  'video/mp4',
  'video/mpeg',
  'video/webm',
  'video/ogg',
  'image/gif',       // gif — not in image allowlist
  'image/bmp',
  'image/tiff',
  'image/svg+xml',
  'audio/aac',       // aac — not in audio allowlist
  'audio/flac',
  'audio/x-ms-wma',
  'audio/webm',
  'font/woff',
  'font/woff2',
];

// ---------------------------------------------------------------------------
// Property 3 — Image MIME type validation is exhaustive
// Feature: backend-api, Property 3: File MIME type validation is exhaustive for image uploads
// Validates: Requirements 2.2, 2.3
// ---------------------------------------------------------------------------
describe('Property 3: Image MIME type validation is exhaustive', () => {
  const imageApp = buildApp(imageUpload, 'image');

  test('allowed image MIME types always proceed (HTTP 200)', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.constantFrom(...ALLOWED_IMAGE_TYPES),
        async (mimeType) => {
          const res = await uploadFile(imageApp, 'image', mimeType);
          expect(res.status).toBe(200);
          expect(res.body.accepted).toBe(true);
        }
      )
    );
  });

  test('disallowed MIME types always return HTTP 415', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.constantFrom(...DISALLOWED_MIME_TYPES),
        async (mimeType) => {
          const res = await uploadFile(imageApp, 'image', mimeType);
          expect(res.status).toBe(415);
          expect(res.body).toMatchObject({
            error: 'UNSUPPORTED_MEDIA_TYPE',
          });
        }
      )
    );
  });
});

// ---------------------------------------------------------------------------
// Property 4 — Audio MIME type validation is exhaustive
// Feature: backend-api, Property 4: File MIME type validation is exhaustive for audio uploads
// Validates: Requirements 3.2, 3.3
// ---------------------------------------------------------------------------
describe('Property 4: Audio MIME type validation is exhaustive', () => {
  const audioApp = buildApp(audioUpload, 'audio');

  test('allowed audio MIME types always proceed (HTTP 200)', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.constantFrom(...ALLOWED_AUDIO_TYPES),
        async (mimeType) => {
          const res = await uploadFile(audioApp, 'audio', mimeType);
          expect(res.status).toBe(200);
          expect(res.body.accepted).toBe(true);
        }
      )
    );
  });

  test('disallowed MIME types always return HTTP 415', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.constantFrom(...DISALLOWED_MIME_TYPES),
        async (mimeType) => {
          const res = await uploadFile(audioApp, 'audio', mimeType);
          expect(res.status).toBe(415);
          expect(res.body).toMatchObject({
            error: 'UNSUPPORTED_MEDIA_TYPE',
          });
        }
      )
    );
  });
});
