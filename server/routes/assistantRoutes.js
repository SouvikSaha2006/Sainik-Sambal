/**
 * @fileoverview API routes for SAINIK SAMBAL welfare schemes, AI assistant,
 * and deterministic eligibility checking with response caching.
 */

import { Router } from 'express';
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
import { createCache, cacheMiddleware } from '../middleware/cache.js';

const VALID_LANGUAGES = new Set(['en', 'hi', 'bn', 'ta']);
const VALID_CATEGORIES = new Set(['all', 'welfare', 'education', 'healthcare', 'documentation']);
const MAX_QUERY_LENGTH = 1000;
const TEN_MINUTES_MS = 10 * 60 * 1000;

/**
 * Sanitizes an optional string field from request input.
 * @param {unknown} value - Raw input value.
 * @returns {string | undefined}
 */
function sanitizeOptionalString(value) {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed.slice(0, 100) : undefined;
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
 * Creates and configures the Express router for all SAINIK SAMBAL API endpoints.
 * @returns {import('express').Router}
 */
export function createAssistantRouter() {
  const router = Router();
  const schemeCache = createCache({ ttlMs: TEN_MINUTES_MS, maxEntries: 200 });
  const eligibilityCache = createCache({ ttlMs: TEN_MINUTES_MS, maxEntries: 200 });
  const playbookCache = createCache({ ttlMs: TEN_MINUTES_MS, maxEntries: 50 });

  router.get('/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'sainik-sambal-api',
      timestamp: new Date().toISOString(),
    });
  });

  router.get(
    '/schemes',
    (req, res, next) => {
      const category = sanitizeOptionalString(req.query.category);
      if (category && !VALID_CATEGORIES.has(category.toLowerCase())) {
        return res.status(400).json({
          error: 'Invalid category filter. Allowed values: welfare, education, healthcare, documentation, All.',
        });
      }
      return next();
    },
    cacheMiddleware(schemeCache, (req) =>
      JSON.stringify({
        category: req.query.category || '',
        branch: req.query.branch || '',
        status: req.query.status || '',
        search: req.query.search || '',
      }),
    ),
    (req, res) => {
      const filters = {
        category: sanitizeOptionalString(req.query.category),
        branch: sanitizeOptionalString(req.query.branch),
        status: sanitizeOptionalString(req.query.status),
        search: sanitizeOptionalString(req.query.search),
      };

      const schemes = getAllSchemes(filters);
      res.json({
        count: schemes.length,
        schemes,
      });
    },
  );

  router.post('/assistant/query', async (req, res, next) => {
    try {
      const { query, userContext, language } = req.body ?? {};

      if (typeof query !== 'string' || query.trim().length === 0) {
        return res.status(400).json({
          error: 'A non-empty "query" string is required.',
        });
      }

      if (query.trim().length > MAX_QUERY_LENGTH) {
        return res.status(400).json({
          error: `Query exceeds maximum allowed length of ${MAX_QUERY_LENGTH} characters.`,
        });
      }

      const requestedLanguage =
        typeof language === 'string' && VALID_LANGUAGES.has(language.trim())
          ? language.trim()
          : 'en';

      const safetyResult = evaluateSafetyAndOpsec(query);
      if (!safetyResult.allowed) {
        return res.status(403).json({
          allowed: false,
          blockedReason: safetyResult.blockedReason,
          safetyNotice: safetyResult.safetyNotice,
          redactedFields: safetyResult.redactedFields,
          disclaimer: MANDATORY_DISCLAIMER,
        });
      }

      const normalizedContext = normalizeUserContext(userContext);
      const retrievedSchemes = retrieveRelevantSchemes(
        safetyResult.sanitizedText,
        normalizedContext,
      );

      const guidance = await generateWelfareGuidance({
        query: safetyResult.sanitizedText,
        retrievedSchemes,
        userContext: normalizedContext,
        language: requestedLanguage,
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
  });

  router.post(
    '/eligibility/check',
    (req, res, next) => {
      const { schemeId } = req.body ?? {};
      if (typeof schemeId !== 'string' || schemeId.trim().length === 0) {
        return res.status(400).json({
          error: 'A non-empty "schemeId" string is required.',
        });
      }
      return next();
    },
    cacheMiddleware(eligibilityCache, (req) =>
      JSON.stringify({
        schemeId: req.body.schemeId.trim(),
        userContext: normalizeUserContext(req.body.userContext),
      }),
    ),
    (req, res) => {
      const cleanSchemeId = req.body.schemeId.trim();
      const scheme = getSchemeById(cleanSchemeId);
      if (!scheme) {
        return res.status(404).json({
          error: `Welfare scheme "${cleanSchemeId}" was not found.`,
        });
      }

      const normalizedContext = normalizeUserContext(req.body.userContext);
      const result = checkEligibility(cleanSchemeId, normalizedContext);

      return res.json({
        schemeId: scheme.id,
        schemeTitle: scheme.title,
        ...result,
      });
    },
  );

  router.get(
    '/playbooks',
    cacheMiddleware(playbookCache, () => 'all-playbooks'),
    (_req, res) => {
      const playbooks = getAllPlaybooks();
      return res.json({
        count: playbooks.length,
        playbooks,
      });
    },
  );

  router.get(
    '/playbooks/:id',
    cacheMiddleware(playbookCache, (req) => `playbook:${req.params.id}`),
    (req, res) => {
      const playbook = getPlaybookById(req.params.id);
      if (!playbook) {
        return res.status(404).json({
          error: `Life-event playbook "${req.params.id}" was not found.`,
        });
      }
      return res.json({ playbook });
    },
  );

  router.post('/brief/pdf', async (req, res, next) => {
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
        return res.status(400).json({
          error: 'A non-empty "answer" string is required to generate a PDF brief.',
        });
      }

      const answerSafety = evaluateSafetyAndOpsec(answer);
      if (!answerSafety.allowed) {
        return res.status(403).json({
          allowed: false,
          blockedReason: answerSafety.blockedReason,
          safetyNotice: answerSafety.safetyNotice,
        });
      }

      const sanitizedSteps = [];
      if (Array.isArray(nextSteps)) {
        for (const step of nextSteps.slice(0, 15)) {
          if (typeof step === 'string' && step.trim()) {
            const stepSafety = evaluateSafetyAndOpsec(step);
            if (!stepSafety.allowed) {
              return res.status(403).json({
                allowed: false,
                blockedReason: stepSafety.blockedReason,
                safetyNotice: stepSafety.safetyNotice,
              });
            }
            sanitizedSteps.push(stepSafety.sanitizedText);
          }
        }
      }

      const sanitizedDocs = [];
      if (Array.isArray(documentsNeeded)) {
        for (const docItem of documentsNeeded.slice(0, 20)) {
          if (typeof docItem === 'string' && docItem.trim()) {
            const docSafety = evaluateSafetyAndOpsec(docItem);
            if (!docSafety.allowed) {
              return res.status(403).json({
                allowed: false,
                blockedReason: docSafety.blockedReason,
                safetyNotice: docSafety.safetyNotice,
              });
            }
            sanitizedDocs.push(docSafety.sanitizedText);
          }
        }
      }

      const sanitizedSchemes = Array.isArray(citedSchemes)
        ? citedSchemes
            .filter((s) => s && typeof s.title === 'string')
            .slice(0, 10)
            .map((s) => ({
              title: s.title.trim().slice(0, 200),
              officialSourceUrl:
                typeof s.officialSourceUrl === 'string' && /^https:\/\//i.test(s.officialSourceUrl.trim())
                  ? s.officialSourceUrl.trim()
                  : '',
            }))
        : [];

      const requestedLanguage =
        typeof language === 'string' && VALID_LANGUAGES.has(language.trim())
          ? language.trim()
          : 'en';

      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader(
        'Content-Disposition',
        'attachment; filename="Sainik-Sambal-Welfare-Brief.pdf"',
      );

      await generateWelfareBriefPdf(
        {
          answer: answerSafety.sanitizedText,
          nextSteps: sanitizedSteps,
          documentsNeeded: sanitizedDocs,
          citedSchemes: sanitizedSchemes,
          userContext: normalizeUserContext(userContext),
          language: requestedLanguage,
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
  });

  return router;
}
