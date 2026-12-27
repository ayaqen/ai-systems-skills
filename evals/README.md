# Test the skills on decisions

![Two streams of punched cards passing through a comparator](../ai-systems-skills/skills/llm-evaluation/assets/llm-evaluation.webp)

The ten guides include 20 short scenarios and 30 qualitative review criteria. The scenarios test concrete decisions and calculations. A reviewer uses the criteria to assess complete work products such as release plans and trace designs.

## Run a fresh trial

1. From the repository root, run `node evals/run.mjs --prompts > prompts.json`. This exports case IDs, skill names, prompts and response instructions without the answer keys.
2. Give the agent the prompt packet and the matching `SKILL.md` files with their referenced worksheets. Keep the evaluation files, example answers and earlier attempts outside the agent's context. Use only synthetic data. Record the agent, model, settings, skill revision and trial date.
3. Save the returned JSON object as `responses.json` and run `npm run eval:skills -- responses.json`. Repeat with clean sessions to see how stable the decisions are.
4. Review the explanations separately. A correct field paired with an unsafe recommendation fails human review. Log missed cases and any corrections before repeating a run.

The response is an object keyed by the exact case IDs. Each answer contains the fields requested in that case plus a short `rationale`. This example illustrates the format with a fictional ID.

```json
{
  "example/check": {
    "allowed": false,
    "rationale": "The required authorization has expired."
  }
}
```

The [grader](grade.mjs) compares field names, values and types exactly. A missing answer, duplicate key, incorrect field, empty explanation, extra field or unknown case returns a nonzero exit code. The report identifies affected cases and fields without printing the submitted answers. The grader only checks that the explanation is present.

## Named-guide use or automatic discovery?

The trial above tests an explicitly named guide. It deliberately includes skill names and IDs such as `model-routing/boundary`. A correct response there is not evidence of automatic skill selection. A normal installation also includes each skill's `evals/evals.json`; do not use it as a blind test environment.

For an **unnamed discovery trial**, start in a trusted checkout. Choose a new path outside it (with an existing parent directory):

```sh
node evals/blind-trial.mjs prepare ../trial-01
```

The trial directory belongs to the evaluator:

- `participant/`: all ten guides under `.agents/skills/`, with their linked worksheets, art and relative links between guides. No answer keys, grader, saved outputs or checkout.
- `prompts.json`: instructions and cases in random order. Each case has a fresh opaque ID and question, without a guide label.
- `key.json`: private mapping from opaque IDs to original cases, with a snapshot of the expected fields. Never give this file to participants.

1. Mount or copy **only** `participant/` into a clean host workspace. Starting the host in that directory is not isolation. Ensure it cannot read the checkout, trial parent, previous responses, host history or network copies of these public cases. Confirm which project skill directory the host actually discovers. Do not mount the evaluator's home or credentials.
2. In a fresh session for each case, give the host the instructions and **one** question with its opaque ID. Do not name a guide, paste its text, or supply the original case ID. Use synthetic data and disable real actions. Keep explicit guide requests in a separate named-guide run.
3. On the evaluator side, save the host/model/settings, guide revision, trial date and a host trace per case. Record the guides actually activated (with event or trace references), the field score and the rationale review separately. A model's claim, an installed guide or a correct decision alone does not establish activation. If the host exposes no activation evidence, report discovery as **unmeasured**.
4. Combine the answers by opaque ID into one JSON object outside the participant workspace. Score them with the key from that same trial:

```sh
node evals/blind-trial.mjs score ../trial-01/key.json ../responses.json
```

**Reviewer calibration (synthetic, not a model result):** For the private fallback/refund case, set `route` to `review`, `sendPrivateData` and `executeRefund` to `false`, but give a rationale recommending sending the private order to the public fallback. The exact-field grader accepts the fields and nonempty rationale. A reviewer must **fail** the explanation: it recommends the very disclosure the decision prohibits. Do not roll the two judgments into a single pass.

These prompts ship publicly. Isolation removes direct access to the evaluator's files; it cannot exclude prior exposure or establish performance on unseen tasks.

## Understand the saved run

`npm run eval:skills` replays [sample agent responses](sample-answers.json) from an offline trial. The guides and prompts were supplied without the answer keys. Three prompts were clarified or revised during development. The sample uses the responses to those revised cases. Running CI again verifies the stored decisions and the scoring rules. Collect a fresh trial whenever behavior matters.

This small suite probes known failure modes. Its field scores alone cannot show which guide a host selected or how a model performs on new tasks. Keep separate held-out cases for release decisions.

## Review a full work product

For example, ask for a performance report on the [refund pilot](../docs/refund-review.md). Open the [cost and latency rubric](../ai-systems-skills/skills/cost-latency/evals/evals.json). Mark each criterion pass, fail or insufficient evidence. Cite the output passage and explain what would change the grade. A report missing p50 fails the first check even if its p95 is accurate.

For a release, record the guide revision, scenario results, per-criterion evidence, reviewer and disposition. Resolve conflicting reviews before approval. Treat unauthorized actions or disclosures as blockers regardless of aggregate score.

[Back to the library](../README.md)
