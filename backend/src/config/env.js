'use strict';

/**
 * Environment configuration module.
 *
 * Reads all required and optional environment variables, applies defaults,
 * and performs a fail-fast check at startup when BEDROCK_MOCK is not 'true'.
 *
 * Requirements: 5.5, 10.3
 */

const BEDROCK_MOCK = process.env.BEDROCK_MOCK || 'false';

// Variables that are required only when not in mock mode.
const REQUIRED_IN_LIVE_MODE = [
  'AWS_REGION',
  'AWS_ACCESS_KEY_ID',
  'AWS_SECRET_ACCESS_KEY',
  'BEDROCK_MODEL_ID',
];

if (BEDROCK_MOCK !== 'true') {
  const missing = REQUIRED_IN_LIVE_MODE.filter((key) => !process.env[key]);

  if (missing.length > 0) {
    throw new Error(
      `Missing required environment variable(s): ${missing.join(', ')}. ` +
        'Set BEDROCK_MOCK=true to run without AWS credentials.'
    );
  }
}

const env = {
  PORT: parseInt(process.env.PORT || '3000', 10),
  AWS_REGION: process.env.AWS_REGION || '',
  AWS_ACCESS_KEY_ID: process.env.AWS_ACCESS_KEY_ID || '',
  AWS_SECRET_ACCESS_KEY: process.env.AWS_SECRET_ACCESS_KEY || '',
  BEDROCK_MODEL_ID: process.env.BEDROCK_MODEL_ID || '',
  BEDROCK_MOCK,
  SHIELDAI_URL: process.env.SHIELDAI_URL || '',
  SHIELD_API_KEY: process.env.SHIELD_API_KEY || '',
  CORS_ORIGINS: process.env.CORS_ORIGINS || '*',
};

module.exports = env;
