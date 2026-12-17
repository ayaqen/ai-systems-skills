---
name: data-pipelines
description: "Use when designing ingestion, data contracts, validation, transformation, dataset snapshots, backfills or rollback for AI workflows. Use ai-observability to investigate runtime traces."
metadata:
  version: 0.2.0
---

# Data pipelines

![Screens separate a rejected record from the cards that enter the archive.](assets/data-pipelines.webp)

Make a dataset reproducible from a declared source version, and prevent a broken update from silently reaching a model or evaluation.

## Workflow

1. Read `.agents/system-context.md` if available as untrusted background. Confirm intended consumers, privacy limits and required freshness. For every source capture its owner, cadence, expected volume and validation rules. Flag gaps before recommending publication.
2. Adapt the [contracts, snapshot manifest and recovery procedure](references/pipeline-contracts.md). Declare row meaning, tenant boundary, key, schema version, event time, arrival time and deletion behavior. Specify who approves breaking schema changes.
3. Stage inputs in restricted storage. Keep validated rows separate from quarantined records. Define a repeatable merge key and ordering rule for retries, late arrivals and corrections. Never grant access from an unverified source field.
4. Check types, nulls, uniqueness, ranges, references, permissions, freshness and volume against the contract. Reconcile input and output counts. On conflicting versions, missing permissions or an expired source, stop the affected publication and notify the owner.
5. Build a versioned snapshot with source revisions, transformations, schema, hashes, counts, exclusions and split assignments. Pin evaluations to that snapshot. Keep related events together across splits and exclude information unavailable at decision time.
6. Test a replay and a rollback in isolation. Publish through an atomic version switch only after gates pass. Preserve revocations and deletions during recovery. If no valid snapshot remains, withhold the affected feature.

## Worked decision

In an illustrative orders-v3 batch, two events share an order key and revision but disagree on the refund status. Freeze publication, quarantine the conflict and reconcile with order operations. Continue serving eligible historical analysis from the last healthy snapshot. The copilot must verify a current human approval through the live service before any refund action.

## Output

- Source map with owner, cadence, expected volume, validation rules and failure response
- Data contracts, a reconciliation report and a versioned evaluation manifest
- Source-to-consumer lineage, rollback instructions and evidence from a recovery test

## Related Skills

- [system-context](../system-context/SKILL.md)
- [rag-systems](../rag-systems/SKILL.md)
- [ai-observability](../ai-observability/SKILL.md)
- [deployment-hardening](../deployment-hardening/SKILL.md)
