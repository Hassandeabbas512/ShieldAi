'use strict';

/**
 * Example-based integration tests for the full analysis pipelines.
 *
 * All Bedrock calls use BEDROCK_MOCK=true (no real AWS calls).
 * OCR and STT services are mocked via jest.mock() where specific
 * return values are needed (e.g. empty string for 422 tests).
 *
 * Validates: Requirements 2.5, 2.6, 3.5, 3.6, 5.4, 9.1, 9.2
 */

process.env.BEDROCK_MOCK = 'true';

// ---------------------------------------------------------------------------
// Mock ocrService and sttService so tests can control the return values.
// The default mock returns a non-empty string (normal operation).
// Individual tests override the implementation for edge-case scenarios.
// ---------------------------------------------------------------------------
jest.mock('../../src/services/ocrService', () => ({
  extractText: jest.fn().mockResolvedValue(
    'Extracted text from image: suspicious phishing content detected by OCR.'
  ),
}));

jest.mock('../../src/services/sttService', () => ({
  transcribe: jest.fn().mockResolvedValue(
    'Transcribed audio: urgent voice message requesting immediate bank transfer.'
  ),
}));

const request = require('supertest');
const app = require('../../src/app');
const { extractText } = require('../../src/services/ocrService');
const { transcribe } = require('../../src/services/sttService');

// ---------------------------------------------------------------------------
// Helper: schema validator for a full AnalysisResult response body
// ---------------------------------------------------------------------------
function assertValidAnalysisResult(body) {
  expect(typeof body.id).toBe('string');
  expect(body.id).toMatch(
    /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
  );
  expect(['high', 'medium', 'low']).toContain(body.threatLevel);
  expect(typeof body.confidenceScore).toBe('number');
  expect(body.confidenceScore).toBeGreaterThanOrEqual(0);
  expect(body.confidenceScore).toBeLessThanOrEqual(100);
  expect(typeof body.attackType).toBe('string');
  expect(body.attackType.length).toBeGreaterThan(0);
  expect(Array.isArray(body.techniques)).toBe(true);
  expect(body.techniques.length).toBeGreaterThan(0);
  body.techniques.forEach((t) => {
    expect(typeof t.name).toBe('string');
    expect(typeof t.description).toBe('string');
  });
  expect(typeof body.explanation).toBe('string');
  expect(body.explanation.length).toBeGreaterThan(0);
  expect(Array.isArray(body.recommendations)).toBe(true);
  expect(body.recommendations.length).toBeGreaterThan(0);
  expect(typeof body.summary).toBe('string');
  expect(body.summary.length).toBeGreaterThan(0);
  expect(['text', 'image', 'audio', 'url']).toContain(body.inputType);
  expect(typeof body.timestamp).toBe('string');
  expect(() => new Date(body.timestamp)).not.toThrow();
}

// ---------------------------------------------------------------------------
// Reset mock implementations between tests
// ---------------------------------------------------------------------------
beforeEach(() => {
  extractText.mockResolvedValue(
    'Extracted text from image: suspicious phishing content detected by OCR.'
  );
  transcribe.mockResolvedValue(
    'Transcribed audio: urgent voice message requesting immediate bank transfer.'
  );
});

// ---------------------------------------------------------------------------
// 1. POST /analyze/text — valid text → HTTP 200, valid AnalysisResult
// ---------------------------------------------------------------------------
describe('POST /analyze/text', () => {
  test('valid text returns HTTP 200 with valid AnalysisResult schema', async () => {
    const res = await request(app)
      .post('/analyze/text')
      .set('Content-Type', 'application/json')
      .send({ text: 'Your account has been suspended. Click here to restore access immediately.' });

    expect(res.status).toBe(200);
    assertValidAnalysisResult(res.body);
    expect(res.body.inputType).toBe('text');
  });

  test('missing text field returns HTTP 400', async () => {
    const res = await request(app)
      .post('/analyze/text')
      .set('Content-Type', 'application/json')
      .send({});

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty('message');
    expect(res.body).toHaveProperty('error');
  });
});

// ---------------------------------------------------------------------------
// 2. POST /analyze/image — file uploads via supertest
// ---------------------------------------------------------------------------
describe('POST /analyze/image', () => {
  test('valid image file returns HTTP 200 with valid AnalysisResult schema', async () => {
    // Create a minimal valid PNG buffer (1x1 pixel, BEDROCK_MOCK returns mock text)
    const pngBuffer = Buffer.from(
      '89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c489' +
      '0000000a49444154789c6260000000020001e221bc33000000000049454e44ae426082',
      'hex'
    );

    const res = await request(app)
      .post('/analyze/image')
      .attach('image', pngBuffer, { filename: 'test.png', contentType: 'image/png' });

    expect(res.status).toBe(200);
    assertValidAnalysisResult(res.body);
    expect(res.body.inputType).toBe('image');
  });

  test('missing image field returns HTTP 400', async () => {
    // Send a plain JSON request (no multipart) so multer skips parsing
    // and req.file is undefined → controller throws ValidationError (400)
    const res = await request(app)
      .post('/analyze/image')
      .set('Content-Type', 'application/json')
      .send({});

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty('message');
    expect(res.body).toHaveProperty('error');
  });

  test('ocrService returning empty string returns HTTP 422 with EXTRACTION_FAILED', async () => {
    extractText.mockResolvedValue('');

    const pngBuffer = Buffer.from(
      '89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c489' +
      '0000000a49444154789c6260000000020001e221bc33000000000049454e44ae426082',
      'hex'
    );

    const res = await request(app)
      .post('/analyze/image')
      .attach('image', pngBuffer, { filename: 'blank.png', contentType: 'image/png' });

    expect(res.status).toBe(422);
    expect(res.body).toHaveProperty('error', 'EXTRACTION_FAILED');
    expect(res.body).toHaveProperty('message');
  });
});

