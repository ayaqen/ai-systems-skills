# Contributing

Use Node.js 22.12 or newer. The repository has no third-party runtime or test dependencies. Run commands from the repository root.

## Change a skill

1. Choose a directory in [the skill library](ai-systems-skills/skills/). Match the six-line header used by [system-context](ai-systems-skills/skills/system-context/SKILL.md). Use a lowercase kebab-case name, a single JSON double-quoted description with a concrete trigger and a SemVer metadata version. This repository intentionally supports that limited YAML format.
2. Define the decision, required evidence, stopping conditions, worked example and output artifacts. Link a real Markdown worksheet under `references/`. Keep illustrations in the skill's `assets/` with descriptive alt text. Use relative paths so the bundle travels with the guide.
3. Read `.agents/system-context.md` as project information in the first workflow step when available. Link the context skill in Related Skills. Keep private records and credentials out of examples.
4. Update `evals/evals.json` with qualitative checks and at least two decision scenarios. Use unique IDs, precise prompts and an `expected` object of named scalar decisions. Keep the `rationale` field for the agent. [Collect fresh responses](evals/README.md) before updating the saved trial.
5. Run `npm --prefix ai-systems-skills run index`. Review changes to the generated index. Update the illustrated library and the root decision table for new guides.

## Check a release

```sh
npm run check
npm run test:coverage
```

The checks verify marketplace registration, manifests, frontmatter, index, worksheets, local links, illustrations, scenario answers, the saved SQuAD report and the Node test suite. Coverage thresholds apply to the Node modules exercised by the test runner. The browser interface needs a separate smoke test.

- Run `npm run lab`. Try both sides of the 32,000-token boundary, a retry-only review, a private request and Reset.
- In Evaluation, enter `France` on the first case and abstain on the second. Each should score 100%. Check a narrow screen and keyboard navigation.
- When changing evaluation logic, run `npm run evaluate` and inspect the per-case differences before committing the regenerated report. Keep the sample attribution and digest current if the data changes.
- For a plugin release, align the root package, plugin package, plugin manifest and marketplace entry. The marketplace itself has a separate version.

Describe the user-visible change, verification evidence, unresolved risks and any change in behavior for existing callers. Do not include real customer content or access tokens.
