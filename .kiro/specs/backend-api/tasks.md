# Implementation Plan: ShieldAI Backend API

## Overview

Implement the ShieldAI Node.js/Express REST API inside the `backend/` directory at the workspace root. The implementation follows the layered architecture defined in the design document: middleware → routes → controllers → services → utils/errors. All four analysis endpoints share a single `AnalysisResult` schema and a single `BedrockService`. Mock mode (`BEDROCK_MOCK=true`) is the default for all tests — no real AWS calls are made.

---

## Tasks

- [x] 1. Scaffold project structure, package configuration, and environment setup
  - [x] 1.1 Initialise `backend/` with `package.json`, install runtime dependencies (`express`, `express-rate-limit`, `cors`, `helmet`, `multer`, `axios`, `uuid`, `@aws-sdk/client-bedrock-runtime`), and dev dependencies (`jest`, `supertest`, `fast-check`, `nock`)
    - Set `"type": "module"` or use CommonJS (`require`) consistently — match the design's `app.js`/`server.js` split
    - Pin all dependency versions exactly
    - Add `"scripts": { "start": "node src/server.js", "test": "jest --runInBand" }` to `package.json`
    - Create `.env.example` with all variables from the design's environment table
    - _Requirements: 5.5, 10.3_
  - [x] 1.2 Create `src/config/env.js` that reads and exports all environment variables with defaults and fails fast if required variables are missing when `BEDROCK_MOCK !== 'true'`
    - Export: `PORT`, `AWS_REGION`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `BEDROCK_MODEL_ID`, `BEDROCK_MOCK`, `CORS_ORIGINS`
    - _Requirements: 5.5, 10.3_
  - [x] 1.3 Create `src/errors/AppError.js` defining `AppError`, `BedrockParseError`, and `ValidationError` classes as specified in the design
    - `AppError(message, statusCode, errorType)`
    - `BedrockParseError(message)` → statusCode 502, errorType `'UPSTREAM_ERROR'`
    - `ValidationError(message)` → statusCode 400, errorType `'VALIDATION_ERROR'`
    - _Requirements: 7.1, 7.2_

- [x] 2. Implement middleware layer
  - [x] 2.1 Create `src/middleware/security.js` that configures CORS (origins from `CORS_ORIGINS`) and sets `X-Content-Type-Options: nosniff` and `X-Frame-Options: DENY` on every response
    - _Requirements: 10.1, 10.2_
  - [x] 2.2 Write property test for CORS origin enforcement (Property 18)
    - **Property 18: CORS origin allowlist is enforced**
    - **Validates: Requirements 10.1**
    - File: `tests/unit/security.property.test.js`
    - Use `fc.webUrl()` as origin values; assert CORS headers present/absent depending on allowlist match
  - [x] 2.3 Create `src/middleware/rateLimiter.js` using `express-rate-limit` with a 30-request / 15-minute window; include `X-RateLimit-*` standard headers (draft-7); set `legacyHeaders: false`; return the structured 429 error body from the design
    - _Requirements: 8.1, 8.2, 8.3_
  - [x] 2.4 Create `src/middleware/errorHandler.js` implementing the full error middleware chain from the design: `AppError` → structured JSON; `MulterError LIMIT_FILE_SIZE` → 413; all others → 500 (log to console, no stack trace in body)
    - _Requirements: 7.1, 7.2_
  - [x] 2.5 Write property tests for error handler (Properties 13 and 14)
    - **Property 13: All error responses include required fields** — use `fc.record({ statusCode: fc.integer({ min: 400, max: 599 }), message: fc.string({ minLength: 1 }) })` to drive `AppError` instances through the handler
    - **Property 14: Unhandled exceptions never expose stack traces** — throw arbitrary `new Error(fc.string())` through the handler and assert response body does not contain `"Error:"` followed by a stack
    - **Validates: Requirements 7.1, 7.2**
    - File: `tests/unit/errorHandler.property.test.js`

