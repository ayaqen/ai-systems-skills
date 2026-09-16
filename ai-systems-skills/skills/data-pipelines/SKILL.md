---
name: data-pipelines
description: "Use when designing ingestion, validation, transformation, analytics, feature pipelines, dataset snapshots, or data contracts for AI systems. For tracing runtime failures, use ai-observability."
metadata:
  version: 0.1.0
---

# Data Pipelines

Build data movement that models can depend on.

## Workflow

1. Read `.agents/system-context.md` if available; note unknown owners, data sources, and privacy assumptions.
2. Identify sources, owners, refresh cadence, and expected volume.
3. Define data contracts for every boundary.
4. Add validation for schema, freshness, nulls, duplicates, ranges, and referential integrity.
5. Snapshot datasets used for evals and production decisions.
6. Separate raw, cleaned, enriched, and serving layers.
7. Document lineage and rollback.

## Output

- source map
- data contracts
- validation checks
- snapshot strategy
- lineage notes
- operational runbook

## Failure Modes

- silent schema drift
- eval data changes underfoot
- transformations hide source errors
- model output stored without provenance

## Related Skills

- `system-context`
- `rag-systems`
- `ai-observability`
- `deployment-hardening`
