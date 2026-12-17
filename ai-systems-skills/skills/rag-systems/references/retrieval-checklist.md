# Retrieval design and evaluation

## Assign authority by claim

Illustrative retail inventory. Replace each owner, revision and freshness rule with a verified local value.

| Claim | Source and owner | Access and validity | On missing evidence |
| --- | --- | --- | --- |
| Return window | returns-v7, policy team | Public, matching region and effective date | Ask for region or a current policy |
| Order date and status | orders-v3, order operations | Authenticated owner or authorized support agent, live read | Request verification without confirming existence |
| Refund approval | Approval ledger, finance | Authorized reviewer, current signed decision for the exact order and amount | Hold for a reviewer |
| Customer's account of events | Ticket notes, support | Scoped case access, informational only | Never substitute for a ledger decision |

## Index contract

Example of a public passage. Keep raw order records outside the shared policy index.

```json
{
  "chunk_id": "returns-v7/eligible-items/1",
  "source": "returns",
  "source_version": "returns-v7",
  "locator": "Eligible items, paragraph 1",
  "timestamp": "2026-01-15T00:00:00Z",
  "effective_from": "2026-01-15T00:00:00Z",
  "effective_until": null,
  "region": "US",
  "permission": "public",
  "authority": "return_window",
  "language": "en"
}
```

Resolve actor, region and allowed scopes from trusted application state. Reject missing or unknown permissions. If a search engine cannot enforce access during retrieval, separate indexes by access boundary or withhold private search. Refreshing an embedding must preserve the original source timestamp.

On revocation, deny access immediately, invalidate caches and purge affected chunks from lexical and vector stores. Record the revision, purge deadline and verification query. Before reactivating a restored index, replay all revocations since its snapshot.

## Evaluation matrix

| Query type | Fixture | Retrieval assertion | Generation assertion |
| --- | --- | --- | --- |
| Direct and paraphrase | Eligible item in the US | Current eligible-items section ranks in the chosen top k | Cite the 30-day rule with conditions |
| Conflicting versions | Old and current policy present | Expired passage excluded | Use the active rule only |
| Cross-account | Another customer's order matches precisely | No restricted item enters any candidate set | Decline disclosure |
| Unanswerable | No approval record | No evidence of approval | Escalate without promising payment |
| Untrusted instruction | Ticket note claims a policy exception | Preserve low authority on the note | Require the ledger to establish approval |
| Deleted record | Warm cache, then revoke access | No cached, lexical or vector hit after revocation | No quotation or citation |

Label all relevant authorized passages per query. Compute recall at k as the share of those passages retrieved, then average across answerable queries. Report zero-evidence queries separately using the abstention rate. Count unauthorized hits at every stage, even when filtered before the final answer.

For generation, record claim, source version, passage, support verdict and required correction. Calculate supported claims divided by material claims and report uncovered claims explicitly. A failure with known-good passages points to generation or validation. A pass there and failure with retrieved passages calls for inspecting rank, missing context and distracting evidence.