- [x] 3. Implement utility modules
  - [x] 3.1 Create `src/utils/validators.js` with helper functions: `validateText(text)` (non-empty, ≤ 10 000 chars), `validateUrl(url)` (well-formed HTTP/HTTPS), `validateFilePresent(file)` — each throws `ValidationError` on failure
    - _Requirements: 1.2, 1.4, 4.2, 7.3_
  - [x] 3.2 Create `src/utils/multerConfig.js` exporting two multer instances (`imageUpload`, `audioUpload`) with memory storage, per-type MIME filters, and file-size limits (10 MB image, 25 MB audio); reject disallowed MIME types with HTTP 415 before buffering
    - _Requirements: 2.2, 2.3, 2.4, 3.2, 3.3, 3.4_
  - [x] 3.3 Write property tests for multer MIME validation (Properties 3 and 4)
    - **Property 3: Image MIME type validation is exhaustive** — iterate over `fc.constantFrom` of all MIME types; assert allowed ones proceed, others return 415
    - **Property 4: Audio MIME type validation is exhaustive** — same pattern for audio MIME types
    - **Validates: Requirements 2.2, 2.3, 3.2, 3.3**
    - File: `tests/unit/multerConfig.property.test.js`
  - [x] 3.4 Create `src/utils/analysisResult.js` exporting `buildAnalysisResult(partial, inputType)` that assigns a UUID v4 `id`, ISO 8601 `timestamp`, and `inputType`, then passes through all Bedrock-provided fields
    - _Requirements: 6.1, 6.4, 6.5_
  - [x] 3.5 Write property tests for `analysisResult.js` (Properties 10 and 11)
    - **Property 10: Confidence score is always clamped to [0, 100]** — use `fc.integer({ min: -1000, max: 1000 })` for raw `confidenceScore`; assert output is always in [0, 100]
    - **Property 11: Every Analysis_Result has a unique UUID** — call `buildAnalysisResult` N times (N drawn from `fc.array`); assert all `id` values are distinct
    - **Validates: Requirements 6.3, 6.4**
    - File: `tests/unit/analysisResult.property.test.js`

- [x] 4. Checkpoint — Ensure all unit tests for middleware and utilities pass
  - Run `jest tests/unit` with `BEDROCK_MOCK=true`. All tests must pass before proceeding. Ask the user if any failures need clarification.

- [x] 5. Implement service layer
  - [x] 5.1 Create `src/services/ocrService.js` implementing the `extractText(fileBuffer, mimeType): Promise<string>` interface; v1 returns a static placeholder string; export as a named function
    - _Requirements: 2.1, 2.6_
  - [x] 5.2 Create `src/services/sttService.js` implementing the `transcribe(fileBuffer, mimeType): Promise<string>` interface; v1 returns a static placeholder transcript; export as a named function
    - _Requirements: 3.1, 3.6_
  - [x] 5.3 Create `src/services/urlInspector.js` implementing the `inspect(url): Promise<URLContext>` interface using `axios` with `maxRedirects: 5`, `timeout: 10000`, and `responseType: 'text'`; strip HTML tags, collapse whitespace, and truncate body text to 2 000 characters; return `fetchFailed: true` on any network or timeout error
    - _Requirements: 4.3, 4.4, 4.5_
  - [x] 5.4 Write property test for URL Inspector body truncation (Property 7)
    - **Property 7: URL Inspector context assembly respects the 2,000 character limit**
    - **Validates: Requirements 4.5**
    - File: `tests/unit/urlInspector.property.test.js`
    - Use `fc.string({ maxLength: 100000 })` as synthetic page body; assert `bodyText.length <= 2000`
  - [x] 5.5 Create `src/services/bedrockService.js` with the `analyze(inputType, extractedContent): Promise<AnalysisResult>` interface; when `BEDROCK_MOCK === 'true'` return the deterministic mock result immediately; otherwise initialise `BedrockRuntimeClient` from env vars, invoke `InvokeModelCommand` with the structured Claude prompt, parse JSON response, validate all required fields are present, clamp `confidenceScore` to [0, 100], and throw `BedrockParseError` on parse or schema failure
    - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 5.6, 6.3_
  - [x] 5.6 Write property tests for `bedrockService.js` (Properties 8 and 9)
    - **Property 8: Missing Bedrock fields → BedrockParseError** — use `fc.record` with random field omissions across all seven required fields; assert `BedrockParseError` is thrown for any incomplete object
    - **Property 9: Prompt construction always includes JSON schema instructions** — use `fc.constantFrom('text','image','audio','url')` × `fc.string()` to drive `analyze()`; intercept the outgoing prompt and assert it contains an explicit JSON schema instruction
    - **Validates: Requirements 5.2, 5.3, 5.4**
    - File: `tests/unit/bedrockService.property.test.js`

