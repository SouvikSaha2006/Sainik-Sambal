/**
 * @fileoverview Centralized frontend configuration constants for SAINIK SAMBAL.
 */

export const STORAGE_KEYS = Object.freeze({
  DOC_READINESS: 'sainik_sambal_doc_readiness',
});

export const DEFAULT_LANGUAGE = 'en';

export const INITIAL_CONTEXT = Object.freeze({
  branch: 'All',
  status: 'All',
  category: 'All',
});

export const BRANCH_OPTIONS = Object.freeze(['All', 'Army', 'Navy', 'Air Force']);

export const STATUS_OPTIONS = Object.freeze([
  'All',
  'Serving',
  'Veteran',
  'Veer Nari',
  'Dependent',
]);

export const CATEGORY_OPTIONS = Object.freeze([
  { value: 'All', label: 'All' },
  { value: 'education', label: 'Education' },
  { value: 'healthcare', label: 'Healthcare' },
  { value: 'documentation', label: 'Documentation' },
  { value: 'welfare', label: 'Welfare' },
]);

export const MAX_QUERY_LENGTH = 1000;
export const API_TIMEOUT_MS = 15_000;
export const PDF_BRIEF_FILENAME = 'Sainik-Sambal-Welfare-Brief.pdf';
export const OPSEC_BLOCKED_REASON = 'OPSEC_RESTRICTION';

export const QUICK_PROMPTS = Object.freeze([
  'PMSS Scholarship eligibility?',
  'ECHS Dependent Card process',
  'Veer Nari pension & rehabilitation',
  'SPARSH Digital Life Certificate',
]);
