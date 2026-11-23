'use strict';

/**
 * ML Service — Layer 1 classifier client.
 *
 * Calls the FastAPI inference server (serve.py) running the fine-tuned
 * XLM-RoBERTa model. Returns a preliminary attack-type prediction that
 * bedrockService uses as context when calling Claude.
 *
 * If ML_SERVICE_URL is not set, or if the server is unreachable, this
 * module degrades gracefully — Layer 2 (Claude) handles the full analysis.
 */

const https = require('https');
const http  = require('http');
const { URL } = require('url');

const ML_URL       = process.env.ML_SERVICE_URL || 'http://localhost:8000';
const ML_TIMEOUT   = parseInt(process.env.ML_TIMEOUT_MS || '3000', 10);
const ML_THRESHOLD = parseFloat(process.env.ML_THRESHOLD || '0.80');

/**
 * Calls /classify on the ML inference server.
 *
 * @param {string} text       - Extracted text to classify
 * @param {string} inputType  - text|image|audio|url
 * @returns {Promise<{label:string, confidence:number, is_threat:boolean, fast_path:boolean, all_scores:object}|null>}
 *   Returns null on any error (server down, timeout, parse failure).
 */
async function classify(text, inputType = 'text') {
  return new Promise((resolve) => {
    try {
      const body = JSON.stringify({ text: text.slice(0, 10000), input_type: inputType });
      const target = new URL('/classify', ML_URL);
      const lib = target.protocol === 'https:' ? https : http;

      const options = {
        hostname: target.hostname,
        port:     target.port || (target.protocol === 'https:' ? 443 : 80),
        path:     target.pathname,
        method:   'POST',
        headers:  { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body) },
        timeout:  ML_TIMEOUT,
      };

      const req = lib.request(options, (res) => {
        let data = '';
        res.on('data', (chunk) => { data += chunk; });
        res.on('end', () => {
          try {
            const parsed = JSON.parse(data);
            resolve({
              label:      parsed.label,
              confidence: parsed.confidence,
              is_threat:  parsed.is_threat,
              fast_path:  parsed.fast_path,
              all_scores: parsed.all_scores || {},
            });
          } catch {
            resolve(null);
          }
        });
      });

      req.on('timeout', () => { req.destroy(); resolve(null); });
      req.on('error',   () => { resolve(null); });

      req.write(body);
      req.end();
    } catch {
      resolve(null);
    }
  });
}

module.exports = { classify, ML_THRESHOLD };