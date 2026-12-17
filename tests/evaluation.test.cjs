const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const { createHash } = require('node:crypto');
const { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const { test } = require('node:test');

const evaluation = import('../labs/evaluation.mjs');
const labs = join(__dirname, '..', 'labs');
const inputPath = join(labs, 'data/squad-sample.json');
const reportPath = join(labs, 'results/first-sentence.json');
const input = readFileSync(inputPath, 'utf8');
const sample = JSON.parse(input);

test('rejects sparse arrays, inherited slots and duplicate case identifiers', async () => {
  const { evaluateBatch, scoreAnswer } = await evaluation;
  const row = { id: 'a', prediction: 'France', answers: ['France'] };
  const cases = [row, ,];
  assert.throws(() => evaluateBatch(cases), /cases\[1\] is missing/);
  const answers = new Array(1);
  Object.setPrototypeOf(answers, ['France']);
  assert.throws(() => scoreAnswer('France', answers), /answers\[0\] is missing/);
  assert.throws(() => scoreAnswer('', new Array(1)), /answers\[0\] is missing/);
  assert.throws(() => evaluateBatch([row, row]), /duplicate id/);
  assert.throws(() => evaluateBatch([{ ...row, id: ' ' }]), /id must not be empty/);
});

test('extracts complete first sentences for each previously truncated or merged prediction', async () => {
  const { firstSentenceOfContext } = await evaluation;
  const sentence = (title) => firstSentenceOfContext(sample.items.find((row) => row.title === title).context);
  assert.match(sentence('Fresno,_California'), /U\.S\. state of California\.$/);
  assert.match(sentence('Jacksonville,_Florida'), /contiguous United States\.$/);
  assert.match(sentence('Private_school'), /scholarships that might be available\.$/);
  assert.match(sentence('Islamism'), /all spheres of life\."$/);
  assert.equal(firstSentenceOfContext('  “Is it ready?” Yes. '), '“Is it ready?”');
  assert.equal(firstSentenceOfContext('   '), '');
  assert.equal(firstSentenceOfContext(' unfinished '), 'unfinished');
});

test('pins the sample itself and reproduces every saved prediction, score and control', async () => {
  const { evaluateSample } = await evaluation;
  const digest = createHash('sha256').update(input.replaceAll('\r\n', '\n')).digest('hex');
  assert.equal(digest, '38b9f9cf1321ed6e7015e31d774677e08aa50f14cab39f492475ab9c6a597d6d');
  const report = evaluateSample(sample);
  assert.deepEqual(report, JSON.parse(readFileSync(reportPath, 'utf8')));
  assert.equal(report.aggregate.exactMatch, 0);
  assert.equal(report.aggregate.f1.toFixed(6), '0.123052');
  assert.equal(report.aggregate.answerable.f1.toFixed(6), '0.246104');
  assert.deepEqual(report.aggregate.unanswerable, { count: 16, exactMatch: 0, f1: 0 });
  assert.deepEqual(report.control.aggregate, {
    count: 32, exactMatch: 0.5, f1: 0.5,
    answerable: { count: 16, exactMatch: 0, f1: 0 },
    unanswerable: { count: 16, exactMatch: 1, f1: 1 },
  });
});

test('requires sample provenance, balanced labels, unique IDs, and distinct article titles', async () => {
  const { evaluateSample } = await evaluation;
  const mutations = [
    [(s) => { s.schemaVersion = 2; }, /schemaVersion/],
    [(s) => { s.attribution.upstreamSha256 = 'abc'; }, /upstreamSha256/],
    [(s) => { s.attribution.licenseUrl = 'file:license'; }, /licenseUrl/],
    [(s) => { s.attribution.upstreamUrl = 'invalid'; }, /upstreamUrl/],
    [(s) => { delete s.attribution.license; }, /license/],
    [(s) => { s.selection.answerable = 15; }, /selection/],
    [(s) => { s.items.pop(); }, /items/],
    [(s) => { s.items[0].id = s.items[1].id; }, /duplicate id/],
    [(s) => { s.items[0].title = s.items[1].title; }, /distinct article/],
    [(s) => { s.items[0].question = ' '; }, /question/],
    [(s) => { s.items[0].isImpossible = 'false'; }, /isImpossible/],
    [(s) => { s.items[0].isImpossible = true; }, /isImpossible/],
    [(s) => { s.items[0].answers = []; }, /isImpossible/],
    [(s) => { s.items[0].answers = [{ text: 'The', answer_start: 0 }]; }, /normalized reference/],
    [(s) => { s.items.forEach((item) => { item.isImpossible = true; item.answers = []; }); }, /16 answerable/],
  ];
  for (const [change, message] of mutations) {
    const invalid = structuredClone(sample);
    change(invalid);
    assert.throws(() => evaluateSample(invalid), message);
  }
});

test('validates every answer span with Unicode code point offsets', async () => {
  const { evaluateSample } = await evaluation;
  const data = structuredClone(sample);
  const item = data.items[0];
  item.context = '🌳 Kyoto 🌿 was here.';
  item.answers = [{ text: 'Kyoto 🌿', answer_start: 2 }];
  assert.deepEqual(evaluateSample(data).cases[0].acceptedAnswers, ['Kyoto 🌿']);
  for (const start of [3, 1.5, -1, '2', 99]) {
    item.answers[1] = { text: 'Kyoto 🌿', answer_start: start };
    assert.throws(() => evaluateSample(data), /items\[0\].answers\[1\].answer_start/);
  }
});

test('CLI verifies saved reports, and protects input and existing files on custom runs', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'squad-evaluation-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const source = join(dir, 'sample.json');
  const output = join(dir, 'report.json');
  const run = (...args) => spawnSync(process.execPath, [join(labs, 'evaluate-cli.mjs'), ...args], {
    cwd: dir, encoding: 'utf8',
  });
  writeFileSync(source, input);
  assert.equal(run('--check').status, 0);
  assert.match(run(source).stderr, /Usage/);
  assert.match(run(source, source).stderr, /already exists/);
  assert.equal(readFileSync(source, 'utf8'), input);
  const generate = run(source, output);
  assert.equal(generate.status, 0, generate.stderr);
  assert.equal(JSON.parse(generate.stdout).control.aggregate.f1, 0.5);
  assert.equal(run('--check', source, output).status, 0);
  writeFileSync(output, 'outdated');
  assert.match(run('--check', source, output).stderr, /Stale/);
  assert.match(run(source, output).stderr, /already exists/);
  assert.equal(readFileSync(output, 'utf8'), 'outdated');
  writeFileSync(source, '{}');
  const invalidOutput = join(dir, 'invalid-report.json');
  const invalid = run(source, invalidOutput);
  assert.equal(invalid.status, 1);
  assert.match(invalid.stderr, /schemaVersion/);
  assert.equal(existsSync(invalidOutput), false);
});
