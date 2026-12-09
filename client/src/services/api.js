/**
 * @fileoverview HTTP client for SAINIK SAMBAL backend API with timeout and structured error handling.
 */

import {
  API_TIMEOUT_MS,
  DEFAULT_LANGUAGE,
  PDF_BRIEF_FILENAME,
} from '../utils/constants.js';

const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api'
).replace(/\/$/, '');

/**
 * Executes a fetch request with an AbortController timeout guard.
 * @param {string} endpoint - API endpoint path starting with '/'.
 * @param {RequestInit} [options={}] - Fetch options.
 * @param {string} [timeoutMessage] - Custom timeout error message.
 * @returns {Promise<Response>} Raw fetch Response object.
 */
async function fetchWithTimeout(
  endpoint,
  options = {},
  timeoutMessage = 'Request timed out. Please verify the backend server is running.',
) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), API_TIMEOUT_MS);

  try {
    return await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {}),
      },
    });
  } catch (err) {
    if (err.name === 'AbortError') {
      throw new Error(timeoutMessage);
    }
    throw err;
  } finally {
    clearTimeout(timeoutId);
  }
}

/**
 * Executes a fetch request and parses JSON, throwing structured errors on non-2xx responses.
 * @param {string} endpoint - API endpoint path starting with '/'.
 * @param {RequestInit} [options={}] - Fetch options.
 * @returns {Promise<any>} Parsed JSON response body.
 */
async function requestJson(endpoint, options = {}) {
  const response = await fetchWithTimeout(endpoint, options);
  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const error = new Error(
      data.error || data.safetyNotice || `Request failed (${response.status})`,
    );
    error.status = response.status;
    error.payload = data;
    throw error;
  }

  return data;
}

/**
 * Fetches verified welfare schemes with optional context filters.
 * @param {object} [filters={}] - Filter parameters `{ category, branch, status, search }`.
 * @returns {Promise<{ count: number, schemes: object[] }>}
 */
export async function fetchSchemes(filters = {}) {
  const params = new URLSearchParams();
  if (filters.category && filters.category !== 'All') params.set('category', filters.category);
  if (filters.branch && filters.branch !== 'All') params.set('branch', filters.branch);
  if (filters.status && filters.status !== 'All') params.set('status', filters.status);
  if (filters.search && filters.search.trim()) params.set('search', filters.search.trim());

  const queryString = params.toString();
  return requestJson(`/schemes${queryString ? `?${queryString}` : ''}`);
}

/**
 * Submits a civilian welfare question to the AI assistant.
 * @param {object} params - Query payload.
 * @param {string} params.query - User question text.
 * @param {object} [params.userContext] - `{ branch, status, category }`.
 * @param {string} [params.language='en'] - Language code (`en`, `hi`, `bn`, `ta`).
 * @returns {Promise<object>} Structured AI guidance or OPSEC block notice.
 */
export async function queryAssistant({ query, userContext, language = DEFAULT_LANGUAGE }) {
  try {
    return await requestJson('/assistant/query', {
      method: 'POST',
      body: JSON.stringify({ query, userContext, language }),
    });
  } catch (error) {
    if (error.status === 403 && error.payload?.blockedReason) {
      return error.payload;
    }
    throw error;
  }
}

/**
 * Checks deterministic eligibility for a selected scheme and user context.
 * @param {object} params - Eligibility check payload.
 * @param {string} params.schemeId - Verified scheme ID.
 * @param {object} [params.userContext] - `{ branch, status }`.
 * @returns {Promise<object>} Eligibility breakdown and required documents.
 */
export async function checkEligibility({ schemeId, userContext }) {
  return requestJson('/eligibility/check', {
    method: 'POST',
    body: JSON.stringify({ schemeId, userContext }),
  });
}

/**
 * Fetches curated Life-Event Action Playbooks from the backend.
 * @returns {Promise<{ count: number, playbooks: object[] }>}
 */
export async function fetchPlaybooks() {
  return requestJson('/playbooks');
}

/**
 * Requests a stamped official A4 PDF brief from the backend and triggers a browser download.
 * @param {object} payload - Brief payload (`answer`, `nextSteps`, `documentsNeeded`, `citedSchemes`, `userContext`, `language`).
 * @returns {Promise<void>}
 */
export async function downloadWelfareBriefPdf(payload) {
  const response = await fetchWithTimeout(
    '/brief/pdf',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
    'PDF generation timed out. Please try again.',
  );

  if (!response.ok) {
    const errBody = await response.json().catch(() => ({}));
    throw new Error(errBody.error || errBody.safetyNotice || 'Failed to generate PDF brief.');
  }

  const blob = await response.blob();
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = PDF_BRIEF_FILENAME;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
}
