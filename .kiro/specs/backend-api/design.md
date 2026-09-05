# Design Document: ShieldAI Backend API

## Overview

The ShieldAI backend is a Node.js/Express REST API that acts as the intelligence gateway for the ShieldAI mobile application. It accepts user-submitted content across four input channels — raw text, image screenshots, audio recordings, and URLs — extracts machine-readable content from each, and routes the extracted text through Amazon Bedrock (Claude) for threat classification.

The API returns a structured `Analysis_Result` JSON object on every successful call. The frontend treats this schema as a stable contract: it never needs to know which input channel was used to derive the analysis.

**Key design goals:**
- A single unified analysis schema (`Analysis_Result`) consumed by all four endpoints
- A single `Bedrock_Service` module that owns all prompt engineering and AWS SDK interactions
- Mock-mode support (`BEDROCK_MOCK=true`) so the entire API runs locally without AWS credentials
- Consistent, machine-readable error responses across all failure modes
- Per-IP rate limiting to protect against AWS Bedrock cost overruns

**Future considerations:**
- SageMaker endpoint integration: the `Bedrock_Service` abstraction is designed so the underlying inference provider can be swapped without changing route handlers
- OCR and STT services use mock implementations in v1; the interface is stable for real library integration later

---

## Architecture

The system follows a layered architecture with strict separation between HTTP transport, business logic, and external service calls.

```mermaid
graph TD
    Client[Mobile App / Test Client]
    Client -->|HTTP| RateLimit[Rate Limit Middleware]
    RateLimit --> CORS[CORS + Security Headers Middleware]
    CORS --> Routes[Express Router]

    Routes --> TextRoute[POST /analyze/text]
    Routes --> ImageRoute[POST /analyze/image]
    Routes --> AudioRoute[POST /analyze/audio]
    Routes --> URLRoute[POST /analyze/url]
    Routes --> HealthRoute[GET /health]

    TextRoute --> TextController[Text Controller]
    ImageRoute --> ImageController[Image Controller]
    AudioRoute --> AudioController[Audio Controller]
    URLRoute --> URLController[URL Controller]

    TextController --> BedrockService[Bedrock Service]
    ImageController --> OCRService[OCR Service mock]
    ImageController --> BedrockService
    AudioController --> STTService[STT Service mock]
    AudioController --> BedrockService
    URLController --> URLInspector[URL Inspector]
    URLController --> BedrockService

    BedrockService -->|AWS SDK v3| Bedrock[(Amazon Bedrock\nClaude Model)]

    Routes --> ErrorMiddleware[Global Error Middleware]
```

### Directory Layout

```
backend/
├── src/
│   ├── app.js                  # Express app factory (no listen call)
│   ├── server.js               # Entry point — calls app.listen()
│   ├── config/
│   │   └── env.js              # Validated env var exports
│   ├── middleware/
│   │   ├── rateLimiter.js      # express-rate-limit configuration
│   │   ├── security.js         # CORS + security headers
│   │   └── errorHandler.js     # Global error middleware
│   ├── routes/
│   │   ├── analyze.js          # /analyze/* router
│   │   └── health.js           # /health router
│   ├── controllers/
│   │   ├── textController.js
│   │   ├── imageController.js
│   │   ├── audioController.js
│   │   └── urlController.js
│   ├── services/
│   │   ├── bedrockService.js   # AWS SDK v3 + prompt engineering
│   │   ├── ocrService.js       # Mock OCR (v1)
│   │   ├── sttService.js       # Mock STT (v1)
│   │   └── urlInspector.js     # axios-based URL fetcher
│   ├── utils/
│   │   ├── validators.js       # Input validation helpers
│   │   ├── analysisResult.js   # Analysis_Result factory + schema validation
│   │   └── multerConfig.js     # Multer factory for image and audio
│   └── errors/
│       └── AppError.js         # Typed error class
├── tests/
│   ├── unit/
│   └── integration/
├── .env.example
└── package.json
```

---

## Components and Interfaces

### 1. Express App (`src/app.js`)

The app factory applies middleware in this order:

