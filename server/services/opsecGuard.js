/**
 * @fileoverview Multi-layered OPSEC & PII safety guardrails for SAINIK SAMBAL.
 * Pure, deterministic functions to redact sensitive personal identifiers
 * and block operationally sensitive (OPSEC) or classified military queries.
 */

export const OPSEC_BLOCKED_REASON = 'OPSEC_RESTRICTION';

export const OPSEC_SAFETY_NOTICE =
  'For security and operational safety, Sainik Sambal strictly supports civilian family welfare and cannot process queries about military operations, troop deployments, or personnel service details. Please ask about welfare schemes, ECHS healthcare, or family scholarships.';

const MAX_EVALUATION_LENGTH = 2000;

const PII_RULES = [
  {
    field: 'AADHAAR',
    pattern: /\b\d{4}[ -]?\d{4}[ -]?\d{4}\b/g,
    replacement: '[REDACTED_AADHAAR]',
  },
  {
    field: 'PAN',
    pattern: /\b[A-Z]{5}\d{4}[A-Z]\b/gi,
    replacement: '[REDACTED_PAN]',
  },
  {
    field: 'SERVICE_NO',
    pattern: /\b(?:IC|SS|SL|JC|SC|MR|NR|AR)[-\s]?\d{3,10}[A-Z]?\b/gi,
    replacement: '[REDACTED_SERVICE_NO]',
  },
  {
    field: 'SERVICE_NO',
    pattern: /\b(?:SERVICE|REGIMENTAL|ARMY|NAVY|AIR\s*FORCE)\s*(?:NO|NUMBER|ID|#)\.?\s*:?\s*[A-Z0-9-]{4,14}\b/gi,
    replacement: '[REDACTED_SERVICE_NO]',
  },
  {
    field: 'SERVICE_NO',
    pattern: /\b(?=[A-Z0-9]*\d)[A-Z0-9]{5,10}[A-Z]\b/g,
    replacement: '[REDACTED_SERVICE_NO]',
  },
  {
    field: 'MOBILE',
    pattern: /(?:\+91[\s-]?|0)?\b[6-9]\d{9}\b/g,
    replacement: '[REDACTED_MOBILE]',
  },
  {
    field: 'DOB',
    pattern: /\b(?:0?[1-9]|[12]\d|3[01])[/-](?:0?[1-9]|1[0-2])[/-](?:19|20)\d{2}\b/g,
    replacement: '[REDACTED_DOB]',
  },
];

const OPSEC_PATTERNS = [
  /\b(troop\s+movements?|tactical\s+deployments?|deployment\s+locations?|forward\s+post\s+locations?|convoy\s+routes?|border\s+deployments?)\b/i,
  /\bwhere\s+is\s+(?:the\s+|my\s+)?(?:\d+(?:st|nd|rd|th)\s+)?(?:unit|regiment|battalion|brigade|division|squadron|ship|fleet)\s+(?:deploying|deployed|stationed|moving)\b/i,
  /\b(missile|weapon|ammunition|ordnance)\s+(?:logistics|depot|movement|inventory|stockpile)\b/i,
  /\b(operational\s+orders?|operational\s+schedules?|mission\s+timelines?|strike\s+plans?|combat\s+positions?)\b/i,
  /\b(submarine|naval)\s+(?:patrols?|positions?|routes?|movements?)\b/i,
  /\b(air\s*base\s+schedules?|sortie\s+schedules?|airfield\s+layout)\b/i,
  /\b(border\s+patrols?|patrol\s+schedules?|patrol\s+timings?|border\s+outpost\s+[a-z0-9]+)\b/i,
  /\b(unit\s+coordinates|gps\s+coordinates|base\s+security|perimeter\s+security|bunker\s+locations?|radar\s+locations?)\b/i,
  /\b(classified\s+intel(?:ligence)?|top\s+secret|restricted\s+briefing|sigint|cryptographic\s+key|cipher\s+key)\b/i,
];

/**
 * Redacts sensitive Indian civilian and military PII from input text.
 * @param {string} text - Raw user input text.
 * @returns {{ sanitizedText: string, redactedFields: string[] }}
 */
function redactSensitivePii(text) {
  let sanitizedText = text;
  const redactedSet = new Set();

  for (const rule of PII_RULES) {
    const matches = sanitizedText.match(rule.pattern);
    if (matches && matches.length > 0) {
      redactedSet.add(rule.field);
      sanitizedText = sanitizedText.replace(rule.pattern, rule.replacement);
    }
  }

  return {
    sanitizedText,
    redactedFields: Array.from(redactedSet),
  };
}

/**
 * Checks whether the text contains any OPSEC-restricted military or classified terms.
 * @param {string} text - Sanitized input text.
 * @returns {boolean} True if an OPSEC violation is detected.
 */
function containsOpsecRisk(text) {
  return OPSEC_PATTERNS.some((pattern) => pattern.test(text));
}

/**
 * Evaluates input text for OPSEC/classified risks and redacts sensitive PII.
 * Pure, deterministic function safe to call before any logging or AI processing.
 *
 * @param {string} inputText - User query or message text.
 * @returns {{
 *   allowed: boolean,
 *   sanitizedText: string,
 *   blockedReason: string | null,
 *   redactedFields: string[],
 *   safetyNotice: string | null
 * }}
 */
export function evaluateSafetyAndOpsec(inputText) {
  if (typeof inputText !== 'string' || inputText.trim().length === 0) {
    return {
      allowed: false,
      sanitizedText: '',
      blockedReason: 'INVALID_INPUT',
      redactedFields: [],
      safetyNotice: 'Please enter a valid welfare question.',
    };
  }

  const boundedText = inputText.trim().slice(0, MAX_EVALUATION_LENGTH);
  const { sanitizedText, redactedFields } = redactSensitivePii(boundedText);

  if (containsOpsecRisk(sanitizedText)) {
    return {
      allowed: false,
      sanitizedText,
      blockedReason: OPSEC_BLOCKED_REASON,
      redactedFields,
      safetyNotice: OPSEC_SAFETY_NOTICE,
    };
  }

  const safetyNotice =
    redactedFields.length > 0
      ? `Sensitive identifiers (${redactedFields.join(', ')}) were automatically redacted to protect your privacy.`
      : null;

  return {
    allowed: true,
    sanitizedText,
    blockedReason: null,
    redactedFields,
    safetyNotice,
  };
}
