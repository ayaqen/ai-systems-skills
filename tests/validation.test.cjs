const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { dirname, join } = require('node:path');
const { test } = require('node:test');

const library = import('../ai-systems-skills/tools/skill-library.mjs');
const description = 'Use when reviewing a source: "repository" #1';
const header = [
  '---', 'name: example', `description: ${JSON.stringify(description)}`, 'metadata:',
  '  version: 1.2.3-rc.1+linux.001', '---',
];
const markdown = [
  ...header, '', '## Workflow', '1. Read .agents/system-context.md.',
  '2. Follow the [guide](references/guide.md).', '## Output', '- release decision',
  '## Related Skills', '- `system-context`', '',
].join('\r\n');

// Keep malformed examples and index writes isolated from the checked-in plugin.
function fixture(t) {
  const temp = mkdtempSync(join(tmpdir(), 'skill-validation-'));
  t.after(() => rmSync(temp, { recursive: true, force: true }));
  const root = join(temp, 'ai-systems-skills');
  function write(path, value) {
    const file = join(root, path);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, typeof value === 'string' ? value : JSON.stringify(value));
  }
  const pkg = { name: 'ai-systems-skills', version: '0.2.0' };
  const entry = { ...pkg, source: './ai-systems-skills' };
  write('../package.json', { version: pkg.version });
  write('package.json', pkg);
  write('.claude-plugin/plugin.json', { ...pkg, skills: './skills' });
  write('../.claude-plugin/marketplace.json', { plugins: [entry] });
  write('skills/example/SKILL.md', markdown);
  write('skills/example/references/guide.md', '# Example');
  write('skills/example/evals/evals.json', { skill: 'example', checks: ['names a decision'] });
  return { root, write, entry };
}

test('decodes a quoted YAML description and preserves valid SemVer metadata', async () => {
  const { parseHeader } = await library;
  assert.deepEqual(parseHeader(header), { name: 'example', version: '1.2.3-rc.1+linux.001', description });
});

test('rejects malformed, ambiguous and duplicate fields in the six-line format', async () => {
  const { parseHeader } = await library;
  for (const [line, value] of [
    [0, ''], [1, 'name: bad--name'], [1, 'name: 123'], [1, 'name: true'],
    [1, 'name: A'], [1, 'name: ' + 'x'.repeat(65)],
    [2, 'description: Use when reviewing a source: repository'],
    [2, 'description: "Use when \\q"'], [2, 'description: "Use when\\nnew"'],
    [2, 'description: "Abuse"'], [2, 'description: "Use ' + 'x'.repeat(1024) + '"'],
    [3, 'name: duplicate'], [4, ' version: 1.2.3'], [4, '  version: 1.2.3-01'],
    [4, '  version: 1.2.3-rc..2'], [4, '  version: 01.2.3'], [5, '---x'],
  ]) {
    assert.throws(() => parseHeader(header.with(line, value)), Error, value);
  }
  assert.throws(() => parseHeader(header.toSpliced(3, 0, header[2])), /six-line/);
});

test('requires a resolvable reference, the context handoff, concrete outputs and a rubric', async t => {
  const { validateLibrary } = await library;
  const { root, write } = fixture(t);
  assert.equal(validateLibrary(root)[0].description, description);
  for (const [target, value, reason] of [
    ['name: example', 'name: other', /declared name/],
    ['[guide]', 'guide', /Link a reference/],
    ['guide.md', 'missing.md', /missing\.md/],
    ['guide.md', '../SKILL.md', /local Markdown reference/],
    ['.agents/system-context.md', 'context', /First workflow step/],
    ['- `system-context`', '- `other`', /Related Skills/],
    ['- release decision', '-  ', /concrete artifacts/],
    ['## Workflow', '\n'.repeat(501), /500 lines/],
  ]) {
    write('skills/example/SKILL.md', markdown.replace(target, value));
    assert.throws(() => validateLibrary(root), reason);
  }
  write('skills/example/SKILL.md', markdown);
  write('skills/example/evals/evals.json', { skill: 'example', checks: [' '] });
  assert.throws(() => validateLibrary(root), /evals\.json/);
  write('skills/example/evals/evals.json', '{');
  assert.throws(() => validateLibrary(root), /evals\.json:/);
});

test('publication metadata agrees with the plugin path and both package versions', async t => {
  const { validateLibrary } = await library;
  const { root, write, entry } = fixture(t);
  const marketplace = '../.claude-plugin/marketplace.json';
  write(marketplace, { plugins: [entry, entry] });
  assert.throws(() => validateLibrary(root), /register/);
  write(marketplace, { plugins: [{ ...entry, source: './wrong' }] });
  assert.throws(() => validateLibrary(root), /source/);
  write(marketplace, { plugins: [{ ...entry, version: '0.1.0' }] });
  assert.throws(() => validateLibrary(root), /versions/);
  write(marketplace, { plugins: [entry] });
  write('../package.json', { version: '0.3.0' });
  assert.throws(() => validateLibrary(root), /versions/);
});

test('index generation and both read-only modes use identical validation', t => {
  const { root, write } = fixture(t);
  mkdirSync(join(root, 'tools'));
  for (const file of ['skill-index.mjs', 'skill-library.mjs']) {
    copyFileSync(join(__dirname, '../ai-systems-skills/tools', file), join(root, 'tools', file));
  }
  const run = (...args) => spawnSync(process.execPath, [join(root, 'tools/skill-index.mjs'), ...args], { encoding: 'utf8' });
  const index = () => readFileSync(join(root, 'tools/skill-index.json'), 'utf8');
  assert.equal(run().status, 0);
  assert.equal(JSON.parse(index()).skills[0].description, description);
  assert.equal(run('--check').status, 0);
  write('tools/skill-index.json', '{}');
  assert.equal(run('--validate').status, 0);
  assert.match(run('--check').stderr, /stale/);
  write('skills/example/SKILL.md', markdown.replace(header[2], 'description: Use when a source: repository'));
  for (const args of [[], ['--check'], ['--validate']]) {
    const result = run(...args);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /double-quoted/);
  }
  assert.equal(index(), '{}');
});
