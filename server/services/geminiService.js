/**
 * @fileoverview Gemini AI synthesis service with deterministic offline fallback
 * for SAINIK SAMBAL. Uses @google/genai (gemini-2.5-flash) grounded strictly
 * in retrieved verified welfare schemes.
 */

import { GoogleGenAI } from '@google/genai';
import {
  DEFAULT_LANGUAGE,
  GEMINI_CONFIG,
  SUPPORTED_LANGUAGES,
} from '../config/constants.js';

export const MANDATORY_DISCLAIMER = GEMINI_CONFIG.MANDATORY_DISCLAIMER;

/**
 * Builds the strict system prompt grounding Gemini in retrieved schemes only.
 * @param {string} language - Target language code (`en`, `hi`, `bn`, `ta`).
 * @returns {string} System instruction string.
 */
function buildSystemPrompt(language) {
  const languageLabel = SUPPORTED_LANGUAGES[language] || SUPPORTED_LANGUAGES[DEFAULT_LANGUAGE];

  return [
    'You are SAINIK SAMBAL, a compassionate, accurate welfare guidance assistant for Indian Armed Forces families (Serving personnel, Veterans, Veer Naris, and Dependents).',
    'STRICT GROUNDING RULES:',
    '1. Answer ONLY using the verified welfare scheme records provided in the prompt context. Do NOT invent scheme names, URLs, amounts, deadlines, or eligibility rules.',
    '2. If the provided schemes do not cover a specific question, state that clearly and direct the user to their nearest Zila Sainik Board (ZSB) or Record Office.',
    '3. Never discuss or speculate on military operations, deployments, unit locations, or classified topics.',
    `4. Respond in ${languageLabel} for the "answer", "nextSteps", and "documentsNeeded" fields.`,
    '5. Output ONLY valid JSON matching this exact schema:',
    '{',
    '  "answer": "Clear, empathetic, grounded explanation in the requested language.",',
    '  "nextSteps": ["Actionable step 1", "Actionable step 2"],',
    '  "documentsNeeded": ["Required document 1", "Required document 2"],',
    '  "citedSchemes": [{ "id": "scheme-id", "title": "Scheme Title", "officialSourceUrl": "https://..." }],',
    `  "disclaimer": "${MANDATORY_DISCLAIMER}"`,
    '}',
  ].join('\n');
}

/**
 * Formats retrieved schemes into a compact JSON context block for the prompt.
 * @param {object[]} schemes - Retrieved scheme records.
 * @returns {string} Pretty-printed JSON context string.
 */
function formatSchemeContext(schemes) {
  return JSON.stringify(
    schemes.map((s) => ({
      id: s.id,
      title: s.title,
      category: s.category,
      eligibleBranches: s.eligibleBranches,
      eligibleStatuses: s.eligibleStatuses,
      summary: s.summary,
      eligibilityCriteria: s.eligibilityCriteria,
      requiredDocuments: s.requiredDocuments,
      applicationSteps: s.applicationSteps,
      officialSourceName: s.officialSourceName,
      officialSourceUrl: s.officialSourceUrl,
    })),
    null,
    2,
  );
}

/**
 * Builds the user prompt combining family context, query, and grounding schemes.
 * @param {string} query - Sanitized user query.
 * @param {object[]} retrievedSchemes - Retrieved scheme records.
 * @param {object} userContext - Family context `{ branch, status, category }`.
 * @returns {string} Formatted user prompt.
 */
function buildUserPrompt(query, retrievedSchemes, userContext) {
  const contextLine = `User Context: Branch=${userContext.branch || 'All'}, Status=${userContext.status || 'All'}, Category=${userContext.category || 'All'}`;
  return [
    contextLine,
    `User Question: ${query}`,
    '',
    'Verified Welfare Schemes Context:',
    formatSchemeContext(retrievedSchemes),
  ].join('\n');
}

/**
 * Filters a list to non-empty trimmed strings.
 * @param {unknown} list - Candidate array.
 * @returns {string[]} Non-empty strings.
 */
function filterNonEmptyStrings(list) {
  if (!Array.isArray(list)) return [];
  return list.filter((item) => typeof item === 'string' && item.trim().length > 0);
}

/**
 * Normalizes and validates parsed AI response fields against the required schema.
 * @param {object} raw - Parsed JSON object from Gemini.
 * @param {object[]} retrievedSchemes - Grounding schemes for citation fallback.
 * @returns {{
 *   answer: string,
 *   nextSteps: string[],
 *   documentsNeeded: string[],
 *   citedSchemes: Array<{ id: string, title: string, officialSourceUrl: string }>,
 *   disclaimer: string
 * }}
 */
function normalizeStructuredResponse(raw, retrievedSchemes) {
  const defaultCitations = retrievedSchemes.slice(0, 3).map((s) => ({
    id: s.id,
    title: s.title,
    officialSourceUrl: s.officialSourceUrl,
  }));

  const rawCitations = Array.isArray(raw?.citedSchemes)
    ? raw.citedSchemes
        .filter((c) => c && typeof c.title === 'string' && typeof c.officialSourceUrl === 'string')
        .map((c) => ({
          id: typeof c.id === 'string' ? c.id : '',
          title: c.title,
          officialSourceUrl: c.officialSourceUrl,
        }))
    : [];

  return {
    answer:
      typeof raw?.answer === 'string' && raw.answer.trim().length > 0
        ? raw.answer.trim()
        : 'Based on our verified records, please review the recommended steps and official portals below.',
    nextSteps: filterNonEmptyStrings(raw?.nextSteps),
    documentsNeeded: filterNonEmptyStrings(raw?.documentsNeeded),
    citedSchemes: rawCitations.length > 0 ? rawCitations : defaultCitations,
    disclaimer: MANDATORY_DISCLAIMER,
  };
}

