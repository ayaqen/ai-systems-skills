# Systems lab

![Two experiments on one workbench, a card reader with gauges and a three-way switch](bench.webp)

Run `npm run lab` at the repository root with Node.js 22.12 or later. The [browser lab](http://127.0.0.1:4173/) binds to the loopback interface. Set `PORT` to change the port. It serves only the lab files and the sample. Predictions stay in memory in the tab and disappear on reload. Stop the server with Ctrl+C.

### Take the lab offline

Run `npm run build:lab` from the repository root. Open `dist/Systems-lab.html` on any computer with a current browser. The command rebuilds the file from the same modules and data as the local server. Keep the attribution at the bottom of the evaluation tab when sharing it.

## 01 · Model routing

The [policy](routing.mjs) uses six fields. It returns the profile, reasons, retry ceiling and whether sensitive work needs additional approval. Try `npm run route` for a tour, or pass one JSON object to get one JSON decision.

```sh
node labs/route-cli.mjs '{"taskKind":"summarize","risk":"low","dataSensitivity":"public","externalAction":false,"contextTokens":32001,"retryCount":0}'
```

That request selects **general**. Reduce the context by one token to select **fast**. Change the data class to private to see **review** at either length.

| Priority | Condition | Result | Total retry ceiling |
| --- | --- | --- | ---: |
| 1 | Private data, high risk, external action, or at least two prior retries | Review | 0 |
| 2 | Reasoning or more than 32,000 tokens | General | 1 |
| 3 | Remaining public extraction and summarization | Fast | 2 |

**Review always stops automation.** A retry-only review has `requiresApproval: false`. The other three triggers require additional clearance. Track attempts across calls and subtract retries already used. A new decision never replenishes a spent budget.

The [Worker handler](../worker/model-router.mjs) accepts GET or HEAD with each field exactly once and a maximum query length of 512 characters including the question mark. Use `extract`, `summarize` or `reason`, risk `low` or `high`, data `public` or `private`, an action boolean, 1–128,000 context tokens and 0–3 prior retries. The handler never calls a provider or executes an action. A production host must derive its own risk labels, enforce permissions and apply rate limits. See the [routing worksheet](../ai-systems-skills/skills/model-routing/references/routing-policy.md).

## 02 · Answer evaluation

Open [Evaluation](http://127.0.0.1:4173/#evaluation) with the server running. In the Normandy case, replace the extracted sentence with `France`. Exact match and token F1 both reach 100%. Go to the next case and choose **Abstain**. The passage never identifies what the question asks for, so a blank answer receives full credit.

| Question group | First sentence EM | First sentence F1 | Always abstain EM | Always abstain F1 |
| --- | ---: | ---: | ---: | ---: |
| All 32 | 0% | 12.31% | 50% | 50% |
| 16 answerable | 0% | 24.61% | 0% | 0% |
| 16 unanswerable | 0% | 0% | 100% | 100% |

An empty answer beats extraction overall because half the questions are unanswerable. It fails every answerable case. Report both groups whenever an abstention policy changes.

The [scorer](evaluation.mjs) lowercases, removes ASCII punctuation and English articles, and collapses whitespace. Exact match compares normalized strings. Token F1 uses the multiset overlap and takes the best score across accepted references. Empty normalized answers match one another. Each question contributes equally. The [JSON report](results/first-sentence.json) stores fractions. The UI shows percentages.

### Reproduce the results

```sh
npm run evaluate:check
npm run evaluate
node labs/evaluate-cli.mjs labs/data/squad-sample.json my-report.json
node labs/evaluate-cli.mjs --check labs/data/squad-sample.json my-report.json
```

The first command verifies the committed report without writing. The second regenerates it. For custom runs, supply a sample and a **new** output path. Use the [version 1 sample](data/squad-sample.json) as the contract. The CLI requires 32 unique IDs and article titles, 16 cases per group, consistent boolean labels, exact answer spans in Unicode code points, selection metadata, source digest and license information. An English `Intl.Segmenter` finds sentence boundaries. Runtime Unicode data can affect segmentation, so compare using the same Node version when investigating differences.

For other batch sizes use the library directly.

```js
import { evaluateBatch } from './labs/evaluation.mjs';

const result = evaluateBatch([
  { id: 'where', prediction: 'France', answers: ['France'] },
  { id: 'unknown', prediction: '', answers: [] },
]);
console.log(result.f1); // 1
```

This deterministic [SQuAD 2.0 subset](ATTRIBUTION.txt) illustrates scoring behavior. It cannot estimate model quality on production traffic. To check the original extraction, obtain the upstream file in the attribution record and run the following from the repository root. The extractor verifies the source hash before selection.

```sh
node labs/scripts/extract-squad-sample.mjs /path/to/dev-v2.0.json regenerated.json
git diff --no-index -- labs/data/squad-sample.json regenerated.json
```

[Back to the library](../README.md) · [Design a release evaluation](../ai-systems-skills/skills/llm-evaluation/SKILL.md)
