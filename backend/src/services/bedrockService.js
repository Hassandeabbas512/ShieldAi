'use strict';

/**
 * Bedrock Service — central module for all Amazon Bedrock (Claude) interactions.
 *
 * Interface:
 *   analyze(inputType, extractedContent): Promise<AnalysisResult>
 *
 * When the ShieldAI model is configured (SHIELDAI_URL), the model decides the
 * label and percentage and Claude only writes the explanation for attacks.
 * Without a model (local development / tests) the previous behaviour is kept:
 * BEDROCK_MOCK === 'true' returns a fixed mock result, otherwise Claude-only.
 *
 * Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 5.6, 6.3
 */

const { BedrockRuntimeClient, InvokeModelCommand } = require('@aws-sdk/client-bedrock-runtime');
const { BedrockParseError, AppError } = require('../errors/AppError');
const mlService = require('./mlService');

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

/** The seven fields Claude must return in its JSON response. */
const REQUIRED_FIELDS = [
  'threatLevel',
  'confidenceScore',
  'attackType',
  'techniques',
  'explanation',
  'recommendations',
  'summary',
];

/** Valid threat level values accepted from Claude. */
const VALID_THREAT_LEVELS = new Set(['high', 'medium', 'low']);

// ---------------------------------------------------------------------------
// Deterministic mock result (returned whenever BEDROCK_MOCK === 'true')
// ---------------------------------------------------------------------------

/**
 * A fixed, static mock AnalysisResult used in test / development environments.
 * The object is frozen so callers cannot accidentally mutate the template.
 *
 * NOTE: `id`, `timestamp`, and `inputType` are added by `buildAnalysisResult`
 * in `src/utils/analysisResult.js`; this object represents only the fields
 * that come back from Claude.
 */
const MOCK_BEDROCK_RESPONSE = Object.freeze({
  threatLevel: 'high',
  confidenceScore: 92,
  attackType: 'Phishing',
  techniques: Object.freeze([
    Object.freeze({
      name: 'Urgency',
      description: 'Message creates a false sense of urgency to pressure the recipient into acting quickly.',
    }),
    Object.freeze({
      name: 'Authority',
      description: 'Sender impersonates a trusted institution (e.g. bank, government agency) to gain compliance.',
    }),
  ]),
  explanation:
    'This message exhibits classic phishing characteristics: it impersonates a trusted authority, ' +
    'creates artificial urgency, and directs the recipient to take an action that could compromise ' +
    'their credentials or financial information.',
  recommendations: Object.freeze([
    'Do not click any links or download attachments from this message.',
    'Report the message to your email provider or IT security team.',
    'Verify the sender through an independent, official channel before taking any action.',
  ]),
  summary: 'High-confidence phishing attempt using urgency and authority impersonation tactics.',
});

// ---------------------------------------------------------------------------
// Prompt engineering
// ---------------------------------------------------------------------------

/**
 * Builds the system prompt that instructs Claude to act as a cybersecurity
 * threat analyst and respond exclusively with a valid JSON object.
 *
 * The prompt explicitly embeds the full JSON schema so Property 9 is satisfied:
 * every constructed prompt contains an explicit JSON schema instruction.
 *
 * @returns {string}
 */
function buildSystemPrompt() {
  return `You are an expert cybersecurity threat analyst specializing in identifying malicious communications including phishing, business email compromise (BEC), vishing, and social engineering scams.

You support analysis in English, Urdu, and Roman Urdu.

Your task is to analyze the provided content and classify the threat. You MUST respond ONLY with a single valid JSON object — no explanatory text, no markdown, no code fences, no commentary before or after the JSON.

The JSON object MUST conform exactly to the following schema:

{
  "threatLevel": "high" | "medium" | "low",
  "confidenceScore": <integer between 0 and 100 inclusive>,
  "attackType": "<non-empty string describing the attack category>",
  "techniques": [
    {
      "name": "<technique name>",
      "description": "<brief description of how this technique is used in the content>"
    }
  ],
  "explanation": "<detailed explanation of why this content is or is not malicious>",
  "recommendations": ["<actionable recommendation 1>", "<actionable recommendation 2>"],
  "summary": "<one-sentence summary of the threat assessment>"
}

Rules:
- "threatLevel" must be exactly one of: "high", "medium", or "low".
- "confidenceScore" must be an integer from 0 to 100.
- "techniques" must be a non-empty array of objects with "name" and "description" string fields. If no attack techniques are identified (e.g. for safe/benign content), provide [{"name": "None Detected", "description": "No malicious patterns or attack techniques identified."}].
- "recommendations" must be a non-empty array of strings.
- All other string fields must be non-empty.
- Do NOT wrap the JSON in markdown code fences or any other formatting.
- Do NOT include any text outside the JSON object.`;
}

