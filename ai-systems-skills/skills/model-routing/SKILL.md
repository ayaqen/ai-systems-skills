---
name: model-routing
description: "Use when choosing models, designing fallback policies, routing tasks by risk, cost, latency, context length, modality, privacy, or quality. For quality gates, use llm-evaluation."
metadata:
  version: 0.1.0
---

# Model Routing

Build routing policies that match task risk instead of sending every request to one model.

## Workflow

1. Read `.agents/system-context.md` if available; mark task, risk, privacy, and latency assumptions before routing.
2. Inventory tasks and classify by risk, complexity, context size, modality, latency, and privacy.
3. Define candidate models with cost, latency, strengths, context limits, and failure patterns.
4. Create a routing table:
   - cheap/fast model for low-risk transforms
   - strong model for reasoning and synthesis
   - deterministic code for rules and validation
   - human review for irreversible or ambiguous calls
5. Define fallback behavior: retry same model, route up, route down, ask user, or fail closed.
6. Add evaluation hooks so routing decisions can be compared over time.

## Output

- task classification table
- model scorecard
- routing policy
- fallback policy
- cost and latency budget

## Failure Modes

- routing by brand name instead of task evidence
- fallback loops that multiply cost
- no audit log for route decisions
- downgrading quality silently

## Related Skills

- `system-context`
- `llm-evaluation`
- `cost-latency`
- `ai-observability`
