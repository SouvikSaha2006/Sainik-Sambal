/**
 * @fileoverview Deterministic knowledge-base retrieval and eligibility engine
 * for Indian Armed Forces family welfare schemes.
 */

import { readFileSync } from 'node:fs';
import { QUERY_LIMITS } from '../config/constants.js';

const SCHEMES_URL = new URL('../data/welfareSchemes.json', import.meta.url);
const WELFARE_SCHEMES = JSON.parse(readFileSync(SCHEMES_URL, 'utf-8'));

const STOP_WORDS = new Set([
  'a', 'an', 'the', 'is', 'are', 'was', 'were', 'be', 'been', 'being',
  'for', 'of', 'to', 'in', 'on', 'at', 'by', 'with', 'about', 'from',
  'and', 'or', 'but', 'not', 'my', 'i', 'me', 'we', 'our', 'you', 'your',
  'how', 'what', 'which', 'who', 'can', 'do', 'does', 'get', 'apply',
]);

/**
 * Tokenizes a query string into normalized search terms.
 * @param {string} text - Input query text.
 * @returns {string[]} Array of normalized tokens.
 */
function tokenizeQuery(text) {
  if (typeof text !== 'string') return [];
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter((token) => token.length > 1 && !STOP_WORDS.has(token));
}

/**
 * Checks whether a scheme matches the given branch, status, and category filters.
 * @param {object} scheme - Scheme record from the knowledge base.
 * @param {object} [filters={}] - Context filters `{ branch, status, category }`.
 * @returns {boolean} True if scheme satisfies all active filters.
 */
function matchesContextFilters(scheme, filters = {}) {
  const { branch, status, category } = filters;

  if (category && category !== 'All' && scheme.category.toLowerCase() !== category.toLowerCase()) {
    return false;
  }

  if (branch && branch !== 'All') {
    const branchMatch =
      scheme.eligibleBranches.includes('All') ||
      scheme.eligibleBranches.some((b) => b.toLowerCase() === branch.toLowerCase());
    if (!branchMatch) return false;
  }

  if (status && status !== 'All') {
    const statusMatch = scheme.eligibleStatuses.some(
      (s) => s.toLowerCase() === status.toLowerCase(),
    );
    if (!statusMatch) return false;
  }

  return true;
}

/**
 * Computes a deterministic relevance score for a scheme against query tokens.
 * @param {object} scheme - Scheme record.
 * @param {string[]} tokens - Normalized query tokens.
 * @param {object} [userContext={}] - Optional user context `{ branch, status, category }`.
 * @returns {number} Deterministic relevance score.
 */
function scoreScheme(scheme, tokens, userContext = {}) {
  let score = 0;

  const idText = scheme.id.toLowerCase();
  const titleText = scheme.title.toLowerCase();
  const summaryText = scheme.summary.toLowerCase();
  const categoryText = scheme.category.toLowerCase();
  const criteriaText = scheme.eligibilityCriteria.join(' ').toLowerCase();
  const docsText = scheme.requiredDocuments.join(' ').toLowerCase();
  const stepsText = scheme.applicationSteps.join(' ').toLowerCase();

  for (const token of tokens) {
    if (idText.includes(token)) score += 4;
    if (titleText.includes(token)) score += 5;
    if (categoryText.includes(token)) score += 3;
    if (summaryText.includes(token)) score += 3;
    if (criteriaText.includes(token)) score += 2;
    if (docsText.includes(token)) score += 1;
    if (stepsText.includes(token)) score += 1;
  }

  if (
    userContext.branch &&
    userContext.branch !== 'All' &&
    scheme.eligibleBranches.some((b) => b.toLowerCase() === userContext.branch.toLowerCase())
  ) {
    score += 1;
  }

  if (
    userContext.status &&
    userContext.status !== 'All' &&
    scheme.eligibleStatuses.some((s) => s.toLowerCase() === userContext.status.toLowerCase())
  ) {
    score += 2;
  }

  return score;
}

/**
 * Evaluates branch applicability for a scheme.
 * @param {object} scheme - Welfare scheme record.
 * @param {string | undefined} branch - Selected branch.
 * @returns {{ ok: boolean, matched?: string, verify?: string }}
 */
function evaluateBranchEligibility(scheme, branch) {
  if (!branch || branch === 'All') {
    return {
      ok: true,
      verify: 'Specify your service branch (Army, Navy, or Air Force) to confirm branch-specific applicability.',
    };
  }

  const branchOk =
    scheme.eligibleBranches.includes('All') ||
    scheme.eligibleBranches.some((b) => b.toLowerCase() === branch.toLowerCase());

  if (branchOk) {
    return { ok: true, matched: `Service branch (${branch}) is covered under this scheme.` };
  }

  return {
    ok: false,
    verify: `Service branch (${branch}) is not listed among eligible branches: ${scheme.eligibleBranches.join(', ')}.`,
  };
}

