/**
 * @fileoverview API routes for SAINIK SAMBAL welfare schemes, AI assistant,
 * deterministic eligibility checking, playbooks, and PDF brief generation.
 */

import { Router } from 'express';
import {
  CACHE_CONFIG,
  DEFAULT_LANGUAGE,
  HTTP_STATUS,
  PDF_LAYOUT,
  QUERY_LIMITS,
  VALID_CATEGORIES,
  VALID_LANGUAGES,
} from '../config/constants.js';
import { AppError } from '../middleware/errorHandler.js';
import { createCache, cacheMiddleware } from '../middleware/cache.js';
import { evaluateSafetyAndOpsec } from '../services/opsecGuard.js';
import {
  getAllSchemes,
  getSchemeById,
  retrieveRelevantSchemes,
  checkEligibility,
} from '../services/retrievalEngine.js';
import {
  generateWelfareGuidance,
  MANDATORY_DISCLAIMER,
} from '../services/geminiService.js';
import { getAllPlaybooks, getPlaybookById } from '../services/playbookEngine.js';
import { generateWelfareBriefPdf } from '../services/pdfService.js';

/**
 * Sanitizes an optional string field from request input.
 * @param {unknown} value - Raw input value.
 * @returns {string | undefined} Trimmed bounded string or undefined.
 */
function sanitizeOptionalString(value) {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed.slice(0, QUERY_LIMITS.MAX_OPTIONAL_STRING_LENGTH) : undefined;
}

/**
 * Normalizes userContext from request body or query params.
 * @param {unknown} rawContext - Raw context object.
 * @returns {{ branch?: string, status?: string, category?: string }}
 */
function normalizeUserContext(rawContext) {
  if (!rawContext || typeof rawContext !== 'object') {
    return {};
  }
  return {
    branch: sanitizeOptionalString(rawContext.branch),
    status: sanitizeOptionalString(rawContext.status),
    category: sanitizeOptionalString(rawContext.category),
  };
}

/**
 * Resolves a requested language code against supported languages.
 * @param {unknown} language - Raw language value.
 * @returns {string} Validated language code.
 */
function resolveLanguage(language) {
  if (typeof language !== 'string') return DEFAULT_LANGUAGE;
  const clean = language.trim();
  return VALID_LANGUAGES.has(clean) ? clean : DEFAULT_LANGUAGE;
}

/**
 * Validates and OPSEC-sanitizes an array of strings (e.g., PDF steps or documents).
 * @param {unknown} items - Raw array input.
 * @param {number} maxItems - Maximum number of items to process.
 * @returns {{ blocked: object | null, items: string[] }}
 */
function sanitizeOpsecList(items, maxItems) {
  if (!Array.isArray(items)) return { blocked: null, items: [] };

  const sanitized = [];
  for (const item of items.slice(0, maxItems)) {
    if (typeof item !== 'string' || !item.trim()) continue;
    const safety = evaluateSafetyAndOpsec(item);
    if (!safety.allowed) {
      return {
        blocked: {
          allowed: false,
          blockedReason: safety.blockedReason,
          safetyNotice: safety.safetyNotice,
        },
        items: [],
      };
    }
    sanitized.push(safety.sanitizedText);
  }

  return { blocked: null, items: sanitized };
}

/**
 * Sanitizes cited scheme links for safe inclusion in PDF briefs.
 * @param {unknown} citedSchemes - Raw cited schemes array.
 * @returns {Array<{ title: string, officialSourceUrl: string }>}
 */
function sanitizeCitedSchemes(citedSchemes) {
  if (!Array.isArray(citedSchemes)) return [];

  return citedSchemes
    .filter((s) => s && typeof s.title === 'string')
    .slice(0, QUERY_LIMITS.MAX_PDF_SCHEMES)
    .map((s) => ({
      title: s.title.trim().slice(0, QUERY_LIMITS.MAX_SCHEME_TITLE_LENGTH),
      officialSourceUrl:
        typeof s.officialSourceUrl === 'string' && /^https:\/\//i.test(s.officialSourceUrl.trim())
          ? s.officialSourceUrl.trim()
          : '',
    }));
}

/**
 * Validates the optional `category` query parameter on `GET /schemes`.
 * @param {import('express').Request} req - Express request.
 * @param {import('express').Response} _res - Express response.
 * @param {import('express').NextFunction} next - Express next callback.
 */
