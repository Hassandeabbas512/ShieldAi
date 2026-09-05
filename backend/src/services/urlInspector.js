'use strict';

const axios = require('axios');

/**
 * URL Inspector Service
 *
 * Fetches a URL, follows redirects, and extracts visible page text for
 * downstream threat analysis. On any network or timeout error the function
 * returns a URLContext with fetchFailed: true so the caller can still invoke
 * the Bedrock service using the raw URL string as context.
 *
 * Satisfies Requirements 4.3, 4.4, 4.5
 *
 * URLContext shape:
 * {
 *   originalUrl : string   — the URL passed in by the caller
 *   finalUrl    : string   — the URL after following redirects
 *   domain      : string   — hostname of finalUrl
 *   pageTitle   : string   — text content of the first <title> element
 *   bodyText    : string   — visible body text, ≤ 2,000 characters
 *   fetchFailed : boolean  — true when the HTTP fetch could not be completed
 * }
 *
 * @param {string} url - A well-formed HTTP/HTTPS URL to inspect
 * @returns {Promise<URLContext>}
 */
async function inspect(url) {
  let response;

  try {
    response = await axios.get(url, {
      maxRedirects: 5,
      timeout: 10000,
      responseType: 'text',
      // Prevent axios from throwing on non-2xx status codes so we can still
      // extract whatever text the server returned (e.g. a 404 page).
      validateStatus: () => true,
    });
  } catch (err) {
    // Network error, timeout, DNS failure, TLS error, redirect loop, etc.
    return buildFailedContext(url);
  }

  // Resolve the final URL after any redirects.
  // axios exposes the underlying Node.js http.ClientRequest on response.request.
  // response.request.res.responseUrl is set by Node's http module after redirects.
  const finalUrl =
    (response.request && response.request.res && response.request.res.responseUrl) ||
    url;

  let domain = '';
  try {
    domain = new URL(finalUrl).hostname;
  } catch (_) {
    // fallback — should never happen for a valid response URL
    domain = '';
  }

  const html = typeof response.data === 'string' ? response.data : '';

  const pageTitle = extractTitle(html);
  const bodyText = extractBodyText(html);

  return {
    originalUrl: url,
    finalUrl,
    domain,
    pageTitle,
    bodyText,
    fetchFailed: false,
  };
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * Returns a URLContext that signals a failed fetch.
 * All text fields are empty strings; fetchFailed is true.
 *
 * @param {string} originalUrl
 * @returns {URLContext}
 */
function buildFailedContext(originalUrl) {
  return {
    originalUrl,
    finalUrl: '',
    domain: '',
    pageTitle: '',
    bodyText: '',
    fetchFailed: true,
  };
}

/**
 * Extracts the text content of the first <title> element in an HTML string.
 * Returns an empty string if no <title> tag is found.
 *
 * @param {string} html
 * @returns {string}
 */
function extractTitle(html) {
  const match = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  if (!match) return '';
  // Strip any nested tags (shouldn't exist in <title> but be defensive)
  return stripTags(match[1]).trim();
}

/**
 * Extracts visible body text from an HTML string by:
 *  1. Removing <script> and <style> blocks entirely (content + tags)
 *  2. Stripping all remaining HTML tags
 *  3. Collapsing runs of whitespace (spaces, tabs, newlines) to single spaces
 *  4. Trimming leading/trailing whitespace
 *  5. Truncating to 2,000 characters
 *
 * @param {string} html
 * @returns {string} Visible text, ≤ 2,000 characters
 */
function extractBodyText(html) {
  // Remove <script>…</script> and <style>…</style> blocks completely.
  let text = html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ');

  text = stripTags(text);
  text = collapseWhitespace(text);
  text = text.trim();

  return text.slice(0, 2000);
}

/**
 * Removes all HTML/XML tags from a string, replacing each with a space so
 * adjacent words don't get merged.
 *
 * @param {string} str
 * @returns {string}
 */
function stripTags(str) {
  return str.replace(/<[^>]+>/g, ' ');
}

/**
 * Collapses any run of whitespace characters (space, tab, newline, CR, etc.)
 * to a single ASCII space.
 *
 * @param {string} str
 * @returns {string}
 */
function collapseWhitespace(str) {
  return str.replace(/\s+/g, ' ');
}

module.exports = { inspect };
