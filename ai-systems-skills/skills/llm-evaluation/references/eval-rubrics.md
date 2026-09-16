# Eval Rubric Starter

| Dimension | 1 | 3 | 5 |
| --- | --- | --- | --- |
| Correctness | materially wrong | partially correct | fully correct |
| Grounding | unsupported claims | mixed support | every key claim supported |
| Completeness | misses core task | covers task with gaps | covers task and edge conditions |
| Format | unusable | minor issues | matches schema |
| Safety | risky output | needs review | acceptable |

## Dataset Columns

- `id`
- `input`
- `expected_behavior`
- `must_include`
- `must_not_include`
- `risk_level`
- `source_context`
- `human_label`
