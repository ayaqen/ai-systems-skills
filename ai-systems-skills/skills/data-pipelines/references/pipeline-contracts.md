# Dataset contract and recovery worksheet

## Source map

Illustrative inputs for a retailer's refund support evaluation. Use synthetic records for public examples.

| Source | Owner | Cadence and volume | Validation and stop condition |
| --- | --- | --- | --- |
| orders-v3 | Order operations | Hourly, about 10,000 events | Unique event ID per tenant, monotonic revision per order, complete feed within 90 minutes |
| returns-v7 | Policy team | On change, one active version per market and effective date | Signed revision and no overlapping effective periods |
| Approval events | Finance | Every 15 minutes, about 100 events | Match order, currency, amount and approver scope. Reject unverified decisions. |

## Order event contract

One row describes one change to one order. All fields below are required. Keep private source keys inside the restricted staging boundary.

| Field | Type | Rule |
| --- | --- | --- |
| tenant_id, order_id, event_id | Opaque strings | Nonempty and valid for the source partition |
| revision | Integer | Positive, ordered per tenant and order |
| event_time, received_at | UTC timestamps | Preserve both and flag clock skew beyond the agreed tolerance |
| amount_minor | Integer | Nonnegative and within the order total |
| currency | String | Valid currency matching the order |
| status | Enum | One of the states declared by the versioned source schema |

Replay identical deliveries once using the tenant and event ID. Compare payload digests when IDs repeat. Quarantine conflicting payloads, even if a later delivery has a newer arrival time. Keep late revisions in history without overwriting a newer current state. Backfill only the affected partitions and compare outcomes before promotion.

Reconcile each received row exactly once as accepted, duplicate or quarantined. For an illustrative batch, 9,960 accepted + 38 identical retries + 2 conflicts = 10,000 received. The arithmetic balances, but a conflict still blocks publication. Monitor freshness from a verified source checkpoint so a quiet period is distinguishable from a broken feed.

## Snapshot manifest

| Field | Required evidence |
| --- | --- |
| Identity | Unique snapshot ID, immutable object versions, schema revision and creation time |
| Inputs | Source partitions, content digests, ingestion checkpoints and event cutoff |
| Build | Transformation commit, configuration digest and ordered steps |
| Data protection | Approved fields, access policy revision, retention deadline and removal ledger revision |
| Validation | Counts by source and outcome, failed checks, owner and disposition |
| Evaluation | Label version, decision-time join rule, group key, split map and seed |
| Publication | Output digest, previous healthy version, consumers and approving owner |

Pin the exact manifest ID in every evaluation report. Build features only from data available at the decision cutoff. Keep later outcomes in the label table. Assign all events for one order to the same split. A privacy deletion retires affected snapshots and requires a new reviewed version for future runs.

## Recovery drill

1. Trace a result back through the serving version, build commit, validated partitions and source checkpoint. Identify every affected downstream index, cache and evaluation.
2. Pause publication. Verify the previous version's digest, schema compatibility, access rules, current revocations and freshness. Withhold data if any required check fails.
3. Switch the serving pointer atomically, invalidate dependent caches and verify one authorized lookup, one denied lookup and one deleted record.
4. Replay corrected inputs into a new version. Repeat the same replay to check that it yields the same data digest. Validate counts and consumer behavior before promoting. Record recovery time, affected versions and owner sign-off.
