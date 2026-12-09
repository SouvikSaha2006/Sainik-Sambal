/**
 * @fileoverview Security hardening middleware for SAINIK SAMBAL.
 * Provides HTTP security headers, recursive input sanitization (XSS / injection),
 * strict payload limit constants, and an in-memory sliding-window rate limiter.
 */

import helmet from 'helmet';
import {
  HTTP_STATUS,
  RATE_LIMIT_CONFIG,
  SECURITY_CONFIG,
} from '../config/constants.js';

export const QUERY_PAYLOAD_LIMIT = SECURITY_CONFIG.QUERY_PAYLOAD_LIMIT;

const DANGEROUS_KEY_PATTERN = /^\$|\./;
const HTML_TAG_PATTERN = /<[^>]*>?/g;
const CONTROL_CHAR_PATTERN = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;

/**
 * Sanitizes a single string by removing HTML tags, control characters, and trimming whitespace.
 * @param {string} value - Raw string input.
 * @returns {string} Sanitized string.
 */
function sanitizeString(value) {
  return value
    .replace(CONTROL_CHAR_PATTERN, '')
    .replace(HTML_TAG_PATTERN, '')
    .trim();
}

/**
 * Recursively sanitizes plain objects and arrays while stripping NoSQL operator keys.
 * @param {unknown} input - Arbitrary JSON-like input.
 * @param {number} [depth=0] - Current recursion depth guard.
 * @returns {unknown} Sanitized value.
 */
function sanitizeValue(input, depth = 0) {
  if (depth > SECURITY_CONFIG.MAX_SANITIZE_DEPTH) return undefined;

  if (typeof input === 'string') {
    return sanitizeString(input);
  }

  if (Array.isArray(input)) {
    return input
      .slice(0, SECURITY_CONFIG.MAX_SANITIZE_ARRAY_ITEMS)
      .map((item) => sanitizeValue(item, depth + 1))
      .filter((item) => item !== undefined);
  }

  if (input && typeof input === 'object') {
    const cleanObj = {};
    for (const [key, val] of Object.entries(input)) {
      if (DANGEROUS_KEY_PATTERN.test(key)) continue;
      const cleanVal = sanitizeValue(val, depth + 1);
      if (cleanVal !== undefined) {
        cleanObj[key] = cleanVal;
      }
    }
    return cleanObj;
  }

  if (typeof input === 'number' || typeof input === 'boolean' || input === null) {
    return input;
  }

  return undefined;
}

/**
 * Evicts expired IP entries when the rate-limiter map grows beyond the cap.
 * @param {Map<string, number[]>} hitsByIp - Active IP timestamp map.
 * @param {number} windowStart - Earliest timestamp still inside the sliding window.
 */
function pruneExpiredIps(hitsByIp, windowStart) {
  if (hitsByIp.size <= RATE_LIMIT_CONFIG.MAX_TRACKED_IPS) return;

  for (const [ip, timestamps] of hitsByIp.entries()) {
    if (timestamps.length === 0 || timestamps[timestamps.length - 1] <= windowStart) {
      hitsByIp.delete(ip);
    }
  }
}

/**
 * Express middleware that sanitizes `req.body` and `req.query` to prevent XSS,
 * control-character injection, and NoSQL operator injection.
 *
 * @param {import('express').Request} req - Express request.
 * @param {import('express').Response} _res - Express response.
 * @param {import('express').NextFunction} next - Next middleware callback.
 */
export function sanitizeInput(req, _res, next) {
  if (req.body && typeof req.body === 'object') {
    req.body = sanitizeValue(req.body);
  }
  if (req.query && typeof req.query === 'object') {
    req.query = sanitizeValue(req.query);
  }
  next();
}

/**
 * Configures Helmet security headers including CSP, X-Frame-Options, and X-Content-Type-Options.
 * @returns {import('express').RequestHandler} Helmet middleware.
 */
export function configureSecurityHeaders() {
  return helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        imgSrc: ["'self'", 'data:'],
        connectSrc: ["'self'"],
        frameAncestors: ["'none'"],
      },
    },
    frameguard: { action: 'deny' },
    noSniff: true,
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
  });
}

/**
 * Creates a memory-bounded sliding-window rate limiter middleware per client IP.
 *
 * @param {number} [windowMs=60000] - Sliding window duration in milliseconds.
 * @param {number} [maxRequests=60] - Maximum allowed requests per IP within the window.
 * @returns {import('express').RequestHandler} Express rate-limiter middleware.
 */
export function rateLimiter(
  windowMs = RATE_LIMIT_CONFIG.DEFAULT_WINDOW_MS,
  maxRequests = RATE_LIMIT_CONFIG.DEFAULT_MAX_REQUESTS,
) {
  const hitsByIp = new Map();

  return function slidingWindowRateLimiter(req, res, next) {
    const now = Date.now();
    const windowStart = now - windowMs;
    const clientIp = req.ip || req.socket?.remoteAddress || 'unknown';

    const existing = hitsByIp.get(clientIp) || [];
    const recentHits = existing.filter((timestamp) => timestamp > windowStart);

    if (recentHits.length >= maxRequests) {
      const oldestHit = recentHits[0];
      const retryAfterSeconds = Math.max(1, Math.ceil((oldestHit + windowMs - now) / 1000));
      res.set('Retry-After', String(retryAfterSeconds));
      return res.status(HTTP_STATUS.TOO_MANY_REQUESTS).json({
        error: 'Too Many Requests',
        message: 'Rate limit exceeded. Please wait before sending more requests.',
        retryAfterSeconds,
      });
    }

    recentHits.push(now);
    hitsByIp.set(clientIp, recentHits);
    pruneExpiredIps(hitsByIp, windowStart);

    return next();
  };
}
