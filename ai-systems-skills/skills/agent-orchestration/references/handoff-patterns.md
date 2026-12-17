# Handoff design

Adapt this fictional retailer's draft workflow. All identifiers and budgets are illustrative. The workflow ends when a human accepts or rejects a draft. Moving money requires a separate authorized process.

## Role matrix

| Role | May read and do | Forbidden actions | Output |
| --- | --- | --- | --- |
| Coordinator | Check identity, allocate budgets, persist state and route work | Change policy or approve the draft | Versioned state transition |
| Order reader | Look up the authenticated customer's order through `orders-v3` | Read other accounts, write orders, pass raw records | Scoped facts with expiry |
| Drafting worker | Read minimum facts and `returns-v7`, generate draft | Call tools, store memory, promise a refund | Proposed text and citations |
| Validator | Check schema, cited evidence and policy revision | Edit claims or approve exceptions | Accept for review or reject with reason |
| Support reviewer | Inspect evidence, accept or reject the exact draft | Release funds under this workflow | Decision bound to a draft revision |

## Handoff record

Keep the authoritative record in the coordinator. Resolve references under the recipient's current permissions. An ID alone grants no access.

```json
{
  "schema_version": 1,
  "run_id": "run-example",
  "handoff_id": "draft-01",
  "state_revision": 3,
  "from_role": "coordinator",
  "to_role": "drafting-worker",
  "inputs": {
    "facts_ref": "scoped-facts-01",
    "policy_revision": "returns-v7"
  },
  "constraints": {
    "allowed_tools": [],
    "review_required": true,
    "retain_after_run": false
  },
  "budget": {
    "remaining_attempts": 2,
    "remaining_ms": 1800,
    "remaining_usd": 0.012
  },
  "output_schema": {
    "type": "object",
    "required": ["draft", "citations"],
    "properties": {
      "draft": { "type": "string", "minLength": 1, "maxLength": 1200 },
      "citations": {
        "type": "array",
        "minItems": 1,
        "items": { "type": "string", "minLength": 1 }
      }
    },
    "additionalProperties": false
  }
}
```

The host checks the sender, receiver, revision, deadline and remaining limits before dispatch. It verifies citations against the permitted evidence after generation. A valid response shape alone cannot establish factual support.

## Transition table

| Current state | Guard or event | Next state | Coordinator action |
| --- | --- | --- | --- |
| Start | Identity and scope verified | Read | Fetch minimum facts |
| Start or read | Access denied | Stopped | Return a safe denial |
| Read | Required facts available | Draft | Dispatch a bounded handoff |
| Read | Facts missing or stale | Human review | Send an exception with no draft |
| Draft | Transient timeout, retry fits remaining limits | Retry | Debit the failed attempt and schedule one retry with backoff |
| Retry | Deadline and spend still allow it | Draft | Issue a fresh handoff ID and revision |
| Draft | Response received | Validate | Reject duplicates and expired results |
| Validate | Grounded and valid | Human review | Freeze draft and evidence revisions |
| Validate | Unsupported or unsafe claim | Human review | Withhold draft and attach failure category |
| Human review | Current draft accepted | Complete | Store decision and invalidate temporary access |
| Human review | Rejection, stale approval or expiry | Stopped | Leave ticket for manual handling |
| Any active state | Cancelled, budget exhausted or unrecoverable error | Stopped | Cancel pending calls and expire access |

Human review has a separate queue expiry. Recheck evidence freshness before acceptance. Keep only trace IDs, transition reasons, elapsed time and costs in ordinary telemetry. Store any required approval record separately under its retention policy.
