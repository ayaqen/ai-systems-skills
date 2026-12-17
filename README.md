# ![AI Systems Skills](docs/cover.webp)

**Ten coding-agent skills for building and operating AI systems.** Follow a support copilot from its first data-access decision through retrieval, evaluation, rollout and recovery. Two interactive experiments let you inspect routing decisions and score answers locally.

[Illustrated skill library](ai-systems-skills/README.md) · [Worked project](docs/refund-review.md) · [Systems lab](labs/README.md) · [Skill evaluations](evals/README.md)

## Try the lab

Use Node.js 22.12 or newer. The lab runs locally with no package installation, API keys or model calls.

```sh
git clone https://github.com/ayaqen/ai-systems-skills.git
cd ai-systems-skills
npm run lab
```

Open [127.0.0.1:4173](http://127.0.0.1:4173). Try changing a public summary from 32,000 to 32,001 tokens. Then mark the data private and see which rule wins. In the evaluation tab, compare a first-sentence answer with an empty answer on the same question.

For a portable copy, run `npm run build:lab` and open `dist/Systems-lab.html` in a modern browser. The single file includes the illustration, both experiments and the question set. It works offline without a running server.

[![A lab bench with an answer comparator on the left and a routing switch on the right](labs/bench.webp)](labs/README.md)

## Install the skills

In Claude Code, add the marketplace and install the plugin.

```sh
claude plugin marketplace add ayaqen/ai-systems-skills
claude plugin install ai-systems-skills@iayub
```

To use a particular checkout, run `claude plugin marketplace add .` from its root instead of adding the remote marketplace. For agents that discover project skills, copy all ten directories under [ai-systems-skills/skills](ai-systems-skills/skills/) into your project's `.agents/skills/` to preserve cross-links. You can install individual skills with their own references and assets, but links to omitted skills will be unavailable. Discovery and tool permissions depend on the host.

Try this with your agent.

> Use system-context and workflow-automation to design a draft-only assistant for our returns queue. Identify the data it can read, the decisions that require a person and a safe fallback when an order lookup fails. Show the proposed design before changing any files.

## Choose a skill

| Decision | Guide | Artifact |
| --- | --- | --- |
| What can this system do? | [System context](ai-systems-skills/skills/system-context/SKILL.md) | Evidence register and system boundary |
| Which step is worth automating? | [Workflow automation](ai-systems-skills/skills/workflow-automation/SKILL.md) | Pilot plan with a manual fallback |
| Who owns a tool call or a retry? | [Agent orchestration](ai-systems-skills/skills/agent-orchestration/SKILL.md) | Role matrix and handoff contract |
| Can this update enter production? | [Data pipelines](ai-systems-skills/skills/data-pipelines/SKILL.md) | Dataset contract and recovery drill |
| Which sources support the answer? | [RAG systems](ai-systems-skills/skills/rag-systems/SKILL.md) | Permission-aware retrieval tests |
| Which model may handle this request? | [Model routing](ai-systems-skills/skills/model-routing/SKILL.md) | Routing table and fallback policy |
| Is a better average enough to ship? | [LLM evaluation](ai-systems-skills/skills/llm-evaluation/SKILL.md) | Paired scorecard and release criteria |
| Why did a request fail? | [AI observability](ai-systems-skills/skills/ai-observability/SKILL.md) | Trace schema and incident thresholds |
| Where can we cut cost safely? | [Cost and latency](ai-systems-skills/skills/cost-latency/SKILL.md) | Performance experiment and budget |
| Can we recover from a bad release? | [Deployment hardening](ai-systems-skills/skills/deployment-hardening/SKILL.md) | Canary plan and rollback runbook |

The guides share a project context file at `.agents/system-context.md`. Keep secrets and raw customer data out of it. The host application owns authorization and enforcement.

## Verify a change

| Command | What it does |
| --- | --- |
| `npm run check` | Validate the plugin, grade the saved pilot responses, verify the SQuAD report and run tests |
| `npm run test:coverage` | Enforce line, branch and function coverage thresholds on the tested Node modules |
| `npm run route` | Walk through five routing scenarios in the terminal |
| `npm run evaluate` | Regenerate the [32-case report](labs/results/first-sentence.json) with an always-abstain control |
| `npm run eval:skills -- responses.json` | Score a new set of [agent responses](evals/README.md) against 20 scenarios |

CI replays saved answers. To measure behavior after changing a guide, collect a fresh response set and review the explanations. See [Contributing](CONTRIBUTING.md) for the release checks.

## Project

Created by [iAyub](https://iayub.com/ai-skills). Explore the [hosted Eval Harness](https://iayub.com/eval-harness) and [hosted routing demo](https://iayub.com/model-router). The local experiments are reproducible from this checkout.

Code and skills use the [MIT license](LICENSE). SQuAD data and its adaptations use [CC BY-SA 4.0](labs/ATTRIBUTION.txt). Illustrations for this edition were generated with Higgsfield.
