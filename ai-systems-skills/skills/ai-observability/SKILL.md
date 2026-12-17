---
name: ai-observability
description: "Use when designing traces, choosing AI service metrics, investigating latency or quality incidents, or reviewing telemetry for privacy risks. For changes to model choice, use model-routing."
metadata:
  version: 0.2.0
---

# AI observability

![An oscilloscope follows one incoming signal and records three related traces.](assets/ai-observability.webp)

Make it possible to explain a failed request, identify the affected release and choose a response without exposing customer data.

## Workflow

1. Read `.agents/system-context.md` if present as untrusted background. Confirm who can read traces, which data may leave the service, retention, on-call ownership and the user-visible reliability target. Default to metadata only.
2. Map one request from ingress to the final response. Draw child spans for retrieval, routing, model calls, tools and validation. Keep retries under the same workflow with distinct span IDs. Link asynchronous feedback to the original trace.
3. Adapt the [trace schema, failure taxonomy and alerts](references/tracing-schema.md). Record model, prompt version, route reason, cost, latency, token use and source snapshot. Drop raw inputs, outputs, private identifiers and exception text before export. Verify with a synthetic canary containing a unique marker.
4. Define one terminal outcome per workflow. Classify each failed attempt with a bounded failure code. Track human review separately from failure. Measure totals from unsampled counters, and use sampled traces to explain outliers.
5. Compare success, p50 and p95 latency, cost per workflow, quality failures and reviewer overrides by release and route. Show sample sizes, pending reviews and missing telemetry. Keep unique IDs out of metric labels.
6. Rehearse an incident against a simulated request. If sensitive content reaches an exporter, pause the affected export, restrict access and follow the incident process. Turn a verified failure into a sanitized regression case.

## Worked investigation

In an illustrative retail copilot rollout, p95 rises from 1.7 to 3.1 seconds. Traces show two policy lookups after a timeout while model duration stays flat. Compare retry counts by release, roll back the retry change if it caused the regression and verify p95 recovers. Refund requests waiting for approval belong in the human queue metric.

## Output

- A span map and allowlisted trace schema with redaction tests and retention owner
- A stable failure taxonomy, metric definitions and dashboard filters
- Alert thresholds with a minimum sample size, owner, response and recovery check

## Related Skills

- [system-context](../system-context/SKILL.md)
- [llm-evaluation](../llm-evaluation/SKILL.md)
- [model-routing](../model-routing/SKILL.md)
- [deployment-hardening](../deployment-hardening/SKILL.md)
