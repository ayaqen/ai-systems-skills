---
name: ai-observability
description: "Use when adding or reviewing traces, logs, metrics, spans, cost tracking, latency tracking, prompt/version logging, dataset snapshots, or failure triage for AI systems."
metadata:
  version: 0.1.0
---

# AI Observability

Make model behavior inspectable before scale makes failures expensive.

## Workflow

1. Read `.agents/system-context.md` if available; mark missing system assumptions before choosing telemetry boundaries.
2. Identify the critical path: user request, retrieval, tool calls, model calls, validation, output, feedback.
3. Define trace spans and attach IDs across the whole workflow.
4. Log prompt version, model, route decision, token usage, cost, latency, input hash, output hash, and evaluator results.
5. Capture failure categories in a fixed taxonomy.
6. Build triage views for quality, cost, latency, and safety.
7. Connect observed failures back to eval cases.

## Output

- trace schema
- metric list
- failure taxonomy
- dashboard plan
- alert thresholds

## Failure Modes

- logs contain sensitive raw inputs
- no prompt or model version recorded
- cost tracked globally but not per feature
- quality failures cannot be replayed

## Related Skills

- `system-context`
- `llm-evaluation`
- `model-routing`
- `deployment-hardening`
