const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { describe, test } = require('node:test');

const evaluationModule = import('../labs/evaluation.mjs');
const routingModule = import('../labs/routing.mjs');
const endpointModule = import('../worker/model-router.mjs');

describe('SQuAD evaluation', () => {
  test('matches Unicode word boundaries and filters empty-normalized golds like official SQuAD', async () => {
    const { normalizeAnswer, scoreAnswer, evaluateBatch } = await evaluationModule;
    assert.equal(normalizeAnswer('aéroport The élève an_thing'), 'aéroport élève anthing');
    assert.deepEqual(scoreAnswer('', ['the', 'Paris']), { exactMatch: 0, f1: 0 });
    assert.deepEqual(scoreAnswer('', ['the']), { exactMatch: 1, f1: 1 });
    assert.throws(() => evaluateBatch([{ id: 'missing', answers: ['Paris'] }]), /prediction/);
  });
  test('normalizes case, punctuation, articles, and whitespace', async () => {
    const { normalizeAnswer } = await evaluationModule;
    assert.equal(normalizeAnswer('  The, QUICK!  brown fox. '), 'quick brown fox');
    assert.equal(normalizeAnswer("Can't stop in the U.S."), 'cant stop in us');
  });

  test('scores exact matches and repeated-token overlap', async () => {
    const { exactMatch, tokenF1 } = await evaluationModule;
    assert.equal(exactMatch('The Apollo 11', 'apollo 11'), 1);
    assert.equal(tokenF1('red red blue', 'red blue blue'), 2 / 3);
  });

  test('uses the best score across multiple accepted answers', async () => {
    const { scoreAnswer } = await evaluationModule;
    assert.deepEqual(scoreAnswer('NYC', ['New York City', 'NYC']), { exactMatch: 1, f1: 1 });
  });

  test('scores no-answer examples correctly', async () => {
    const { scoreAnswer } = await evaluationModule;
    assert.deepEqual(scoreAnswer('', []), { exactMatch: 1, f1: 1 });
    assert.deepEqual(scoreAnswer('guess', []), { exactMatch: 0, f1: 0 });
  });

  test('aggregates per-case and overall batch scores', async () => {
    const { evaluateBatch } = await evaluationModule;
    const result = evaluateBatch([
      { id: 'a', prediction: 'Paris', answers: ['Paris'] },
      { id: 'b', prediction: '', answers: [] },
      { id: 'c', prediction: 'red blue', answers: ['red green'] },
    ]);
    assert.equal(result.count, 3);
    assert.equal(result.exactMatch, 2 / 3);
    assert.equal(result.f1, (1 + 1 + 0.5) / 3);
    assert.deepEqual(result.cases.map(({ id, exactMatch, f1 }) => ({ id, exactMatch, f1 })), [
      { id: 'a', exactMatch: 1, f1: 1 },
      { id: 'b', exactMatch: 1, f1: 1 },
      { id: 'c', exactMatch: 0, f1: 0.5 },
    ]);
  });

  test('rejects invalid or oversized evaluation inputs', async () => {
    const { evaluateBatch, scoreAnswer } = await evaluationModule;
    assert.throws(() => scoreAnswer(12, ['answer']), /prediction/i);
    assert.throws(() => scoreAnswer('answer', 'answer'), /answers/i);
    assert.throws(() => scoreAnswer('x'.repeat(10_001), []), /prediction/i);
    assert.throws(() => evaluateBatch([]), /cases/i);
    assert.throws(() => evaluateBatch(new Array(1_001).fill({ id: 'x', prediction: '', answers: [] })), /cases/i);
  });

  test('does not inherit required case values from a prototype', async () => {
    const { evaluateBatch } = await evaluationModule;
    const inherited = Object.create({ id: 'inherited', prediction: '', answers: [] });
    assert.throws(() => evaluateBatch([inherited]), /own properties/i);
  });

  test('pins authentic sample provenance and generated baseline results', async () => {
    const { evaluateBatch, firstSentenceOfContext } = await evaluationModule;
    const sample = JSON.parse(readFileSync('labs/data/squad-sample.json', 'utf8'));
    const recorded = JSON.parse(readFileSync('labs/results/first-sentence.json', 'utf8'));
    assert.equal(sample.attribution.upstreamSha256, '80a5225e94905956a6446d296ca1093975c4d3b3260f1d6c8f68bc2ab77182d8');
    assert.equal(sample.attribution.license, 'CC BY-SA 4.0');
    assert.equal(sample.items.length, 32);
    assert.equal(sample.items.filter((item) => item.isImpossible).length, 16);
    assert.equal(new Set(sample.items.map((item) => item.title)).size, 32);
    assert.ok(sample.items.every((item) => item.answers.every((answer) =>
      typeof answer.text === 'string' && Number.isInteger(answer.answer_start))));
    const computed = evaluateBatch(sample.items.map((item) => ({
      id: item.id,
      prediction: firstSentenceOfContext(item.context),
      answers: item.answers.map((answer) => answer.text),
    })));
    assert.equal(recorded.aggregate.exactMatch, computed.exactMatch);
    assert.equal(recorded.aggregate.f1, computed.f1);
  });
});

