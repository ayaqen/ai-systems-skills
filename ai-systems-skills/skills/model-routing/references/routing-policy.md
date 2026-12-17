# Routing policy template

Use capability profiles so a provider change can be evaluated against the same contract. This fictional retailer example uses illustrative measurements. Replace them with results from the intended workload.

## Candidate scorecard

Record the provider, model revision, region, retention, tool support, input and output limits, test set and date. A missing required measurement leaves a profile ineligible for that task.

| Profile | Evaluation slice | Correct | Critical errors | p95 to validated result | Mean cost per started workflow |
| --- | --- | ---: | ---: | ---: | ---: |
| Fast | Public policy extraction | 98/100 | 0 | 800 ms | $0.002 |
| Fast | Public policy comparison | 88/100 | 0 | 950 ms | $0.003 |
| General | Public policy comparison | 97/100 | 0 | 1,850 ms | $0.011 |

For this example, require at least 95% correct, zero critical errors, p95 at most 2,500 ms and mean cost at most $0.02. The fast profile fails the comparison task. Inspect failure examples before deciding if additional evidence is needed.

## Decision table

Apply the first matching row. Validate the request and enforce identity and data access separately. A review outcome suspends automated dispatch.

| Condition | Example | Route | On failure |
| --- | --- | --- | --- |
| Access denied | Another customer's order | Deny before model selection | End with safe error |
| Private, high-risk, unknown classification or external action | Order-specific refund | Human review | Hold for authorized staff |
| Retry limit, deadline or cost budget reached | Repeated lookup failure | Stop automated attempts | Hand off with reason |
| Exact calculation | Days since delivery | Deterministic code | Request missing facts |
| Public reasoning or long input | Compare two public policy revisions | Eligible general profile | Review if unsupported |
| Low-risk public extraction | Read the window in `returns-v7` | Eligible fast profile | One bounded retry on a transient error |
| No validated profile | Unsupported modality | Human review | Keep pending or expire |

Check the boundary on both sides. With an illustrative 32,000-token fast limit, a 31,500-token input and 500 reserved output tokens fit exactly. Reserving 501 output tokens requires a different eligible profile. Keep context limits separate from quality thresholds.

## Failure budget

- Set a per-request ceiling and absolute deadline independently of fleet averages. Count initial calls, retries and provider switches together.
- For a retryable read, reserve the worst-case next charge, delay and execution time before retrying. Deduct prior attempts even after a timeout.
- Reject invalid output before exposing it. Escalate a policy violation immediately. Reconcile an uncertain write through its original idempotency key.

## Decision record

```json
{
  "route_id": "example-17",
  "policy_revision": "pilot-2",
  "task": "extract",
  "risk": "low",
  "sensitivity": "public",
  "profile": "fast",
  "reason": "public_extraction_within_limit",
  "model_revision": "example-fast-1",
  "attempts": 1,
  "fallback_used": false,
  "elapsed_ms": 720,
  "cost_usd": 0.002,
  "outcome": "validated",
  "eval_case": "public-window-03",
  "correct": true
}
```

Use null for unavailable outcome labels. Compare paired decisions on the same case IDs and policy revisions. Flag any new critical error, any attempted access outside the approved profile, or a sharp rise in review queue volume.
