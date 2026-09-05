'use strict';

/**
 * URL Controller — handles POST /analyze/url requests.
 *
 * Pipeline:
 *   1. Validate req.body.url with validateUrl (throws ValidationError on failure)
 *   2. Inspect the URL via urlInspector.inspect() to fetch page content
 *   3. Assemble a context string from the URLContext fields
 *   4. Analyze the context string via the Bedrock service
 *   5. Build and return the AnalysisResult (HTTP 200)
 *
 * If the URL fetch fails (fetchFailed: true), analysis still proceeds using
 * the URL string alone — the URL Inspector's soft-failure design ensures the
 * endpoint never aborts due to an unreachable target URL.
 *
 * Requirements: 4.1, 4.2, 4.4, 4.6
 */

const { validateUrl } = require('../utils/validators');
const urlInspector = require('../services/urlInspector');
const { analyze } = require('../services/bedrockService');
const { buildAnalysisResult } = require('../utils/analysisResult');

/**
 * Assembles a human-readable context string from a URLContext object for
 * consumption by the Bedrock threat analysis service.
 *
 * When the fetch failed, only the original URL is included so that Bedrock
 * can still perform a basic structural / domain analysis.
 *
 * @param {object} urlContext - URLContext returned by urlInspector.inspect()
 * @param {string} urlContext.originalUrl
 * @param {string} urlContext.finalUrl
 * @param {string} urlContext.domain
 * @param {string} urlContext.pageTitle
 * @param {string} urlContext.bodyText
 * @param {boolean} urlContext.fetchFailed
 * @returns {string}
 */
function assembleContextString(urlContext) {
  const { originalUrl, finalUrl, domain, pageTitle, bodyText, fetchFailed } = urlContext;

  if (fetchFailed) {
    // The page could not be fetched — provide the URL alone as context.
    return `URL: ${originalUrl}\nNote: The URL could not be fetched. Analysis is based on the URL structure and domain only.`;
  }

  const lines = [`URL: ${originalUrl}`];

  // Only include finalUrl when a redirect actually occurred.
  if (finalUrl && finalUrl !== originalUrl) {
    lines.push(`Final URL: ${finalUrl}`);
  }

  if (domain) {
    lines.push(`Domain: ${domain}`);
  }

  if (pageTitle) {
    lines.push(`Page Title: ${pageTitle}`);
  }

  if (bodyText) {
    lines.push(`Page Content: ${bodyText}`);
  }

  return lines.join('\n');
}

/**
 * POST /analyze/url
 *
 * Request body (JSON):
 *   { "url": "<well-formed http or https URL>" }
 *
 * Success response (HTTP 200):
 *   AnalysisResult JSON object
 *
 * @param {import('express').Request}  req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 */
async function analyzeUrl(req, res, next) {
  try {
    const { url } = req.body;

    // ------------------------------------------------------------------
    // 1. Validate URL format (Requirement 4.2)
    //    Throws ValidationError (HTTP 400) for absent, non-string, or
    //    non-HTTP/HTTPS values.
    // ------------------------------------------------------------------
    validateUrl(url);

    // ------------------------------------------------------------------
    // 2. Inspect URL — fetch page content and follow redirects (Req 4.3, 4.4)
    //    Returns a URLContext with fetchFailed: true on any network error;
    //    the pipeline continues either way.
    // ------------------------------------------------------------------
    const urlContext = await urlInspector.inspect(url);

    // ------------------------------------------------------------------
    // 3. Assemble context string for Bedrock (Requirement 4.6)
    //    Combines URL, domain, page title, and body text into a single
    //    human-readable block that the prompt can include verbatim.
    // ------------------------------------------------------------------
    const contextString = assembleContextString(urlContext);

    // ------------------------------------------------------------------
    // 4. Bedrock threat analysis (Requirement 4.4)
    // ------------------------------------------------------------------
    const partial = await analyze('url', contextString);

    // ------------------------------------------------------------------
    // 5. Build and return the unified AnalysisResult (Requirement 4.1)
    // ------------------------------------------------------------------
    const result = buildAnalysisResult(partial, 'url');

    return res.status(200).json(result);
  } catch (err) {
    return next(err);
  }
}

module.exports = { analyzeUrl };
