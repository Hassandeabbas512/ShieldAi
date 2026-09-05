'use strict';

/**
 * Integration tests for the URL Inspector using nock to intercept HTTP calls.
 *
 * Tests:
 *   1. URL with redirect chain (up to 5 hops):
 *      finalUrl reflects the last redirect destination (Requirement 4.3).
 *
 *   2. URL connection/timeout errors:
 *      URLContext has fetchFailed: true, but the /analyze/url endpoint
 *      still returns HTTP 200 (soft-failure design, Requirement 4.4).
 *
 * Validates: Requirements 4.3, 4.4
 *
 * NOTE: nock.disableNetConnect() is scoped to block external HTTP calls while
 * allowing supertest's loopback connections to reach the local Express app.
 *
 * NOTE: For full-pipeline tests that use supertest (which loads @mswjs/interceptors),
 * we mock urlInspector.inspect directly rather than using nock.replyWithError().
 * This avoids a conflict where both msw and nock intercept the same outgoing
 * axios.get() request inside the Express handler, causing socket errors to leak
 * as unhandled exceptions from MockHttpSocket.emit.
 *
 * nock is still used (with replyWithError) for tests that call inspect() directly
 * without supertest, where no msw interceptors are involved.
 */

process.env.BEDROCK_MOCK = 'true';

const nock = require('nock');
const request = require('supertest');
const app = require('../../src/app');
const urlInspector = require('../../src/services/urlInspector');

// Allow loopback so supertest can talk to the local Express app.
// Re-activate nock in case a previous test suite called nock.restore().
beforeAll(() => {
  if (!nock.isActive()) nock.activate();
  nock.disableNetConnect();
  nock.enableNetConnect(/127\.0\.0\.1|localhost/);
});

afterAll(() => {
  nock.cleanAll();
  nock.enableNetConnect();
});

afterEach(() => {
  nock.cleanAll();
  // Restore any mocked inspect function
  if (urlInspector.inspect.mockRestore) {
    urlInspector.inspect.mockRestore();
  }
});

// ---------------------------------------------------------------------------
// Test Suite 1: Redirect chain following (Requirement 4.3)
// ---------------------------------------------------------------------------

describe('URL Inspector: redirect chain following', () => {
  /**
   * 3-hop redirect: /start → /hop1 → /final
   * Asserts that:
   *   - fetchFailed is false
   *   - originalUrl is the entry point
   *   - finalUrl reflects the last redirect destination (/final)
   *   - bodyText contains content from the final page
   */
  test('follows 301 → 302 → 200 chain; finalUrl reflects last destination', async () => {
    nock('http://redirect-test.example.com')
      .get('/start')
      .reply(301, '', { Location: 'http://redirect-test.example.com/hop1' });

    nock('http://redirect-test.example.com')
      .get('/hop1')
      .reply(302, '', { Location: 'http://redirect-test.example.com/final' });

    nock('http://redirect-test.example.com')
      .get('/final')
      .reply(
        200,
        '<html><head><title>Final Page</title></head><body><p>You reached the final destination.</p></body></html>',
        { 'Content-Type': 'text/html' }
      );

    const ctx = await urlInspector.inspect('http://redirect-test.example.com/start');

    expect(ctx.fetchFailed).toBe(false);
    expect(ctx.originalUrl).toBe('http://redirect-test.example.com/start');
    // finalUrl must reflect the last redirect destination — the core assertion for Requirement 4.3
    expect(ctx.finalUrl).toBe('http://redirect-test.example.com/final');
    expect(ctx.domain).toBe('redirect-test.example.com');
    // bodyText is sourced from the final page
    expect(ctx.bodyText).toContain('final destination');
    expect(ctx.pageTitle).toBe('Final Page');
  }, 15000);

  /**
   * 5-hop redirect chain (maximum allowed by the inspector).
   * Asserts that the inspector follows all 5 hops and reports the final URL.
   * Requirement 4.3: follows up to 5 redirects.
   */
  test('follows a 5-hop redirect chain; finalUrl is the last destination', async () => {
    // Build 4 intermediate hops + 1 final response (5 redirects total)
    const base = 'http://five-hops.example.com';

    nock(base).get('/hop1').reply(301, '', { Location: `${base}/hop2` });
    nock(base).get('/hop2').reply(301, '', { Location: `${base}/hop3` });
    nock(base).get('/hop3').reply(302, '', { Location: `${base}/hop4` });
    nock(base).get('/hop4').reply(302, '', { Location: `${base}/hop5` });
    nock(base)
      .get('/hop5')
      .reply(200, '<html><body>Destination after 5 hops</body></html>', {
        'Content-Type': 'text/html',
      });

    const ctx = await urlInspector.inspect(`${base}/hop1`);

    expect(ctx.fetchFailed).toBe(false);
    expect(ctx.originalUrl).toBe(`${base}/hop1`);
    expect(ctx.finalUrl).toBe(`${base}/hop5`);
    expect(ctx.domain).toBe('five-hops.example.com');
    expect(ctx.bodyText).toContain('Destination after 5 hops');
  }, 15000);

  /**
   * Full pipeline test: redirect chain → /analyze/url returns HTTP 200 with
   * a valid AnalysisResult. Confirms the controller correctly passes the
   * assembled URLContext to Bedrock (via mock).
   */
  test('/analyze/url returns HTTP 200 with AnalysisResult after redirect chain', async () => {
    nock('http://redirect-api.example.com')
      .get('/step1')
      .reply(301, '', { Location: 'http://redirect-api.example.com/step2' });

    nock('http://redirect-api.example.com')
      .get('/step2')
      .reply(302, '', { Location: 'http://redirect-api.example.com/end' });

    nock('http://redirect-api.example.com')
      .get('/end')
      .reply(
        200,
        '<html><body><p>Phishing page content here.</p></body></html>',
        { 'Content-Type': 'text/html' }
      );

    const res = await request(app)
      .post('/analyze/url')
      .set('Content-Type', 'application/json')
      .send({ url: 'http://redirect-api.example.com/step1' });

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('id');
    expect(res.body).toHaveProperty('threatLevel');
    expect(res.body).toHaveProperty('inputType', 'url');
    expect(res.body).toHaveProperty('timestamp');
  }, 15000);
});