1. `express.json()` — parse JSON request bodies
2. Security middleware (CORS + `X-Content-Type-Options`, `X-Frame-Options`)
3. Rate limiter (applied to `/analyze/*` prefix)
4. Routes (`/analyze/*`, `/health`)
5. 404 catch-all handler
6. Global error middleware

The app is exported as a function so tests can instantiate it in isolation.

### 2. Route Handlers

Each `/analyze/*` route is kept thin — it validates input, calls the appropriate service(s), assembles the `Analysis_Result`, and returns it. No business logic lives in route handlers.

**Text route:**
```
POST /analyze/text
Content-Type: application/json
Body: { "text": "<string>" }
```

**Image route:**
```
POST /analyze/image
Content-Type: multipart/form-data
Field: image (binary, jpeg/png/webp, ≤ 10 MB)
```

**Audio route:**
```
POST /analyze/audio
Content-Type: multipart/form-data
Field: audio (binary, mpeg/wav/ogg/mp4, ≤ 25 MB)
```

**URL route:**
```
POST /analyze/url
Content-Type: application/json
Body: { "url": "<http|https URL>" }
```

### 3. Multer Configuration (`src/utils/multerConfig.js`)

Two multer instances are created by a factory function, one per file type:

```js
// imageUpload — limits.fileSize: 10 * 1024 * 1024
// audioUpload — limits.fileSize: 25 * 1024 * 1024
```

`fileFilter` rejects files whose `mimetype` is not in the allowed set before the upload is buffered. When multer throws a `MulterError` with code `LIMIT_FILE_SIZE`, the global error handler translates it to HTTP 413.

Storage strategy: `memoryStorage()` — buffers are passed directly to OCR/STT services without touching disk.

### 4. OCR Service (`src/services/ocrService.js`)

**Interface:**
```typescript
extractText(fileBuffer: Buffer, mimeType: string): Promise<string>
```

v1 mock implementation returns a static placeholder string to simulate OCR output. The interface is stable for replacement with a real library (e.g., Tesseract.js, AWS Textract) in v2.

If the returned string is empty or whitespace-only, the caller rejects with HTTP 422.

### 5. STT Service (`src/services/sttService.js`)

**Interface:**
```typescript
transcribe(fileBuffer: Buffer, mimeType: string): Promise<string>
```

v1 mock implementation returns a static placeholder transcript. Interface is compatible with a real Whisper-based integration in v2.

If the transcript is empty or whitespace-only, the caller rejects with HTTP 422.

### 6. URL Inspector (`src/services/urlInspector.js`)

**Interface:**
```typescript
inspect(url: string): Promise<URLContext>
```

**`URLContext` type:**
```typescript
interface URLContext {
  originalUrl: string;
  finalUrl: string;
  domain: string;
  pageTitle: string;
  bodyText: string;      // ≤ 2,000 characters of visible body text
  fetchFailed: boolean;
}
```

Implementation uses `axios` with:
- `maxRedirects: 5`
- `timeout: 10000` (10 seconds)
- `responseType: 'text'`

On successful fetch, visible text is extracted by stripping HTML tags, collapsing whitespace, and truncating to 2,000 characters. On timeout or connection error, the function returns a `URLContext` with `fetchFailed: true` and empty text fields — analysis proceeds using only the URL string itself.

### 7. Bedrock Service (`src/services/bedrockService.js`)

The central service module. All AWS SDK interactions are isolated here.

**Interface:**
```typescript
analyze(inputType: 'text' | 'image' | 'audio' | 'url', extractedContent: string): Promise<AnalysisResult>
```

**Internals:**

1. Constructs a structured system prompt and user message using the Claude Messages API format
2. Sends `InvokeModelCommand` via `BedrockRuntimeClient`
3. Parses the response body as JSON
4. Validates all required fields are present; throws `BedrockParseError` if not
5. Clamps `confidenceScore` to [0, 100]
6. Returns the parsed `AnalysisResult`

**Client initialization:**
```js
const client = new BedrockRuntimeClient({
  region: process.env.AWS_REGION,
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  },
});
```

**Mock mode:** When `BEDROCK_MOCK === 'true'`, the `analyze` function returns a deterministic mock `AnalysisResult` immediately, bypassing the AWS SDK entirely. This is the default mode for local development and all automated tests.

