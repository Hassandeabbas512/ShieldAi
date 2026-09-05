# Requirements Document

## Introduction

This document specifies the requirements for the ShieldAI backend REST API — a Node.js/Express server that receives user-submitted content (text, images, audio, URLs), processes each input through the appropriate extraction pipeline, and routes the extracted text to Amazon Bedrock (Claude) for threat analysis. The API returns a structured threat-analysis response consumed by the ShieldAI mobile application. All endpoints must support content written in English, Urdu, and Roman Urdu.

---

## Glossary

- **API_Server**: The Node.js/Express HTTP server that hosts all `/analyze/*` endpoints.
- **Bedrock_Service**: The internal abstraction layer that wraps the AWS SDK Bedrock Runtime client and manages prompt construction, invocation, and response parsing.
- **OCR_Service**: The internal module responsible for extracting text from uploaded image files (mock implementation in v1).
- **STT_Service**: The internal module responsible for transcribing speech from uploaded audio files using a mock Whisper-compatible pipeline (mock implementation in v1).
- **URL_Inspector**: The internal module responsible for fetching and inspecting the content of a submitted URL before passing it to analysis.
- **Analysis_Result**: The structured JSON object returned by every `/analyze/*` endpoint, containing threat level, attack type, social engineering techniques, confidence score, explanation, and recommended action.
- **Threat_Level**: A categorical risk classification — `high`, `medium`, or `low`.
- **Confidence_Score**: An integer between 0 and 100 representing the model's certainty about its threat classification.
- **Multipart_Upload**: An HTTP `multipart/form-data` request used to transmit binary file payloads (images or audio) to the API.
- **Claude_Model**: The Amazon Bedrock-hosted Anthropic Claude model used for reasoning and threat classification.
- **Rate_Limiter**: A middleware component that restricts the number of requests a single client IP can make within a defined time window.

---

## Requirements

### Requirement 1: Text Analysis Endpoint

**User Story:** As a mobile app user, I want to submit raw text (SMS, email, or DM content) for analysis, so that I can determine whether the message is a phishing attempt, scam, or social engineering attack.

#### Acceptance Criteria

1. WHEN a POST request is sent to `/analyze/text` with a JSON body containing a non-empty `text` field, THE API_Server SHALL pass the text to the Bedrock_Service and return an Analysis_Result with HTTP 200.
2. IF the `text` field is absent or empty in a POST request to `/analyze/text`, THEN THE API_Server SHALL return HTTP 400 with a JSON error body containing a `message` field describing the validation failure.
3. THE API_Server SHALL accept `text` values written in English, Urdu, or Roman Urdu without transformation or transliteration.
4. WHEN the `text` value exceeds 10,000 characters, THE API_Server SHALL return HTTP 400 with a JSON error body indicating the character limit.
5. IF the Bedrock_Service returns an error during text analysis, THEN THE API_Server SHALL return HTTP 502 with a JSON error body containing a `message` field.

---

### Requirement 2: Image Analysis Endpoint (OCR Pipeline)

**User Story:** As a mobile app user, I want to upload a screenshot of a suspicious message, so that the app can extract the text and analyze it for threats without requiring me to manually type the content.

#### Acceptance Criteria

1. WHEN a POST request is sent to `/analyze/image` with a `multipart/form-data` body containing a file field named `image`, THE API_Server SHALL pass the file buffer to the OCR_Service to extract text, then pass the extracted text to the Bedrock_Service, and return an Analysis_Result with HTTP 200.
2. THE OCR_Service SHALL accept image files with MIME types `image/jpeg`, `image/png`, and `image/webp`.
3. IF the uploaded file's MIME type is not `image/jpeg`, `image/png`, or `image/webp`, THEN THE API_Server SHALL return HTTP 415 with a JSON error body indicating the unsupported media type.
4. IF the uploaded image file size exceeds 10 MB, THEN THE API_Server SHALL return HTTP 413 with a JSON error body indicating the file size limit.
5. IF the `image` field is absent from the multipart request, THEN THE API_Server SHALL return HTTP 400 with a JSON error body.
6. IF the OCR_Service fails to extract any text from the image, THEN THE API_Server SHALL return HTTP 422 with a JSON error body containing a `message` field indicating that no text could be extracted.
7. IF the Bedrock_Service returns an error during image analysis, THEN THE API_Server SHALL return HTTP 502 with a JSON error body containing a `message` field.

---

