/**
 * @fileoverview Pure, client-side document readiness calculation utilities
 * for SAINIK SAMBAL. Never transmits document status to any backend API.
 */

import { STORAGE_KEYS } from './constants.js';

export const STORAGE_KEY = STORAGE_KEYS.DOC_READINESS;

export const CORE_DOCUMENTS = [
  'ESM Identity Card',
  'Discharge Book',
  'SPARSH PPO',
  'Dependent Card',
  'Aadhaar Card',
  'Bank Passbook',
  'Bonafide Certificate',
];

const CORE_DOCUMENT_KEYWORDS = {
  'ESM Identity Card': ['esm identity card', 'esm / widow identity', 'esm / veer nari identity', 'esm id'],
  'Discharge Book': ['discharge book'],
  'SPARSH PPO': ['ppo', 'sparsh ppo'],
  'Dependent Card': ['dependent card', 'dependent identity card'],
  'Aadhaar Card': ['aadhaar'],
  'Bank Passbook': ['bank passbook', 'bank account'],
  'Bonafide Certificate': ['bonafide'],
};

/**
 * Calculates overall document readiness progress across the 7 core military-family documents.
 *
 * @param {Record<string, boolean>} [checkedDocs={}] - Map of core document name to checked boolean.
 * @returns {{ percentage: number, completedCount: number, totalCount: number }}
 */
export function calculateReadinessScore(checkedDocs = {}) {
  const totalCount = CORE_DOCUMENTS.length;
  const completedCount = CORE_DOCUMENTS.filter((doc) => Boolean(checkedDocs[doc])).length;
  const percentage = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  return { percentage, completedCount, totalCount };
}

/**
 * Evaluates a scheme's required documents against the user's locally checked core documents.
 *
 * @param {string[]} [schemeRequiredDocs=[]] - Required document descriptions from a scheme.
 * @param {Record<string, boolean>} [checkedDocs={}] - Map of core document name to checked boolean.
 * @returns {{ isReady: boolean, missingDocs: string[], matchedCount: number }}
 */
export function evaluateSchemeReadiness(schemeRequiredDocs = [], checkedDocs = {}) {
  if (!Array.isArray(schemeRequiredDocs) || schemeRequiredDocs.length === 0) {
    return { isReady: true, missingDocs: [], matchedCount: 0 };
  }

  const normalizedDocs = schemeRequiredDocs.map((d) => String(d).toLowerCase());
  const applicableCoreDocs = CORE_DOCUMENTS.filter((coreDoc) => {
    const keywords = CORE_DOCUMENT_KEYWORDS[coreDoc] || [coreDoc.toLowerCase()];
    return normalizedDocs.some((reqDoc) => keywords.some((kw) => reqDoc.includes(kw)));
  });

  const missingDocs = applicableCoreDocs.filter((doc) => !checkedDocs[doc]);
  const matchedCount = applicableCoreDocs.length - missingDocs.length;

  return {
    isReady: missingDocs.length === 0,
    missingDocs,
    matchedCount,
  };
}
