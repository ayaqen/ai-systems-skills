---
name: workflow-automation
description: "Use when converting a manual workflow into AI-assisted automation, designing human-in-the-loop processes, internal tools, agent workflows, or repeatable operating systems. For deployment controls, use deployment-hardening."
metadata:
  version: 0.1.0
---

# Workflow Automation

Turn manual work into reliable automation one decision at a time.

## Workflow

1. Read `.agents/system-context.md` if available; mark workflow goals, owners, risks, and constraints before automating.
2. Map the current workflow: trigger, inputs, decisions, tools, handoffs, outputs, and exceptions.
3. Separate deterministic steps from judgment steps.
4. Identify AI leverage points where language, classification, extraction, synthesis, or routing is the bottleneck.
5. Define human review for ambiguous, high-risk, or irreversible decisions.
6. Prototype the smallest useful workflow.
7. Add observability, evals, and rollback before expanding scope.

## Output

- workflow map
- automation candidate list
- human review rules
- prototype scope
- operating checklist

## Failure Modes

- automating unclear work
- removing human review too early
- hidden dependencies on personal judgment
- no exception path

## Related Skills

- `system-context`
- `agent-orchestration`
- `deployment-hardening`