### Requirement 3: Audio Analysis Endpoint (Speech-to-Text Pipeline)

**User Story:** As a mobile app user, I want to upload a recording of a suspicious phone call or voicemail, so that the app can transcribe and analyze the speech for vishing or scam indicators.

#### Acceptance Criteria

1. WHEN a POST request is sent to `/analyze/audio` with a `multipart/form-data` body containing a file field named `audio`, THE API_Server SHALL pass the file buffer to the STT_Service to produce a transcript, then pass the transcript to the Bedrock_Service, and return an Analysis_Result with HTTP 200.
2. THE STT_Service SHALL accept audio files with MIME types `audio/mpeg`, `audio/wav`, `audio/ogg`, and `audio/mp4`.
3. IF the uploaded file's MIME type is not one of `audio/mpeg`, `audio/wav`, `audio/ogg`, or `audio/mp4`, THEN THE API_Server SHALL return HTTP 415 with a JSON error body indicating the unsupported media type.
4. IF the uploaded audio file size exceeds 25 MB, THEN THE API_Server SHALL return HTTP 413 with a JSON error body indicating the file size limit.
5. IF the `audio` field is absent from the multipart request, THEN THE API_Server SHALL return HTTP 400 with a JSON error body.
6. IF the STT_Service produces an empty transcript, THEN THE API_Server SHALL return HTTP 422 with a JSON error body containing a `message` field indicating that no speech could be transcribed.
7. IF the Bedrock_Service returns an error during audio analysis, THEN THE API_Server SHALL return HTTP 502 with a JSON error body containing a `message` field.

---

### Requirement 4: URL Analysis Endpoint

**User Story:** As a mobile app user, I want to submit a suspicious URL, so that the app can inspect the link and analyze it for phishing, typosquatting, or other malicious indicators.

#### Acceptance Criteria

1. WHEN a POST request is sent to `/analyze/url` with a JSON body containing a `url` field that is a well-formed HTTP or HTTPS URL, THE API_Server SHALL pass the URL to the URL_Inspector to fetch page metadata and visible text, then pass the combined content to the Bedrock_Service, and return an Analysis_Result with HTTP 200.
2. IF the `url` field is absent or not a well-formed HTTP/HTTPS URL, THEN THE API_Server SHALL return HTTP 400 with a JSON error body describing the validation failure.
3. WHEN the URL_Inspector fetches a URL, THE URL_Inspector SHALL follow HTTP redirects up to a maximum of 5 hops and record the final resolved URL.
4. IF the URL_Inspector cannot connect to the target host within 10 seconds, THEN THE API_Server SHALL proceed with analysis using only the URL string itself and SHALL include a `fetchFailed: true` flag in the internal analysis context.
5. THE URL_Inspector SHALL pass the domain, final resolved URL, page title, and up to 2,000 characters of visible body text to the Bedrock_Service as analysis context.
6. IF the Bedrock_Service returns an error during URL analysis, THEN THE API_Server SHALL return HTTP 502 with a JSON error body containing a `message` field.

---

### Requirement 5: Bedrock Service Abstraction

**User Story:** As a backend developer, I want a single Bedrock service module that all analysis endpoints use, so that prompt engineering, model selection, and AWS SDK interactions are encapsulated in one place and can be updated without modifying individual route handlers.

#### Acceptance Criteria

