# Agent Handoff Contract

```json
{
  "handoff_id": "string",
  "from_role": "planner",
  "to_role": "worker",
  "task": "specific work requested",
  "inputs": {},
  "constraints": [],
  "expected_output_schema": {},
  "deadline_or_budget": {},
  "review_required": true
}
```

## Recommended Roles

- Planner: decomposes work and sets constraints.
- Worker: executes bounded task.
- Reviewer: checks against rubric.
- Router: chooses model/tool.
- Human: resolves high-risk uncertainty.
