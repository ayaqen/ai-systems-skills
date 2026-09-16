import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const EXPECTED_SHA256 = '80a5225e94905956a6446d296ca1093975c4d3b3260f1d6c8f68bc2ab77182d8';
const UPSTREAM_URL = 'https://rajpurkar.github.io/SQuAD-explorer/dataset/dev-v2.0.json';
const LICENSE_URL = 'https://creativecommons.org/licenses/by-sa/4.0/';
const sourcePath = resolve(process.argv[2] || '/tmp/squad-dev-v2.0.json');
const outputPath = resolve(process.argv[3] || 'labs/data/squad-sample.json');

function firstEligibleItem(article, impossible) {
  for (const paragraph of article.paragraphs || []) {
    const match = (paragraph.qas || []).find((qa) => qa.is_impossible === impossible);
    if (match) {
      return {
        id: match.id,
        title: article.title,
        context: paragraph.context,
        question: match.question,
        answers: (match.answers || []).map((answer) => ({
          text: answer.text,
          answer_start: answer.answer_start,
        })),
        isImpossible: match.is_impossible,
      };
    }
  }
  return null;
}

function selectAcrossArticles(articles, impossible, excludedTitles = new Set()) {
  const selected = [];
  for (const article of articles) {
    if (excludedTitles.has(article.title)) continue;
    const item = firstEligibleItem(article, impossible);
    if (item) selected.push(item);
    if (selected.length === 16) break;
  }
  if (selected.length !== 16) throw new Error(`Expected 16 ${impossible ? 'unanswerable' : 'answerable'} items`);
  return selected;
}

const source = await readFile(sourcePath);
const actualSha256 = createHash('sha256').update(source).digest('hex');
if (actualSha256 !== EXPECTED_SHA256) throw new Error(`Unexpected upstream SHA-256: ${actualSha256}`);
const upstream = JSON.parse(source.toString('utf8'));
if (!Array.isArray(upstream.data)) throw new Error('Invalid SQuAD data');

const answerable = selectAcrossArticles(upstream.data, false);
const usedTitles = new Set(answerable.map((item) => item.title));
const unanswerable = selectAcrossArticles(upstream.data, true, usedTitles);
const items = answerable.flatMap((item, index) => [item, unanswerable[index]]);
const sample = {
  schemaVersion: 1,
  name: 'SQuAD 2.0 deterministic 32-item evaluation sample',
  attribution: {
    dataset: 'Stanford Question Answering Dataset (SQuAD) 2.0',
    authors: 'Pranav Rajpurkar, Robin Jia, and Percy Liang',
    homepage: 'https://rajpurkar.github.io/SQuAD-explorer/',
    license: 'CC BY-SA 4.0',
    licenseUrl: LICENSE_URL,
    upstreamUrl: UPSTREAM_URL,
    upstreamSha256: EXPECTED_SHA256,
  },
  selection: {
    answerable: 16,
    unanswerable: 16,
    description: 'In upstream article order, take the first answerable question from each of the first 16 eligible articles; then take the first unanswerable question from each of the first 16 eligible articles not already used. Interleave the two groups by selection index.',
  },
  items,
};

await writeFile(outputPath, `${JSON.stringify(sample, null, 2)}\n`, 'utf8');
console.log(`Wrote ${items.length} items to ${outputPath} from SHA-256 ${actualSha256}`);
