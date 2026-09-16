import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { evaluateBatch, firstSentenceOfContext } from './evaluation.mjs';

const moduleDirectory = dirname(fileURLToPath(import.meta.url));
const inputPath = resolve(process.argv[2] || `${moduleDirectory}/data/squad-sample.json`);
const outputPath = resolve(process.argv[3] || `${moduleDirectory}/results/first-sentence.json`);
const sample = JSON.parse(await readFile(inputPath, 'utf8'));

if (!sample || !Array.isArray(sample.items) || sample.items.length !== 32) {
  throw new Error('Expected a 32-item SQuAD sample');
}

const evaluatedCases = sample.items.map((item) => ({
  id: item.id,
  prediction: firstSentenceOfContext(item.context),
  answers: item.answers.map((answer) => answer.text),
}));
const aggregate = evaluateBatch(evaluatedCases);
const cases = aggregate.cases.map((score, index) => ({
  id: score.id,
  question: sample.items[index].question,
  isImpossible: sample.items[index].isImpossible,
  prediction: evaluatedCases[index].prediction,
  acceptedAnswers: sample.items[index].answers.map((answer) => answer.text),
  exactMatch: score.exactMatch,
  f1: score.f1,
}));

function summarizeGroup(group) {
  const total = group.length;
  return {
    count: total,
    exactMatch: group.reduce((sum, item) => sum + item.exactMatch, 0) / total,
    f1: group.reduce((sum, item) => sum + item.f1, 0) / total,
  };
}

const result = {
  schemaVersion: 1,
  baseline: {
    name: 'First-sentence extraction baseline',
    description: 'Deterministically returns the first punctuation-terminated sentence of each context, or the full trimmed context when no sentence terminator exists. This does not call or measure a language model.',
  },
  dataset: {
    name: sample.name,
    upstreamUrl: sample.attribution.upstreamUrl,
    upstreamSha256: sample.attribution.upstreamSha256,
    license: sample.attribution.license,
    licenseUrl: sample.attribution.licenseUrl,
    selection: sample.selection.description,
  },
  aggregate: {
    count: aggregate.count,
    exactMatch: aggregate.exactMatch,
    f1: aggregate.f1,
    answerable: summarizeGroup(cases.filter((item) => !item.isImpossible)),
    unanswerable: summarizeGroup(cases.filter((item) => item.isImpossible)),
  },
  cases,
};

await writeFile(outputPath, `${JSON.stringify(result, null, 2)}\n`, 'utf8');
console.log(JSON.stringify({ outputPath, baseline: result.baseline.name, aggregate: result.aggregate }, null, 2));
