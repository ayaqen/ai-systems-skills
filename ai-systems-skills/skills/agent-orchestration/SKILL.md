---
name: agent-orchestration
description: "Use when designing or debugging multi-agent workflows, supervisors, worker roles, handoffs, tool boundaries, memory boundaries, or agent state machines. For model choice, use model-routing."
metadata:
  version: 0.1.0
---

# Agent Orchestration

Design multi-agent systems as explicit state machines, not vague personality teams.

## Workflow

1. Read `.agents/system-context.md` if available.
2. Decide whether this needs multiple agents. Prefer one deterministic workflow until role separation clearly reduces complexity.
3. Define each role by responsibility, inputs, allowed tools, forbidden actions, output schema, and escalation path.
4. Draw the state machine: start, planner, worker, reviewer, retry, human review, complete, failed.
5. Set memory boundaries: what is shared, what is private, what expires, and what must be logged.
6. Add review gates at expensive, irreversible, or user-visible steps.
7. Produce an orchestration spec with failure handling.

## Output

- role table
- state machine
- handoff contract
- retry policy
- human review triggers

## Failure Modes

- agents with overlapping authority
- unbounded tool access
- hidden memory mutation
- retry loops without budgets
- no single owner for final output

## Related Skills

- `system-context`
- `model-routing`
- `llm-evaluation`
- `ai-observability`
- `deployment-hardening`
