# Performance experiment worksheet

## Define the accounting

A user action can start multiple workflows. A workflow can contain retries. Choose stable IDs for all three levels and avoid counting a retry as a new action.

| Measure | Calculation |
| --- | --- |
| Model spend | Sum each attempt's billed tokens by category times its matching unit price. Divide by one million for prices quoted per million tokens. |
| Total spend | Add retrieval, tools, hosting and cache costs for the same observation window. Record currency and price sheet date. |
| Cost per workflow | Total spend divided by distinct started workflows, including failures |
| Cost per user action | Total spend divided by distinct initiated actions |
| Cost per completed action | Total spend divided by distinct successful actions. Show the completion rate alongside it. |
| p50 and p95 | Sort end-to-end durations and take ranks `ceil(0.50 × n)` and `ceil(0.95 × n)`, counting from 1. Include terminal timeouts. |

Measure elapsed time from ingress to validated output or terminal failure. Report human queue time and streaming time to first token separately. Adding stage percentiles can misstate end-to-end latency and count overlapping work twice. Mark zero denominators and incomplete billing as unknown.

## Pick a lever

| Observation | Candidate change | Required check |
| --- | --- | --- |
| Repeated public lookups | Cache authorized public material by revision, language and region | Bypass on stale version, deletion or uncertain scope |
| Slow noninteractive jobs | Batch compatible requests | Bound queue age and keep access scopes isolated |
| Long prompts | Trim redundant chunks | Retest evidence recall and claim support |
| Expensive routine tasks | Route a narrow task to a smaller model | Compare high-risk cases and cap fallback attempts |
| Slow initial feedback | Stream safe progress events | Validate sensitive outputs before display |
| Duplicate calls after timeouts | Deduplicate retries | Reconcile ambiguous writes before any repeat |

## Worked comparison

Illustrative replay of 1,000 actions and 1,200 workflows per variant with identical load and cases. Costs include the cache. Predeclared targets are at least 95% correctness, all material claims supported, zero critical failures, p95 at most 2,500 ms and mean spend at most $0.02 per workflow.

| Measure | Baseline | Public policy cache |
| --- | ---: | ---: |
| Total spend | $28.80 | $21.60 |
| Cost per workflow | $0.024 | $0.018 |
| Cost per user action | $0.0288 | $0.0216 |
| Workflow p50 | 1,240 ms | 980 ms |
| Workflow p95 | 2,900 ms | 2,200 ms |
| Correct actions | 968/1,000 | 968/1,000 |
| Supported material claims | 650/650 | 650/650 |
| Critical failures | 0 | 0 |

This replay saves $7.20 per 1,000 actions, or 25%. A projection at 100,000 similar actions per month is $720 before one-time engineering costs. Verify the same cases still pass and compare cold-cache p95 before expanding traffic.

Record the candidate revision, load profile, cache hit rate, sample size, paired regressions, uncertainty and rollback owner. For an illustrative canary, expose 5% of eligible traffic and bypass the cache immediately on stale policy or private data reuse. Recheck the original path after rollback.
