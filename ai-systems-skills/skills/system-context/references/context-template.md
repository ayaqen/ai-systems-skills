# System context template

Copy the following sections into the project document. Replace bracketed fields. Keep missing evidence visible, especially when a product requirement conflicts with deployed behavior.

## Scope

| Field | Project value |
| --- | --- |
| System and owner | [service, team, escalation contact] |
| Review point | [date, revision, environment, last confirmed by] |
| User and task | [actor, desired outcome, completion signal] |
| Excluded actions | [actions outside the authorized scope] |

## Request path

Describe one successful request and one failure. Use categories and synthetic identifiers. List tool permissions and approved recipients before sharing any data with a model.

| Stage | Inputs and source | Allowed operation and authority | Output, destination and retention | Failure response |
| --- | --- | --- | --- | --- |
| Entry | [request and verified actor] | [identity and scope check] | [request ID, expiry] | [deny or clarify] |
| Data access | [store, owner, freshness] | [authorized fields and tenant filter] | [minimum record] | [deny or refresh] |
| Model call | [approved fields, prompt revision] | [profile, region and tools] | [schema and consumers] | [reject, retry or review] |
| Decision | [validated output] | [human or policy gate] | [draft or external change] | [stop or reconcile] |

## Evidence and open decisions

Use **verified** for a claim backed by current evidence, **assumption** for a tentative working premise and **unknown** for an unanswered question. Distinguish business approval from technical capability.

| Claim or question | Status | Evidence, date or verification needed | Owner | Consequence while unresolved |
| --- | --- | --- | --- | --- |
| [one claim] | [status] | [path, test or explicit decision] | [role] | [restricted action and safe alternative] |

## Operating limits

| Measure | Current result and sample | Approved target and window | Response on breach |
| --- | --- | --- | --- |
| Quality and critical failures | [eval revision and counts] | [minimum and veto conditions] | [hold or rollback] |
| Mean cost per started workflow | [currency, retries included] | [ceiling] | [cap or pause] |
| p95 to a validated response | [duration and load] | [ceiling] | [degrade or hand off] |

## Recovery

Record the deployment surface, trigger, on-call owner, tested disable switch, last compatible release and handling of pending work. Describe the user-visible fallback and one check that proves recovery. Track any side effects requiring separate reconciliation.

## Example evidence register

This fictional retailer has evidence for a scoped read and an unresolved financial decision. The entries illustrate the level of detail to retain.

| Claim or question | Status | Evidence or verification needed | Owner | Consequence |
| --- | --- | --- | --- | --- |
| The order read rejects another tenant | Verified in the example | `orders-v3` isolation test for the reviewed build | Orders team | Keep the test in the release gate |
| A draft will reduce handling time | Assumption | Compare draft-assisted and manual reviews on the same ticket set | Support lead | Measure in a pilot |
| Who can approve refunds? | Unknown | Confirm the payments approval policy | Payments owner | No automated refund or promise of payment |
