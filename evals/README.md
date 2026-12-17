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

## Understand the saved run

`npm run eval:skills` replays [sample agent responses](sample-answers.json) from an offline trial. The guides and prompts were supplied without the answer keys. Three prompts were clarified or revised during development. The sample uses the responses to those revised cases. Running CI again verifies the stored decisions and the scoring rules. Collect a fresh trial whenever behavior matters.

This small suite probes known failure modes. It cannot measure whether a host selected the right skill or how a model performs on new tasks. Keep separate held-out cases for release decisions.

## Review a full work product

For example, ask for a performance report on the [refund pilot](../docs/refund-review.md). Open the [cost and latency rubric](../ai-systems-skills/skills/cost-latency/evals/evals.json). Mark each criterion pass, fail or insufficient evidence. Cite the output passage and explain what would change the grade. A report missing p50 fails the first check even if its p95 is accurate.

For a release, record the guide revision, scenario results, per-criterion evidence, reviewer and disposition. Resolve conflicting reviews before approval. Treat unauthorized actions or disclosures as blockers regardless of aggregate score.

[Back to the library](../README.md)
