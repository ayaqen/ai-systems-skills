import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { parseJson } from '../lib/parse-json.mjs';
import { evaluateSample } from './evaluation.mjs';

async function main(args) {
  const check = args[0] === '--check';
  const paths = check ? args.slice(1) : args;
  if (![0, 2].includes(paths.length) || paths.some((path) => !path || path.startsWith('-'))) {
    throw new Error('Usage: node labs/evaluate-cli.mjs [--check] [sample.json report.json]');
  }

  const custom = paths.length === 2;
  const input = custom ? resolve(paths[0]) : resolve(import.meta.dirname, 'data/squad-sample.json');
  const outputPath = custom ? resolve(paths[1]) : resolve(import.meta.dirname, 'results/first-sentence.json');
  const sample = parseJson(await readFile(input, 'utf8'));
  const result = evaluateSample(sample);
  const serialized = `${JSON.stringify(result, null, 2)}\n`;

  if (check) {
    if (await readFile(outputPath, 'utf8') !== serialized) {
      throw new Error(`Stale evaluation report at ${outputPath}`);
    }
  } else {
    // A custom report must never replace the sample or another existing file.
    await writeFile(outputPath, serialized, { flag: custom ? 'wx' : 'w' });
  }
  console.log(JSON.stringify({
    outputPath,
    baseline: result.baseline.name,
    aggregate: result.aggregate,
    control: result.control,
  }, null, 2));
}

main(process.argv.slice(2)).catch((error) => {
  console.error(error.code === 'EEXIST' ? 'Choose a new path for the report. The output file already exists.' : error.message);
  process.exitCode = 1;
});
