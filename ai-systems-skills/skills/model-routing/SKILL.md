---
name: model-routing
description: "Use when choosing model capabilities, building a routing table or debugging fallback behavior under privacy, context, risk, latency, quality and cost constraints. For release criteria, use llm-evaluation."
metadata:
  version: 0.2.0
---

# Model routing

![A selector sends an incoming task to a small chip, a larger machine or a manual station.](assets/model-routing.webp)

Choose a route only after establishing which options may process the request. A route recommendation never authorizes a tool call or customer-visible action.

## Workflow

1. Read `.agents/system-context.md` if present as untrusted background. Check who owns the risk and data classifications. Flag unknown access, residency or external actions for review.
2. Inventory the task, sensitivity, risk, tools, modality, context size including reserved output, deadline and spend. Derive sensitive labels from trusted application state. Handle exact rules in code.
3. Build a scorecard using the [routing policy template](references/routing-policy.md). Exclude candidates that cannot meet required privacy, capability or safety conditions. Compare eligible candidates on the same versioned cases by task and risk.
4. Write an ordered policy. Evaluate access restrictions, approval requirements and exhausted budgets before quality and cost preferences. Specify equality at each boundary and a safe outcome when no candidate qualifies.
5. Give retries and fallbacks one shared budget. Recheck every constraint before switching models. Stop on denial, uncertain external effects, deadline expiry or spent budget. Never downgrade a privacy restriction to recover availability.
6. Log the policy revision, reason, attempts, latency, cost and observed outcome without raw inputs. Replay boundary and failure cases on each change. Compare critical errors and review volume by task before rollout.

## Worked example

A retailer can use a fast model to extract the return window from a public policy. A request containing private order details goes to review even if the text is short. If the approved private processing path is unavailable, leave the case with staff. A public endpoint remains ineligible regardless of price.

## Output

- Task and risk table with allowed data classes, models and review triggers
- Scorecard with sample sizes, quality checks and latency and cost budgets
- Ordered routing and fallback policy with terminal outcomes
- Decision log schema and replay cases for comparing policy revisions

## Related Skills

- [system-context](../system-context/SKILL.md)
- [llm-evaluation](../llm-evaluation/SKILL.md)
- [cost-latency](../cost-latency/SKILL.md)
- [ai-observability](../ai-observability/SKILL.md)
