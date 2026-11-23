'use strict';

/**
 * Bedrock Service — central module for all Amazon Bedrock (Claude) interactions.
 *
 * Interface:
 *   analyze(inputType, extractedContent): Promise<AnalysisResult>
 *
 * When BEDROCK_MOCK === 'true' the function returns a deterministic mock result
 * immediately, bypassing the AWS SDK entirely. This is the default mode for
 * local development and all automated tests.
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
// Public API
// ---------------------------------------------------------------------------

/**
 * Analyzes content using Amazon Bedrock (Claude) and returns a structured
 * threat assessment.
 *
 * In mock mode (`BEDROCK_MOCK === 'true'`) a deterministic static result is
 * returned immediately — no AWS SDK calls are made.
 *
 * @param {'text'|'image'|'audio'|'url'} inputType  - The input channel
 * @param {string} extractedContent                  - The text to analyze
 * @returns {Promise<object>}                        - Partial AnalysisResult (without id/timestamp/inputType)
 * @throws {BedrockParseError}  If the Claude response is unparseable or invalid
 * @throws {AppError}           If the AWS SDK throws a network / auth error
 */
async function analyze(inputType, extractedContent) {
  // -------------------------------------------------------------------------
  // Mock mode — return deterministic result, skip all AWS SDK work
  // -------------------------------------------------------------------------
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

  // -------------------------------------------------------------------------
  // Layer 1: ML pre-classifier (fast path)
  // Call the fine-tuned XLM-RoBERTa model first. If confidence >= threshold,
  // return the result immediately without calling Claude (saves cost + latency).
  // If the ML service is unavailable, fall through to Claude gracefully.
  // -------------------------------------------------------------------------
  const mlHint = await mlService.classify(extractedContent, inputType);

  if (mlHint && mlHint.fast_path) {
    // High-confidence ML prediction — build a result from the classifier output
    const attackTypeMap = {
      legitimate:      'No threat detected',
      phishing:        'Phishing',
      smishing:        'Smishing (SMS Phishing)',
      vishing:         'Vishing (Voice Phishing)',
      bec:             'Business Email Compromise (BEC)',
      easypaisa_fraud: 'Mobile Wallet Fraud (Easypaisa/JazzCash)',
      investment_scam: 'Investment / Crypto Scam',
      impersonation:   'Impersonation (Government/Bank)',
      job_scam:        'Job Offer Scam',
    };
    const isLegitimate = mlHint.label === 'legitimate';
    return {
      threatLevel:    isLegitimate ? 'low' : (mlHint.confidence >= 0.92 ? 'high' : 'medium'),
      confidenceScore: Math.round(mlHint.confidence * 100),
      attackType:     attackTypeMap[mlHint.label] || mlHint.label,
      techniques:     [{ name: 'ML Classifier', description: 'Detected by fine-tuned XLM-RoBERTa (Layer 1) with high confidence.' }],
      explanation:    isLegitimate ? 'Content appears legitimate. No malicious patterns detected by the ML classifier.' : `High-confidence  attack detected by the on-device ML classifier. Confidence: %`,
      recommendations: isLegitimate ? ['No action required.'] : ['Do not engage with this content.', 'Report it to the relevant authority.', 'Delete or block the sender.'],
      summary:        isLegitimate ? 'Content classified as legitimate.' : ` detected with % confidence.`,
      _source:        'ml_layer1',
    };
  }

  // -------------------------------------------------------------------------
  // Layer 2: Claude via Bedrock (deep analysis path)
  // Used when ML confidence is below threshold or ML service is unavailable.
  // -------------------------------------------------------------------------
  const systemPrompt = buildSystemPrompt();
  const userMessage = buildUserMessage(inputType, extractedContent, mlHint);

  const requestBody = {
    anthropic_version: 'bedrock-2023-05-31',
    max_tokens: 2048,
    system: systemPrompt,
    messages: [
      {
        role: 'user',
        content: userMessage,
      },
    ],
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
    throw new AppError(
      `Bedrock SDK error: ${err.message}`,
      502,
      'UPSTREAM_ERROR'
    );
  }

  // -------------------------------------------------------------------------
  // Parse the response body
  // -------------------------------------------------------------------------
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
    throw new BedrockParseError(
      `Bedrock response is not valid JSON: ${err.message}`
    );
  }

  // Extract the model's text output from the Claude Messages API envelope
  const contentBlock =
    envelope &&
    Array.isArray(envelope.content) &&
    envelope.content.find((block) => block.type === 'text');

  if (!contentBlock || typeof contentBlock.text !== 'string') {
    throw new BedrockParseError(
      'Bedrock response envelope is missing the expected text content block'
    );
  }

  // -------------------------------------------------------------------------
  // Parse the inner JSON that Claude was instructed to return
  // -------------------------------------------------------------------------
  let parsed;
  try {
    let text = contentBlock.text.trim();
    // Strip markdown code fences if present (```json ... ``` or ``` ... ```)
    const fenceMatch = text.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
    if (fenceMatch) {
      text = fenceMatch[1].trim();
    } else {
      // If no code fences, extract the JSON object from the first { to the last }
      const jsonBounds = text.match(/\{[\s\S]*\}/);
      if (jsonBounds) {
        text = jsonBounds[0];
      }
    }
    parsed = JSON.parse(text);
  } catch (err) {
    throw new BedrockParseError(
      `Claude response body is not valid JSON: ${err.message}`
    );
  }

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

  // -------------------------------------------------------------------------
  // Validate schema and clamp confidence score
  // -------------------------------------------------------------------------
  validateResponse(parsed);

  parsed.confidenceScore = clampConfidenceScore(parsed.confidenceScore);

  return parsed;
}

module.exports = { analyze };