/**
 * Returns the default fallback response when no matching schemes exist.
 * @returns {{
 *   answer: string,
 *   nextSteps: string[],
 *   documentsNeeded: string[],
 *   citedSchemes: Array<{ id: string, title: string, officialSourceUrl: string }>,
 *   disclaimer: string,
 *   source: 'fallback'
 * }}
 */
function buildEmptySchemeFallback() {
  return {
    answer:
      'No exact matching welfare scheme was found in the current knowledge base. Please contact your nearest Zila Sainik Board (ZSB) or Record Office for official assistance.',
    nextSteps: ['Visit your nearest Zila Sainik Board (ZSB) with your Discharge Book or Serving ID.'],
    documentsNeeded: ['Service / ESM Identity Card', 'Aadhaar Card', 'PPO or Discharge Book'],
    citedSchemes: [],
    disclaimer: MANDATORY_DISCLAIMER,
    source: 'fallback',
  };
}

/**
 * Generates a deterministic offline fallback response grounded in retrieved schemes.
 * Ensures full functionality when GEMINI_API_KEY is absent or the API is unavailable.
 *
 * @param {string} query - Sanitized user query.
 * @param {object[]} retrievedSchemes - Relevant verified schemes.
 * @param {string} [language='en'] - Requested language code.
 * @returns {{
 *   answer: string,
 *   nextSteps: string[],
 *   documentsNeeded: string[],
 *   citedSchemes: Array<{ id: string, title: string, officialSourceUrl: string }>,
 *   disclaimer: string,
 *   source: 'fallback'
 * }}
 */
export function buildFallbackResponse(query, retrievedSchemes, language = DEFAULT_LANGUAGE) {
  if (!Array.isArray(retrievedSchemes) || retrievedSchemes.length === 0) {
    return buildEmptySchemeFallback();
  }

  const primary = retrievedSchemes[0];
  const additionalTitles = retrievedSchemes.slice(1, 3).map((s) => s.title);
  const languageNote =
    language !== DEFAULT_LANGUAGE && SUPPORTED_LANGUAGES[language]
      ? ` (Note: Offline fallback mode active; displaying verified English records for requested language '${language}'.)`
      : '';

  const answerParts = [
    `Based on verified official records for "${query}", the most relevant scheme is ${primary.title}: ${primary.summary}`,
  ];
  if (additionalTitles.length > 0) {
    answerParts.push(`Related schemes you may also explore: ${additionalTitles.join('; ')}.`);
  }

  return {
    answer: `${answerParts.join(' ')}${languageNote}`,
    nextSteps: Array.from(
      new Set(retrievedSchemes.slice(0, 2).flatMap((s) => s.applicationSteps.slice(0, 2))),
    ),
    documentsNeeded: Array.from(
      new Set(retrievedSchemes.slice(0, 2).flatMap((s) => s.requiredDocuments)),
    ).slice(0, 6),
    citedSchemes: retrievedSchemes.slice(0, 3).map((s) => ({
      id: s.id,
      title: s.title,
      officialSourceUrl: s.officialSourceUrl,
    })),
    disclaimer: MANDATORY_DISCLAIMER,
    source: 'fallback',
  };
}

/**
 * Generates a structured welfare guidance response using Gemini 2.5 Flash,
 * falling back deterministically if the API key is missing or the call fails.
 *
 * @param {object} params - Query parameters.
 * @param {string} params.query - Sanitized user query.
 * @param {object[]} params.retrievedSchemes - Verified schemes from retrievalEngine.
 * @param {object} [params.userContext={}] - User context `{ branch, status, category }`.
 * @param {string} [params.language='en'] - Target language (`en`, `hi`, `bn`, `ta`).
 * @returns {Promise<{
 *   answer: string,
 *   nextSteps: string[],
 *   documentsNeeded: string[],
 *   citedSchemes: Array<{ id: string, title: string, officialSourceUrl: string }>,
 *   disclaimer: string,
 *   source: 'gemini' | 'fallback'
 * }>}
 */
export async function generateWelfareGuidance({
  query,
  retrievedSchemes,
  userContext = {},
  language = DEFAULT_LANGUAGE,
}) {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  const normalizedLang = SUPPORTED_LANGUAGES[language] ? language : DEFAULT_LANGUAGE;

  if (!apiKey || !Array.isArray(retrievedSchemes) || retrievedSchemes.length === 0) {
    return buildFallbackResponse(query, retrievedSchemes, normalizedLang);
  }

  try {
    const ai = new GoogleGenAI({ apiKey });
    const response = await ai.models.generateContent({
      model: GEMINI_CONFIG.MODEL,
      contents: buildUserPrompt(query, retrievedSchemes, userContext),
      config: {
        systemInstruction: buildSystemPrompt(normalizedLang),
        responseMimeType: 'application/json',
        temperature: GEMINI_CONFIG.TEMPERATURE,
      },
    });

    if (!response?.text) {
      return buildFallbackResponse(query, retrievedSchemes, normalizedLang);
    }

    const parsed = JSON.parse(response.text);
    return {
      ...normalizeStructuredResponse(parsed, retrievedSchemes),
      source: 'gemini',
    };
  } catch (error) {
    console.error('[geminiService] Falling back to deterministic responder:', error.message);
    return buildFallbackResponse(query, retrievedSchemes, normalizedLang);
  }
}