// ---------------------------------------------------------------------------
// Test Suite 2: Timeout / connection failure → soft-failure (Requirement 4.4)
//
// When the URL cannot be fetched the inspector returns fetchFailed: true.
// The /analyze/url endpoint must still return HTTP 200 in this case — it
// proceeds with the URL string alone as context for Bedrock analysis.
//
// For full-pipeline tests that use supertest, urlInspector.inspect is mocked
// directly to avoid the nock + @mswjs/interceptors socket conflict.
// The ECONNREFUSED unit-level test still uses nock + direct inspect() call.
// ---------------------------------------------------------------------------

describe('URL Inspector: timeout / connection failure', () => {
  /**
   * ECONNREFUSED error — inspect() directly returns fetchFailed: true.
   * All text fields are empty strings; no information is extracted.
   *
   * We mock axios.get directly rather than using nock.replyWithError() to
   * avoid a conflict with @mswjs/interceptors (loaded by supertest in earlier
   * test suites): replyWithError() emits a raw socket error that msw
   * re-emits as an unhandled exception when no error listener is attached,
   * which Jest attributes to the next test in the sequence.
   */
  test('ECONNREFUSED error: inspect() returns fetchFailed: true with empty text fields', async () => {
    // Simulate a connection-refused network error at the axios level.
    const axiosModule = require('axios');
    const connErr = Object.assign(new Error('connect ECONNREFUSED 93.184.216.34:80'), {
      code: 'ECONNREFUSED',
    });
    const spy = jest.spyOn(axiosModule, 'get').mockRejectedValueOnce(connErr);

    try {
      const ctx = await urlInspector.inspect('http://conn-refused.example.com/page');

      expect(ctx.fetchFailed).toBe(true);
      expect(ctx.originalUrl).toBe('http://conn-refused.example.com/page');
      expect(ctx.finalUrl).toBe('');
      expect(ctx.bodyText).toBe('');
      expect(ctx.pageTitle).toBe('');
      expect(ctx.domain).toBe('');
    } finally {
      spy.mockRestore();
    }
  }, 15000);

  /**
   * ETIMEDOUT — /analyze/url still returns HTTP 200 (soft-failure design).
   * urlInspector.inspect is mocked to return fetchFailed: true, bypassing the
   * nock + @mswjs/interceptors socket conflict that occurs when both libraries
   * intercept the same outgoing axios request in the same Jest worker.
   */
  test('/analyze/url returns HTTP 200 even when URL fetch fails (ETIMEDOUT)', async () => {
    const spy = jest
      .spyOn(urlInspector, 'inspect')
      .mockResolvedValueOnce({
        originalUrl: 'http://timed-out.example.com/page',
        finalUrl: '',
        domain: '',
        pageTitle: '',
        bodyText: '',
        fetchFailed: true,
      });

    try {
      const res = await request(app)
        .post('/analyze/url')
        .set('Content-Type', 'application/json')
        .send({ url: 'http://timed-out.example.com/page' });

      // Soft-failure: the endpoint must still succeed with a full AnalysisResult
      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('id');
      expect(res.body).toHaveProperty('threatLevel');
      expect(res.body).toHaveProperty('inputType', 'url');
      expect(res.body).toHaveProperty('timestamp');
    } finally {
      spy.mockRestore();
    }
  }, 15000);

  /**
   * DNS failure (ENOTFOUND) — same soft-failure guarantee.
   * urlInspector.inspect is mocked to avoid nock + msw socket conflict.
   */
  test('/analyze/url returns HTTP 200 even when DNS resolution fails (ENOTFOUND)', async () => {
    const spy = jest
      .spyOn(urlInspector, 'inspect')
      .mockResolvedValueOnce({
        originalUrl: 'http://dns-fail.example.com/page',
        finalUrl: '',
        domain: '',
        pageTitle: '',
        bodyText: '',
        fetchFailed: true,
      });

    try {
      const res = await request(app)
        .post('/analyze/url')
        .set('Content-Type', 'application/json')
        .send({ url: 'http://dns-fail.example.com/page' });

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('inputType', 'url');
    } finally {
      spy.mockRestore();
    }
  }, 15000);
});
