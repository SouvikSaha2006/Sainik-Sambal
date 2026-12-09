/**
 * @fileoverview Centralized Express error handling middleware and custom AppError class.
 * Ensures consistent JSON error payloads without leaking stack traces in production.
 */

import { HTTP_STATUS, SECURITY_CONFIG } from '../config/constants.js';

/**
 * Operational application error carrying an HTTP status code and optional metadata.
 */
export class AppError extends Error {
  /**
   * Creates an AppError instance.
   * @param {string} message - Human-readable error message.
   * @param {number} [statusCode=500] - HTTP status code.
   * @param {object} [details=null] - Optional structured error payload fields.
   */
  constructor(message, statusCode = HTTP_STATUS.INTERNAL_SERVER_ERROR, details = null) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.details = details;
    this.isOperational = true;
  }
}

/**
 * Express catch-all middleware for unmatched API routes.
 * @param {import('express').Request} _req - Express request.
 * @param {import('express').Response} _res - Express response.
 * @param {import('express').NextFunction} next - Express next callback.
 */
export function notFoundHandler(_req, _res, next) {
  next(new AppError('Endpoint not found.', HTTP_STATUS.NOT_FOUND));
}

/**
 * Global Express error-handling middleware returning standardized JSON error responses.
 * @param {Error & { type?: string, statusCode?: number, details?: object }} err - Thrown error.
 * @param {import('express').Request} _req - Express request.
 * @param {import('express').Response} res - Express response.
 * @param {import('express').NextFunction} _next - Express next callback.
 * @returns {import('express').Response}
 */
// eslint-disable-next-line no-unused-vars
export function errorHandler(err, _req, res, _next) {
  if (err?.type === 'entity.parse.failed') {
    return res
      .status(HTTP_STATUS.BAD_REQUEST)
      .json({ error: 'Malformed JSON request body.' });
  }

  if (err?.type === 'entity.too.large') {
    return res.status(HTTP_STATUS.PAYLOAD_TOO_LARGE).json({
      error: `Request payload exceeds ${SECURITY_CONFIG.QUERY_PAYLOAD_LIMIT} limit.`,
    });
  }

  if (err instanceof AppError) {
    const body = err.details ? { error: err.message, ...err.details } : { error: err.message };
    return res.status(err.statusCode).json(body);
  }

  console.error('[server] Unhandled error:', err?.message || 'Unknown error');
  return res
    .status(HTTP_STATUS.INTERNAL_SERVER_ERROR)
    .json({ error: 'Internal server error.' });
}