**Prompt structure:**

The system prompt instructs Claude to:
- Act as a cybersecurity threat analyst
- Analyze content in English, Urdu, or Roman Urdu
- Respond ONLY in a valid JSON object matching the `AnalysisResult` schema
- Never include explanatory text outside the JSON

The user message includes the `inputType` label and the `extractedContent`.

### 8. Analysis Result Factory (`src/utils/analysisResult.js`)

**Interface:**
```typescript
buildAnalysisResult(partial: BedrockResponse, inputType: string): AnalysisResult
```

Assembles the final response object by:
- Assigning a new `uuid/v4` ID
- Setting `timestamp` to `new Date().toISOString()`
- Attaching `inputType`
- Passing through all Bedrock-provided fields

### 9. Error Classes (`src/errors/AppError.js`)

```typescript
class AppError extends Error {
  constructor(message: string, statusCode: number, errorType: string)
}

class BedrockParseError extends AppError {
  constructor(message: string)  // statusCode: 502
}

class ValidationError extends AppError {
  constructor(message: string)  // statusCode: 400
}
```

### 10. Rate Limiter (`src/middleware/rateLimiter.js`)

Configured with `express-rate-limit`:
```js
rateLimit({
  windowMs: 15 * 60 * 1000,  // 15 minutes
  limit: 30,
  standardHeaders: 'draft-7',  // X-RateLimit-* headers
  legacyHeaders: false,
  message: { message: '...', error: 'RATE_LIMIT_EXCEEDED', retryAfter: <seconds> },
})
```

Applied as router-level middleware to the `/analyze` router, so `/health` is not rate-limited.

---

## Data Models

### `AnalysisResult`

The unified response schema returned by all four `/analyze/*` endpoints on success:

```typescript
interface AnalysisResult {
  id: string;                   // UUID v4
  threatLevel: 'high' | 'medium' | 'low';
  confidenceScore: number;      // integer, 0–100 (clamped)
  attackType: string;           // non-empty
  techniques: Technique[];      // non-empty array
  explanation: string;          // non-empty
  recommendations: string[];    // non-empty array
  summary: string;              // non-empty
  inputType: 'text' | 'image' | 'audio' | 'url';
  timestamp: string;            // ISO 8601 UTC
}

interface Technique {
  name: string;
  description: string;
}
```

### Error Response

All error responses follow this schema:

```typescript
interface ErrorResponse {
  message: string;    // human-readable description
  error: string;      // machine-readable error type (e.g. "VALIDATION_ERROR")
}
```

For HTTP 429, an additional field is included:

```typescript
interface RateLimitErrorResponse extends ErrorResponse {
  retryAfter: number;  // seconds until window resets
}
```

### `URLContext` (internal)

```typescript
interface URLContext {
  originalUrl: string;
  finalUrl: string;
  domain: string;
  pageTitle: string;
  bodyText: string;    // ≤ 2,000 chars
  fetchFailed: boolean;
}
```

### Environment Variables

| Variable | Required | Default | Description |
|---|---|---|---|
| `PORT` | No | `3000` | HTTP listen port |
| `AWS_REGION` | Yes* | — | AWS region for Bedrock |
| `AWS_ACCESS_KEY_ID` | Yes* | — | AWS access key |
| `AWS_SECRET_ACCESS_KEY` | Yes* | — | AWS secret key |
| `BEDROCK_MODEL_ID` | Yes* | — | Claude model ID (e.g. `anthropic.claude-3-5-sonnet-20241022-v2:0`) |
| `BEDROCK_MOCK` | No | `false` | Set to `"true"` to bypass AWS SDK |
| `CORS_ORIGINS` | No | `*` | Comma-separated allowed origins |

*Not required when `BEDROCK_MOCK=true`

---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Valid text input always produces an Analysis_Result

*For any* non-empty string (regardless of language, script, or content), a POST to `/analyze/text` with that string in the `text` field SHALL return HTTP 200 with a response body that conforms to the `AnalysisResult` schema.

**Validates: Requirements 1.1, 6.1**

---

