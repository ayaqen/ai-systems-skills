---
name: system-context
description: "Use when starting or updating an AI system, agent workflow, RAG app, evaluation harness, data pipeline, or automation. Use this before related skills so every decision has shared context."
metadata:
  version: 0.1.0
---

# System Context

Create or update `.agents/system-context.md`, the canonical context file used by the rest of the AI systems skills.

## Workflow

1. Inspect the repo: README, app pages, API routes, docs, env examples, data schemas, and deployment files.
2. Identify the system boundary: user, task, input, model, tools, data stores, output, and review path.
3. Capture risk: user impact, privacy, compliance, hallucination tolerance, cost ceiling, latency ceiling, and rollback path.
4. Draft `.agents/system-context.md` using `references/context-template.md`.
5. Mark gaps explicitly instead of inventing assumptions.
6. Ask the user to confirm the high-risk assumptions before downstream implementation.

## Output

- `.agents/system-context.md`
- a short list of open questions
- the next recommended skill

## Done Criteria

- The system has a named owner and user.
- Inputs and outputs are concrete.
- Data sources are listed.
- Model decisions and risk limits are visible.
- Deployment and rollback assumptions are documented.

## Related Skills

- `llm-evaluation`
- `agent-orchestration`
- `model-routing`
- `deployment-hardening`