function validateSchemeCategory(req, _res, next) {
  const category = sanitizeOptionalString(req.query.category);
  if (category && !VALID_CATEGORIES.has(category.toLowerCase())) {
    return next(
      new AppError(
        'Invalid category filter. Allowed values: welfare, education, healthcare, documentation, All.',
        HTTP_STATUS.BAD_REQUEST,
      ),
    );
  }
  return next();
}

/**
 * Handles `GET /schemes` requests.
 * @param {import('express').Request} req - Express request.
 * @param {import('express').Response} res - Express response.
 */
function handleGetSchemes(req, res) {
  const filters = {
    category: sanitizeOptionalString(req.query.category),
    branch: sanitizeOptionalString(req.query.branch),
    status: sanitizeOptionalString(req.query.status),
    search: sanitizeOptionalString(req.query.search),
  };

  const schemes = getAllSchemes(filters);
  res.json({ count: schemes.length, schemes });
}

/**
 * Handles `POST /assistant/query` requests with OPSEC guardrails and Gemini grounding.
 * @param {import('express').Request} req - Express request.
 * @param {import('express').Response} res - Express response.
 * @param {import('express').NextFunction} next - Express next callback.
 */
async function handleAssistantQuery(req, res, next) {
  try {
    const { query, userContext, language } = req.body ?? {};

    if (typeof query !== 'string' || query.trim().length === 0) {
      return next(new AppError('A non-empty "query" string is required.', HTTP_STATUS.BAD_REQUEST));
    }

    if (query.trim().length > QUERY_LIMITS.MAX_QUERY_LENGTH) {
      return next(
        new AppError(
          `Query exceeds maximum allowed length of ${QUERY_LIMITS.MAX_QUERY_LENGTH} characters.`,
          HTTP_STATUS.BAD_REQUEST,
        ),
      );
    }

    const safetyResult = evaluateSafetyAndOpsec(query);
    if (!safetyResult.allowed) {
      return res.status(HTTP_STATUS.FORBIDDEN).json({
        allowed: false,
        blockedReason: safetyResult.blockedReason,
        safetyNotice: safetyResult.safetyNotice,
        redactedFields: safetyResult.redactedFields,
        disclaimer: MANDATORY_DISCLAIMER,
      });
    }

    const normalizedContext = normalizeUserContext(userContext);
    const retrievedSchemes = retrieveRelevantSchemes(safetyResult.sanitizedText, normalizedContext);
    const guidance = await generateWelfareGuidance({
      query: safetyResult.sanitizedText,
      retrievedSchemes,
      userContext: normalizedContext,
      language: resolveLanguage(language),
    });

    return res.json({
      ...guidance,
      safety: {
        redactedFields: safetyResult.redactedFields,
        safetyNotice: safetyResult.safetyNotice,
      },
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * Validates `schemeId` on `POST /eligibility/check`.
 * @param {import('express').Request} req - Express request.
 * @param {import('express').Response} _res - Express response.
 * @param {import('express').NextFunction} next - Express next callback.
 */
function validateEligibilityBody(req, _res, next) {
  const { schemeId } = req.body ?? {};
  if (typeof schemeId !== 'string' || schemeId.trim().length === 0) {
    return next(new AppError('A non-empty "schemeId" string is required.', HTTP_STATUS.BAD_REQUEST));
  }
  return next();
}

/**
 * Handles `POST /eligibility/check` requests.
 * @param {import('express').Request} req - Express request.
 * @param {import('express').Response} res - Express response.
 * @param {import('express').NextFunction} next - Express next callback.
 */
function handleEligibilityCheck(req, res, next) {
  const cleanSchemeId = req.body.schemeId.trim();
  const scheme = getSchemeById(cleanSchemeId);
  if (!scheme) {
    return next(new AppError(`Welfare scheme "${cleanSchemeId}" was not found.`, HTTP_STATUS.NOT_FOUND));
  }

  const normalizedContext = normalizeUserContext(req.body.userContext);
  const result = checkEligibility(cleanSchemeId, normalizedContext);

  return res.json({
    schemeId: scheme.id,
    schemeTitle: scheme.title,
    ...result,
  });
}

/**
 * Handles `POST /brief/pdf` requests to generate a stamped A4 welfare action brief.
 * @param {import('express').Request} req - Express request.
 * @param {import('express').Response} res - Express response.
 * @param {import('express').NextFunction} next - Express next callback.
 */
async function handleBriefPdf(req, res, next) {
  try {
    const {
      answer,
      nextSteps = [],
      documentsNeeded = [],
      citedSchemes = [],
      userContext,
      language,
    } = req.body ?? {};

    if (typeof answer !== 'string' || answer.trim().length === 0) {
      return next(
        new AppError(
          'A non-empty "answer" string is required to generate a PDF brief.',
          HTTP_STATUS.BAD_REQUEST,
        ),
      );
    }

    const answerSafety = evaluateSafetyAndOpsec(answer);
    if (!answerSafety.allowed) {
      return res.status(HTTP_STATUS.FORBIDDEN).json({
        allowed: false,
        blockedReason: answerSafety.blockedReason,
        safetyNotice: answerSafety.safetyNotice,
      });
    }

    const stepsResult = sanitizeOpsecList(nextSteps, QUERY_LIMITS.MAX_PDF_STEPS);
    if (stepsResult.blocked) {
      return res.status(HTTP_STATUS.FORBIDDEN).json(stepsResult.blocked);
    }

    const docsResult = sanitizeOpsecList(documentsNeeded, QUERY_LIMITS.MAX_PDF_DOCS);
    if (docsResult.blocked) {
      return res.status(HTTP_STATUS.FORBIDDEN).json(docsResult.blocked);
    }

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${PDF_LAYOUT.BRIEF_FILENAME}"`,
    );

    await generateWelfareBriefPdf(
      {
        answer: answerSafety.sanitizedText,
        nextSteps: stepsResult.items,
        documentsNeeded: docsResult.items,
        citedSchemes: sanitizeCitedSchemes(citedSchemes),
        userContext: normalizeUserContext(userContext),
        language: resolveLanguage(language),
      },
      res,
    );
    return undefined;
  } catch (error) {
    if (!res.headersSent) {
      return next(error);
    }
    return undefined;
  }
}

/**
 * Creates and configures the Express router for all SAINIK SAMBAL API endpoints.
 * @returns {import('express').Router} Configured Express router.
 */
export function createAssistantRouter() {
  const router = Router();
  const schemeCache = createCache({
    ttlMs: CACHE_CONFIG.DEFAULT_TTL_MS,
    maxEntries: CACHE_CONFIG.SCHEME_MAX_ENTRIES,
  });
  const eligibilityCache = createCache({
    ttlMs: CACHE_CONFIG.DEFAULT_TTL_MS,
    maxEntries: CACHE_CONFIG.ELIGIBILITY_MAX_ENTRIES,
  });
  const playbookCache = createCache({
    ttlMs: CACHE_CONFIG.DEFAULT_TTL_MS,
    maxEntries: CACHE_CONFIG.PLAYBOOK_MAX_ENTRIES,
  });

  router.get('/health', (_req, res) => {
    res.json({ status: 'ok', service: 'sainik-sambal-api', timestamp: new Date().toISOString() });
  });

  router.get(
    '/schemes',
    validateSchemeCategory,
    cacheMiddleware(schemeCache, (req) =>
      JSON.stringify({
        category: req.query.category || '',
        branch: req.query.branch || '',
        status: req.query.status || '',
        search: req.query.search || '',
      }),
    ),
    handleGetSchemes,
  );

  router.post('/assistant/query', handleAssistantQuery);

  router.post(
    '/eligibility/check',
    validateEligibilityBody,
    cacheMiddleware(eligibilityCache, (req) =>
      JSON.stringify({
        schemeId: req.body.schemeId.trim(),
        userContext: normalizeUserContext(req.body.userContext),
      }),
    ),
    handleEligibilityCheck,
  );

  router.get('/playbooks', cacheMiddleware(playbookCache, () => 'all-playbooks'), (_req, res) => {
    const playbooks = getAllPlaybooks();
    res.json({ count: playbooks.length, playbooks });
  });

  router.get(
    '/playbooks/:id',
    cacheMiddleware(playbookCache, (req) => `playbook:${req.params.id}`),
    (req, res, next) => {
      const playbook = getPlaybookById(req.params.id);
      if (!playbook) {
        return next(
          new AppError(`Life-event playbook "${req.params.id}" was not found.`, HTTP_STATUS.NOT_FOUND),
        );
      }
      return res.json({ playbook });
    },
  );

  router.post('/brief/pdf', handleBriefPdf);

  return router;
}
