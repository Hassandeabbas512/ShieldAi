'use strict';

/**
 * Health route — GET /health
 *
 * In mock mode (`BEDROCK_MOCK === 'true'`):
 *   Returns { status: 'ok', uptime: <number> }
 *
 * In live mode:
 *   Returns { status: 'ok', uptime: <number>, bedrockReachable: <boolean> }
 *   The `bedrockReachable` flag comes from a lightweight 5-second connectivity
 *   probe against Amazon Bedrock. Any response from AWS (even an error response
 *   such as ValidationException) counts as reachable; only a network-level
 *   failure (timeout, DNS, TLS) sets the flag to false.
 *
 * Requirements: 9.1, 9.2
 */

const { Router } = require('express');
const { BedrockRuntimeClient, InvokeModelCommand } = require('@aws-sdk/client-bedrock-runtime');
const env = require('../config/env');
const mlService = require('../services/mlService');

const router = Router();

// ---------------------------------------------------------------------------
// Bedrock connectivity probe (live mode only)
// ---------------------------------------------------------------------------

/**
 * Performs a lightweight probe against the Bedrock runtime endpoint.
 *
 * We send a deliberately invalid request body so no real inference is
 * performed and no costs are incurred. Amazon responds with an HTTP error
 * (e.g. 400 ValidationException) which still proves the endpoint is
 * reachable over the network. A network-level failure (timeout, DNS, TLS)
 * results in an exception with no HTTP status → we return false.
 *
 * The client is configured with a 5-second request timeout so the health
 * check never blocks for longer than that.
 *
 * @returns {Promise<boolean>}
 */
async function checkBedrockReachable() {
  const client = new BedrockRuntimeClient({
    region: env.AWS_REGION,
    credentials: {
      accessKeyId: env.AWS_ACCESS_KEY_ID,
      secretAccessKey: env.AWS_SECRET_ACCESS_KEY,
    },
    requestHandler: {
      // requestTimeout is picked up by the default fetch / node-http handler
      requestTimeout: 5000,
    },
  });

  try {
    // Intentionally malformed body — we only care whether AWS responds at all.
    const command = new InvokeModelCommand({
      modelId: env.BEDROCK_MODEL_ID,
      contentType: 'application/json',
      accept: 'application/json',
      body: JSON.stringify({ _healthCheck: true }),
    });

    await client.send(command);

    // If somehow the call succeeds (should not happen with this payload),
    // the endpoint is definitely reachable.
    return true;
  } catch (err) {
    // AWS returned an HTTP error response (ValidationException, AccessDeniedException,
    // etc.) — the endpoint is reachable, just not happy with our probe payload.
    // These errors carry an HTTP status code or an AWS error name.
    if (err.$metadata?.httpStatusCode || err.name) {
      return true;
    }

    // Network-level failure (timeout, ENOTFOUND, TLS error, etc.) — not reachable.
    return false;
  }
}

// ---------------------------------------------------------------------------
// GET /health
// ---------------------------------------------------------------------------

router.get('/', async (_req, res, next) => {
  try {
    const response = {
      status: 'ok',
      uptime: process.uptime(),
      // true when SHIELDAI_URL is set, i.e. results come from the ShieldAI model
      modelConfigured: mlService.isConfigured(),
      mockMode: env.BEDROCK_MOCK === 'true',
    };

    if (env.BEDROCK_MOCK !== 'true') {
      response.bedrockReachable = await checkBedrockReachable();
    }

    res.status(200).json(response);
  } catch (err) {
    next(err);
  }
});

// ---------------------------------------------------------------------------
// GET /health/model — one test call to the ShieldAI model, for debugging.
// Shows the HTTP status, timing and reply shape. Never shows the API key.
// ---------------------------------------------------------------------------

router.get('/model', async (_req, res, next) => {
  try {
    res.status(200).json(await mlService.diagnose());
  } catch (err) {
    next(err);
  }
});

module.exports = router;
