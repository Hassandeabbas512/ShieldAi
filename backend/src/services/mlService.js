'use strict';

/**
 * ML Service — client for the deployed ShieldAI classifier (XLM-R).
 *
 * The classifier is the source of truth for the verdict: its predicted label
 * and its probability for that label become the attack type and the
 * percentage shown in the app. Claude (Bedrock) is only used afterwards to
 * explain an attack in plain language.
 *
 * Settings (environment variables):
 *   SHIELDAI_URL      Base URL of the model service, or the full /classify URL.
 *                     ML_SERVICE_URL and the old misspelling SHELDAI_URL also work.
 *   SHIELDAI_API_KEY  Optional key, sent as "Authorization: Bearer" and "x-api-key".
 *   ML_TIMEOUT_MS     How long to wait for the model (default 30000 ms, so a
 *                     sleeping Modal container has time to start).
 *
 * Expected response from the model service (FastAPI serve.py shape):
 *   { label, confidence, is_threat?, all_scores? }
 * "confidence" may be 0–1 or 0–100.
 */

const https = require('https');
const http  = require('http');
const { URL } = require('url');

/** Labels that mean "not an attack". Compared case-insensitively. */
const SAFE_LABELS = /^(legitimate|legit|safe|ham|none|benign|normal|not[_\s-]?(a[_\s-]?)?(scam|attack|threat))$/i;

function settings() {
  return {
    baseUrl: (process.env.SHIELDAI_URL || process.env.SHELDAI_URL || process.env.ML_SERVICE_URL || '')
      .trim()
      .replace(/\/+$/, ''),
    apiKey: process.env.SHIELDAI_API_KEY || process.env.SHIELD_API_KEY || '',
    timeoutMs: parseInt(process.env.ML_TIMEOUT_MS || '30000', 10),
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

function toProbability(value) {
  const n = Number(value);
  if (!isFinite(n)) return null;
  return n <= 1 ? n : n / 100;
}

/**
 * POSTs { text, input_type } to the classifier.
 *
 * @returns {Promise<{label:string, confidence:number, is_threat:boolean,
 *                     all_scores:object|null}|null>} null on any failure.
 */
async function classify(text, inputType = 'text') {
  return new Promise((resolve) => {
    const target = classifyUrl();
    if (!target) return resolve(null);
    const { apiKey, timeoutMs } = settings();

    try {
      const body = JSON.stringify({ text: String(text).slice(0, 10000), input_type: inputType });
      const url = new URL(target);
      const lib = url.protocol === 'https:' ? https : http;

      const headers = {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(body),
      };
      if (apiKey) {
        headers['Authorization'] = `Bearer ${apiKey}`;
        headers['x-api-key'] = apiKey;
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
            try {
              if (res.statusCode < 200 || res.statusCode >= 300) {
                console.warn(`[mlService] model returned HTTP ${res.statusCode}`);
                return resolve(null);
              }
              const parsed = JSON.parse(data);
              const label = parsed.label ?? parsed.prediction ?? parsed.class ?? parsed.attackType;
              const confidence = toProbability(parsed.confidence ?? parsed.score);
              if (!label || confidence === null) return resolve(null);

              let allScores = null;
              if (parsed.all_scores && typeof parsed.all_scores === 'object') {
                allScores = {};
                for (const [k, v] of Object.entries(parsed.all_scores)) {
                  const p = toProbability(v);
                  if (p !== null) allScores[k] = p;
                }
              }

              resolve({
                label: String(label),
                confidence: Math.min(1, Math.max(0, confidence)),
                is_threat: typeof parsed.is_threat === 'boolean' ? parsed.is_threat : !isSafeLabel(label),
                all_scores: allScores,
              });
            } catch {
              resolve(null);
            }
          });
        }
      );

      req.on('timeout', () => { console.warn('[mlService] model request timed out'); req.destroy(); resolve(null); });
      req.on('error',   (e) => { console.warn(`[mlService] model request failed: ${e.message}`); resolve(null); });
      req.write(body);
      req.end();
    } catch {
      resolve(null);
    }
  });
}

module.exports = { classify, isConfigured, isSafeLabel };
