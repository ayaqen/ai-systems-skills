# AI Systems Skills

Ten coding-agent skills plus two runnable AI-systems experiments by iAyub.

- [Library and installation](https://iayub.com/ai-skills)
- [Eval Harness](https://iayub.com/eval-harness): exact-match and token F1 scoring on 32 real SQuAD 2.0 questions.
- [Routing policy demo](https://iayub.com/model-router): inspect fast, general, and human-review decisions without calling an LLM.

## Install with Claude Code

```sh
claude plugin marketplace add ayaqen/ai-systems-skills
claude plugin install ai-systems-skills@iayub
```

The root marketplace points to the plugin in `ai-systems-skills/`. For an agent that supports `.agents/skills`, copy the skill folders into that directory in your own project. Loading behavior depends on the agent.

## Run the experiments

Requires Node.js 22.12+. No dependencies or API keys are needed.

```sh
git clone https://github.com/ayaqen/ai-systems-skills.git
cd ai-systems-skills
npm test
npm run test:coverage
npm run evaluate
npm run check:skills
```

`labs/evaluate-cli.mjs` reproduces the checked-in first-sentence extraction results. This baseline is deliberately simple and makes no model calls. The 32-question sample is not a representative benchmark. Scores are fractions in JSON and percentages in the web UI.

`labs/scripts/` contains the deterministic dataset extraction script. `labs/ATTRIBUTION.txt` identifies the upstream SQuAD dataset, SHA-256 digest, sampling method and license. The subset includes 16 answerable and 16 unanswerable questions from 32 articles.

`labs/routing.mjs` implements a bounded deterministic policy. `worker/model-router.mjs` is its portable Worker request handler. A production host should wrap it in security headers and rate limiting, as iayub.com does. The handler neither calls a provider nor executes an external action.

## Contribute

Keep changes focused. Add regression cases for evaluation or policy changes, then run the commands above. When adding a skill, use its directory name as the frontmatter name, include concrete outputs, reference material and evaluation checks, and regenerate the index with `npm --prefix ai-systems-skills run index`. CI validates skills, tests the engines and checks reproducible results.

Code and skills are MIT-licensed. The SQuAD data and adapted sample are CC BY-SA 4.0; see the attribution file. This repository is a reviewed export and contains no portfolio deployment settings or private project history.
