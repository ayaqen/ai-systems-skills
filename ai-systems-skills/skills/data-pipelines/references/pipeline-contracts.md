# Data Contract Template

| Field | Type | Required | Example | Validation |
| --- | --- | --- | --- | --- |
| id | string | yes | rec_123 | unique |
| source | string | yes | crm | known enum |
| updated_at | timestamp | yes | 2026-05-24T00:00:00Z | not future |

## Required Pipeline Checks

- schema compatibility
- freshness SLA
- duplicate rate
- null rate
- row count anomaly
- referential integrity
- downstream contract compatibility
