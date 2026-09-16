# Routing Policy Template

| Task | Risk | Model | Fallback | Human Review | Budget |
| --- | --- | --- | --- | --- | --- |
| classify simple record | low | fast-small | retry once | no | <$0.001 |
| synthesize report | medium | strong-general | route up | maybe | <$0.10 |
| compliance-sensitive action | high | strong + reviewer | fail closed | yes | manual |

## Route Decision Log

- `route_id`
- `task_type`
- `selected_model`
- `reason`
- `estimated_cost`
- `latency_ms`
- `fallback_used`
- `quality_score`
