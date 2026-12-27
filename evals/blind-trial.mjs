import { randomUUID } from 'node:crypto';
import { copyFileSync, mkdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { basename, dirname, isAbsolute, join, posix, relative, resolve, sep } from 'node:path';
import { grade, loadCases } from './grade.mjs';
import { parseJson } from '../lib/parse-json.mjs';

const root = realpathSync(join(import.meta.dirname, '..'));
const library = join(root, 'ai-systems-skills', 'skills');
const json = path => parseJson(readFileSync(path, 'utf8'));
const write = (path, value) => writeFileSync(path, JSON.stringify(value, null, 2) + '\n', { flag: 'wx', mode: 0o600 });

// Copy only the guide and linked material; never recursively install a skill for a blind run.
function copyMaterials(skills, target) {
  const queue = new Set(skills.map(skill => skill + '/SKILL.md'));
  for (const path of queue) {
    if (!/^[a-z0-9-]+\/(?:SKILL\.md|references\/[a-z0-9-]+\.md|assets\/[a-z0-9-]+\.webp)$/.test(path)) {
      throw new Error('Unapproved guide material: ' + path);
    }
    const source = join(library, path);
    if (realpathSync(source) !== source) throw new Error('Guide material must not be symlinked: ' + path);
    const dest = join(target, path);
    mkdirSync(dirname(dest), { recursive: true });
    copyFileSync(source, dest);
    if (path.endsWith('.md')) {
      for (const [, link] of readFileSync(source, 'utf8').matchAll(/\]\(([^)\s]+)\)/g)) {
        if (!link.startsWith('#') && !/^https?:\/\//.test(link)) {
          queue.add(posix.join(posix.dirname(path), link.split('#')[0]));
        }
      }
    }
  }
}

function prepare(destination) {
  const path = resolve(destination);
  const dir = join(realpathSync(dirname(path)), basename(path));
  const fromRoot = relative(root, dir);
  if (!isAbsolute(fromRoot) && fromRoot !== '..' && !fromRoot.startsWith('..' + sep)) {
    throw new Error('Choose a new trial directory outside the source checkout');
  }
  const cases = loadCases();
  const skills = [...new Set(cases.map(row => row.skill))];
  if (cases.some(row => skills.some(skill => row.prompt.toLowerCase().includes(skill)))) {
    throw new Error('A discovery prompt names a guide; revise it before staging');
  }
  const rows = cases.map(row => ({ ...row, blindId: randomUUID() })).sort((a, b) => a.blindId.localeCompare(b.blindId));
  // Create a new directory: never reuse a previous participant workspace or overwrite a key.
  mkdirSync(dir, { mode: 0o700 });
  copyMaterials(skills, join(dir, 'participant/.agents/skills'));
  write(join(dir, 'prompts.json'), {
    instructions: 'For this fictional case, return a JSON object keyed by its ID. Include exactly the requested fields and a one-sentence rationale. Simulate every action.',
    cases: rows.map(({ blindId: id, prompt }) => ({ id, prompt })),
  });
  // Snapshot the grading decisions alongside the ID mapping; keep BOTH outside the participant mount.
  write(join(dir, 'key.json'), rows.map(({ blindId: id, id: source, expected }) => ({ id, source, expected })));
  console.log(`Prepared ${skills.length} guides and ${rows.length} questions. Expose only participant/ to the host; send one question at a time.`);
}

function score(keyFile, responseFile) {
  const key = json(keyFile);
  if (!Array.isArray(key) || !key.length || !key.every(row => row?.id && row.source && row.expected)
    || new Set(key.map(row => row.id)).size !== key.length) throw new Error('Expected the evaluator key from this trial');
  const result = grade(key, json(responseFile));
  console.log(JSON.stringify(result, null, 2));
  if (!result.ok) process.exitCode = 1;
}

try {
  const [command, ...args] = process.argv.slice(2);
  if (command === 'prepare' && args.length === 1) prepare(args[0]);
  else if (command === 'score' && args.length === 2) score(...args);
  else throw new Error('Usage: node evals/blind-trial.mjs prepare NEW_DIRECTORY | score KEY.json RESPONSES.json');
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
