const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const { join } = require('node:path');
const { test } = require('node:test');

const base = {
  taskKind: 'summarize', risk: 'low', dataSensitivity: 'public',
  externalAction: false, contextTokens: 32_000, retryCount: 2,
};
const endpoint = 'https://example.test/api/model-router?';

test('all 384 boundary combinations preserve precedence and agree over HTTP', async () => {
  const { routeTask } = await import('../labs/routing.mjs');
  const { handleModelRouterRequest } = await import('../worker/model-router.mjs');
  const axes = {
    taskKind: ['extract', 'summarize', 'reason'],
    risk: ['low', 'high'],
    dataSensitivity: ['public', 'private'],
    externalAction: [true, false],
    contextTokens: [1, 32_000, 32_001, 128_000],
    retryCount: [0, 1, 2, 3],
  };
  let cases = [{}];
  for (const [key, values] of Object.entries(axes)) {
    cases = cases.flatMap(input => values.map(value => ({ ...input, [key]: value })));
  }
  const counts = { fast: 0, general: 0, review: 0 };
  for (const input of cases) {
    const query = new URLSearchParams(input).toString();
    const decision = routeTask(Object.freeze(input));
    const sensitive = [input.risk === 'high', input.dataSensitivity === 'private', input.externalAction];
    const stops = [...sensitive, input.retryCount >= 2].filter(Boolean).length;
    const upgrades = [input.taskKind === 'reason', input.contextTokens > 32_000].filter(Boolean).length;
    const expected = stops ? 'review' : upgrades ? 'general' : 'fast';
    assert.equal(decision.route, expected, query);
    assert.equal(decision.requiresApproval, sensitive.some(Boolean), query);
    assert.equal(decision.maxRetries, { fast: 2, general: 1, review: 0 }[expected], query);
    assert.equal(decision.reasons.length, stops || upgrades || 1, query);
    counts[decision.route]++;

    const response = await handleModelRouterRequest(new Request(endpoint + query));
    assert.equal(response.status, 200, query);
    assert.deepEqual(await response.json(), { success: true, data: decision }, query);
  }
  assert.deepEqual(counts, { fast: 8, general: 16, review: 360 });
});

test('GET and HEAD reject malformed labels and noncanonical counts consistently', async () => {
  const { handleModelRouterRequest } = await import('../worker/model-router.mjs');
  const valid = new URLSearchParams(base).toString();
  const invalid = [
    'contextTokens=032000', 'contextTokens=1e2', 'contextTokens=128001',
    'retryCount=-1', 'retryCount=3.0', 'retryCount=4', 'retryCount=02',
    'externalAction=1', 'externalAction=True', 'externalAction=', 'risk=private',
    'dataSensitivity=sensitive', 'taskKind=visitor-value',
  ].map(pair => {
    const params = new URLSearchParams(base);
    params.set(...pair.split('='));
    return params.toString();
  });
  invalid.push(`${valid}&%72isk=high`, valid.replace('risk=low', 'extra=visitor-value'), valid.padEnd(512, '&'));
  for (const query of invalid) {
    for (const method of ['GET', 'HEAD']) {
      const response = await handleModelRouterRequest(new Request(endpoint + query, { method }));
      assert.equal(response.status, 400, query);
      assert.equal(response.headers.get('cache-control'), 'no-store');
      assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
      assert.match(response.headers.get('content-type'), /^application\/json/);
      if (method === 'HEAD') assert.equal(await response.text(), '');
      else assert.deepEqual(await response.json(), { success: false, error: 'Invalid query parameters' });
    }
  }
});

function cli(...args) {
  return spawnSync(process.execPath, [join(__dirname, '../labs/route-cli.mjs'), ...args], { encoding: 'utf8' });
}

test('CLI tours the policy and returns just the decision for a single JSON input', async () => {
  const { routeTask } = await import('../labs/routing.mjs');
  const tour = cli();
  assert.equal(tour.status, 0, tour.stderr);
  assert.match(tour.stdout, /Review always stops automation/);
  assert.match(tour.stdout, /→ fast.*→ general.*→ review/s);
  const run = cli(JSON.stringify(base));
  assert.equal(run.status, 0, run.stderr);
  assert.deepEqual(JSON.parse(run.stdout), routeTask(base));
});

test('CLI returns a safe diagnostic for malformed, ambiguous, or extra input', () => {
  const valid = JSON.stringify(base);
  const duplicate = valid.replace('{', '{"r\\u0069sk":"high",');
  for (const args of [['visitor-value'], ['{}'], [duplicate], [valid, 'visitor-value'],
    [JSON.stringify({ ...base, externalAction: 'false' })], [JSON.stringify({ ...base, prompt: 'visitor-value' })]]) {
    const run = cli(...args);
    assert.equal(run.status, 1);
    assert.equal(run.stdout, '');
    assert.match(run.stderr, /^Expected one JSON object/);
    assert.doesNotMatch(run.stderr, /visitor-value|SyntaxError|TypeError|\n\s+at /);
  }
});