### Property 2: Invalid text input is always rejected with HTTP 400

*For any* POST to `/analyze/text` where the `text` field is absent, an empty string, composed entirely of whitespace, or exceeds 10,000 characters, the API SHALL return HTTP 400 with a JSON error body containing both a `message` and an `error` field.

**Validates: Requirements 1.2, 1.4, 7.1**

---

### Property 3: File MIME type validation is exhaustive for image uploads

*For any* file upload to `/analyze/image`, if the file's MIME type is one of `image/jpeg`, `image/png`, or `image/webp`, the request SHALL proceed to the OCR pipeline; for any other MIME type, the API SHALL return HTTP 415.

**Validates: Requirements 2.2, 2.3**

---

### Property 4: File MIME type validation is exhaustive for audio uploads

*For any* file upload to `/analyze/audio`, if the file's MIME type is one of `audio/mpeg`, `audio/wav`, `audio/ogg`, or `audio/mp4`, the request SHALL proceed to the STT pipeline; for any other MIME type, the API SHALL return HTTP 415.

**Validates: Requirements 3.2, 3.3**

---

### Property 5: Valid URL input always produces an Analysis_Result

*For any* well-formed HTTP or HTTPS URL string, a POST to `/analyze/url` SHALL return HTTP 200 with a response body conforming to the `AnalysisResult` schema (regardless of whether the URL fetch succeeds or times out).

**Validates: Requirements 4.1, 4.4**

---

### Property 6: Malformed URL input is always rejected

*For any* string that is not a well-formed HTTP or HTTPS URL (including strings missing the scheme, using non-HTTP protocols, or containing illegal characters), the API SHALL return HTTP 400 with a JSON error body containing `message` and `error` fields.

**Validates: Requirements 4.2**

---

### Property 7: URL Inspector context assembly respects the 2,000 character limit

*For any* URL fetch result (regardless of page body length), the `bodyText` field assembled in the `URLContext` SHALL contain at most 2,000 characters of visible text.

**Validates: Requirements 4.5**

---

### Property 8: Bedrock Service response validation catches all missing fields

*For any* JSON object returned by the Claude model that is missing one or more of the required fields (`threatLevel`, `confidenceScore`, `attackType`, `techniques`, `explanation`, `recommendations`, `summary`), the `Bedrock_Service` SHALL throw a `BedrockParseError`.

**Validates: Requirements 5.3, 5.4**

---

### Property 9: Prompt construction always includes JSON schema instructions

*For any* `(inputType, extractedContent)` pair passed to `Bedrock_Service.analyze()`, the constructed prompt SHALL contain an explicit JSON schema instruction directing Claude to respond exclusively in valid JSON.

**Validates: Requirements 5.2**

---

### Property 10: Confidence score is always clamped to [0, 100]

*For any* integer value returned by the Claude model for `confidenceScore` (including negative numbers and numbers above 100), the final `AnalysisResult.confidenceScore` field SHALL be an integer in the range [0, 100] inclusive.

**Validates: Requirements 6.3**

---

### Property 11: Every Analysis_Result has a unique UUID

*For any* two Analysis_Result objects produced by the API (regardless of input, timing, or endpoint), their `id` fields SHALL be distinct UUID v4 strings.

**Validates: Requirements 6.4**

---

### Property 12: All responses include the correct Content-Type header

*For any* request to any endpoint (success or error), the response SHALL include a `Content-Type: application/json` header.

**Validates: Requirements 6.2**

---

### Property 13: All error responses include required fields

*For any* error condition on any endpoint, the response body SHALL be a JSON object containing at minimum both a `message` string field and an `error` string field.

**Validates: Requirements 7.1**

---

### Property 14: Unhandled exceptions never expose stack traces

*For any* unhandled exception thrown within a route handler (regardless of exception type or message), the HTTP response body SHALL NOT contain the substring `"Error:"` followed by a stack trace, and the status code SHALL be 500.

**Validates: Requirements 7.2**

---

### Property 15: Undefined routes always return HTTP 404

*For any* request path that does not match a defined route (regardless of HTTP method), the API SHALL return HTTP 404 with a JSON error body containing a `message` field.