1. THE Bedrock_Service SHALL expose a single async function that accepts an `inputType` field (`text`, `image`, `audio`, `url`) and an `extractedContent` string, and returns a parsed Analysis_Result object.
2. THE Bedrock_Service SHALL construct a structured prompt that instructs the Claude_Model to respond exclusively in valid JSON matching the Analysis_Result schema.
3. WHEN the Claude_Model returns a response, THE Bedrock_Service SHALL parse the JSON payload and validate that all required fields (`threatLevel`, `confidenceScore`, `attackType`, `techniques`, `explanation`, `recommendations`, `summary`) are present.
4. IF the Claude_Model response cannot be parsed as valid JSON or is missing required fields, THEN THE Bedrock_Service SHALL throw a typed error that the calling route handler can translate to HTTP 502.
5. THE Bedrock_Service SHALL read the AWS region, Bedrock model ID, and credentials from environment variables (`AWS_REGION`, `BEDROCK_MODEL_ID`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`) and SHALL NOT hard-code any credential values.
6. WHERE a `BEDROCK_MOCK` environment variable is set to `"true"`, THE Bedrock_Service SHALL return a deterministic mock Analysis_Result without invoking the AWS SDK, to support local development and testing.

---

### Requirement 6: Analysis Result Schema

**User Story:** As a mobile app developer, I want every analysis endpoint to return responses in a consistent, documented JSON schema, so that the frontend can deserialize and render threat details without endpoint-specific handling.

#### Acceptance Criteria

1. THE API_Server SHALL return every successful Analysis_Result as a JSON object containing the fields: `id` (UUID string), `threatLevel` (`"high"`, `"medium"`, or `"low"`), `confidenceScore` (integer 0–100), `attackType` (non-empty string), `techniques` (array of objects each containing `name` and `description` strings), `explanation` (non-empty string), `recommendations` (non-empty array of strings), `inputType` (`"text"`, `"image"`, `"audio"`, or `"url"`), `timestamp` (ISO 8601 string), and `summary` (non-empty string).
2. THE API_Server SHALL set the `Content-Type` response header to `application/json` for all responses, including error responses.
3. IF `confidenceScore` in the Claude_Model response is not an integer in the range 0–100, THEN THE Bedrock_Service SHALL clamp the value to the nearest boundary (0 or 100) before returning the Analysis_Result.
4. THE API_Server SHALL assign a unique `id` (UUID v4) to each Analysis_Result at the time of response construction.
5. THE API_Server SHALL set the `timestamp` field to the ISO 8601 UTC datetime at the time the analysis response is assembled.

---

### Requirement 7: Input Validation and Error Handling

**User Story:** As a mobile app developer, I want the API to return consistent, machine-readable error responses for all failure conditions, so that the frontend can display meaningful error messages to the user.

#### Acceptance Criteria

1. THE API_Server SHALL return all error responses as JSON objects containing at minimum a `message` string field and an `error` string field identifying the error type.
2. WHEN an unhandled exception occurs in any route handler, THE API_Server SHALL catch the exception, log it to the server console, and return HTTP 500 with a JSON error body, without exposing internal stack traces in the response body.
3. THE API_Server SHALL validate request inputs before invoking any downstream service (OCR_Service, STT_Service, URL_Inspector, or Bedrock_Service).
4. WHEN the API_Server receives a request to an undefined route, THE API_Server SHALL return HTTP 404 with a JSON error body containing a `message` field.

---

### Requirement 8: Rate Limiting

**User Story:** As a backend operator, I want per-IP rate limiting on all analysis endpoints, so that the service is protected from abuse and excessive AWS Bedrock costs.

#### Acceptance Criteria

1. THE Rate_Limiter SHALL restrict each unique client IP address to a maximum of 30 requests per 15-minute window across all `/analyze/*` endpoints.
2. WHEN a client IP exceeds the rate limit, THE API_Server SHALL return HTTP 429 with a JSON error body containing a `message` field and a `retryAfter` field indicating the number of seconds until the limit resets.
3. THE Rate_Limiter SHALL include `X-RateLimit-Limit`, `X-RateLimit-Remaining`, and `X-RateLimit-Reset` headers in every response from `/analyze/*` endpoints.

---

### Requirement 9: Health Check Endpoint

**User Story:** As a backend operator, I want a health check endpoint, so that infrastructure monitoring tools can verify the server is running and the AWS Bedrock connection is reachable.

#### Acceptance Criteria

1. WHEN a GET request is sent to `/health`, THE API_Server SHALL return HTTP 200 with a JSON body containing `status: "ok"` and an `uptime` field in seconds.
2. WHERE the `BEDROCK_MOCK` environment variable is not set to `"true"`, THE API_Server SHALL include a `bedrockReachable` boolean field in the `/health` response indicating whether the AWS Bedrock endpoint responded to a connectivity check within 5 seconds.

---

### Requirement 10: CORS and Security Headers

**User Story:** As a mobile app developer, I want the API to include appropriate CORS and security headers, so that the mobile client can communicate with the backend without browser-level rejections and the server presents a minimal attack surface.

#### Acceptance Criteria

1. THE API_Server SHALL include CORS headers permitting requests from configurable allowed origins specified in the `CORS_ORIGINS` environment variable.
2. THE API_Server SHALL include the `X-Content-Type-Options: nosniff` and `X-Frame-Options: DENY` security headers in all responses.
3. THE API_Server SHALL listen on the port specified by the `PORT` environment variable, defaulting to port `3000` if the variable is not set.
