'use strict';

/**
 * ML Service — Layer 1 classifier client (ShieldAI hosted model).
 *
 * Calls the ShieldAI classification endpoint (SHIELDAI_URL), authenticated
 * with SHIELD_API_KEY. The classifier returns the preliminary attack-type
 * prediction; bedrockService then either returns it directly (fast path,
 * confidence >= ML_THRESHOLD) or escalates to Claude (Layer 2) for the
 * explainable verdict.
 *
 * If SHIELDAI_URL is unset, or the service is unreachable / times out /
 * returns an unexpected body, this module degrades gracefully to null and
 * Layer 2 (Bedrock) performs the full analysis.
 */

const https = require('https');
const http  = require('http');
const { URL } = require('url');

const BASE_URL  = (process.env.SHELDAI_URL || process.env.ML_SERVICE_URL || '').replace(/\/+$/, '');
const API_KEY   = process.env.SHIELDAI_API_KEY || process.env.SHIELD_API_KEY || '';
const ML_TIMEOUT   = parseInt(process.env.ML_TIMEOUT_MS || '3000', 10);
const ML_THRESHOLD = parseFloat(process.env.ML_THRESHOLD || '0.80');

/** Resolves the classify endpoint: honours a full URL or a bare base. */
function classifyUrl() {
  if (!BASE_URL) return null;
  return /\/classify(\b|$)/.test(BASE_URL) ? BASE_URL : `${BASE_URL}/classify`;
}

/**
 * POSTs { text, input_type } to the ShieldAI classifier.
 * Accepts either the FastAPI shape { label, confidence, is_threat, fast_path }
 * or a simple { prediction / class / label, confidence | score } payload.
 *
 * @returns {Promise<{label:string, confidence:number, is_threat:boolean,
 *                     fast_path:boolean}|null>} null on any failure.
 */
async function classify(text, inputType = 'text') {
  return new Promise((resolve) => {
    const target = classifyUrl();
    if (!target) return resolve(null);

    try {
      const body = JSON.stringify({ text: String(text).slice(0, 10000), input_type: inputType });
      const url = new URL(target);
      const lib = url.protocol === 'https:' ? https : http;

      const headers = {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(body),
      };
      if (API_KEY) {
        headers['Authorization'] = `Bearer ${API_KEY}`;
        headers['x-api-key'] = API_KEY;
      }

      const req = lib.request(
        {
          hostname: url.hostname,
          port: url.port || (url.protocol === 'https:' ? 443 : 80),
          path: url.pathname + (url.search || ''),
          method: 'POST',
          headers,
          timeout: ML_TIMEOUT,
        },
        (res) => {
          let data = '';
          res.on('data', (chunk) => { data += chunk; });
          res.on('end', () => {
            try {
              const parsed = JSON.parse(data);
              const label = parsed.label ?? parsed.prediction ?? parsed.class ?? parsed.attackType;
              const confidence = Number(parsed.confidence ?? parsed.score ?? 0);
              if (!label || !isFinite(confidence)) return resolve(null);
              const normalized = confidence <= 1 ? confidence : confidence / 100;
              resolve({
                label: String(label),
                confidence: normalized,
                is_threat: typeof parsed.is_threat === 'boolean'
                  ? parsed.is_threat
                  : !/^(legitimate|safe|ham|none)$/i.test(String(label)),
                fast_path: typeof parsed.fast_path === 'boolean'
                  ? parsed.fast_path
                  : normalized >= ML_THRESHOLD,
              });
            } catch { resolve(null); }
          });
        }
      );

      req.on('timeout', () => { req.destroy(); resolve(null); });
      req.on('error',   () => { resolve(null); });
      req.write(body);
      req.end();
    } catch { resolve(null); }
  });
}

module.exports = { classify, ML_THRESHOLD };