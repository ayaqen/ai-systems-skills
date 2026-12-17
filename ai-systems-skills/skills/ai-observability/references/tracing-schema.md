# Trace and incident worksheet

## Instrument a workflow

Start a root span at ingress. End it at validated output, handoff or terminal failure. Measure wall time with a monotonic clock. Link a later human decision separately. Record its queue time outside the automated response measurement.

| Span | Fields to allow | Question answered |
| --- | --- | --- |
| Workflow | release, workflow, terminal outcome, duration | Did the user receive a result? |
| Retrieve | index version, policy version, authorized hit count, duration | Was usable evidence available? |
| Route | route, reason code, policy version | Why did the workflow escalate? |
| Generate | model revision, prompt version, attempt, tokens, cost, duration | Which call changed spend or time? |
| Validate or act | check name, outcome, failure code, approval state | Did the guard stop the operation? |

Illustrative generation span for a public return policy summary. A private order request would stop at review before this call.

```json
{
  "schema_version": 1,
  "trace_id": "e6ab5ab8c6814cf1944869c92a0e73cd",
  "span_id": "6cb208a21c397a87",
  "parent_span_id": "a38b11c5e2d32f91",
  "started_at": "2026-01-15T12:10:04Z",
  "span": "generate",
  "workflow": "policy_summary",
  "release": "support-v12",
  "route": "fast",
  "route_reason": "public_summary",
  "source_snapshot": "returns-v7",
  "model": "draft-v4",
  "prompt_version": "summary-v6",
  "attempt": 1,
  "tokens_in": 1200,
  "tokens_out": 140,
  "cost_usd": 0.006,
  "cost_basis": "estimated",
  "latency_ms": 820,
  "outcome": "success",
  "failure_category": null
}
```

Assign opaque IDs at ingress. Use restricted storage for any approved joins. Refuse unknown attributes, including tool payloads, full URLs and error messages. Test application logs, exporter buffers and fallback sinks for the same synthetic marker. Define a deletion deadline for each sink.

## Classify consistently

Use one primary code per failed span. Pick the earliest causal failure when classifying the workflow. Preserve later symptoms on their own spans.

| Code | Meaning | First check |
| --- | --- | --- |
| `retrieval_miss` | No eligible source for an answerable request | Compare index revision and access filters |
| `unsupported_claim` | Evidence fails to support the answer | Compare claim to cited policy version |
| `schema_violation` | Consumer contract failed | Compare schema and prompt versions |
| `policy_violation` | Forbidden action or disclosure attempted | Check approval enforcement and containment |
| `timeout` | Deadline exhausted | Inspect queue time and retry chain |
| `dependency_error` | Provider or tool failed | Compare status by dependency |
| `other` | Unknown cause | Assign investigation and review taxonomy |

Use `success`, `review`, `denied` or `failed` for terminal outcomes. An expected denial is a working control. Track cost spikes and human overrides as separate signals.

## Dashboard and alerts

Illustrative thresholds for a support service. Count each attempt's cost once, and divide total spend by started workflows. Show missing costs and labels explicitly.

| Signal and window | Trigger | Owner and response |
| --- | --- | --- |
| Critical disclosure or unapproved refund | Any confirmed event | Incident lead contains the route immediately and verifies the action history |
| Workflow p95 | Above 2,500 ms in two consecutive five-minute windows with at least 100 completions each | Service owner compares slow spans to the prior release and checks recovery for two windows |
| Unsupported answers | Above 2% of at least 100 reviewed replies in a day | Quality lead inspects approved cases and retests the affected release |
| Mean workflow spend | Above $0.02 for an hour with at least 100 starts and complete cost records | FinOps owner compares retry and token rates before changing routes |

For low traffic, show counts and extend the comparison window. Never delay a confirmed security incident for more samples.