/**
 * Builds the user message that includes the input channel type and the
 * extracted content to be analyzed.
 *
 * @param {'text'|'image'|'audio'|'url'} inputType
 * @param {string} extractedContent
 * @returns {string}
 */
function buildUserMessage(inputType, extractedContent, mlHint = null) {
  const channelLabels = {
    text: 'SMS / Email / Direct Message (text)',
    image: 'Screenshot (text extracted via OCR)',
    audio: 'Call Recording (transcript via speech-to-text)',
    url: 'URL (page content via web inspection)',
  };

  const label = channelLabels[inputType] || `Unknown channel (${inputType})`;

  const _mlHintBlock = mlHint ? `\n\nML Pre-classifier hint (use as a starting signal, not a definitive answer):\n- Predicted attack type: ${mlHint.label}\n- Classifier confidence: ${(mlHint.confidence * 100).toFixed(1)}%\n- Is threat: ${mlHint.is_threat}` : '';
  return `Analyze the following communication for cybersecurity threats.

Input channel: ${label}${_mlHintBlock}

Content:
${extractedContent}`;
}

// ---------------------------------------------------------------------------
// Lazy AWS client initialisation
// ---------------------------------------------------------------------------

/** Module-level client instance — initialised once on first live call. */
let _client = null;

/**
 * Returns the (lazily initialised) BedrockRuntimeClient instance.
 * Never called when BEDROCK_MOCK === 'true'.
 *
 * @returns {BedrockRuntimeClient}
 */
function getClient() {
  if (!_client) {
    _client = new BedrockRuntimeClient({
      region: process.env.AWS_REGION,
      credentials: {
        accessKeyId: process.env.AWS_ACCESS_KEY_ID,
        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
      },
    });
  }
  return _client;
}

// ---------------------------------------------------------------------------
// Response validation
// ---------------------------------------------------------------------------

/**
 * Validates that the parsed Claude response contains all required fields and
 * that the values are of the correct types.
 *
 * Throws `BedrockParseError` if any required field is missing or malformed.
 *
 * @param {unknown} parsed - The object parsed from Claude's JSON response
 * @throws {BedrockParseError}
 */
function validateResponse(parsed) {
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    throw new BedrockParseError('Bedrock response is not a JSON object');
  }

  // Check all required fields are present and non-null
  const missing = REQUIRED_FIELDS.filter(
    (field) => parsed[field] === undefined || parsed[field] === null
  );
  if (missing.length > 0) {
    throw new BedrockParseError(
      `Bedrock response is missing required field(s): ${missing.join(', ')}`
    );
  }

  // threatLevel must be one of the allowed values
  if (!VALID_THREAT_LEVELS.has(parsed.threatLevel)) {
    throw new BedrockParseError(
      `Bedrock response has invalid threatLevel: "${parsed.threatLevel}". Expected "high", "medium", or "low".`
    );
  }

  // confidenceScore must be a finite number
  if (typeof parsed.confidenceScore !== 'number' || !isFinite(parsed.confidenceScore)) {
    throw new BedrockParseError(
      `Bedrock response has invalid confidenceScore: "${parsed.confidenceScore}". Expected a number.`
    );
  }

  // techniques must be a non-empty array
  if (!Array.isArray(parsed.techniques) || parsed.techniques.length === 0) {
    throw new BedrockParseError(
      'Bedrock response "techniques" must be a non-empty array'
    );
  }

  // recommendations must be a non-empty array
  if (!Array.isArray(parsed.recommendations) || parsed.recommendations.length === 0) {
    throw new BedrockParseError(
      'Bedrock response "recommendations" must be a non-empty array'
    );
  }
}

// ---------------------------------------------------------------------------
// Confidence score clamping (Requirement 6.3)
// ---------------------------------------------------------------------------

/**
 * Clamps a confidence score value to the integer range [0, 100].
 *
 * @param {number} score
 * @returns {number}
 */
function clampConfidenceScore(score) {
  return Math.min(100, Math.max(0, Math.round(score)));
}

// ---------------------------------------------------------------------------
// Claude call helper (shared by the explanation path and the legacy path)
// ---------------------------------------------------------------------------

/**
 * Sends one system + user message to Claude on Bedrock and returns the JSON
 * object that Claude wrote. Throws AppError (502) on SDK errors and
 * BedrockParseError when the response is not valid JSON.
 */
