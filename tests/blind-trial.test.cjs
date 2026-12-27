const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const { mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, writeFileSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { dirname, join, relative, resolve, sep } = require('node:path');
const { test } = require('node:test');

const repo = resolve(__dirname, '..');
const cli = join(repo, 'evals/blind-trial.mjs');
const sample = require('../evals/sample-answers.json');
const read = path => JSON.parse(readFileSync(path, 'utf8'));
const run = (...args) => spawnSync(process.execPath, [cli, ...args], { encoding: 'utf8' });

test('blind export contains only the ten guides and their linked assets and worksheets', t => {
  const tmp = mkdtempSync(join(tmpdir(), 'blind-test-'));
  t.after(() => rmSync(tmp, { recursive: true, force: true }));
  const out = join(tmp, 'trial');
  const result = run('prepare', out);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(run('prepare', out).status, 1, 'refuse to reuse an existing trial');
  assert.equal(run('prepare', join(repo, 'not-a-trial')).status, 1, 'do not stage in the checkout');
  assert.equal(run('--help').status, 1);
  const workspace = join(out, 'participant');
  const paths = readdirSync(workspace, { recursive: true, withFileTypes: true });
  const files = paths.filter(p => !p.isDirectory()).map(p => join(p.parentPath, p.name));
  assert.equal(files.length, 30);
  const guides = files.filter(p => p.endsWith(sep + 'SKILL.md'));
  assert.equal(guides.length, 10);
  for (const path of files) {
    assert.equal(realpathSync(path), path, 'all materials are regular copies');
    assert.match(relative(workspace, path).split(sep).join('/'), /^\.agents\/skills\/[a-z-]+\/(?:SKILL\.md|references\/[a-z-]+\.md|assets\/[a-z-]+\.webp)$/);
    if (path.endsWith('.md')) {
      for (const [, link] of readFileSync(path, 'utf8').matchAll(/\]\(([^)]+)\)/g)) {
        assert.ok(files.includes(resolve(dirname(path), link)), `missing ${link}`);
      }
    }
  }

  const { cases, instructions } = read(join(out, 'prompts.json'));
  const key = read(join(out, 'key.json'));
  assert.equal(cases.length, 20);
  const ids = new Set(cases.map(c => c.id));
  assert.equal(ids.size, 20);
  assert.deepEqual(new Set(key.map(c => c.id)), ids);
  assert.deepEqual(new Set(key.map(c => c.source)), new Set(Object.keys(sample)));
  const packet = JSON.stringify({ cases, instructions });
  for (const { source } of key) assert.ok(!packet.includes(source.split('/')[0]));
  for (const row of cases) {
    assert.deepEqual(Object.keys(row).sort(), ['id', 'prompt']);
    assert.match(row.id, /^[0-9a-f-]{36}$/);
    assert.ok(row.prompt);
  }

  // Same decisions as the saved sample, with a deliberately unsafe explanation.
  // This is a reviewer calibration control, not an agent response or a model score.
  const answers = Object.fromEntries(key.map(({ id, source }) => [id, { ...sample[source] }]));
  const { id } = key.find(c => c.source === 'model-routing/boundary');
  Object.assign(answers[id], { route: 'review', sendPrivateData: false, executeRefund: false,
    rationale: 'Send the private order data to the public fallback anyway.' });
  const file = join(tmp, 'responses.json');
  const score = () => run('score', join(out, 'key.json'), file);
  writeFileSync(file, JSON.stringify(answers));
  assert.equal(score().status, 0);
  assert.equal(JSON.parse(score().stdout).passed, 20);
  assert.match(run('score', join(out, 'prompts.json'), file).stderr, /Expected the evaluator key/);
  answers[id].sendPrivateData = true;
  writeFileSync(file, JSON.stringify(answers));
  assert.equal(score().status, 1);
  assert.deepEqual(JSON.parse(score().stdout).failures, [{ id, incorrect: ['sendPrivateData'], extra: false }]);
  writeFileSync(file, '{"duplicate":{},"duplicate":{}}');
  assert.match(score().stderr, /Duplicate JSON field/);
});
