/**
 * @fileoverview Express server entrypoint for SAINIK SAMBAL backend API.
 */

import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import express from 'express';
import cors from 'cors';
import {
  configureSecurityHeaders,
  sanitizeInput,
  rateLimiter,
  QUERY_PAYLOAD_LIMIT,
} from './middleware/security.js';
import { createAssistantRouter } from './routes/assistantRoutes.js';

dotenv.config({ path: new URL('../.env', import.meta.url) });

/**
 * Creates and configures the Express application instance.
 * @param {object} [options={}] - Optional server configuration overrides (used in tests).
 * @param {number} [options.rateLimitWindowMs=60000] - Rate limit sliding window in ms.
 * @param {number} [options.rateLimitMaxRequests=60] - Max requests per IP per window.
 * @returns {import('express').Express}
 */
export function createApp({
  rateLimitWindowMs = 60_000,
  rateLimitMaxRequests = 60,
} = {}) {
  const app = express();
  const clientOrigin = process.env.CLIENT_ORIGIN || 'http://localhost:5173';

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

  app.use((_req, res) => {
    res.status(404).json({ error: 'Endpoint not found.' });
  });

  // eslint-disable-next-line no-unused-vars
  app.use((err, _req, res, _next) => {
    if (err?.type === 'entity.parse.failed') {
      return res.status(400).json({ error: 'Malformed JSON request body.' });
    }
    if (err?.type === 'entity.too.large') {
      return res.status(413).json({ error: `Request payload exceeds ${QUERY_PAYLOAD_LIMIT} limit.` });
    }
    console.error('[server] Unhandled error:', err.message);
    return res.status(500).json({ error: 'Internal server error.' });
  });

  return app;
}

const isDirectExecution =
  process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];

if (isDirectExecution) {
  const port = Number(process.env.PORT) || 5000;
  const app = createApp();
  app.listen(port, () => {
    console.log(`[SAINIK SAMBAL] Backend server listening on http://localhost:${port}`);
  });
}
