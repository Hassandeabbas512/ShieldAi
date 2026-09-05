/**
 * Real API service for the ShieldAI backend.
 *
 * Replaces the mock functions in src/utils/mockApi.ts with actual HTTP calls
 * to the Node.js backend running on the development machine.
 *
 * Endpoints:
 *   POST /analyze/text   – JSON body  { "text": "..." }
 *   POST /analyze/url    – JSON body  { "url": "..." }
 *   POST /analyze/image  – multipart/form-data, field "image" (jpeg/png/webp ≤10MB)
 *   POST /analyze/audio  – multipart/form-data, field "audio" (mpeg/wav/ogg/mp4 ≤25MB)
 *
 * All endpoints return a unified AnalysisResult object on success (HTTP 200).
 * On error they return { message, error } with an appropriate HTTP status code.
 */

import { API_BASE_URL, TIMEOUT_MS } from '../config/api';
import { AnalysisResult } from '../mocks/analysisResult';

// ---------------------------------------------------------------------------
// Shared helpers
// ---------------------------------------------------------------------------

/**
 * Returns an AbortSignal that fires after TIMEOUT_MS milliseconds.
 */
function makeTimeoutSignal(): AbortSignal {
  const controller = new AbortController();
  setTimeout(() => controller.abort(), TIMEOUT_MS);
  return controller.signal;
}

/**
 * Parses a backend response.
 * On HTTP 200 it returns the JSON body typed as AnalysisResult.
 * On any other status it throws an ApiError with the backend's message.
 */
async function parseResponse(res: Response): Promise<AnalysisResult> {
  let body: any;
  try {
    body = await res.json();
  } catch {
    throw new ApiError(`Server returned an unparseable response (HTTP ${res.status}).`, res.status);
  }

  if (!res.ok) {
    // Backend error shape: { message: string, error: string }
    const msg = body?.message ?? `Request failed with status ${res.status}.`;
    throw new ApiError(msg, res.status, body?.error);
  }

  return body as AnalysisResult;
}

// ---------------------------------------------------------------------------
// Public error class
// ---------------------------------------------------------------------------

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number = 0,
    public readonly errorCode?: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

// ---------------------------------------------------------------------------
// Endpoint functions
// ---------------------------------------------------------------------------

/**
 * POST /analyze/text
 *
 * @param text – The suspicious message / email / SMS to analyse (1–10,000 chars).
 */
export async function analyzeText(text: string): Promise<AnalysisResult> {
  let res: Response;
  try {
    res = await fetch(`${API_BASE_URL}/analyze/text`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text }),
      signal: makeTimeoutSignal(),
    });
  } catch (err: any) {
    if (err?.name === 'AbortError') {
      throw new ApiError('The request timed out. Check your network connection and try again.', 0);
    }
    throw new ApiError(`Network error: ${err?.message ?? 'Unknown error'}`, 0);
  }

  return parseResponse(res);
}

/**
 * POST /analyze/url
 *
 * @param url – A well-formed http/https URL to inspect.
 */
export async function analyzeUrl(url: string): Promise<AnalysisResult> {
  let res: Response;
  try {
    res = await fetch(`${API_BASE_URL}/analyze/url`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url }),
      signal: makeTimeoutSignal(),
    });
  } catch (err: any) {
    if (err?.name === 'AbortError') {
      throw new ApiError('The request timed out. Check your network connection and try again.', 0);
    }
    throw new ApiError(`Network error: ${err?.message ?? 'Unknown error'}`, 0);
  }

  return parseResponse(res);
}

/**
 * Converts a local file URI (file:// or content://) to a Blob with an explicit MIME type.
 * Local file fetches on Android often yield an empty string or "application/octet-stream".
 * Multer strictly validates against allowed MIME types (image/jpeg, audio/mp4, etc.),
 * so we explicitly re-slice the Blob with the correct MIME type.
 */
