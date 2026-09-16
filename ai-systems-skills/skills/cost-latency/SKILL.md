---
name: cost-latency
description: "Use when an AI workflow is too slow, too expensive, or needs a cost and latency budget. Use with model-routing when changing model choices."
metadata:
  version: 0.1.0
---

# Cost and Latency Optimization

Reduce cost and latency without silently reducing quality.

## Workflow

1. Read `.agents/system-context.md` if available; capture cost, latency, and quality assumptions before tuning.
2. Measure current cost and latency by workflow step.
3. Identify high-volume and high-latency calls.
4. Classify optimization options: caching, batching, streaming, smaller model, route-up-on-fail, retrieval trimming, deterministic pre/post-processing.
5. Define quality guardrails before changing models.
6. Run before/after comparison with evals and trace data.
7. Document expected savings and regression risk.

## Output

- cost breakdown
- latency breakdown
- optimization plan
- quality guardrails
- before/after report

## Failure Modes

- optimizing average latency while p95 is bad
- reducing context until answers become ungrounded
- model downgrade without eval coverage
- caching unsafe personalized output

## Related Skills

- `system-context`
- `model-routing`
- `llm-evaluation`
- `ai-observability`
