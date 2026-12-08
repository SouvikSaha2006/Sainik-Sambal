import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { getAllPlaybooks, getPlaybookById } from '../services/playbookEngine.js';
import { getSchemeById } from '../services/retrievalEngine.js';
import { createApp } from '../index.js';

describe('playbookEngine', () => {
  it('returns all 4 curated Life-Event Action Playbooks', () => {
    const playbooks = getAllPlaybooks();
    assert.equal(playbooks.length, 4);

    const ids = new Set(playbooks.map((p) => p.id));
    assert.deepEqual(
      ids,
      new Set([
        'transition-to-veteran',
        'child-higher-education',
        'veer-nari-support',
        'medical-and-wellbeing',
      ]),
    );
  });

  it('has sequentially ordered steps referencing valid verified schemes', () => {
    const playbooks = getAllPlaybooks();

    for (const playbook of playbooks) {
      assert.ok(playbook.title);
      assert.ok(playbook.description);
      assert.ok(Array.isArray(playbook.steps) && playbook.steps.length >= 3);

      playbook.steps.forEach((step, index) => {
        assert.equal(step.stepOrder, index + 1);
        assert.ok(step.title);
        assert.ok(step.actionSummary);
        assert.ok(step.estimatedTimeline);
        assert.match(step.officialSourceUrl, /^https:\/\//);

        const linkedScheme = getSchemeById(step.schemeId);
        assert.ok(linkedScheme, `Expected valid schemeId "${step.schemeId}"`);
        assert.equal(step.officialSourceUrl, linkedScheme.officialSourceUrl);
      });
    }
  });

  it('retrieves a playbook by ID and returns null for invalid IDs', () => {
    const veteran = getPlaybookById('transition-to-veteran');
    assert.ok(veteran);
    assert.equal(veteran.id, 'transition-to-veteran');

    assert.equal(getPlaybookById('non-existent-playbook'), null);
    assert.equal(getPlaybookById(null), null);
  });
});

describe('Playbooks API Endpoints', () => {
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

  it('GET /api/playbooks returns all 4 playbooks and caches subsequent calls', async () => {
    const first = await fetch(`${baseUrl}/api/playbooks`);
    assert.equal(first.status, 200);
    assert.equal(first.headers.get('x-cache'), 'MISS');
    const body = await first.json();
    assert.equal(body.count, 4);
    assert.equal(body.playbooks.length, 4);

    const second = await fetch(`${baseUrl}/api/playbooks`);
    assert.equal(second.status, 200);
    assert.equal(second.headers.get('x-cache'), 'HIT');
  });

  it('GET /api/playbooks/:id returns a playbook or 404 for unknown ID', async () => {
    const okRes = await fetch(`${baseUrl}/api/playbooks/veer-nari-support`);
    assert.equal(okRes.status, 200);
    const okBody = await okRes.json();
    assert.equal(okBody.playbook.id, 'veer-nari-support');

    const notFoundRes = await fetch(`${baseUrl}/api/playbooks/unknown-event`);
    assert.equal(notFoundRes.status, 404);
  });
});
