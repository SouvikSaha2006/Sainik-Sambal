/**
 * @fileoverview Express server entrypoint for SAINIK SAMBAL backend API.
 */

import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import express from 'express';
import cors from 'cors';
import { RATE_LIMIT_CONFIG, SECURITY_CONFIG } from './config/constants.js';
import {
  configureSecurityHeaders,
  sanitizeInput,
  rateLimiter,
  QUERY_PAYLOAD_LIMIT,
} from './middleware/security.js';
import { notFoundHandler, errorHandler } from './middleware/errorHandler.js';
import { createAssistantRouter } from './routes/assistantRoutes.js';

dotenv.config({ path: new URL('../.env', import.meta.url) });

/**
 * Creates and configures the Express application instance.
 * @param {object} [options={}] - Optional server configuration overrides (used in tests).
 * @param {number} [options.rateLimitWindowMs=60000] - Rate limit sliding window in ms.
 * @param {number} [options.rateLimitMaxRequests=60] - Max requests per IP per window.
 * @returns {import('express').Express} Configured Express application.
 */
export function createApp({
  rateLimitWindowMs = RATE_LIMIT_CONFIG.DEFAULT_WINDOW_MS,
  rateLimitMaxRequests = RATE_LIMIT_CONFIG.DEFAULT_MAX_REQUESTS,
} = {}) {
  const app = express();
  const clientOrigin = process.env.CLIENT_ORIGIN || SECURITY_CONFIG.DEFAULT_CLIENT_ORIGIN;

  app.use(configureSecurityHeaders());
  app.use(
    cors({
      origin: clientOrigin,
      methods: ['GET', 'POST'],
      allowedHeaders: ['Content-Type'],
    }),
  );
  app.use(express.json({ limit: QUERY_PAYLOAD_LIMIT }));
  app.use(sanitizeInput);
  app.use('/api', rateLimiter(rateLimitWindowMs, rateLimitMaxRequests));
  app.use('/api', createAssistantRouter());

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

const isDirectExecution =
  process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];

if (isDirectExecution) {
  const port = Number(process.env.PORT) || SECURITY_CONFIG.DEFAULT_PORT;
  const app = createApp();
  app.listen(port, () => {
    console.log(`[SAINIK SAMBAL] Backend server listening on http://localhost:${port}`);
  });
}
