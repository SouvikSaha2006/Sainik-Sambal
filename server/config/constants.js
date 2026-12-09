/**
 * @fileoverview Centralized configuration constants for the SAINIK SAMBAL backend.
 * Consolidates HTTP status codes, cache limits, rate limiting, security bounds,
 * supported languages, OPSEC messages, Gemini settings, and PDF layout tokens.
 */

export const HTTP_STATUS = Object.freeze({
  OK: 200,
  BAD_REQUEST: 400,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  PAYLOAD_TOO_LARGE: 413,
  TOO_MANY_REQUESTS: 429,
  INTERNAL_SERVER_ERROR: 500,
});

export const CACHE_CONFIG = Object.freeze({
  DEFAULT_TTL_MS: 10 * 60 * 1000,
  DEFAULT_MAX_ENTRIES: 250,
  SCHEME_MAX_ENTRIES: 200,
  ELIGIBILITY_MAX_ENTRIES: 200,
  PLAYBOOK_MAX_ENTRIES: 50,
});

export const RATE_LIMIT_CONFIG = Object.freeze({
  DEFAULT_WINDOW_MS: 60_000,
  DEFAULT_MAX_REQUESTS: 60,
  MAX_TRACKED_IPS: 1000,
});

export const SECURITY_CONFIG = Object.freeze({
  QUERY_PAYLOAD_LIMIT: '8kb',
  MAX_SANITIZE_DEPTH: 5,
  MAX_SANITIZE_ARRAY_ITEMS: 50,
  DEFAULT_CLIENT_ORIGIN: 'http://localhost:5173',
  DEFAULT_PORT: 5000,
});

export const QUERY_LIMITS = Object.freeze({
  MAX_QUERY_LENGTH: 1000,
  MAX_EVALUATION_LENGTH: 2000,
  MAX_OPTIONAL_STRING_LENGTH: 100,
  MAX_PDF_STEPS: 15,
  MAX_PDF_DOCS: 20,
  MAX_PDF_SCHEMES: 10,
  MAX_SCHEME_TITLE_LENGTH: 200,
  DEFAULT_RETRIEVAL_LIMIT: 4,
});

export const SUPPORTED_LANGUAGES = Object.freeze({
  en: 'English',
  hi: 'Hindi (Devanagari script)',
  bn: 'Bengali (Bangla script)',
  ta: 'Tamil (Tamil script)',
});

export const DEFAULT_LANGUAGE = 'en';
export const VALID_LANGUAGES = new Set(Object.keys(SUPPORTED_LANGUAGES));
export const VALID_CATEGORIES = new Set([
  'all',
  'welfare',
  'education',
  'healthcare',
  'documentation',
]);

export const OPSEC_MESSAGES = Object.freeze({
  BLOCKED_REASON: 'OPSEC_RESTRICTION',
  INVALID_INPUT_REASON: 'INVALID_INPUT',
  INVALID_INPUT_NOTICE: 'Please enter a valid welfare question.',
  SAFETY_NOTICE:
    'For security and operational safety, Sainik Sambal strictly supports civilian family welfare and cannot process queries about military operations, troop deployments, or personnel service details. Please ask about welfare schemes, ECHS healthcare, or family scholarships.',
});

export const GEMINI_CONFIG = Object.freeze({
  MODEL: 'gemini-2.5-flash',
  TEMPERATURE: 0.2,
  MANDATORY_DISCLAIMER:
    'This platform provides general welfare guidance and does not replace official authorities or provide legal, financial, or medical advice.',
});

export const PDF_LAYOUT = Object.freeze({
  PAGE_SIZE: 'A4',
  MARGINS: Object.freeze({ top: 40, bottom: 65, left: 48, right: 48 }),
  HEADER_BANNER_HEIGHT: 82,
  ACCENT_BAR_HEIGHT: 4,
  CONTEXT_STRIP_Y: 100,
  CONTEXT_STRIP_HEIGHT: 56,
  FOOTER_OFFSET_Y: 52,
  PAGE_BREAK_HEADING: 130,
  PAGE_BREAK_STEP: 95,
  PAGE_BREAK_ITEM: 85,
  BRIEF_FILENAME: 'Sainik-Sambal-Welfare-Brief.pdf',
  FOOTER_DISCLAIMER:
    'General civilian welfare guidance only. Does not replace official authorities or provide legal, financial, or medical advice.',
  COLORS: Object.freeze({
    olive: '#1B241E',
    brass: '#9A7B3E',
    linen: '#EFECE5',
    alabaster: '#F9F8F4',
    slate: '#3D483F',
    border: '#D8D5CC',
    safetyRed: '#8B2E24',
    ink: '#1A1A1A',
    linkBlue: '#1D4ED8',
  }),
});