- [x] 6. Checkpoint — Ensure all service unit tests pass
  - Run `jest tests/unit/urlInspector tests/unit/bedrockService` with `BEDROCK_MOCK=true`. All tests must pass before proceeding. Ask the user if any failures need clarification.

- [ ] 7. Implement route handlers and controllers
  - [x] 7.1 Create `src/controllers/textController.js`: validate `req.body.text` with `validateText`, call `bedrockService.analyze('text', text)`, build `AnalysisResult` via `buildAnalysisResult`, return HTTP 200 JSON
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5_
  - [-] 7.2 Write property tests for text controller (Properties 1 and 2)
    - **Property 1: Valid text input always produces an Analysis_Result** — use `fc.string({ minLength: 1, maxLength: 10000 })` as request body `text`; assert HTTP 200 and valid schema
    - **Property 2: Invalid text input is always rejected with HTTP 400** — use `fc.oneof(fc.constant(''), fc.string().filter(s => s.trim() === ''), fc.string({ minLength: 10001 }))` and absent field; assert HTTP 400 with `message` and `error` fields
    - **Validates: Requirements 1.1, 1.2, 1.4, 7.1**
    - File: `tests/unit/textController.property.test.js`
  - [x] 7.3 Create `src/controllers/imageController.js`: assert `req.file` is present (else `ValidationError` 400), call `ocrService.extractText`, reject empty OCR result with HTTP 422, call `bedrockService.analyze('image', extractedText)`, build and return `AnalysisResult`
    - _Requirements: 2.1, 2.5, 2.6, 2.7_
  - [x] 7.4 Create `src/controllers/audioController.js`: assert `req.file` is present (else `ValidationError` 400), call `sttService.transcribe`, reject empty transcript with HTTP 422, call `bedrockService.analyze('audio', transcript)`, build and return `AnalysisResult`
    - _Requirements: 3.1, 3.5, 3.6, 3.7_
  - [x] 7.5 Create `src/controllers/urlController.js`: validate `req.body.url` with `validateUrl`, call `urlInspector.inspect`, assemble context string from `URLContext` fields, call `bedrockService.analyze('url', context)`, build and return `AnalysisResult`
    - _Requirements: 4.1, 4.2, 4.4, 4.6_
  - [-] 7.6 Write property tests for URL controller (Properties 5 and 6)
    - **Property 5: Valid URL input always produces an Analysis_Result** — use `fc.webUrl()` as request body `url`; mock `urlInspector.inspect` to return a valid `URLContext`; assert HTTP 200 and valid schema
    - **Property 6: Malformed URL input is always rejected** — use `fc.string().filter(s => !isValidUrl(s))`; assert HTTP 400 with `message` and `error` fields
    - **Validates: Requirements 4.1, 4.2**
    - File: `tests/unit/urlController.property.test.js`
  - [-] 7.7 Create `src/routes/analyze.js` wiring `imageUpload` and `audioUpload` multer middleware to the image and audio routes, mounting all four controllers, and applying the rate limiter to the router
    - _Requirements: 1.1, 2.1, 3.1, 4.1, 8.1_
  - [-] 7.8 Create `src/routes/health.js` for `GET /health`: return `{ status: 'ok', uptime: process.uptime() }`; when `BEDROCK_MOCK !== 'true'` include a `bedrockReachable` boolean from a 5-second Bedrock connectivity check
    - _Requirements: 9.1, 9.2_

- [x] 8. Assemble Express app and entry point
  - [x] 8.1 Create `src/app.js` as an Express app factory: apply middleware in the order specified in the design (`express.json()` → security → rate limiter on `/analyze` → routes → 404 catch-all → global error middleware); export the app instance (no `listen` call)
    - _Requirements: 7.4, 10.1, 10.2_
  - [x] 8.2 Create `src/server.js` that imports the app factory, calls `app.listen(PORT)`, and logs the port on startup
    - _Requirements: 10.3_

- [x] 9. Checkpoint — Ensure all unit tests pass with assembled app
  - Run `jest tests/unit` with `BEDROCK_MOCK=true`. All tests must pass before proceeding. Ask the user if any failures need clarification.

