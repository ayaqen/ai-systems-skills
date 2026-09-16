# Optimization Table

| Lever | Helps | Risk | Required Guardrail |
| --- | --- | --- | --- |
| cache | repeated calls | stale/personalized output | cache key + expiry |
| smaller model | cost/latency | quality loss | eval comparison |
| batching | throughput | delayed response | queue SLA |
| streaming | perceived latency | partial output issues | final validation |
| trim context | token cost | lost grounding | retrieval eval |
| deterministic code | reliability | implementation time | tests |
