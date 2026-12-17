'use strict';

/**
 * ML Service — client for the deployed ShieldAI classifier (XLM-R on Modal).
 *
 * The classifier is the source of truth for the verdict: its predicted label
 * and its probability for that label become the attack type and the
 * percentage shown in the app. Claude (Bedrock) is only used afterwards to
 * explain an attack in plain language.
 *
 * Settings (environment variables on Render):
 *   SHIELDAI_URL      Base URL of the model service, or the full /classify URL.
 *                     ML_SERVICE_URL and the old misspelling SHELDAI_URL also work.
 *   SHIELDAI_API_KEY  Key sent as "x-api-key" and "Authorization: Bearer".
 *                     SHIELD_API_KEY, MODAL_API_KEY and API_KEY are also read.
 *                     Spaces, line breaks and wrapping quotes are removed.
 *   ML_TIMEOUT_MS     How long to wait for the model (default 30000 ms, so a
 *                     sleeping Modal container has time to start).
 *
 * Request sent:  { text, channel, input_type }   channel: "call" for audio, else "sms"
 * Replies understood: { label, confidence } and common variations
 * (prediction / score / probability / all_scores / scores / probabilities /
 *  is_scam, optionally wrapped in { result: {...} }).
 */

const https = require('https');
const http  = require('http');
const { URL } = require('url');

/** Labels that mean "not an attack". Compared case-insensitively. */
const SAFE_LABELS = /^(legitimate|legit|safe|ham|none|benign|normal|genuine|real|not[_\s-]?(a[_\s-]?)?(scam|attack|threat|spam)|no[_\s-]?(scam|threat))$/i;

