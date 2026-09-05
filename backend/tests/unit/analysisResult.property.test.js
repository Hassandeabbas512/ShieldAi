'use strict';

/**
 * Property-based tests for the Analysis Result factory utility.
 *
 * Feature: backend-api, Property 10: Confidence score is always clamped to [0, 100]
 * Feature: backend-api, Property 11: Every Analysis_Result has a unique UUID
 *
 * Validates: Requirements 6.3, 6.4
 */

const fc = require('fast-check');
const { buildAnalysisResult } = require('../../src/utils/analysisResult');

/**
 * Builds a minimal valid partial object (as returned by the Bedrock service)
 * with the given confidenceScore so we can isolate clamping behaviour.
 */
function makePartial(confidenceScore) {
  return {
    threatLevel: 'medium',
    confidenceScore,
    attackType: 'Phishing',
    techniques: [{ name: 'Urgency', description: 'Creates a false sense of urgency' }],
    explanation: 'This is a test explanation.',
    recommendations: ['Do not click links'],
    summary: 'Suspicious message detected.',
  };
}

// ---------------------------------------------------------------------------
// Property 10: Confidence score is always clamped to [0, 100]
// ---------------------------------------------------------------------------
// Feature: backend-api, Property 10: Confidence score is always clamped to [0, 100]
describe('Property 10 — Confidence score is always clamped to [0, 100]', () => {
  test('confidenceScore in the output is always an integer in [0, 100] for any raw integer input', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: -1000, max: 1000 }),
        (rawScore) => {
          const result = buildAnalysisResult(makePartial(rawScore), 'text');

          // Must be a number
          expect(typeof result.confidenceScore).toBe('number');

          // Must be within bounds
          expect(result.confidenceScore).toBeGreaterThanOrEqual(0);
          expect(result.confidenceScore).toBeLessThanOrEqual(100);
        },
      ),
    );
  });

  test('negative values are always clamped to 0', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: -1000, max: -1 }),
        (rawScore) => {
          const result = buildAnalysisResult(makePartial(rawScore), 'text');
          expect(result.confidenceScore).toBe(0);
        },
      ),
    );
  });

  test('values above 100 are always clamped to 100', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 101, max: 1000 }),
        (rawScore) => {
          const result = buildAnalysisResult(makePartial(rawScore), 'text');
          expect(result.confidenceScore).toBe(100);
        },
      ),
    );
  });

  test('values already in [0, 100] are preserved exactly', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: 100 }),
        (rawScore) => {
          const result = buildAnalysisResult(makePartial(rawScore), 'text');
          expect(result.confidenceScore).toBe(rawScore);
        },
      ),
    );
  });
});

// ---------------------------------------------------------------------------
// Property 11: Every Analysis_Result has a unique UUID
// ---------------------------------------------------------------------------
// Feature: backend-api, Property 11: Every Analysis_Result has a unique UUID
describe('Property 11 — Every Analysis_Result has a unique UUID', () => {
  test('all id values are distinct when buildAnalysisResult is called multiple times', () => {
    fc.assert(
      fc.property(
        // Generate N arbitrary items to drive N calls — min 2 to make uniqueness meaningful
        fc.array(fc.anything(), { minLength: 2, maxLength: 50 }),
        (items) => {
          const results = items.map(() => buildAnalysisResult(makePartial(50), 'text'));
          const ids = results.map((r) => r.id);
          const uniqueIds = new Set(ids);

          expect(uniqueIds.size).toBe(ids.length);
        },
      ),
    );
  });

  test('id field is a valid UUID v4 string', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 20 }),
        (count) => {
          const uuidV4Regex =
            /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

          for (let i = 0; i < count; i++) {
            const result = buildAnalysisResult(makePartial(50), 'text');
            expect(result.id).toMatch(uuidV4Regex);
          }
        },
      ),
    );
  });

  test('timestamp is a valid ISO 8601 UTC string', () => {
    fc.assert(
      fc.property(
        fc.constantFrom('text', 'image', 'audio', 'url'),
        (inputType) => {
          const result = buildAnalysisResult(makePartial(50), inputType);

          expect(typeof result.timestamp).toBe('string');
          // ISO 8601 UTC ends with 'Z'
          expect(result.timestamp).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d+Z$/);
          // Must parse to a valid Date
          expect(Number.isNaN(new Date(result.timestamp).getTime())).toBe(false);
        },
      ),
    );
  });

  test('inputType is passed through unchanged', () => {
    fc.assert(
      fc.property(
        fc.constantFrom('text', 'image', 'audio', 'url'),
        (inputType) => {
          const result = buildAnalysisResult(makePartial(50), inputType);
          expect(result.inputType).toBe(inputType);
        },
      ),
    );
  });
});
