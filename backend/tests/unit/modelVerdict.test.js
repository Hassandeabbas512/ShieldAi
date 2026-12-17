'use strict';

/**
 * The deployed ShieldAI model decides the verdict.
 *
 * When SHIELDAI_URL is set:
 *  - the attack type and percentage come from the model, never from Claude
 *  - Claude is only asked to explain attacks (not safe content)
 *  - if Claude fails, a template explanation is used and the verdict is kept
 *  - if the model is unreachable, the request fails with HTTP 503
 */

const nock = require('nock');

const mockSend = jest.fn();
jest.mock('@aws-sdk/client-bedrock-runtime', () => ({
  BedrockRuntimeClient: jest.fn().mockImplementation(() => ({ send: mockSend })),
  InvokeModelCommand: jest.fn().mockImplementation((input) => input),
}));

const MODEL = 'http://model.test';

/** Wraps a JSON object in the Bedrock/Claude response envelope. */
function claudeReply(obj) {
  return {
    body: Buffer.from(JSON.stringify({ content: [{ type: 'text', text: JSON.stringify(obj) }] })),
  };
}

let analyze;
let AppError;

beforeAll(() => {
  nock.disableNetConnect();
});

afterAll(() => {
  nock.enableNetConnect();
});

beforeEach(() => {
  jest.resetModules();
  mockSend.mockReset();
  nock.cleanAll();
  process.env.SHIELDAI_URL = MODEL;
  delete process.env.SHELDAI_URL;
  delete process.env.ML_SERVICE_URL;
  process.env.BEDROCK_MOCK = 'false';
  ({ analyze } = require('../../src/services/bedrockService'));
  ({ AppError } = require('../../src/errors/AppError'));
});

afterEach(() => {
  delete process.env.SHIELDAI_URL;
  delete process.env.SHELDAI_URL;
  process.env.BEDROCK_MOCK = 'true';
});

test('label and percentage come from the model even if Claude disagrees', async () => {
  nock(MODEL).post('/classify').reply(200, { label: 'otp_theft', confidence: 0.912 });
  mockSend.mockResolvedValue(claudeReply({
    threatLevel: 'low', confidenceScore: 5, attackType: 'Nothing',
    techniques: [{ name: 'Urgency', description: 'Says "right now".' }],
    explanation: 'Asks for the OTP code.',
    recommendations: ['Never share OTP codes.'],
    summary: 'OTP request.',
  }));

  const result = await analyze('text', 'Send me your OTP now');

  expect(result.confidenceScore).toBe(91);
  expect(result.attackType).toBe('OTP / Credential Theft');
  expect(result.threatLevel).toBe('high');
  expect(result.techniques[0].name).toBe('Urgency');
  expect(result.explanation).toBe('Asks for the OTP code.');
  expect(mockSend).toHaveBeenCalledTimes(1);
});

test('attack below 80% confidence is medium risk', async () => {
  nock(MODEL).post('/classify').reply(200, { label: 'job_scam', confidence: 0.64 });
  mockSend.mockResolvedValue(claudeReply({
    techniques: [{ name: 'Reward / Greed', description: 'Promises a high salary.' }],
    explanation: 'Asks for a fee.', recommendations: ['Do not pay.'], summary: 'Job scam.',
  }));
  const result = await analyze('text', 'Job offer, pay fee');
  expect(result.threatLevel).toBe('medium');
  expect(result.confidenceScore).toBe(64);
});

test('safe content does not call Claude', async () => {
  nock(MODEL).post('/classify').reply(200, { label: 'legitimate', confidence: 0.97, is_threat: false });
  const result = await analyze('text', 'See you at 5');
  expect(result.threatLevel).toBe('low');
  expect(result.confidenceScore).toBe(97);
  expect(result.attackType).toBe('No threat detected');
  expect(mockSend).not.toHaveBeenCalled();
});

test('unsure safe result is medium risk', async () => {
  nock(MODEL).post('/classify').reply(200, { label: 'safe', confidence: 0.52 });
  const result = await analyze('text', 'hmm');
  expect(result.threatLevel).toBe('medium');
  expect(result.confidenceScore).toBe(52);
});

test('if Claude fails, the model verdict is kept with a template explanation', async () => {
  nock(MODEL).post('/classify').reply(200, { label: 'delivery_parcel', confidence: 0.88 });
  mockSend.mockRejectedValue(new Error('throttled'));
  const result = await analyze('text', 'Pay Rs 250 for your parcel');
  expect(result.confidenceScore).toBe(88);
  expect(result.attackType).toBe('Delivery / Parcel Scam');
  expect(result.explanation).toMatch(/88% confidence/);
  expect(result.recommendations.length).toBeGreaterThan(0);
});

test('mock mode still uses the real model, but skips Claude', async () => {
  process.env.BEDROCK_MOCK = 'true';
  nock(MODEL).post('/classify').reply(200, { label: 'prize_lottery', confidence: 0.83 });
  const result = await analyze('text', 'You won a car');
  expect(result.confidenceScore).toBe(83);
  expect(result.attackType).toBe('Prize / Lottery Scam');
  expect(mockSend).not.toHaveBeenCalled();
});

test('percentages given as 0-100 are handled', async () => {
  nock(MODEL).post('/classify').reply(200, { label: 'phishing', confidence: 76.4 });
  mockSend.mockRejectedValue(new Error('off'));
  const result = await analyze('text', 'x');
  expect(result.confidenceScore).toBe(76);
});