/**
 * Evaluates beneficiary status applicability for a scheme.
 * @param {object} scheme - Welfare scheme record.
 * @param {string | undefined} status - Selected family status.
 * @returns {{ ok: boolean, matched?: string, verify?: string }}
 */
function evaluateStatusEligibility(scheme, status) {
  if (!status || status === 'All') {
    return {
      ok: true,
      verify: 'Specify your status (Serving, Veteran, Veer Nari, or Dependent) for exact eligibility confirmation.',
    };
  }

  const statusOk = scheme.eligibleStatuses.some(
    (s) => s.toLowerCase() === status.toLowerCase(),
  );

  if (statusOk) {
    return {
      ok: true,
      matched: `Applicant status (${status}) meets the primary beneficiary category.`,
    };
  }

  return {
    ok: false,
    verify: `Applicant status (${status}) is outside the primary eligible statuses: ${scheme.eligibleStatuses.join(', ')}.`,
  };
}

/**
 * Returns all welfare schemes optionally filtered by category, branch, status, or search text.
 * @param {object} [filters={}] - Optional filter criteria.
 * @param {string} [filters.category] - Scheme category.
 * @param {string} [filters.branch] - Armed Forces branch.
 * @param {string} [filters.status] - Applicant status.
 * @param {string} [filters.search] - Free-text search query.
 * @returns {object[]} Filtered list of welfare schemes.
 */
export function getAllSchemes(filters = {}) {
  const { search, ...contextFilters } = filters;
  const contextFiltered = WELFARE_SCHEMES.filter((scheme) =>
    matchesContextFilters(scheme, contextFilters),
  );

  if (!search || typeof search !== 'string' || search.trim() === '') {
    return contextFiltered;
  }

  const tokens = tokenizeQuery(search);
  if (tokens.length === 0) {
    return contextFiltered;
  }

  return contextFiltered
    .map((scheme) => ({ scheme, score: scoreScheme(scheme, tokens, contextFilters) }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((entry) => entry.scheme);
}

/**
 * Finds a single welfare scheme by its unique ID.
 * @param {string} schemeId - Unique scheme identifier.
 * @returns {object | null} Matching scheme object or null if not found.
 */
export function getSchemeById(schemeId) {
  if (typeof schemeId !== 'string') return null;
  return WELFARE_SCHEMES.find((scheme) => scheme.id === schemeId) || null;
}

/**
 * Retrieves and ranks the most relevant verified schemes for a query and user context.
 * @param {string} query - Sanitized user query.
 * @param {object} [userContext={}] - User context `{ branch, status, category }`.
 * @param {number} [limit=4] - Maximum number of schemes to return.
 * @returns {object[]} Ranked list of relevant schemes.
 */
export function retrieveRelevantSchemes(
  query,
  userContext = {},
  limit = QUERY_LIMITS.DEFAULT_RETRIEVAL_LIMIT,
) {
  const tokens = tokenizeQuery(query);
  const candidates = WELFARE_SCHEMES.filter((scheme) =>
    matchesContextFilters(scheme, userContext),
  );

  const pool = candidates.length > 0 ? candidates : WELFARE_SCHEMES;
  const scored = pool
    .map((scheme) => ({ scheme, score: scoreScheme(scheme, tokens, userContext) }))
    .sort((a, b) => b.score - a.score);

  const positiveMatches = scored.filter((item) => item.score > 0);
  if (positiveMatches.length > 0) {
    return positiveMatches.slice(0, limit).map((item) => item.scheme);
  }

  return scored.slice(0, Math.min(limit, 3)).map((item) => item.scheme);
}

/**
 * Checks deterministic eligibility for a given scheme and user context.
 * @param {string} schemeId - Unique scheme identifier.
 * @param {object} [userContext={}] - User context `{ branch, status }`.
 * @returns {{
 *   eligible: boolean,
 *   matchedCriteria: string[],
 *   missingOrVerify: string[],
 *   requiredDocuments: string[]
 * }}
 */
export function checkEligibility(schemeId, userContext = {}) {
  const scheme = getSchemeById(schemeId);
  if (!scheme) {
    return {
      eligible: false,
      matchedCriteria: [],
      missingOrVerify: ['Requested welfare scheme was not found in the verified knowledge base.'],
      requiredDocuments: [],
    };
  }

  const branchEval = evaluateBranchEligibility(scheme, userContext.branch);
  const statusEval = evaluateStatusEligibility(scheme, userContext.status);

  const matchedCriteria = [branchEval.matched, statusEval.matched].filter(Boolean);
  const missingOrVerify = [branchEval.verify, statusEval.verify].filter(Boolean);

  if (branchEval.ok && statusEval.ok) {
    for (const criterion of scheme.eligibilityCriteria) {
      missingOrVerify.push(`Verify requirement: ${criterion}`);
    }
  }

  return {
    eligible: branchEval.ok && statusEval.ok,
    matchedCriteria,
    missingOrVerify,
    requiredDocuments: [...scheme.requiredDocuments],
  };
}
