import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  generateWelfareGuidance,
  buildFallbackResponse,
  MANDATORY_DISCLAIMER,
} from '../services/geminiService.js';
import { retrieveRelevantSchemes } from '../services/retrievalEngine.js';

describe('geminiService', () => {
  it('falls back cleanly to deterministic response when GEMINI_API_KEY is undefined', async () => {
    const originalKey = process.env.GEMINI_API_KEY;
    delete process.env.GEMINI_API_KEY;

    try {
      const retrievedSchemes = retrieveRelevantSchemes('ECHS healthcare smart card');
      const result = await generateWelfareGuidance({
        query: 'How do I apply for an ECHS smart card?',
        retrievedSchemes,
        userContext: { branch: 'Army', status: 'Veteran' },
        language: 'en',
      });

      assert.equal(result.source, 'fallback');
      assert.equal(typeof result.answer, 'string');
      assert.ok(result.answer.length > 0);
      assert.ok(Array.isArray(result.nextSteps) && result.nextSteps.length > 0);
      assert.ok(Array.isArray(result.documentsNeeded) && result.documentsNeeded.length > 0);
      assert.ok(Array.isArray(result.citedSchemes) && result.citedSchemes.length > 0);
      assert.equal(result.disclaimer, MANDATORY_DISCLAIMER);
    } finally {
      if (originalKey !== undefined) {
        process.env.GEMINI_API_KEY = originalKey;
      }
    }
  });

  it('produces valid structured JSON schema even when retrievedSchemes is empty', () => {
    const emptyFallback = buildFallbackResponse('Unknown query', [], 'hi');
    assert.equal(typeof emptyFallback.answer, 'string');
    assert.ok(Array.isArray(emptyFallback.nextSteps));
    assert.ok(Array.isArray(emptyFallback.documentsNeeded));
    assert.ok(Array.isArray(emptyFallback.citedSchemes));
    assert.equal(emptyFallback.disclaimer, MANDATORY_DISCLAIMER);
  });
});