test('unknown labels are shown in a readable form', async () => {
  nock(MODEL).post('/classify').reply(200, { label: 'romance_scam', confidence: 0.9 });
  mockSend.mockRejectedValue(new Error('off'));
  const result = await analyze('text', 'x');
  expect(result.attackType).toBe('Romance Scam');
});

test('model error responds 503 and Claude is never used to guess', async () => {
  nock(MODEL).post('/classify').reply(500, { detail: 'boom' });
  await expect(analyze('text', 'x')).rejects.toMatchObject({ statusCode: 503, errorType: 'MODEL_UNAVAILABLE' });
  expect(mockSend).not.toHaveBeenCalled();
});

test('the old misspelled SHELDAI_URL setting still works', async () => {
  delete process.env.SHIELDAI_URL;
  process.env.SHELDAI_URL = MODEL;
  jest.resetModules();
  ({ analyze } = require('../../src/services/bedrockService'));
  nock(MODEL).post('/classify').reply(200, { label: 'legitimate', confidence: 0.9 });
  const result = await analyze('text', 'hello');
  expect(result.confidenceScore).toBe(90);
});

test('full /classify URL in the setting is used as-is', async () => {
  process.env.SHIELDAI_URL = `${MODEL}/classify`;
  nock(MODEL).post('/classify').reply(200, { label: 'legitimate', confidence: 0.99 });
  const result = await analyze('text', 'hello');
  expect(result.confidenceScore).toBe(99);
});

// ---------------------------------------------------------------------------
// Connection robustness and diagnosis
// ---------------------------------------------------------------------------

describe('model connection', () => {
  afterEach(() => {
    delete process.env.SHIELDAI_API_KEY;
  });

  test('API key is trimmed (spaces, line breaks, quotes) and sent as x-api-key', async () => {
    process.env.SHIELDAI_API_KEY = '  "abc123"\n';
    nock(MODEL, { reqheaders: { 'x-api-key': 'abc123' } })
      .post('/classify').reply(200, { label: 'legitimate', confidence: 0.9 });
    const result = await analyze('text', 'hello');
    expect(result.confidenceScore).toBe(90);
  });

  test('audio is sent with channel "call", text with "sms"', async () => {
    let seen = [];
    nock(MODEL).post('/classify', (b) => { seen.push(b.channel); return true; })
      .times(2).reply(200, { label: 'legitimate', confidence: 0.9 });
    await analyze('audio', 'hello');
    await analyze('text', 'hello');
    expect(seen).toEqual(['call', 'sms']);
  });

  test('401 from the model becomes 503 MODEL_UNAVAILABLE', async () => {
    nock(MODEL).post('/classify').reply(401, { detail: 'wrong or missing x-api-key' });
    await expect(analyze('text', 'x')).rejects.toMatchObject({ statusCode: 503 });
  });

  test('a 500 is retried once', async () => {
    nock(MODEL).post('/classify').reply(500, 'boom');
    nock(MODEL).post('/classify').reply(200, { label: 'legitimate', confidence: 0.95 });
    const result = await analyze('text', 'x');
    expect(result.confidenceScore).toBe(95);
  });
});

describe('reply shapes', () => {
  const { parseReply } = require('../../src/services/mlService');

  test('prediction + score', () => {
    expect(parseReply({ prediction: 'otp_theft', score: 0.8 })).toMatchObject({ label: 'otp_theft', confidence: 0.8, is_threat: true });
  });
  test('score table only', () => {
    expect(parseReply({ scores: { safe: 0.1, job_scam: 0.7, prize: 0.2 } })).toMatchObject({ label: 'job_scam', confidence: 0.7 });
  });
  test('wrapped in result', () => {
    expect(parseReply({ result: { label: 'safe', probability: 88 } })).toMatchObject({ label: 'safe', confidence: 0.88, is_threat: false });
  });
  test('binary is_scam + confidence', () => {
    expect(parseReply({ is_scam: true, confidence: 0.91 })).toMatchObject({ label: 'scam', confidence: 0.91, is_threat: true });
  });
  test('unreadable reply', () => {
    expect(parseReply({ hello: 'world' })).toBeNull();
  });
});

describe('GET /health/model diagnosis', () => {
  test('reports a rejected key without revealing it', async () => {
    process.env.SHIELDAI_API_KEY = 'secret-key-123';
    jest.resetModules();
    const { diagnose } = require('../../src/services/mlService');
    nock(MODEL).post('/classify').reply(401, { detail: 'wrong key secret-key-123' });
    const d = await diagnose();
    expect(d.ok).toBe(false);
    expect(d.httpStatus).toBe(401);
    expect(d.problem).toMatch(/rejected the API key/);
    expect(d.apiKeyLength).toBe(14);
    expect(JSON.stringify(d)).not.toContain('secret-key-123');
    delete process.env.SHIELDAI_API_KEY;
  });

  test('reports success', async () => {
    jest.resetModules();
    const { diagnose } = require('../../src/services/mlService');
    nock(MODEL).post('/classify').reply(200, { label: 'otp_theft', confidence: 0.9 });
    const d = await diagnose();
    expect(d.ok).toBe(true);
    expect(d.understoodAs.label).toBe('otp_theft');
  });
});
