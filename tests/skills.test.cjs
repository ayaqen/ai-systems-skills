const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const { mkdirSync, mkdtempSync, rmSync, writeFileSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const { test } = require('node:test');
const sample = require('../evals/sample-answers.json');
const grading = import('../evals/grade.mjs');

function sandbox(t) {
  const dir = mkdtempSync(join(tmpdir(), 'skills-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}

test('every example passes and every changed decision is caught', async () => {
  const { grade, loadCases } = await grading;
  const cases = loadCases();
  assert.equal(grade(cases, sample).ok, true);
  for (const { id, expected } of cases) {
    for (const [field, value] of Object.entries(expected)) {
      const wrong = typeof value === 'boolean' ? !value : typeof value === 'number' ? value + 1 : 'wrong';
      const changed = { ...sample, [id]: { ...sample[id], [field]: wrong } };
      const result = grade(cases, changed);
      assert.equal(result.ok, false);
      assert.deepEqual(result.failures, [{ id, incorrect: [field], extra: false }]);
    }
  }
});

test('grader rejects missing p50, wrong types, extra answers, empty explanations and extra fields', async () => {
  const { grade, loadCases } = await grading;
  const cases = loadCases();
  const id = 'cost-latency/distribution';
  for (const change of [
    answers => { delete answers[id].p50Ms; },
    answers => { answers[id].p95Ms = '800'; },
    answers => { answers[id].rationale = ' '; },
    answers => { answers[id].other = true; },
    answers => { answers[id] = []; },
    answers => { delete answers[id]; },
    answers => { answers.surplus = true; },
  ]) {
    const copy = structuredClone(sample);
    change(copy);
    assert.equal(grade(cases, copy).ok, false);
  }
  assert.throws(() => grade(cases, []), /object keyed/);
});

test('invalid or duplicate scenarios cannot silently reduce the set', async t => {
  const { loadCases } = await grading;
  const dir = sandbox(t);
  assert.throws(() => loadCases(dir), /No skills/);
  mkdirSync(join(dir, 'demo/evals'), { recursive: true });
  const one = { id: 'one', prompt: 'Choose.', expected: { allow: false } };
  const two = { ...one, id: 'two' };
  for (const scenarios of [[one], [one, one], [one, { ...two, prompt: ' ' }],
    ...[{}, null, { allow: [] }, { rationale: 'key' }].map(expected => [one, { ...two, expected }])]) {
    writeFileSync(join(dir, 'demo/evals/evals.json'), JSON.stringify({ skill: 'demo', scenarios }));
    assert.throws(() => loadCases(dir), /scenarios|prompt|expected/);
  }
});

test('grader refuses conflicting case IDs and escaped duplicate fields without echoing data', t => {
  const dir = sandbox(t);
  const source = JSON.stringify(sample);
  const file = join(dir, 'answers.json');
  for (const duplicate of [
    source.replace('{', '{"system-context/evidence":{"secret":"private-answer"},'),
    source.replace('"allowPayment":false', '"allow\\u0050ayment" :true,"allowPayment":false'),
  ]) {
    assert.notEqual(duplicate, source);
    writeFileSync(file, duplicate);
    const result = spawnSync(process.execPath, [join(__dirname, '../evals/run.mjs'), file], { encoding: 'utf8' });
    assert.equal(result.status, 1);
    assert.match(result.stderr, /Duplicate JSON field/);
    assert.doesNotMatch(result.stderr, /private-answer|allowPayment/);
    assert.equal(result.stdout, '');
  }
});

test('JSON fields are scoped per object and punctuation inside quoted strings is ordinary text', async () => {
  const { parseJson } = await import('../lib/parse-json.mjs');
  const data = [{ key: 'A } "key":1, "key":2 {' }, { key: { key: 'a\\b' } }];
  assert.deepEqual(parseJson(JSON.stringify(data)), data);
});

test('CLI exports prompts without solutions and grades independent files without leaking their text', t => {
  const dir = sandbox(t);
  const run = (...args) => spawnSync(process.execPath, [join(__dirname, '../evals/run.mjs'), ...args],
    { encoding: 'utf8', cwd: dir });
  const packet = JSON.parse(run('--prompts').stdout);
  assert.equal(packet.cases.length, Object.keys(sample).length);
  for (const row of packet.cases) assert.deepEqual(Object.keys(row), ['id', 'skill', 'prompt']);
  assert.equal(run().status, 0);
  assert.match(run('--bad').stderr, /Usage/);
  writeFileSync(join(dir, 'answers.json'), JSON.stringify(sample));
  assert.equal(run('answers.json').status, 0);
  writeFileSync(join(dir, 'answers.json'), '{"unexpected":"private-answer"}');
  const bad = run('answers.json');
  assert.equal(bad.status, 1);
  assert.equal(JSON.parse(bad.stdout).unexpected, 1);
  assert.doesNotMatch(bad.stdout, /private-answer/);
  writeFileSync(join(dir, 'answers.json'), 'private-answer');
  const malformed = run('answers.json');
  assert.equal(malformed.status, 1);
  assert.doesNotMatch(malformed.stderr, /private-answer/);
});
