import { readFileSync } from 'node:fs';
import { parseJson } from '../lib/parse-json.mjs';
import { grade, loadCases, promptPacket } from './grade.mjs';

function main(args) {
  const [source] = args;
  if (args.length > 1 || (source?.startsWith('-') && source !== '--prompts')) {
    throw new Error('Usage: node evals/run.mjs [--prompts | answers.json]');
  }
  const cases = loadCases();
  if (source === '--prompts') return promptPacket(cases);
  const data = readFileSync(source ?? new URL('./sample-answers.json', import.meta.url), 'utf8');
  const result = grade(cases, parseJson(data));
  if (!result.ok) process.exitCode = 1;
  return { source: source ?? 'bundled sample', ...result };
}

try {
  console.log(JSON.stringify(main(process.argv.slice(2)), null, 2));
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