**Validates: Requirements 7.4**

---

### Property 16: X-RateLimit headers are present on all /analyze/* responses

*For any* request to any `/analyze/*` endpoint (regardless of rate limit status), the response SHALL include `X-RateLimit-Limit`, `X-RateLimit-Remaining`, and `X-RateLimit-Reset` headers.

**Validates: Requirements 8.3**

---

### Property 17: Security headers are present on all responses

*For any* request to any endpoint, the response SHALL include both `X-Content-Type-Options: nosniff` and `X-Frame-Options: DENY` headers.

**Validates: Requirements 10.2**

---

### Property 18: CORS origin allowlist is enforced

*For any* request with an `Origin` header, if the origin matches an entry in `CORS_ORIGINS`, the response SHALL include the appropriate CORS headers; if it does not match, the CORS headers SHALL be absent.

**Validates: Requirements 10.1**

---

## Error Handling

### Error Classification

| Condition | HTTP Status | `error` field |
|---|---|---|
| Missing / empty / whitespace text | 400 | `VALIDATION_ERROR` |
| Text exceeds 10,000 chars | 400 | `VALIDATION_ERROR` |
| Missing image/audio file field | 400 | `VALIDATION_ERROR` |
| Missing / malformed URL | 400 | `VALIDATION_ERROR` |
| Unsupported MIME type (image) | 415 | `UNSUPPORTED_MEDIA_TYPE` |
| Unsupported MIME type (audio) | 415 | `UNSUPPORTED_MEDIA_TYPE` |
| Image file > 10 MB | 413 | `FILE_TOO_LARGE` |
| Audio file > 25 MB | 413 | `FILE_TOO_LARGE` |
| OCR returns no text | 422 | `EXTRACTION_FAILED` |
| STT returns empty transcript | 422 | `EXTRACTION_FAILED` |
| Bedrock parse / validation error | 502 | `UPSTREAM_ERROR` |
| Bedrock SDK / network error | 502 | `UPSTREAM_ERROR` |
| Rate limit exceeded | 429 | `RATE_LIMIT_EXCEEDED` |
| Unhandled exception | 500 | `INTERNAL_ERROR` |
| Route not found | 404 | `NOT_FOUND` |

### Error Middleware Chain

```
Route handler throws AppError
        ↓
Global error middleware (src/middleware/errorHandler.js)
        ↓
if (err instanceof AppError)
    → res.status(err.statusCode).json({ message, error })
else if (err instanceof MulterError && err.code === 'LIMIT_FILE_SIZE')
    → res.status(413).json({ message: '...', error: 'FILE_TOO_LARGE' })
else
    → log full error to console
    → res.status(500).json({ message: 'Internal server error', error: 'INTERNAL_ERROR' })
    // stack trace is NEVER included in the response body
```

### Bedrock Service Error Handling

The Bedrock service distinguishes three failure modes:

1. **AWS SDK error** (network failure, authentication error, throttling) → re-thrown as `AppError(502)`
2. **JSON parse failure** (Claude response is not valid JSON) → thrown as `BedrockParseError(502)`
3. **Schema validation failure** (required fields missing) → thrown as `BedrockParseError(502)`

All three surface as HTTP 502 to the client.

### URL Inspector Fault Tolerance

The URL inspector has a deliberate soft-failure design. Fetch errors (timeout, DNS failure, TLS error, non-2xx responses) do not abort the analysis request. Instead, they set `fetchFailed: true` on the `URLContext`, and the Bedrock service is invoked with the URL string alone as context. This allows the API to provide at least a basic analysis even when the target URL is unreachable.

---

## Testing Strategy

This feature uses a dual testing approach: property-based tests for universal correctness properties and example-based unit/integration tests for specific scenarios, edge cases, and infrastructure wiring.

### Property-Based Testing