describe('model routing policy', () => {
  const base = Object.freeze({
    taskKind: 'extract', risk: 'low', dataSensitivity: 'public',
    externalAction: false, contextTokens: 2_000, retryCount: 0,
  });

  test('routes ordinary extraction to fast', async () => {
    const { routeTask } = await routingModule;
    assert.deepEqual(routeTask(base), {
      route: 'fast',
      reasons: ['Low-risk extraction fits the fast capability profile.'],
      maxRetries: 2,
      requiresApproval: false,
    });
  });

  test('routes reasoning and long context to general', async () => {
    const { routeTask } = await routingModule;
    assert.equal(routeTask({ ...base, taskKind: 'reason' }).route, 'general');
    assert.equal(routeTask({ ...base, contextTokens: 32_001 }).route, 'general');
    assert.equal(routeTask({ ...base, contextTokens: 32_000 }).route, 'fast');
  });

  test('routes privacy, high risk, external action, and repeated retry to review', async () => {
    const { routeTask } = await routingModule;
    for (const overrides of [
      { dataSensitivity: 'private' }, { risk: 'high' },
      { externalAction: true }, { retryCount: 2 }, { retryCount: 3 },
    ]) assert.equal(routeTask({ ...base, ...overrides }).route, 'review');
    assert.equal(routeTask({ ...base, externalAction: true }).requiresApproval, true);
    assert.equal(routeTask({ ...base, risk: 'high' }).requiresApproval, true);
    assert.equal(routeTask({ ...base, risk: 'high' }).maxRetries, 0);
    assert.equal(routeTask({ ...base, retryCount: 2 }).maxRetries, 0);
  });

  test('validates boundaries, unknown keys, and prototype-sourced values', async () => {
    const { routeTask } = await routingModule;
    assert.equal(routeTask({ ...base, contextTokens: 1 }).route, 'fast');
    assert.equal(routeTask({ ...base, contextTokens: 128_000 }).route, 'general');
    for (const invalid of [
      { ...base, taskKind: 'chat' }, { ...base, contextTokens: 0 },
      { ...base, contextTokens: 128_001 }, { ...base, contextTokens: 1.5 },
      { ...base, retryCount: 4 }, { ...base, externalAction: 'false' },
      { ...base, surprise: true },
    ]) assert.throws(() => routeTask(invalid), /invalid routing input/i);
    assert.throws(() => routeTask(Object.create(base)), /invalid routing input/i);
  });
});

describe('model router endpoint', () => {
  const validQuery = 'taskKind=extract&risk=low&dataSensitivity=public&externalAction=false&contextTokens=2000&retryCount=0';

  test('returns a structured no-store decision for GET and an empty HEAD response', async () => {
    const { handleModelRouterRequest } = await endpointModule;
    const getResponse = await handleModelRouterRequest(new Request(`https://example.test/api/model-router?${validQuery}`));
    assert.equal(getResponse.status, 200);
    assert.equal(getResponse.headers.get('cache-control'), 'no-store');
    assert.equal(getResponse.headers.get('x-content-type-options'), 'nosniff');
    assert.match(getResponse.headers.get('content-type'), /^application\/json/);
    assert.equal((await getResponse.json()).data.route, 'fast');

    const headResponse = await handleModelRouterRequest(new Request(`https://example.test/api/model-router?${validQuery}`, { method: 'HEAD' }));
    assert.equal(headResponse.status, 200);
    assert.equal(await headResponse.text(), '');
  });

  test('rejects unsupported methods with clean JSON and method headers', async () => {
    const { handleModelRouterRequest } = await endpointModule;
    const response = await handleModelRouterRequest(new Request('https://example.test/api/model-router', { method: 'POST' }));
    assert.equal(response.status, 405);
    assert.equal(response.headers.get('allow'), 'GET, HEAD');
    assert.equal(response.headers.get('cache-control'), 'no-store');
    assert.deepEqual(await response.json(), { success: false, error: 'Method not allowed' });
  });

  test('rejects missing, unknown, duplicate, invalid, and oversized query input', async () => {
    const { handleModelRouterRequest } = await endpointModule;
    const queries = [
      '', `${validQuery}&prompt=secret`, `${validQuery}&risk=low`,
      validQuery.replace('contextTokens=2000', 'contextTokens=NaN'),
      validQuery.replace('retryCount=0', 'retryCount='),
      `taskKind=${'x'.repeat(1_100)}`,
    ];
    for (const query of queries) {
      const response = await handleModelRouterRequest(new Request(`https://example.test/api/model-router?${query}`));
      assert.equal(response.status, 400);
      assert.equal(response.headers.get('cache-control'), 'no-store');
      assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
      const body = await response.json();
      assert.equal(body.success, false);
      assert.equal(typeof body.error, 'string');
      assert.equal(Object.hasOwn(body, 'stack'), false);
    }
  });
});
