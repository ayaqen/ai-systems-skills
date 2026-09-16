# Trace Schema

```json
{
  "trace_id": "uuid",
  "user_id_hash": "string",
  "workflow": "string",
  "prompt_version": "string",
  "model": "string",
  "route_reason": "string",
  "input_hash": "string",
  "output_hash": "string",
  "tokens_in": 0,
  "tokens_out": 0,
  "cost_usd": 0,
  "latency_ms": 0,
  "eval_score": null,
  "failure_category": null
}
```

## Failure Categories

- retrieval miss
- unsupported claim
- tool error
- schema violation
- policy violation
- timeout
- cost spike
- human override
