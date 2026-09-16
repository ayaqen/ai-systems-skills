---
name: llm-evaluation
description: "Use when the user wants to evaluate LLM output quality, compare models, build regression tests, design rubrics, or decide whether an AI workflow is safe to ship. For tracing failures, use ai-observability."
metadata:
  version: 0.1.0
---

# LLM Evaluation

Design evaluation before trusting model output.

## Workflow

1. Read `.agents/system-context.md` if it exists.
2. Define the decision: what will the eval allow or block?
3. Split quality into dimensions: correctness, grounding, completeness, format, safety, latency, cost, and user usefulness.
4. Create a representative dataset with normal cases, edge cases, adversarial cases, and stale-data cases.
5. Choose grading mode:
   - deterministic assertions for format and invariants
   - rubric-based human review for judgment
   - model-graded review only when calibrated against human labels
6. Define a release gate: minimum score, maximum critical failures, and required manual review.
7. Produce an eval plan and a small starter dataset.

## Output

- eval rubric
- dataset schema
- starter examples
- release gate
- regression cadence

## Failure Modes

- using only happy-path examples
- testing prompts but not end-to-end workflow output
- treating model-graded evals as objective truth
- measuring average quality while ignoring critical failures

## Related Skills

- `system-context`
- `ai-observability`
- `model-routing`
- `deployment-hardening`
