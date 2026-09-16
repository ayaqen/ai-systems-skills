---
name: deployment-hardening
description: "Use when preparing an AI workflow for production, reviewing release gates, environment config, secrets, rollback, rate limits, queues, retries, or reliability controls. For cost tuning, use cost-latency."
metadata:
  version: 0.1.0
---

# Deployment Hardening

Ship AI systems with boring operational controls.

## Workflow

1. Read `.agents/system-context.md` if available and identify user-visible failure modes.
2. Define release gates: tests, evals, secrets scan, budget check, latency check, rollback plan.
3. Verify environment separation: local, preview, staging, production.
4. Add timeouts, retries with budgets, rate limits, idempotency keys, and queue boundaries.
5. Decide fail-open vs fail-closed for each workflow step.
6. Document runbook and rollback.

## Output

- release checklist
- environment matrix
- reliability controls
- rollback plan
- incident runbook

## Failure Modes

- no timeout around model calls
- retries multiply side effects
- secrets leak into logs
- evals pass but deployment config differs

## Related Skills

- `system-context`
- `llm-evaluation`
- `ai-observability`
- `cost-latency`
