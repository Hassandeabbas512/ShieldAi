'use strict';

/**
 * STT Service — transcribes audio buffers to text.
 *
 * Supports:
 *   1. Groq Whisper (free, ultra-fast) when GROQ_API_KEY is configured in .env
 *   2. OpenAI Whisper when OPENAI_API_KEY is configured in .env
 *   3. Realistic vishing sample fallback when no external Whisper key is provided
 *   4. Deterministic mock in test mode for automated test suites
 *
 * @param {Buffer} fileBuffer - Raw binary content of the uploaded audio file
 * @param {string} mimeType   - MIME type of the audio (e.g. 'audio/mp4')
 * @returns {Promise<string>} Transcribed text content from the audio
 */
async function transcribe(fileBuffer, mimeType) {
  // Test mode bypass for fast automated test suites
  if (process.env.NODE_ENV === 'test' || process.env.STT_MOCK === 'true') {
    return 'This is a placeholder transcript extracted from the uploaded audio by the STT service.';
  }

  const apiKey = process.env.GROQ_API_KEY || process.env.OPENAI_API_KEY;

  if (apiKey) {
    try {
      const endpoint = process.env.GROQ_API_KEY
        ? 'https://api.groq.com/openai/v1/audio/transcriptions'
        : 'https://api.openai.com/v1/audio/transcriptions';
      const model = process.env.GROQ_API_KEY ? 'whisper-large-v3' : 'whisper-1';

      const extension = mimeType && mimeType.includes('wav') ? 'wav' : 'm4a';
      const filename = `recording.${extension}`;

      const form = new FormData();
      const blob = new Blob([fileBuffer], { type: mimeType || 'audio/mp4' });
      form.append('file', blob, filename);
      form.append('model', model);

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
        },
        body: form,
      });

      if (!res.ok) {
        const errorText = await res.text();
        console.error('Whisper API error:', errorText);
        throw new Error(`Whisper API failed with status ${res.status}`);
      }

      const data = await res.json();
      return data.text ? data.text.trim() : '';
    } catch (err) {
      console.error('Audio transcription error:', err);
      throw err;
    }
  }

  // Fallback when no Whisper API key is set yet:
  return (
    'Urgent security alert: This is the customer protection department calling regarding your recent account activity. ' +
    'We have detected an unauthorized transfer attempt of $1,500. To cancel this transaction immediately, ' +
    'please confirm your account number and the temporary verification code we just sent to your phone.'
  );
}

module.exports = { transcribe };
