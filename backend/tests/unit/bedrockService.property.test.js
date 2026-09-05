'use strict';

/**
 * Property-based tests for the Bedrock Service.
 *
 * Feature: backend-api, Property 8: Missing Bedrock fields → BedrockParseError
 * Feature: backend-api, Property 9: Prompt construction always includes JSON schema instructions
 *
 * Validates: Requirements 5.2, 5.3, 5.4
 */

const fc = require('fast-check');

// ---------------------------------------------------------------------------
// Mock the AWS SDK before requiring the service so the module under test
// picks up the mock on load.  We expose a `mockSend` jest.fn() that each test
// can configure independently.
// ---------------------------------------------------------------------------
const mockSend = jest.fn();

jest.mock('@aws-sdk/client-bedrock-runtime', () => {
  return {
    BedrockRuntimeClient: jest.fn().mockImplementation(() => ({
      send: mockSend,
    })),
    InvokeModelCommand: jest.fn().mockImplementation((input) => input),
  };
});

const { analyze } = require('../../src/services/bedrockService');
const { BedrockParseError } = require('../../src/errors/AppError');

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const ALL_REQUIRED_FIELDS = [
  'threatLevel',
  'confidenceScore',
  'attackType',
  'techniques',
  'explanation',
  'recommendations',
  'summary',
];

/**
 * Builds a fully valid Claude response object (all 7 required fields present
 * and correctly typed).  Used as the base for Property 8 omission tests and
 * as the return value for Property 9 prompt-inspection tests.
 */
function buildValidClaudeResponse() {
  return {
    threatLevel: 'high',
    confidenceScore: 85,
    attackType: 'Phishing',
    techniques: [{ name: 'Urgency', description: 'Creates artificial time pressure.' }],
    explanation: 'This is a test explanation.',
    recommendations: ['Do not click links.'],
    summary: 'Suspicious phishing attempt detected.',
  };
}

/**
 * Wraps an inner JSON payload in the Claude Messages API envelope that
 * `bedrockService` expects: { content: [{ type: 'text', text: '<JSON>' }] }
 *
 * @param {object} innerObject - The object Claude is supposed to have returned
 * @returns {Buffer} - A Uint8Array-compatible buffer encoding the envelope
 */
function buildSdkResponseBody(innerObject) {
  const envelope = {
    content: [{ type: 'text', text: JSON.stringify(innerObject) }],
  };
  return Buffer.from(JSON.stringify(envelope));
}

/**
 * Configures `mockSend` to return a fabricated SDK response whose body
 * encodes the given inner object.
 *
 * @param {object} innerObject
 */
function mockSdkResponse(innerObject) {
  mockSend.mockResolvedValueOnce({ body: buildSdkResponseBody(innerObject) });
}

// ---------------------------------------------------------------------------
// Setup: force live path (BEDROCK_MOCK=false) for all tests in this file.
// Each test controls the mock SDK response via `mockSend`.
// ---------------------------------------------------------------------------
beforeAll(() => {
  process.env.BEDROCK_MOCK = 'false';
  // Provide dummy env vars so the client initialises without throwing
  process.env.AWS_REGION = 'us-east-1';
  process.env.AWS_ACCESS_KEY_ID = 'test-key';
  process.env.AWS_SECRET_ACCESS_KEY = 'test-secret';
  process.env.BEDROCK_MODEL_ID = 'anthropic.claude-3-5-sonnet-20241022-v2:0';
});

afterAll(() => {
  process.env.BEDROCK_MOCK = 'true';
  delete process.env.AWS_REGION;
  delete process.env.AWS_ACCESS_KEY_ID;
  delete process.env.AWS_SECRET_ACCESS_KEY;
  delete process.env.BEDROCK_MODEL_ID;
});

afterEach(() => {
  mockSend.mockReset();
});

// ---------------------------------------------------------------------------
// Property 8: Missing Bedrock fields → BedrockParseError
// ---------------------------------------------------------------------------
// Feature: backend-api, Property 8: Missing Bedrock fields → BedrockParseError
describe('Property 8 — Missing Bedrock fields → BedrockParseError', () => {
  test(
    'analyze() throws BedrockParseError when at least one required field is absent',
    async () => {
      await fc.assert(
        fc.asyncProperty(
          // Pick a non-empty subset of fields to omit (at least 1 must be missing)
          fc.subarray(ALL_REQUIRED_FIELDS, { minLength: 1, maxLength: ALL_REQUIRED_FIELDS.length }),
          async (fieldsToOmit) => {
            // Build a valid base response then delete the chosen fields
            const incompleteResponse = buildValidClaudeResponse();
            for (const field of fieldsToOmit) {
              delete incompleteResponse[field];
            }

            mockSdkResponse(incompleteResponse);

            await expect(analyze('text', 'test content')).rejects.toBeInstanceOf(BedrockParseError);
          },
        ),
        { numRuns: 100 },
      );
    },
  );

  test(
    'analyze() throws BedrockParseError when each individual required field is missing',
    async () => {
      for (const field of ALL_REQUIRED_FIELDS) {
        const incompleteResponse = buildValidClaudeResponse();
        delete incompleteResponse[field];

        mockSdkResponse(incompleteResponse);

        await expect(analyze('text', `testing missing field: ${field}`)).rejects.toBeInstanceOf(
          BedrockParseError,
        );
      }
    },
  );

  test(
    'analyze() does NOT throw when all required fields are present',
    async () => {
      mockSdkResponse(buildValidClaudeResponse());

      const result = await analyze('text', 'test content');
      expect(result).toHaveProperty('threatLevel');
      expect(result).toHaveProperty('confidenceScore');
    },
  );

  test(
    'analyze() throws BedrockParseError for completely empty response object',
    async () => {
      mockSdkResponse({});
      await expect(analyze('text', 'test content')).rejects.toBeInstanceOf(BedrockParseError);
    },
  );
});