async function uriToBlob(uri: string, mimeType: string): Promise<Blob> {
  let blob: Blob;
  try {
    const res = await fetch(uri);
    blob = await res.blob();
  } catch {
    blob = await new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.onload = () => resolve(xhr.response as Blob);
      xhr.onerror = () => reject(new Error('Failed to read file as blob'));
      xhr.responseType = 'blob';
      xhr.open('GET', uri, true);
      xhr.send(null);
    });
  }

  // Force the explicit MIME type on the blob so multipart headers include it
  if (!blob.type || blob.type === 'application/octet-stream' || blob.type !== mimeType) {
    return blob.slice(0, blob.size, mimeType);
  }

  return blob;
}

/**
 * POST /analyze/image
 *
 * Uploads an image file as multipart/form-data.
 * The backend accepts image/jpeg, image/png, image/webp ≤ 10 MB.
 *
 * @param uri      – Local file URI from expo-image-picker (e.g. file:///…)
 * @param mimeType – MIME type string (e.g. "image/jpeg")
 * @param filename – Optional filename hint (defaults to "upload.jpg")
 */
export async function analyzeImage(
  uri: string,
  mimeType: string = 'image/jpeg',
  filename: string = 'upload.jpg',
): Promise<AnalysisResult> {
  let resolvedMime = mimeType;
  if (!resolvedMime || resolvedMime === 'application/octet-stream') {
    const lowerName = filename.toLowerCase();
    if (lowerName.endsWith('.png')) resolvedMime = 'image/png';
    else if (lowerName.endsWith('.webp')) resolvedMime = 'image/webp';
    else resolvedMime = 'image/jpeg';
  }

  const form = new FormData();
  try {
    const blob = await uriToBlob(uri, resolvedMime);
    form.append('image', blob, filename);
  } catch {
    form.append('image', { uri, name: filename, type: resolvedMime } as any);
  }

  let res: Response;
  try {
    res = await fetch(`${API_BASE_URL}/analyze/image`, {
      method: 'POST',
      body: form,
      signal: makeTimeoutSignal(),
    });
  } catch (err: any) {
    if (err?.name === 'AbortError') {
      throw new ApiError('The request timed out. Check your network connection and try again.', 0);
    }
    throw new ApiError(`Network error: ${err?.message ?? 'Unknown error'}`, 0);
  }

  return parseResponse(res);
}

/**
 * POST /analyze/audio
 *
 * Uploads an audio recording as multipart/form-data.
 * The backend accepts audio/mpeg, audio/wav, audio/ogg, audio/mp4 ≤ 25 MB.
 *
 * expo-audio records in AAC/M4A format by default, which is transmitted as
 * audio/mp4 — one of the four accepted MIME types.
 *
 * @param uri      – Local file URI from expo-audio recorder (e.g. file:///…)
 * @param mimeType – MIME type string (defaults to "audio/mp4" for M4A/AAC)
 * @param filename – Optional filename hint
 */
export async function analyzeAudio(
  uri: string,
  mimeType: string = 'audio/mp4',
  filename: string = 'recording.m4a',
): Promise<AnalysisResult> {
  let resolvedMime = mimeType;
  if (!resolvedMime || resolvedMime === 'application/octet-stream') {
    const lowerName = filename.toLowerCase();
    if (lowerName.endsWith('.mp3')) resolvedMime = 'audio/mpeg';
    else if (lowerName.endsWith('.wav')) resolvedMime = 'audio/wav';
    else if (lowerName.endsWith('.ogg')) resolvedMime = 'audio/ogg';
    else resolvedMime = 'audio/mp4';
  }

  const form = new FormData();
  try {
    const blob = await uriToBlob(uri, resolvedMime);
    form.append('audio', blob, filename);
  } catch {
    form.append('audio', { uri, name: filename, type: resolvedMime } as any);
  }

  let res: Response;
  try {
    res = await fetch(`${API_BASE_URL}/analyze/audio`, {
      method: 'POST',
      body: form,
      signal: makeTimeoutSignal(),
    });
  } catch (err: any) {
    if (err?.name === 'AbortError') {
      throw new ApiError('The request timed out. Check your network connection and try again.', 0);
    }
    throw new ApiError(`Network error: ${err?.message ?? 'Unknown error'}`, 0);
  }

  return parseResponse(res);
}
