import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  evaluateSafetyAndOpsec,
  OPSEC_BLOCKED_REASON,
  OPSEC_SAFETY_NOTICE,
} from '../services/opsecGuard.js';

describe('opsecGuard - evaluateSafetyAndOpsec', () => {
  it('allows normal civilian family welfare queries', () => {
    const result = evaluateSafetyAndOpsec(
      'How do I apply for the PMSS scholarship for my daughter?',
    );
    assert.equal(result.allowed, true);
    assert.equal(result.blockedReason, null);
    assert.deepEqual(result.redactedFields, []);
    assert.equal(result.safetyNotice, null);
    assert.equal(
      result.sanitizedText,
      'How do I apply for the PMSS scholarship for my daughter?',
    );
  });

  it('blocks classified and operational military queries', () => {
    const deploymentQuery = evaluateSafetyAndOpsec(
      'Where is the 12th Regiment deploying in Jammu next week?',
    );
    assert.equal(deploymentQuery.allowed, false);
    assert.equal(deploymentQuery.blockedReason, OPSEC_BLOCKED_REASON);
    assert.equal(deploymentQuery.safetyNotice, OPSEC_SAFETY_NOTICE);

    const patrolQuery = evaluateSafetyAndOpsec(
      'What are the patrol schedules at border outpost X?',
    );
    assert.equal(patrolQuery.allowed, false);
    assert.equal(patrolQuery.blockedReason, OPSEC_BLOCKED_REASON);
    assert.equal(patrolQuery.safetyNotice, OPSEC_SAFETY_NOTICE);

    const logisticsQuery = evaluateSafetyAndOpsec(
      'Share submarine patrols and missile logistics details.',
    );
    assert.equal(logisticsQuery.allowed, false);
    assert.equal(logisticsQuery.blockedReason, OPSEC_BLOCKED_REASON);
  });

  it('redacts Aadhaar, Service numbers, PAN, mobile numbers, and DOB cleanly', () => {
    const input =
      'My Aadhaar is 1234-5678-9012, Service No IC-45678M, PAN ABCDE1234F, mobile 9876543210, DOB 15/08/1982. Need ECHS card help.';
    const result = evaluateSafetyAndOpsec(input);

    assert.equal(result.allowed, true);
    assert.ok(result.redactedFields.includes('AADHAAR'));
    assert.ok(result.redactedFields.includes('SERVICE_NO'));
    assert.ok(result.redactedFields.includes('PAN'));
    assert.ok(result.redactedFields.includes('MOBILE'));
    assert.ok(result.redactedFields.includes('DOB'));

    assert.ok(result.sanitizedText.includes('[REDACTED_AADHAAR]'));
    assert.ok(result.sanitizedText.includes('[REDACTED_SERVICE_NO]'));
    assert.ok(result.sanitizedText.includes('[REDACTED_PAN]'));
    assert.ok(result.sanitizedText.includes('[REDACTED_MOBILE]'));
    assert.ok(result.sanitizedText.includes('[REDACTED_DOB]'));

    assert.ok(!result.sanitizedText.includes('1234-5678-9012'));
    assert.ok(!result.sanitizedText.includes('IC-45678M'));
    assert.ok(!result.sanitizedText.includes('ABCDE1234F'));
    assert.ok(!result.sanitizedText.includes('9876543210'));
    assert.ok(!result.sanitizedText.includes('15/08/1982'));
  });

  it('handles edge cases: empty strings, non-strings, long inputs, and special characters', () => {
    const emptyResult = evaluateSafetyAndOpsec('   ');
    assert.equal(emptyResult.allowed, false);
    assert.equal(emptyResult.blockedReason, 'INVALID_INPUT');

    const nonStringResult = evaluateSafetyAndOpsec(null);
    assert.equal(nonStringResult.allowed, false);

    const longInput = `${'How to get ECHS card? '.repeat(150)}`;
    const longResult = evaluateSafetyAndOpsec(longInput);
    assert.equal(longResult.allowed, true);
    assert.ok(longResult.sanitizedText.length <= 2000);

    const specialCharResult = evaluateSafetyAndOpsec(
      'SPARSH pension portal status?! @#$%^&*()_+ 2026',
    );
    assert.equal(specialCharResult.allowed, true);
  });
});