// ---------------------------------------------------------------------------
// Property 9: Prompt construction always includes JSON schema instructions
// ---------------------------------------------------------------------------
// Feature: backend-api, Property 9: Prompt construction always includes JSON schema instructions
describe('Property 9 — Prompt construction always includes JSON schema instructions', () => {
  test(
    'system prompt contains JSON schema instructions for any (inputType, extractedContent) pair',
    async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.constantFrom('text', 'image', 'audio', 'url'),
          fc.string(),
          async (inputType, extractedContent) => {
            // Reset and configure a valid mock response so analyze() succeeds
            mockSend.mockReset();
            mockSdkResponse(buildValidClaudeResponse());

            await analyze(inputType, extractedContent);

            // Retrieve the InvokeModelCommand argument passed to send()
            expect(mockSend).toHaveBeenCalledTimes(1);
            const commandInput = mockSend.mock.calls[0][0];

            // The body is a JSON string — parse it to inspect the prompt
            const requestBody = JSON.parse(commandInput.body);

            expect(typeof requestBody.system).toBe('string');
            const systemPrompt = requestBody.system;

            // The system prompt must include key JSON schema identifiers —
            // these assertions verify Property 9 (explicit JSON schema instruction).
            expect(systemPrompt).toContain('"threatLevel"');
            expect(systemPrompt).toContain('"confidenceScore"');
            expect(systemPrompt).toContain('"attackType"');
            expect(systemPrompt).toContain('"techniques"');
            expect(systemPrompt).toContain('"explanation"');
            expect(systemPrompt).toContain('"recommendations"');
            expect(systemPrompt).toContain('"summary"');

            // Must instruct Claude to respond only with JSON
            expect(systemPrompt.toLowerCase()).toMatch(/json/);

            // Must include the allowed threatLevel values
            expect(systemPrompt).toContain('"high"');
            expect(systemPrompt).toContain('"medium"');
            expect(systemPrompt).toContain('"low"');
          },
        ),
        { numRuns: 100 },
      );
    },
  );

  test(
    'user message includes a descriptive input channel label for each supported inputType',
    async () => {
      // Map each inputType to the expected label substring the service uses.
      // The service translates raw inputTypes to human-readable channel descriptions.
      const expectedLabelFragments = {
        text: 'sms',          // "SMS / Email / Direct Message (text)"
        image: 'screenshot',  // "Screenshot (text extracted via OCR)"
        audio: 'call',        // "Call Recording (transcript via speech-to-text)"
        url: 'url',           // "URL (page content via web inspection)"
      };

      for (const inputType of Object.keys(expectedLabelFragments)) {
        mockSend.mockReset();
        mockSdkResponse(buildValidClaudeResponse());

        await analyze(inputType, 'sample content for channel label test');

        const commandInput = mockSend.mock.calls[0][0];
        const requestBody = JSON.parse(commandInput.body);

        // Messages array must contain a user message
        expect(Array.isArray(requestBody.messages)).toBe(true);
        const userMessage = requestBody.messages.find((m) => m.role === 'user');
        expect(userMessage).toBeDefined();
        expect(typeof userMessage.content).toBe('string');

        // The user message must include the expected channel-specific label fragment
        expect(userMessage.content.toLowerCase()).toContain(expectedLabelFragments[inputType]);
      }
    },
  );

  test(
    'prompt body uses the Claude Messages API format (anthropic_version, max_tokens, system, messages)',
    async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.constantFrom('text', 'image', 'audio', 'url'),
          fc.string({ minLength: 1 }),
          async (inputType, content) => {
            mockSend.mockReset();
            mockSdkResponse(buildValidClaudeResponse());

            await analyze(inputType, content);

            const commandInput = mockSend.mock.calls[0][0];
            const requestBody = JSON.parse(commandInput.body);

            // Required Claude Messages API fields
            expect(requestBody).toHaveProperty('anthropic_version');
            expect(requestBody).toHaveProperty('max_tokens');
            expect(requestBody).toHaveProperty('system');
            expect(requestBody).toHaveProperty('messages');
            expect(Array.isArray(requestBody.messages)).toBe(true);
          },
        ),
        { numRuns: 50 },
      );
    },
  );
});
