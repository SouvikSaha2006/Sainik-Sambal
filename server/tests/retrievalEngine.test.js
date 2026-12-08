import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  getAllSchemes,
  retrieveRelevantSchemes,
  checkEligibility,
} from '../services/retrievalEngine.js';

describe('retrievalEngine', () => {
  it('loads all 12 verified schemes across 4 categories', () => {
    const schemes = getAllSchemes();
    assert.equal(schemes.length, 12);
    const categories = new Set(schemes.map((s) => s.category));
    assert.deepEqual(
      categories,
      new Set(['welfare', 'education', 'healthcare', 'documentation']),
    );
  });

  it('matches core keywords like scholarship, ECHS, pension, SPARSH, and Veer Nari', () => {
    const scholarship = retrieveRelevantSchemes('PMSS scholarship for engineering');
    assert.equal(scholarship[0].id, 'pmss-ksb');

    const echs = retrieveRelevantSchemes('ECHS medical polyclinic card');
    assert.equal(echs[0].id, 'echs-healthcare');

    const sparsh = retrieveRelevantSchemes('SPARSH pension PPO download');
    assert.equal(sparsh[0].id, 'sparsh-pension');

    const veerNari = retrieveRelevantSchemes('Veer Nari war widow rehabilitation');
    assert.equal(veerNari[0].id, 'veer-nari-rehabilitation');
  });

  it('filters accurately by Armed Forces branch and family status', () => {
    const navyDependent = getAllSchemes({ branch: 'Navy', status: 'Dependent' });
    assert.ok(navyDependent.length > 0);
    for (const scheme of navyDependent) {
      assert.ok(
        scheme.eligibleBranches.includes('All') || scheme.eligibleBranches.includes('Navy'),
      );
      assert.ok(scheme.eligibleStatuses.includes('Dependent'));
    }

    const servingOnly = getAllSchemes({ branch: 'Air Force', status: 'Serving' });
    assert.ok(servingOnly.some((s) => s.id === 'awwa-afwwa-nwwa'));
    assert.ok(!servingOnly.some((s) => s.id === 'pmss-ksb'));
  });

  it('checks eligibility and returns required documents deterministically', () => {
    const eligible = checkEligibility('pmss-ksb', {
      branch: 'Army',
      status: 'Dependent',
    });
    assert.equal(eligible.eligible, true);
    assert.ok(eligible.matchedCriteria.length >= 2);
    assert.ok(eligible.requiredDocuments.some((doc) => doc.includes('Bonafide')));

    const ineligible = checkEligibility('veer-nari-rehabilitation', {
      branch: 'Army',
      status: 'Serving',
    });
    assert.equal(ineligible.eligible, false);
    assert.ok(ineligible.missingOrVerify.some((msg) => msg.includes('outside the primary')));

    const unknown = checkEligibility('non-existent-scheme', {
      branch: 'Army',
      status: 'Veteran',
    });
    assert.equal(unknown.eligible, false);
    assert.deepEqual(unknown.requiredDocuments, []);
  });
});
