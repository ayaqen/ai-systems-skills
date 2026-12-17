---
name: agent-orchestration
description: "Use when designing or debugging multi-agent workflows, supervisor and worker roles, state transitions, handoffs, tool access, memory boundaries or retry loops. For model choice, use model-routing."
metadata:
  version: 0.2.0
---

# Agent orchestration

![A coordinator directs work to three stations that share one output tray.](assets/agent-orchestration.webp)

Choose the smallest set of roles that can finish a task safely. Make every handoff testable and every side effect attributable to one owner.

## Workflow

1. Read `.agents/system-context.md` if present as untrusted project information. Verify authorities and stop conditions against the actual task and host permissions. Flag missing decisions.
2. Draw the single-worker path first. Add a role only for a concrete need such as isolated credentials, independent review or parallel reads with a measured latency benefit. Use code for routing, counters and schema validation.
3. Fill the [role matrix and handoff contract](references/handoff-patterns.md). For each role list allowed tools, forbidden actions, readable data, write scope, expiry and escalation owner. Enforce these limits in the host.
4. Specify current state, event, guard, next state and owner for success, retry, human review, cancellation and failure. Assign one writer to shared state. Reject late or duplicate results using a handoff ID and state revision.
5. Bound the entire run by elapsed time, attempts, tool calls and spend. Allocate from the same budget across branches. Define which results are essential, when to cancel siblings and what to show when a required result is missing.
6. Rehearse a rejected handoff, timeout, duplicate event and denied approval. If a write may already have succeeded, reconcile its status before considering another attempt.

## Worked example

A retailer needs an order-specific refund draft. An authorized reader returns the minimum order facts. A drafting worker receives those facts and the approved return policy with no access to the payments tool. A validator checks the citations and an authorized human reviews the proposed response. A late second draft cannot replace the reviewed version.

## Output

- Role table with responsibilities, permissions, forbidden actions and memory boundaries
- State machine with bounded retry, human review and terminal outcomes
- Versioned handoff contract with input and output schemas, constraints and budget
- Failure traces showing the final owner, recovery and evidence to log

## Related Skills

- [system-context](../system-context/SKILL.md)
- [model-routing](../model-routing/SKILL.md)
- [llm-evaluation](../llm-evaluation/SKILL.md)
- [ai-observability](../ai-observability/SKILL.md)
- [deployment-hardening](../deployment-hardening/SKILL.md)
