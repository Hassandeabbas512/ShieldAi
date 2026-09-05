'use strict';

/**
 * Property-based tests for the URL Inspector service.
 *
 * Feature: backend-api, Property 7: URL Inspector context assembly respects the 2,000 character limit
 *
 * Validates: Requirements 4.5
 */

// nock must be required before axios to ensure interceptors are registered.
const nock = require('nock');
const fc = require('fast-check');
const { inspect } = require('../../src/services/urlInspector');

// Ensure nock does not allow any real outbound HTTP calls during tests.
// Each test scope is cleaned up in afterEach so interceptors don't bleed across.
beforeAll(() => {
  nock.disableNetConnect();
});

afterAll(() => {
  nock.enableNetConnect();
});

afterEach(() => {
  nock.cleanAll();
});

// ---------------------------------------------------------------------------
// Property 7 — URL Inspector context assembly respects the 2,000 character limit
// Feature: backend-api, Property 7: URL Inspector context assembly respects the 2,000 character limit
// Validates: Requirements 4.5
// ---------------------------------------------------------------------------
describe('Property 7: URL Inspector body text is always ≤ 2,000 characters', () => {
  const TARGET_URL = 'http://example.com';
  const HOSTNAME = 'example.com';

  test('bodyText never exceeds 2,000 characters regardless of page body length', async () => {
    await fc.assert(
      fc.asyncProperty(
        // Synthetic page body — can be any string up to 100,000 characters,
        // including strings with HTML-like fragments, whitespace, etc.
        fc.string({ maxLength: 100000 }),
        async (bodyContent) => {
          // Wrap the generated content in a minimal HTML document so the
          // inspector processes it through its full extraction pipeline
          // (strip tags → collapse whitespace → truncate).
          const html = `<html><head><title>Test Page</title></head><body><p>${bodyContent}</p></body></html>`;

          // Intercept the GET request and return our synthetic HTML.
          nock(`http://${HOSTNAME}`)
            .get('/')
            .reply(200, html, { 'Content-Type': 'text/html' });

          const result = await inspect(TARGET_URL);

          expect(result.fetchFailed).toBe(false);
          expect(typeof result.bodyText).toBe('string');
          expect(result.bodyText.length).toBeLessThanOrEqual(2000);
        },
      ),
      { numRuns: 100 },
    );
  });

  test('bodyText length is exactly 2,000 when page body produces more than 2,000 visible characters', async () => {
    // Use a deterministic body that is guaranteed to exceed 2,000 chars
    // after tag stripping and whitespace collapse.
    const longBody = 'A'.repeat(10000);
    const html = `<html><body><p>${longBody}</p></body></html>`;

    nock(`http://${HOSTNAME}`)
      .get('/')
      .reply(200, html, { 'Content-Type': 'text/html' });

    const result = await inspect(TARGET_URL);

    expect(result.fetchFailed).toBe(false);
    expect(result.bodyText.length).toBe(2000);
  });

  test('bodyText is empty string when page body is empty', async () => {
    const html = '<html><body></body></html>';

    nock(`http://${HOSTNAME}`)
      .get('/')
      .reply(200, html, { 'Content-Type': 'text/html' });

    const result = await inspect(TARGET_URL);

    expect(result.fetchFailed).toBe(false);
    expect(result.bodyText).toBe('');
  });

  test('script and style content is excluded before the 2,000 char limit is applied', async () => {
    // Script/style blocks should be stripped before truncation, so the
    // bodyText cap applies only to visible text.
    const scriptContent = 'var x = ' + 'a'.repeat(5000) + ';';
    const visibleText = 'Visible content here.';
    const html = `<html><head><script>${scriptContent}</script><style>body{color:red;}</style></head><body><p>${visibleText}</p></body></html>`;

    nock(`http://${HOSTNAME}`)
      .get('/')
      .reply(200, html, { 'Content-Type': 'text/html' });

    const result = await inspect(TARGET_URL);

    expect(result.fetchFailed).toBe(false);
    // Script/style text must not appear in bodyText
    expect(result.bodyText).not.toContain('var x');
    // Visible text should be present
    expect(result.bodyText).toContain(visibleText);
    // Still within the hard cap
    expect(result.bodyText.length).toBeLessThanOrEqual(2000);
  });

  test('bodyText respects limit when body contains only whitespace and HTML tags', async () => {
    await fc.assert(
      fc.asyncProperty(
        // HTML-heavy strings that collapse down to little or no visible text
        fc.array(
          fc.constantFrom('<div>', '</div>', '<p>', '</p>', '<span>', '</span>', ' ', '\n', '\t'),
          { minLength: 1, maxLength: 500 },
        ),
        async (parts) => {
          const html = `<html><body>${parts.join('')}</body></html>`;

          nock(`http://${HOSTNAME}`)
            .get('/')
            .reply(200, html, { 'Content-Type': 'text/html' });

          const result = await inspect(TARGET_URL);

          expect(result.bodyText.length).toBeLessThanOrEqual(2000);
        },
      ),
      { numRuns: 50 },
    );
  });
});