async function callClaudeJson(systemPrompt, userMessage, maxTokens = 2048) {
  const requestBody = {
    anthropic_version: 'bedrock-2023-05-31',
    max_tokens: maxTokens,
    system: systemPrompt,
    messages: [{ role: 'user', content: userMessage }],
  };

  let rawResponse;
  try {
    const command = new InvokeModelCommand({
      modelId: process.env.BEDROCK_MODEL_ID,
      contentType: 'application/json',
      accept: 'application/json',
      body: JSON.stringify(requestBody),
    });
    rawResponse = await getClient().send(command);
  } catch (err) {
    // AWS SDK errors (network, auth, throttling, etc.)
    throw new AppError(`Bedrock SDK error: ${err.message}`, 502, 'UPSTREAM_ERROR');
  }

  let responseText;
  try {
    // The SDK returns the body as a Uint8Array
    responseText = Buffer.from(rawResponse.body).toString('utf-8');
  } catch (err) {
    throw new BedrockParseError('Failed to decode Bedrock response body');
  }

  // The outer envelope is {"content":[{"type":"text","text":"<JSON>"}], ...}
  let envelope;
  try {
    envelope = JSON.parse(responseText);
  } catch (err) {
    throw new BedrockParseError(`Bedrock response is not valid JSON: ${err.message}`);
  }

  const contentBlock =
    envelope &&
    Array.isArray(envelope.content) &&
    envelope.content.find((block) => block.type === 'text');

  if (!contentBlock || typeof contentBlock.text !== 'string') {
    throw new BedrockParseError('Bedrock response envelope is missing the expected text content block');
  }

  try {
    let text = contentBlock.text.trim();
    // Strip markdown code fences if present (```json ... ``` or ``` ... ```)
    const fenceMatch = text.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
    if (fenceMatch) {
      text = fenceMatch[1].trim();
    } else {
      // If no code fences, extract the JSON object from the first { to the last }
      const jsonBounds = text.match(/\{[\s\S]*\}/);
      if (jsonBounds) text = jsonBounds[0];
    }
    return JSON.parse(text);
  } catch (err) {
    throw new BedrockParseError(`Claude response body is not valid JSON: ${err.message}`);
  }
}

// ---------------------------------------------------------------------------
// Model verdict (the deployed classifier decides label + percentage)
// ---------------------------------------------------------------------------

/** Display names for the classifier's labels. Unknown labels are prettified. */
const LABEL_NAMES = {
  // current 8 attack types + safe
  bank_impersonation: 'Bank / Financial Impersonation',
  financial_impersonation: 'Bank / Financial Impersonation',
  bank_financial_impersonation: 'Bank / Financial Impersonation',
  otp_theft: 'OTP / Credential Theft',
  credential_theft: 'OTP / Credential Theft',
  otp_credential_theft: 'OTP / Credential Theft',
  prize_lottery: 'Prize / Lottery Scam',
  lottery: 'Prize / Lottery Scam',
  prize: 'Prize / Lottery Scam',
  advance_fee: 'Advance-Fee Scam',
  job_recruitment: 'Job / Recruitment Scam',
  job_scam: 'Job / Recruitment Scam',
  recruitment: 'Job / Recruitment Scam',
  delivery_parcel: 'Delivery / Parcel Scam',
  delivery_scam: 'Delivery / Parcel Scam',
  parcel_scam: 'Delivery / Parcel Scam',
  government_impersonation: 'Government / Authority Impersonation',
  government_authority_impersonation: 'Government / Authority Impersonation',
  authority_impersonation: 'Government / Authority Impersonation',
  tech_support: 'Tech / Customer-Support Impersonation',
  tech_support_impersonation: 'Tech / Customer-Support Impersonation',
  customer_support_impersonation: 'Tech / Customer-Support Impersonation',
  tech_customer_support_impersonation: 'Tech / Customer-Support Impersonation',
  // earlier model labels
  phishing: 'Phishing',
  smishing: 'Smishing (SMS Phishing)',
  vishing: 'Vishing (Voice Phishing)',
  bec: 'Business Email Compromise (BEC)',
  easypaisa_fraud: 'Mobile Wallet Fraud (Easypaisa / JazzCash)',
  investment_scam: 'Investment / Crypto Scam',
  impersonation: 'Impersonation (Government / Bank)',
};

function labelKey(label) {
  return String(label).trim().toLowerCase().replace(/[\s/&-]+/g, '_').replace(/_+/g, '_');
}