- [x] 10. Write integration tests
  - [x] 10.1 Create `tests/integration/headers.property.test.js` testing Properties 12 and 17
    - **Property 12: Content-Type header on all responses** — use `supertest` against the full app; hit all endpoints with valid and invalid inputs; assert every response includes `content-type: application/json`
    - **Property 17: Security headers on all responses** — assert `X-Content-Type-Options: nosniff` and `X-Frame-Options: DENY` on all responses
    - **Validates: Requirements 6.2, 10.2**
  - [x] 10.2 Create `tests/integration/routing.property.test.js` testing Property 15
    - **Property 15: Undefined routes always return HTTP 404** — use `fc.webSegment()` to generate random path segments; assert HTTP 404 with JSON body containing `message`
    - **Validates: Requirements 7.4**
  - [x] 10.3 Create `tests/integration/rateLimiter.property.test.js` testing Property 16
    - **Property 16: X-RateLimit headers present on all /analyze/\* responses** — send requests to each `/analyze/*` endpoint; assert `X-RateLimit-Limit`, `X-RateLimit-Remaining`, and `X-RateLimit-Reset` headers are present on every response
    - Also assert the 31st request from the same IP returns HTTP 429 with `retryAfter` field
    - **Validates: Requirements 8.1, 8.2, 8.3**
  - [x] 10.4 Create `tests/integration/pipelines.test.js` with example-based integration tests:
    - Full pipeline: image upload → mock OCR → mock Bedrock → valid `AnalysisResult` response (HTTP 200)
    - Full pipeline: audio upload → mock STT → mock Bedrock → valid `AnalysisResult` response (HTTP 200)
    - Missing `image` field → HTTP 400; missing `audio` field → HTTP 400
    - OCR service returns empty string → HTTP 422; STT service returns empty string → HTTP 422
    - Bedrock SDK throws → HTTP 502
    - `GET /health` returns `{ status: 'ok', uptime: <number> }` with HTTP 200 in mock mode
    - `GET /health` in mock mode does NOT include `bedrockReachable`
    - _Requirements: 2.5, 2.6, 3.5, 3.6, 5.4, 9.1, 9.2_
  - [x] 10.5 Create `tests/integration/urlInspector.integration.test.js` using `nock` to intercept HTTP calls:
    - URL redirect following up to 5 hops → `finalUrl` reflects last redirect destination
    - URL timeout (mock delayed server) → `fetchFailed: true` in `URLContext`; analysis still returns HTTP 200
    - _Requirements: 4.3, 4.4_

- [x] 11. Final checkpoint — Ensure all tests pass
  - Run `jest --runInBand` with `BEDROCK_MOCK=true`. All unit and integration tests must pass. Ask the user if any failures need clarification.

---

## Notes

- Tasks marked with `*` are optional and can be skipped for a faster MVP build. All mandatory tasks must be completed first.
- `BEDROCK_MOCK=true` must be set for all test runs — no real AWS credentials are needed during development.
- Each task builds on the previous: errors → middleware → utils → services → controllers → routes → app assembly → integration tests. Avoid implementing a later task before its dependencies are in place.
- Property-based test sub-tasks are placed immediately after the component they validate to catch regressions early.
- The `tests/` directory mirrors the design's suggested layout: `tests/unit/` and `tests/integration/`.
- `nock` is used to intercept `axios` calls in URL Inspector tests; `supertest` drives all HTTP-layer integration tests.

---

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1", "1.2", "1.3"] },
    { "id": 1, "tasks": ["2.1", "2.3", "2.4", "3.1", "3.2", "3.4"] },
    { "id": 2, "tasks": ["2.2", "2.5", "3.3", "3.5", "5.1", "5.2", "5.3"] },
    { "id": 3, "tasks": ["5.4", "5.5"] },
    { "id": 4, "tasks": ["5.6", "7.1", "7.3", "7.4", "7.5"] },
    { "id": 5, "tasks": ["7.2", "7.6", "7.7", "7.8"] },
    { "id": 6, "tasks": ["8.1"] },
    { "id": 7, "tasks": ["8.2"] },
    { "id": 8, "tasks": ["10.1", "10.2", "10.3", "10.4", "10.5"] }
  ]
}
```