// ---------------------------------------------------------------------------
// 3. POST /analyze/audio — file uploads via supertest
// ---------------------------------------------------------------------------
describe('POST /analyze/audio', () => {
  test('valid audio file returns HTTP 200 with valid AnalysisResult schema', async () => {
    // Minimal WAV buffer (44-byte header, no audio data — enough to pass MIME check)
    const wavBuffer = Buffer.alloc(44);
    // RIFF header magic bytes
    wavBuffer.write('RIFF', 0);
    wavBuffer.writeUInt32LE(36, 4);
    wavBuffer.write('WAVE', 8);
    wavBuffer.write('fmt ', 12);
    wavBuffer.writeUInt32LE(16, 16);
    wavBuffer.writeUInt16LE(1, 20);   // PCM
    wavBuffer.writeUInt16LE(1, 22);   // mono
    wavBuffer.writeUInt32LE(44100, 24); // sample rate
    wavBuffer.writeUInt32LE(88200, 28); // byte rate
    wavBuffer.writeUInt16LE(2, 32);   // block align
    wavBuffer.writeUInt16LE(16, 34);  // bits per sample
    wavBuffer.write('data', 36);
    wavBuffer.writeUInt32LE(0, 40);

    const res = await request(app)
      .post('/analyze/audio')
      .attach('audio', wavBuffer, { filename: 'test.wav', contentType: 'audio/wav' });

    expect(res.status).toBe(200);
    assertValidAnalysisResult(res.body);
    expect(res.body.inputType).toBe('audio');
  });

  test('missing audio field returns HTTP 400', async () => {
    // Send a plain JSON request (no multipart) so multer skips parsing
    // and req.file is undefined → controller throws ValidationError (400)
    const res = await request(app)
      .post('/analyze/audio')
      .set('Content-Type', 'application/json')
      .send({});

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty('message');
    expect(res.body).toHaveProperty('error');
  });

  test('sttService returning empty string returns HTTP 422 with EXTRACTION_FAILED', async () => {
    transcribe.mockResolvedValue('');

    const wavBuffer = Buffer.alloc(44);
    wavBuffer.write('RIFF', 0);
    wavBuffer.writeUInt32LE(36, 4);
    wavBuffer.write('WAVE', 8);
    wavBuffer.write('fmt ', 12);
    wavBuffer.writeUInt32LE(16, 16);
    wavBuffer.writeUInt16LE(1, 20);
    wavBuffer.writeUInt16LE(1, 22);
    wavBuffer.writeUInt32LE(44100, 24);
    wavBuffer.writeUInt32LE(88200, 28);
    wavBuffer.writeUInt16LE(2, 32);
    wavBuffer.writeUInt16LE(16, 34);
    wavBuffer.write('data', 36);
    wavBuffer.writeUInt32LE(0, 40);

    const res = await request(app)
      .post('/analyze/audio')
      .attach('audio', wavBuffer, { filename: 'silent.wav', contentType: 'audio/wav' });

    expect(res.status).toBe(422);
    expect(res.body).toHaveProperty('error', 'EXTRACTION_FAILED');
    expect(res.body).toHaveProperty('message');
  });
});

// ---------------------------------------------------------------------------
// 4. Bedrock SDK error → HTTP 502
// ---------------------------------------------------------------------------
describe('Bedrock SDK error handling', () => {
  test('Bedrock throwing AppError(502) returns HTTP 502', async () => {
    // Temporarily override the bedrockService.analyze for this test
    jest.resetModules();
    process.env.BEDROCK_MOCK = 'true';

    const { AppError } = require('../../src/errors/AppError');

    jest.doMock('../../src/services/bedrockService', () => ({
      analyze: jest.fn().mockRejectedValue(
        new AppError('Bedrock connection failed', 502, 'UPSTREAM_ERROR')
      ),
    }));

    // Re-require app with the mocked bedrockService
    const freshApp = require('../../src/app');

    const res = await request(freshApp)
      .post('/analyze/text')
      .set('Content-Type', 'application/json')
      .send({ text: 'Trigger upstream error simulation' });

    expect(res.status).toBe(502);
    expect(res.body).toHaveProperty('message');
    expect(res.body).toHaveProperty('error');

    jest.dontMock('../../src/services/bedrockService');
  });
});

// ---------------------------------------------------------------------------
// 5. GET /health in mock mode
// ---------------------------------------------------------------------------
describe('GET /health', () => {
  test('returns HTTP 200 with status: ok and numeric uptime', async () => {
    const res = await request(app).get('/health');

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('status', 'ok');
    expect(typeof res.body.uptime).toBe('number');
    expect(res.body.uptime).toBeGreaterThanOrEqual(0);
  });

  test('in BEDROCK_MOCK=true mode does NOT include bedrockReachable field', async () => {
    const res = await request(app).get('/health');

    expect(res.status).toBe(200);
    expect(res.body).not.toHaveProperty('bedrockReachable');
  });
});