function displayLabel(label) {
  const named = LABEL_NAMES[labelKey(label)];
  if (named) return named;
  return String(label)
    .replace(/[_-]+/g, ' ')
    .trim()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

/**
 * Turns the classifier output into the verdict fields shown in the app.
 *
 * - confidenceScore = the model's probability for its predicted label (0–100).
 * - threatLevel: attack label with >= 80% → high, attack label below 80% → medium,
 *   safe label with >= 60% → low, safe label below 60% → medium (model unsure).
 */
function buildModelVerdict(ml) {
  const pct = Math.round(ml.confidence * 100);
  if (ml.is_threat) {
    return {
      threatLevel: ml.confidence >= 0.8 ? 'high' : 'medium',
      confidenceScore: pct,
      attackType: displayLabel(ml.label),
      isThreat: true,
    };
  }
  return {
    threatLevel: ml.confidence >= 0.6 ? 'low' : 'medium',
    confidenceScore: pct,
    attackType: ml.confidence >= 0.6 ? 'No threat detected' : 'No clear threat (low certainty)',
    isThreat: false,
  };
}

/** Plain explanation used for safe results, in mock mode, or if Claude fails. */
function templateExplanation(verdict) {
  const pct = verdict.confidenceScore;
  if (!verdict.isThreat) {
    const unsure = verdict.threatLevel === 'medium';
    return {
      techniques: [
        { name: 'None detected', description: 'The model did not find signs of a scam in this content.' },
      ],
      explanation:
        `The ShieldAI detection model classified this content as safe with ${pct}% confidence.` +
        (unsure ? ' The model is not very certain, so treat it with normal caution.' : ''),
      recommendations: [
        'No action is needed.',
        'If something still feels wrong, contact the sender through an official number or website.',
      ],
      summary: unsure ? 'Probably safe, but the model is not certain.' : 'No threat detected.',
    };
  }
  return {
    techniques: [
      {
        name: 'Model classification',
        description: `The ShieldAI model matched this content to the "${verdict.attackType}" category.`,
      },
    ],
    explanation:
      `The ShieldAI detection model classified this content as ${verdict.attackType} ` +
      `with ${pct}% confidence.`,
    recommendations: [
      'Do not reply, click links, or share codes, PINs or personal details.',
      'Contact the organisation directly using its official number or website.',
      'Block the sender and report the message.',
    ],
    summary: `${verdict.attackType} detected with ${pct}% model confidence.`,
  };
}

function buildExplainSystemPrompt() {
  return `You help users of a scam-detection app understand a result.

A separate detection model has ALREADY classified the content. Its category is final.
Do NOT change, question, or re-score the category. Do NOT give any percentage or confidence value.

Write in plain, simple English. Point to specific words or requests in the content.

Respond ONLY with a single valid JSON object, no markdown and no text outside it:

{
  "techniques": [ { "name": "<technique>", "description": "<one sentence on how it is used here>" } ],
  "explanation": "<2 to 4 sentences on why this content fits the given category>",
  "recommendations": ["<short action>", "<short action>", "<short action>"],
  "summary": "<one sentence>"
}

Rules:
- "techniques": 1 to 4 items, chosen from: Urgency, Authority, Fear, Pretexting, Reward / Greed, Curiosity, Sympathy, Threats, Secrecy, Trust exploitation, Credential request, Payment request.
- "recommendations": 2 to 4 items.
- All strings must be non-empty.`;
}

function buildExplainUserMessage(inputType, extractedContent, verdict) {
  const channelLabels = {
    text: 'SMS / Email / Direct Message (text)',
    image: 'Screenshot (text extracted via OCR)',
    audio: 'Call Recording (transcript via speech-to-text)',
    url: 'URL (page content via web inspection)',
  };
  return `Detection model category: ${verdict.attackType}
Input channel: ${channelLabels[inputType] || inputType}

Content:
${extractedContent}`;
}

function validateExplanation(parsed) {
  const ok =
    parsed &&
    typeof parsed === 'object' &&
    Array.isArray(parsed.techniques) &&
    parsed.techniques.length > 0 &&
    parsed.techniques.every((t) => t && typeof t.name === 'string' && typeof t.description === 'string') &&
    Array.isArray(parsed.recommendations) &&
    parsed.recommendations.length > 0 &&
    parsed.recommendations.every((r) => typeof r === 'string' && r.trim()) &&
    typeof parsed.explanation === 'string' &&
    parsed.explanation.trim() &&
    typeof parsed.summary === 'string' &&
    parsed.summary.trim();
  if (!ok) throw new BedrockParseError('Claude explanation is missing required fields');
  return {
    techniques: parsed.techniques.slice(0, 4),
    explanation: parsed.explanation,
    recommendations: parsed.recommendations.slice(0, 4),
    summary: parsed.summary,
  };
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Analyzes content and returns the partial AnalysisResult
 * (threatLevel, confidenceScore, attackType, techniques, explanation,
 *  recommendations, summary).
 *
 * When the ShieldAI model is configured (SHIELDAI_URL):
 *   1. The model classifies the content. Its label and probability are FINAL.
 *   2. For attacks, Claude writes the explanation only (never the label or %).
 *      In mock mode, or if Claude fails, a plain template explanation is used.
 *   3. If the model cannot be reached, HTTP 503 MODEL_UNAVAILABLE is returned
 *      (Claude is never used to guess the verdict).
 *
 * When no model is configured (local development / unit tests), the previous
 * behaviour is kept: mock result if BEDROCK_MOCK=true, otherwise Claude-only.
 *
 * @param {'text'|'image'|'audio'|'url'} inputType
 * @param {string} extractedContent
 * @returns {Promise<object>}
 */
async function analyze(inputType, extractedContent) {
  if (!mlService.isConfigured()) {
    return legacyAnalyze(inputType, extractedContent);
  }

  const ml = await mlService.classify(extractedContent, inputType);
  if (!ml) {
    throw new AppError(
      'The detection model is not responding right now. It may be starting up, please try again in a few seconds.',
      503,
      'MODEL_UNAVAILABLE'
    );
  }

  const verdict = buildModelVerdict(ml);
  const { isThreat, ...verdictFields } = verdict;

  if (!isThreat || process.env.BEDROCK_MOCK === 'true') {
    return { ...verdictFields, ...templateExplanation(verdict) };
  }

  try {
    const parsed = await callClaudeJson(
      buildExplainSystemPrompt(),
      buildExplainUserMessage(inputType, extractedContent, verdict),
      1024
    );
    return { ...verdictFields, ...validateExplanation(parsed) };
  } catch (err) {
    console.warn(`[bedrockService] explanation unavailable, using template: ${err.message}`);
    return { ...verdictFields, ...templateExplanation(verdict) };
  }
}

let warnedNoModel = false;

/**
 * Previous behaviour, used only when no model service is configured.
 * In mock mode (`BEDROCK_MOCK === 'true'`) a deterministic static result is
 * returned; otherwise Claude produces the full assessment.
 */
async function legacyAnalyze(inputType, extractedContent) {
  if (process.env.BEDROCK_MOCK === 'true') {
    // Return a shallow copy so callers cannot mutate the frozen template
    return {
      threatLevel: MOCK_BEDROCK_RESPONSE.threatLevel,
      confidenceScore: MOCK_BEDROCK_RESPONSE.confidenceScore,
      attackType: MOCK_BEDROCK_RESPONSE.attackType,
      techniques: [...MOCK_BEDROCK_RESPONSE.techniques],
      explanation: MOCK_BEDROCK_RESPONSE.explanation,
      recommendations: [...MOCK_BEDROCK_RESPONSE.recommendations],
      summary: MOCK_BEDROCK_RESPONSE.summary,
    };
  }

  if (!warnedNoModel) {
    console.warn('[bedrockService] SHIELDAI_URL is not set: results come from Claude, not the ShieldAI model.');
    warnedNoModel = true;
  }

  const parsed = await callClaudeJson(buildSystemPrompt(), buildUserMessage(inputType, extractedContent));

  // If Claude returns an empty array for techniques (e.g. for benign messages),
  // provide a default "None Detected" technique so the schema validation succeeds.
  if (parsed && typeof parsed === 'object') {
    if (Array.isArray(parsed.techniques) && parsed.techniques.length === 0) {
      parsed.techniques = [
        {
          name: parsed.threatLevel === 'low' ? 'None Detected' : 'General Suspicious Patterns',
          description: parsed.threatLevel === 'low'
            ? 'No malicious patterns or attack techniques were identified in this communication.'
            : 'Suspicious indicators detected without a specific classified technique.',
        },
      ];
    }
    if (Array.isArray(parsed.recommendations) && parsed.recommendations.length === 0) {
      parsed.recommendations = [
        parsed.threatLevel === 'low'
          ? 'No immediate action required. Continue to practice standard security hygiene.'
          : 'Exercise caution and verify the sender through an official channel.',
      ];
    }
  }

  validateResponse(parsed);
  parsed.confidenceScore = clampConfidenceScore(parsed.confidenceScore);
  return parsed;
}

module.exports = { analyze, buildModelVerdict, displayLabel };
