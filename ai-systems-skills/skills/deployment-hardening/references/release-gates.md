# Release decision and incident runbook

Record the candidate build, current stable build, policy and data revisions, deployment owner, on-call contact and review time. The thresholds below illustrate a fictional retailer's draft assistant. Replace them with approved service limits.

## Environment matrix

| Environment | Data and service identity | External writes | Evidence required |
| --- | --- | --- | --- |
| Local | Synthetic fixtures, local identity | Disabled | Offline test report |
| Preview | Isolated temporary store, expiring identity | Disabled | Expiry and isolation tests |
| Staging | Approved replay data, staging credentials | Stubbed or sandbox only | End-to-end rehearsal |
| Production | Tenant-scoped reads, dedicated service identity | Draft storage only | Permission review and canary results |

Verify secret names, scope, rotation owner and redaction. Record a secret manager reference without copying credentials into the checklist.

## Release gates

For each row add **owner**, **evidence link**, **timestamp** and **pass**, **fail** or **unknown**. Hold the release if a required row fails or lacks evidence.

| Gate | Example pass condition |
| --- | --- |
| Tests | Unit, integration, tenant isolation, replay and approval expiry checks pass on this build |
| Evals | At least 95% correct on the frozen set, zero critical failures, no new critical regression |
| Secrets | Scan and log redaction checks pass. Production credentials are absent from test environments |
| Cost | Mean paid cost per started workflow including retries is at most $0.02 |
| Latency | p95 to validated response at most 2,500 ms at expected load. Track human queue time separately |
| Rollback | Rehearsal restores manual handling and accounts for every in-flight ticket |

## Dependency controls

Apply a 2,500 ms end-to-end deadline for the automated path. Reserve 300 ms for validation and response handling. Propagate the remaining time and cancel work when the budget expires.

| Dependency | Example limits | Failure behavior |
| --- | --- | --- |
| Identity and order scope | 200 ms total, zero retries | Fail closed. Block protected reads |
| `orders-v3` lookup | 200 ms per call, one retry with up to 100 ms backoff | Fail closed. Defer to staff after a transient failure. Never retry a denial |
| Generation | 1,500 ms, zero retries, 8 concurrent calls, 20 starts per second | Fail closed on the draft. Offer manual handling when saturated |
| Optional telemetry | Asynchronous, buffer 100 events, expire after 60 s, zero retries | Fail open for optional metrics. Count dropped events |
| Required approval record | Separate staff workflow, 1 s timeout, zero blind retries | Fail closed. Reconcile an uncertain write using its stable operation key |

The automated path fits its deadline even with the read retry. Keep queue wait inside the same deadline. Reject excess work early. A duplicate operation must resolve to the prior result or remain pending until its outcome is known.

## Rollout and recovery

1. Check the stable build on the current schema. Record the exact verified disable command or console switch, its owner and a manual fallback before admitting traffic.
2. Route 5% of eligible tickets to drafts. Observe for at least 30 minutes and 100 started workflows. Hold expansion until the required reviews finish and every gate passes.
3. Stop immediately on an unauthorized read, unintended send, payment attempt or missing approval record. Halt expansion on a quality, cost or latency breach.
4. Disable new drafts. Quarantine in-flight work, preserve operation IDs and send outstanding tickets to staff. Restore the compatible build and configuration or keep the feature disabled.
5. Verify a synthetic permitted read, a denied cross-tenant read and manual handling. Reconcile counts against accepted, pending and completed operations. Confirm no duplicate effect.
6. Record affected revisions, impact, timeline, recovery evidence and the owner of each follow-up. Add a regression case and require fresh release evidence before resuming.
