import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { PassThrough } from 'node:stream';
import { generateWelfareBriefPdf } from '../services/pdfService.js';
import { createApp } from '../index.js';

/**
 * Collects a stream's output chunks into a single Buffer.
 * @param {import('node:stream').PassThrough} stream
 * @returns {Promise<Buffer>}
 */
function collectBuffer(stream) {
  const chunks = [];
  stream.on('data', (chunk) => chunks.push(chunk));
  return new Promise((resolve, reject) => {
    stream.on('end', () => resolve(Buffer.concat(chunks)));
    stream.on('error', reject);
  });
}

describe('pdfService - generateWelfareBriefPdf', () => {
  it('outputs a valid non-empty PDF buffer starting with %PDF-', async () => {
    const stream = new PassThrough();
    const bufferPromise = collectBuffer(stream);

    await generateWelfareBriefPdf(
      {
        answer: 'Apply for PMSS through the Kendriya Sainik Board portal.',
        nextSteps: [
          'Register on ksb.gov.in',
          'Upload bonafide certificate and mark sheets',
        ],
        documentsNeeded: ['ESM Identity Card', 'Bonafide Certificate', 'Aadhaar Card'],
        citedSchemes: [
          {
            title: "Prime Minister's Scholarship Scheme (PMSS - KSB)",
            officialSourceUrl: 'https://ksb.gov.in/',
          },
        ],
        userContext: { branch: 'Army', status: 'Dependent', category: 'education' },
        language: 'en',
      },
      stream,
    );

    const pdfBuffer = await bufferPromise;
    assert.ok(pdfBuffer.length > 500, 'Expected substantial PDF output');
    assert.equal(pdfBuffer.subarray(0, 5).toString('ascii'), '%PDF-');
  });
});

describe('POST /api/brief/pdf', () => {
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

  it('returns 200 application/pdf with attachment header for valid brief payload', async () => {
    const res = await fetch(`${baseUrl}/api/brief/pdf`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        answer: 'ECHS provides cashless healthcare to veterans and dependents.',
        nextSteps: ['Apply on echs.gov.in', 'Verify at parent polyclinic'],
        documentsNeeded: ['PPO', 'ESM Identity Card'],
        citedSchemes: [{ title: 'ECHS', officialSourceUrl: 'https://echs.gov.in/' }],
        userContext: { branch: 'Navy', status: 'Veteran', category: 'healthcare' },
        language: 'en',
      }),
    });

    assert.equal(res.status, 200);
    assert.equal(res.headers.get('content-type'), 'application/pdf');
    assert.match(
      res.headers.get('content-disposition') || '',
      /attachment;\s*filename="Sainik-Sambal-Welfare-Brief\.pdf"/,
    );

    const arrayBuffer = await res.arrayBuffer();
    const buf = Buffer.from(arrayBuffer);
    assert.ok(buf.length > 500);
    assert.equal(buf.subarray(0, 5).toString('ascii'), '%PDF-');
  });

  it('blocks OPSEC-violating payloads with 403 and rejects empty answers with 400', async () => {
    const blockedRes = await fetch(`${baseUrl}/api/brief/pdf`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        answer: 'Troop movements and unit coordinates for the border outpost.',
      }),
    });
    assert.equal(blockedRes.status, 403);

    const emptyRes = await fetch(`${baseUrl}/api/brief/pdf`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ answer: '' }),
    });
    assert.equal(emptyRes.status, 400);
  });
});