**Library:** [fast-check](https://fast-check.dev/) (TypeScript/JavaScript PBT library)

**Configuration:** Each property test runs a minimum of 100 iterations (fast-check default: 100).

Each property test is tagged with a comment referencing the design property it validates:
```js
// Feature: backend-api, Property 1: valid text input always produces an Analysis_Result
```

**Properties to implement as property-based tests:**

| Property | Test File | fast-check Arbitraries |
|---|---|---|
| P1: Valid text → Analysis_Result | `tests/unit/textController.property.test.js` | `fc.string({ minLength: 1, maxLength: 10000 })` |
| P2: Invalid text → HTTP 400 | `tests/unit/textController.property.test.js` | `fc.oneof(fc.constant(''), fc.string().filter(s => s.trim() === ''), fc.string({ minLength: 10001 }))` |
| P3: Image MIME validation | `tests/unit/multerConfig.property.test.js` | `fc.constantFrom(...MimeTypes)` |
| P4: Audio MIME validation | `tests/unit/multerConfig.property.test.js` | `fc.constantFrom(...MimeTypes)` |
| P5: Valid URL → Analysis_Result | `tests/unit/urlController.property.test.js` | `fc.webUrl()` |
| P6: Malformed URL → HTTP 400 | `tests/unit/urlController.property.test.js` | `fc.string().filter(s => !isValidUrl(s))` |
| P7: URL context ≤ 2,000 chars | `tests/unit/urlInspector.property.test.js` | `fc.string({ maxLength: 100000 })` |
| P8: Missing Bedrock fields → BedrockParseError | `tests/unit/bedrockService.property.test.js` | `fc.record(...)` with random field omissions |
| P9: Prompt includes JSON instruction | `tests/unit/bedrockService.property.test.js` | `fc.constantFrom('text','image','audio','url')` × `fc.string()` |
| P10: Confidence score clamping | `tests/unit/analysisResult.property.test.js` | `fc.integer({ min: -1000, max: 1000 })` |
| P11: UUID uniqueness | `tests/unit/analysisResult.property.test.js` | `fc.array(fc.anything(), { minLength: 2, maxLength: 50 })` |
| P12: Content-Type header on all responses | `tests/integration/headers.property.test.js` | All endpoint combinations |
| P13: Error body has message + error fields | `tests/unit/errorHandler.property.test.js` | `fc.record({ statusCode: fc.integer(), message: fc.string() })` |
| P14: Unhandled exceptions → no stack trace | `tests/unit/errorHandler.property.test.js` | `fc.string()` as error messages |
| P15: Undefined routes → HTTP 404 | `tests/integration/routing.property.test.js` | `fc.webSegment()` as random paths |
| P16: X-RateLimit headers present | `tests/integration/rateLimiter.property.test.js` | Multiple request counts |
| P17: Security headers on all responses | `tests/integration/headers.property.test.js` | All endpoints |
| P18: CORS origin enforcement | `tests/unit/security.property.test.js` | `fc.webUrl()` as origin values |

### Example-Based Unit Tests

Specific scenarios that don't generalize as universal properties:

- `BEDROCK_MOCK=true` returns deterministic mock without calling AWS SDK
- Missing `image` field returns HTTP 400
- Missing `audio` field returns HTTP 400
- OCR service returns empty string → HTTP 422
- STT service returns empty string → HTTP 422
- Bedrock SDK throws → HTTP 502
- `GET /health` returns `{ status: 'ok', uptime: <number> }` with HTTP 200
- `GET /health` in mock mode does not include `bedrockReachable`
- Rate limit exceeded returns HTTP 429 with `retryAfter` field

### Integration Tests

End-to-end tests against the full Express app (with `BEDROCK_MOCK=true`):

- URL redirect following (up to 5 hops) — tested with a local redirect server fixture
- URL timeout fallback sets `fetchFailed: true` — tested with a delayed mock server
- Full pipeline: image upload → mock OCR → mock Bedrock → valid Analysis_Result response
- Full pipeline: audio upload → mock STT → mock Bedrock → valid Analysis_Result response
- Rate limiter blocks 31st request from same IP within window

### Test Infrastructure Notes

- All Bedrock calls in unit tests use `BEDROCK_MOCK=true`; no real AWS calls are made
- multer file uploads are tested using `supertest` with `Buffer` payloads
- URL Inspector HTTP calls are intercepted using `nock` or `msw` in unit tests
- Integration tests use `supertest` against the exported Express app instance
