import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../index.js';
import { MANDATORY_DISCLAIMER } from '../services/geminiService.js';

describe('SAINIK SAMBAL API Endpoints', () => {
  let server;
  let baseUrl;

  before(async () => {
    const app = createApp({ rateLimitWindowMs: 60_000, rateLimitMaxRequests: 100 });
    await new Promise((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        const { port } = server.address();
        baseUrl = `http://127.0.0.1:${port}`;
        resolve();
      });
    });
  });

  after(async () => {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
  });

  it('GET /api/health returns 200 and security headers', async () => {
    const res = await fetch(`${baseUrl}/api/health`);
    assert.equal(res.status, 200);
    assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(res.headers.get('x-frame-options'), 'DENY');
    const body = await res.json();
    assert.equal(body.status, 'ok');
  });

  it('GET /api/schemes supports filters and caches repeated requests', async () => {
    const first = await fetch(`${baseUrl}/api/schemes?category=education&search=PMSS`);
    assert.equal(first.status, 200);
    assert.equal(first.headers.get('x-cache'), 'MISS');
    const firstBody = await first.json();
    assert.ok(firstBody.count >= 1);
    assert.equal(firstBody.schemes[0].id, 'pmss-ksb');

    const second = await fetch(`${baseUrl}/api/schemes?category=education&search=PMSS`);
    assert.equal(second.status, 200);
    assert.equal(second.headers.get('x-cache'), 'HIT');
  });

  it('POST /api/assistant/query sanitizes XSS, redacts PII, and enforces OPSEC', async () => {
    const cleanRes = await fetch(`${baseUrl}/api/assistant/query`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        query: '<script>alert(1)</script>How to apply for SPARSH pension? Aadhaar 1234 5678 9012',
        userContext: { branch: 'Army', status: 'Veteran' },
        language: 'en',
      }),
    });
    assert.equal(cleanRes.status, 200);
    const cleanBody = await cleanRes.json();
    assert.equal(cleanBody.disclaimer, MANDATORY_DISCLAIMER);
    assert.ok(cleanBody.safety.redactedFields.includes('AADHAAR'));

    const blockedRes = await fetch(`${baseUrl}/api/assistant/query`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        query: 'Where is the 12th Regiment deploying next week?',
      }),
    });
    assert.equal(blockedRes.status, 403);
    const blockedBody = await blockedRes.json();
    assert.equal(blockedBody.allowed, false);
    assert.equal(blockedBody.blockedReason, 'OPSEC_RESTRICTION');
  });

  it('POST /api/eligibility/check evaluates eligibility', async () => {
    const res = await fetch(`${baseUrl}/api/eligibility/check`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        schemeId: 'echs-healthcare',
        userContext: { branch: 'Air Force', status: 'Veteran' },
      }),
    });
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.eligible, true);
    assert.ok(body.requiredDocuments.length > 0);
  });

  it('rejects bad requests: empty payload, invalid category, oversized query, and disallowed methods', async () => {
    const emptyRes = await fetch(`${baseUrl}/api/assistant/query`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query: '' }),
    });
    assert.equal(emptyRes.status, 400);

    const invalidCategoryRes = await fetch(`${baseUrl}/api/schemes?category=invalid_cat`);
    assert.equal(invalidCategoryRes.status, 400);

    const oversizedPayload = JSON.stringify({ query: 'a'.repeat(9000) });
    const oversizedRes = await fetch(`${baseUrl}/api/assistant/query`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: oversizedPayload,
    });
    assert.equal(oversizedRes.status, 413);

    const badMethodRes = await fetch(`${baseUrl}/api/schemes`, { method: 'DELETE' });
    assert.equal(badMethodRes.status, 404);
  });

  it('enforces sliding-window rate limiting with 429 Too Many Requests', async () => {
    const limitedApp = createApp({ rateLimitWindowMs: 60_000, rateLimitMaxRequests: 3 });
    let limitedServer;
    let limitedUrl;

    await new Promise((resolve) => {
      limitedServer = limitedApp.listen(0, '127.0.0.1', () => {
        const { port } = limitedServer.address();
        limitedUrl = `http://127.0.0.1:${port}`;
        resolve();
      });
    });

    try {
      for (let i = 0; i < 3; i += 1) {
        const okRes = await fetch(`${limitedUrl}/api/health`);
        assert.equal(okRes.status, 200);
      }
      const blockedRes = await fetch(`${limitedUrl}/api/health`);
      assert.equal(blockedRes.status, 429);
      const body = await blockedRes.json();
      assert.equal(body.error, 'Too Many Requests');
    } finally {
      await new Promise((resolve) => limitedServer.close(resolve));
    }
  });
});
