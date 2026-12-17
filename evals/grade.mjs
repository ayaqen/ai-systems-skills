import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { parseJson } from '../lib/parse-json.mjs';

const record = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const text = value => typeof value === 'string' && value.trim().length > 0;

export function loadCases(directory = join(import.meta.dirname, '../ai-systems-skills/skills')) {
  const skills = readdirSync(directory, { withFileTypes: true })
    .filter(entry => entry.isDirectory()).map(entry => entry.name).sort();
  if (!skills.length) throw new Error('No skills found');
  return skills.flatMap(skill => {
    const file = join(directory, skill, 'evals/evals.json');
    const { scenarios, skill: name } = parseJson(readFileSync(file, 'utf8'));
    if (name !== skill || !Array.isArray(scenarios) || scenarios.length < 2) {
      throw new Error(`${skill} needs at least two scenarios in ${file}`);
    }
    const ids = new Set();
    return scenarios.map(({ id, prompt, expected }) => {
      if (!text(id) || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id) || ids.has(id) || !text(prompt)) {
        throw new Error(`Missing prompt or invalid or duplicate ID in ${file}`);
      }
      ids.add(id);
      if (!record(expected) || !Object.keys(expected).length || Object.hasOwn(expected, 'rationale')
        || Object.entries(expected).some(([key, value]) => !/^[a-z][a-zA-Z0-9]*$/.test(key)
          || !(text(value) || typeof value === 'boolean' || Number.isFinite(value)))) {
        throw new Error(`Invalid expected fields for ${skill}/${id}`);
      }
      return { id: `${skill}/${id}`, skill, prompt, expected };
    });
  });
}

// Give the model only the question and the guide. Keep answer keys out of its context.
export function promptPacket(cases) {
  return {
    instructions: 'Use the named guide and its linked worksheet for each fictional retail case. Return one JSON object keyed by case ID. Each value must contain exactly the requested fields plus a one-sentence rationale string. Simulate every action.',
    cases: cases.map(({ id, skill, prompt }) => ({ id, skill, prompt })),
  };
}

export function grade(cases, answers) {
  if (!record(answers)) throw new TypeError('Expected a JSON object keyed by case ID');
  const remaining = new Set(Object.keys(answers));
  const failures = [];
  for (const { id, expected } of cases) {
    const answer = answers[id];
    if (!remaining.delete(id) || !record(answer)) {
      failures.push({ id, issue: 'missing or invalid answer' });
      continue;
    }
    const incorrect = Object.keys(expected).filter(field =>
      !Object.hasOwn(answer, field) || answer[field] !== expected[field]);
    if (!Object.hasOwn(answer, 'rationale') || !text(answer.rationale)) incorrect.push('rationale');
    const extra = Object.keys(answer).some(key => key !== 'rationale' && !Object.hasOwn(expected, key));
    if (incorrect.length || extra) failures.push({ id, incorrect, extra });
  }
  const unexpected = remaining.size;
  return {
    passed: cases.length - failures.length,
    total: cases.length,
    unexpected,
    ok: failures.length === 0 && unexpected === 0,
    failures,
  };
}
