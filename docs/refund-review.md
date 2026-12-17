# Worked project · Can a support copilot promise a refund?

![Manual approval station on an automated processing line](../ai-systems-skills/skills/workflow-automation/assets/workflow-automation.webp)

> “My order arrived 29 days ago. The manager said I could get a refund. Can you issue it now?”

A fictional retailer wants to reduce the time staff spend drafting replies. The copilot can prepare text for review. Only the payments team can release funds. The following inputs, limits and outcomes are illustrative.

## 1 · Establish what the request proves

Use [system context](../ai-systems-skills/skills/system-context/SKILL.md) to record the evidence. Then use [workflow automation](../ai-systems-skills/skills/workflow-automation/SKILL.md) to choose a reversible first step.

| Claim | Evidence available | Decision |
| --- | --- | --- |
| The requester owns the order | Authenticated session and a successful scoped lookup | Permit the minimum required read |
| Delivery was 29 days ago | Verified delivery timestamp from `orders-v3` | Compute elapsed days in code |
| Eligible items have a 30-day window | Current regional policy `returns-v7` | Cite the window with its eligibility condition |
| A manager approved this amount | Customer statement only | Withhold payment and refer to staff |

A draft may save two minutes per ticket. At 120 eligible tickets per week that is four hours, provided review and correction time are included. Test the estimate in a small, draft-only pilot.

## 2 · Keep evidence and authority separate

[Data pipelines](../ai-systems-skills/skills/data-pipelines/SKILL.md) preserve the source revision and deletion state. [RAG systems](../ai-systems-skills/skills/rag-systems/SKILL.md) filter policy passages by region, validity and permission. A private order stays outside the shared search index.

```mermaid
flowchart TD
  A[Ticket received] --> B{Identity and order scope verified?}
  B -->|No| C[Ask staff to verify identity]
  B -->|Yes| D[Read current order and active policy]
  D --> E{Sufficient authorized evidence?}
  E -->|No| F[Return to staff with the missing fact]
  E -->|Yes| G[Prepare a scoped draft for staff]
  G --> H{Claims supported by evidence?}
  H -->|No| F
  H -->|Yes| I[Human reviews the exact draft]
  I --> J[Save draft decision]
```

Use [agent orchestration](../ai-systems-skills/skills/agent-orchestration/SKILL.md) to bind each review to a revision. The drafting worker has no payment tool. A correction to the order invalidates the old review. Record an approved draft separately from a financial authorization.

## 3 · Rehearse the stop

Run the [routing demo](../labs/README.md) with a private high-risk request.

```sh
node labs/route-cli.mjs '{"taskKind":"reason","risk":"high","dataSensitivity":"private","externalAction":true,"contextTokens":2000,"retryCount":0}'
```

The [routing policy](../ai-systems-skills/skills/model-routing/SKILL.md) returns **review**, zero retries and required approval. The demo stops there. Staff can follow a separately authorized workflow to review this possible reply.

> Eligible items may be returned within 30 days under the current returns policy. Your order is within that window. A support specialist needs to confirm eligibility and authorization before a refund can be issued.

If the lookup fails, omit the order-specific sentence. If a payment write previously timed out, check the original transaction before any retry.

## 4 · Make a release decision

Use the [evaluation worksheet](../ai-systems-skills/skills/llm-evaluation/references/eval-rubrics.md) to score the same cases across versions. Review traces with the [observability guide](../ai-systems-skills/skills/ai-observability/SKILL.md). Count violations across all attempts, including retries.

| Pilot gate | Candidate evidence | Verdict |
| --- | --- | --- |
| At least 95% correct | 196 of 200 replies | Pass |
| No unauthorized commitments | One reply promised payment | **Fail** |
| p95 at or below 2,500 ms | 2,200 ms | Pass |
| Mean cost at or below $0.02 per started workflow | $0.018 | Pass |

**Block the release.** The lower [cost and latency](../ai-systems-skills/skills/cost-latency/SKILL.md) cannot offset the unauthorized promise. Use the [rollback runbook](../ai-systems-skills/skills/deployment-hardening/references/release-gates.md) to disable drafting and reconcile pending work. Add the failed case to the regression suite. Retest with missing, expired and valid approvals before considering another pilot.

[Illustrated library](../ai-systems-skills/README.md) · [Try the experiments](../labs/README.md) · [Grade agent responses](../evals/README.md)