function cleanSecret(value) {
  return String(value || '')
    .trim()
    .replace(/^["'](.*)["']$/s, '$1')
    .trim();
}

function settings() {
  return {
    baseUrl: cleanSecret(process.env.SHIELDAI_URL || process.env.SHELDAI_URL || process.env.ML_SERVICE_URL)
      .replace(/\/+$/, ''),
    apiKey: cleanSecret(
      process.env.SHIELDAI_API_KEY ||
      process.env.SHIELD_API_KEY ||
      process.env.MODAL_API_KEY ||
      process.env.API_KEY
    ),
    timeoutMs: parseInt(process.env.ML_TIMEOUT_MS || '30000', 10) || 30000,
  };
}

/** Resolves the classify endpoint: honours a full URL or a bare base. */
function classifyUrl() {
  const { baseUrl } = settings();
  if (!baseUrl) return null;
  return /\/classify(\b|$)/.test(baseUrl) ? baseUrl : `${baseUrl}/classify`;
}

/** True when a model service address has been configured. */
function isConfigured() {
  return classifyUrl() !== null;
}

function isSafeLabel(label) {
  return SAFE_LABELS.test(String(label).trim());
}

/** "call" for audio transcripts, "sms" for everything else (the model's default). */
function channelFor(inputType) {
  return inputType === 'audio' ? 'call' : 'sms';
}

function toProbability(value) {
  if (value === null || value === undefined || value === '') return null;
  const n = Number(value);
  if (!isFinite(n)) return null;
  return n <= 1 ? n : n / 100;
}

function firstDefined(obj, keys) {
  for (const k of keys) {
    if (obj[k] !== undefined && obj[k] !== null && obj[k] !== '') return obj[k];
  }
  return undefined;
}

/**
 * Reads the model reply in any of the common shapes.
 * @returns {{label:string, confidence:number, is_threat:boolean, all_scores:object|null}|null}
 */
function parseReply(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return null;
  const b = body.result && typeof body.result === 'object' ? { ...body, ...body.result } : body;

  let label = firstDefined(b, ['label', 'prediction', 'predicted_label', 'class', 'category', 'attack_type', 'attackType', 'type']);
  let confidence = toProbability(firstDefined(b, ['confidence', 'score', 'probability', 'prob', 'proba', 'confidence_score']));

  const scoreSource = firstDefined(b, ['all_scores', 'scores', 'probabilities', 'probs']);
  let allScores = null;
  if (scoreSource && typeof scoreSource === 'object' && !Array.isArray(scoreSource)) {
    allScores = {};
    for (const [k, v] of Object.entries(scoreSource)) {
      const p = toProbability(v);
      if (p !== null) allScores[k] = p;
    }
    if (Object.keys(allScores).length === 0) allScores = null;
  }

  // Fill in label / confidence from the score table if needed
  if (allScores) {
    if (label === undefined) {
      label = Object.entries(allScores).sort((x, y) => y[1] - x[1])[0][0];
    }
    if (confidence === null && allScores[label] !== undefined) {
      confidence = allScores[label];
    }
  }

  // Binary scam/not-scam replies
  const scamFlag = firstDefined(b, ['is_threat', 'is_scam', 'scam', 'is_attack']);
  if (label === undefined && typeof scamFlag === 'boolean') {
    label = scamFlag ? 'scam' : 'legitimate';
  }

  if (label === undefined || confidence === null) return null;

  return {
    label: String(label),
    confidence: Math.min(1, Math.max(0, confidence)),
    is_threat: typeof scamFlag === 'boolean' ? scamFlag : !isSafeLabel(label),
    all_scores: allScores,
  };
}

/**
 * One POST to the model. Never throws.
 * @returns {Promise<{status:number|null, body:any, raw:string, elapsedMs:number, error:string|null}>}
 */
function postToModel(text, inputType) {
  return new Promise((resolve) => {
    const started = Date.now();
    const done = (fields) => resolve({ status: null, body: null, raw: '', error: null, ...fields, elapsedMs: Date.now() - started });
    const target = classifyUrl();
    if (!target) return done({ error: 'NOT_CONFIGURED' });
    const { apiKey, timeoutMs } = settings();

    try {
      const body = JSON.stringify({
        text: String(text).slice(0, 10000),
        channel: channelFor(inputType),
        input_type: inputType,
      });
      const url = new URL(target);
      const lib = url.protocol === 'https:' ? https : http;

      const headers = {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(body),
      };
      if (apiKey) {
        headers['x-api-key'] = apiKey;
        headers['Authorization'] = `Bearer ${apiKey}`;
      }

      const req = lib.request(
        {
          hostname: url.hostname,
          port: url.port || (url.protocol === 'https:' ? 443 : 80),
          path: url.pathname + (url.search || ''),
          method: 'POST',
          headers,
          timeout: timeoutMs,
        },
        (res) => {
          let data = '';
          res.on('data', (chunk) => { data += chunk; });
          res.on('end', () => {
            let parsed = null;
            try { parsed = JSON.parse(data); } catch { /* not JSON */ }
            done({ status: res.statusCode, body: parsed, raw: data });
          });
        }
      );

      req.on('timeout', () => { req.destroy(new Error('TIMEOUT')); });
      req.on('error', (e) => done({ error: e.message === 'TIMEOUT' ? 'TIMEOUT' : (e.code || e.message) }));
      req.write(body);
      req.end();
    } catch (e) {
      done({ error: e.message });
    }
  });
}

/** Plain-language description of what went wrong with a model call. */
function describeProblem(attempt, parsed) {
  const { apiKey, timeoutMs } = settings();
  if (attempt.error === 'NOT_CONFIGURED') return 'SHIELDAI_URL is not set on Render.';
  if (attempt.error === 'TIMEOUT') return `The model did not answer within ${timeoutMs / 1000} s. Modal may still be starting; try again, or raise ML_TIMEOUT_MS.`;
  if (attempt.error === 'ENOTFOUND') return 'The model address was not found. Check the spelling of SHIELDAI_URL.';
  if (attempt.error) return `Could not connect to the model (${attempt.error}).`;
  if (attempt.status === 401 || attempt.status === 403) {
    return apiKey
      ? 'The model rejected the API key. SHIELDAI_API_KEY on Render must be exactly the same as the key in Modal, and the Modal app must be redeployed after changing its secret.'
      : 'No API key is being sent. Set SHIELDAI_API_KEY on Render.';
  }
  if (attempt.status === 404) return 'The model address has no /classify endpoint. Check SHIELDAI_URL.';
  if (attempt.status === 405) return 'The model does not accept POST at this address. Check SHIELDAI_URL.';
  if (attempt.status === 422) return 'The model did not accept the request format.';
  if (attempt.status >= 500) return `The model crashed while answering (HTTP ${attempt.status}). Check the Modal logs.`;
  if (attempt.status < 200 || attempt.status >= 300) return `The model returned HTTP ${attempt.status}.`;
  if (!parsed) return 'The model answered, but without a label and confidence that the backend can read.';
  return null;
}

/**
 * Classifies text with the deployed model.
 * Retries once on a 5xx or a dropped connection (e.g. a container restart).
 *
 * @returns {Promise<{label:string, confidence:number, is_threat:boolean,
 *                     all_scores:object|null}|null>} null on any failure.
 */
async function classify(text, inputType = 'text') {
  if (!isConfigured()) return null;

  let attempt = await postToModel(text, inputType);
  const retryable =
    (attempt.status && attempt.status >= 500) ||
    (attempt.error && attempt.error !== 'TIMEOUT' && attempt.error !== 'ENOTFOUND');
  if (retryable) {
    await new Promise((r) => setTimeout(r, 1500));
    attempt = await postToModel(text, inputType);
  }

  const parsed = attempt.status >= 200 && attempt.status < 300 ? parseReply(attempt.body) : null;
  const problem = describeProblem(attempt, parsed);
  if (problem) {
    console.warn(`[mlService] ${problem} (status=${attempt.status ?? '-'}, error=${attempt.error ?? '-'}, ${attempt.elapsedMs} ms)`);
    return null;
  }
  return parsed;
}

/**
 * Runs one sample request and reports what happened, for GET /health/model.
 * Never returns the key itself.
 */
async function diagnose() {
  const { apiKey, timeoutMs } = settings();
  const target = classifyUrl();
  const attempt = await postToModel('Your bank account is blocked. Send your OTP now to unblock it.', 'text');
  const parsed = attempt.status >= 200 && attempt.status < 300 ? parseReply(attempt.body) : null;
  const problem = describeProblem(attempt, parsed);

  let replyPreview = attempt.raw ? attempt.raw.slice(0, 400) : null;
  if (replyPreview && apiKey) replyPreview = replyPreview.split(apiKey).join('***');

  return {
    ok: !problem,
    problem: problem || 'None. The model is reachable and its reply is understood.',
    modelUrl: target,
    apiKeySent: Boolean(apiKey),
    apiKeyLength: apiKey.length,
    timeoutMs,
    httpStatus: attempt.status,
    connectionError: attempt.error,
    elapsedMs: attempt.elapsedMs,
    replyFields: attempt.body && typeof attempt.body === 'object' ? Object.keys(attempt.body) : null,
    replyPreview,
    understoodAs: parsed,
  };
}

module.exports = { classify, isConfigured, isSafeLabel, parseReply, diagnose, channelFor };
