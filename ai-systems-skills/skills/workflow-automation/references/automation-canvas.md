# Automation canvas

Fill in the current process before changing it. The retailer example below uses synthetic cases and illustrative targets.

## Scope and baseline

Record the trigger, completion signal, owner, eligible volume, excluded cases and manual fallback. Choose a comparison window covering the same ticket mix. Count reviewer time and rework even when automation fails.

| Step | Kind | Evidence and decision | Exception owner |
| --- | --- | --- | --- |
| Receive request | Deterministic | Deduplicate by tenant, ticket and revision | Queue owner resolves conflicting revisions |
| Check order | Deterministic | Verify identity and permission before reading `orders-v3`. Compute elapsed days from verified dates | Support handles missing proof through the usual verification process |
| Draft response | Model judgment | Use only approved facts and `returns-v7`. Cite the applicable policy | Support handles missing or conflicting evidence |
| Decide eligibility | Human judgment | Review item exclusions, timing and exceptional circumstances | Supervisor resolves disputes |
| Release funds | Controlled external action | Require separate authorization for the specific order, amount and currency | Payments team reconciles uncertain outcomes |

## Candidate comparison

Estimate net minutes saved per case as manual minutes minus assisted minutes, including review and expected rework. Multiply by eligible volume. Track monetary costs separately.

| Candidate | Manual | Assisted | Volume per week | Net weekly saving | Decision |
| --- | ---: | ---: | ---: | ---: | --- |
| Draft a reply | 6 min | 4 min | 120 | 240 min | Pilot with staff review |
| Classify an exception | 3 min | 3.5 min | 20 | −10 min | Keep manual |

These estimates are hypotheses. A faster draft has little value if supervisors spend longer fixing it.

## Review record

| Field | Record |
| --- | --- |
| Scope | Ticket, revision, proposed action and exact target |
| Evidence | Permitted order facts, source timestamps, policy revision and unresolved questions |
| Decision | Approve, edit, reject or escalate, with reason and reviewer authority |
| Validity | Decision time, expiry and facts that invalidate approval |
| Follow-up | Responsible queue, next action and reconciliation status |

A draft approval covers the reviewed text only. If the order changes, invalidate the decision and request a fresh review. Keep sensitive evidence behind access checks.

## Example pilot

- Select 40 synthetic tickets in one queue, including day 30, day 31, missing dates, a repeated delivery and an item with uncertain eligibility. Freeze the policy revision.
- Have staff review the same mix with and without drafts. Counterbalance the order of the two conditions. Disable sends and payment tools.
- Record paired handling times, edits, correctness, escalations and critical failures. Include abandoned cases in the counts. Have a second reviewer resolve disagreements.
- Consider a larger pilot only if median time saved reaches one minute, at least 38 of 40 outcomes are correct and no critical failure occurred. Report the exact counts and limits of this small sample.
- Stop immediately on an unauthorized read or attempted payment. Disable drafting, return queued tickets to staff and reconcile any pending decisions before restart.
