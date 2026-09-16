#!/usr/bin/env bash
set -euo pipefail

skills_dir="skills"
issues=0
semver_core='(0|[1-9][0-9]*)[.](0|[1-9][0-9]*)[.](0|[1-9][0-9]*)'
semver_prerelease_identifier='(0|[1-9][0-9]*|[0-9A-Za-z-]*[A-Za-z-][0-9A-Za-z-]*)'
semver_build_identifier='[0-9A-Za-z-]+'
semver_regex="^${semver_core}(-${semver_prerelease_identifier}([.]${semver_prerelease_identifier})*)?([+]${semver_build_identifier}([.]${semver_build_identifier})*)?$"
trigger_regex='(^|[^[:alpha:]])(when|use|mentions)([^[:alpha:]]|$)'

if [[ ! -d "$skills_dir" ]]; then
  echo "Missing skills directory"
  exit 1
fi

if ! command -v node >/dev/null 2>&1; then
  echo "Missing node executable required for JSON validation"
  exit 1
fi

if ! node -e '
const fs = require("fs");
const parse = (file) => {
  try {
    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch (error) {
    console.error(`${file}: ${error.message}`);
    process.exit(1);
  }
};
parse("package.json");
const plugin = parse(".claude-plugin/plugin.json");
// The marketplace manifest lives at the repository root and must publish this folder as the plugin.
const marketplace = parse("../.claude-plugin/marketplace.json");
const entry = (marketplace.plugins || []).find((item) => item.name === plugin.name);
if (!entry || entry.source !== "./ai-systems-skills" || entry.version !== plugin.version) {
  console.error(`../.claude-plugin/marketplace.json must list ${plugin.name}@${plugin.version} with source ./ai-systems-skills`);
  process.exit(1);
}
'; then
  echo "Invalid package or plugin JSON metadata"
  issues=$((issues + 1))
fi

shopt -s nullglob
skill_files=("$skills_dir"/*/SKILL.md)
skill_dirs=("$skills_dir"/*/)

if [[ ${#skill_files[@]} -eq 0 ]]; then
  echo "No skill files found in $skills_dir"
  issues=$((issues + 1))
fi

for skill_dir_path in "${skill_dirs[@]}"; do
  if [[ ! -f "${skill_dir_path}SKILL.md" ]]; then
    echo "Missing SKILL.md in ${skill_dir_path%/}"
    issues=$((issues + 1))
  fi
done

for skill_file in "${skill_files[@]}"; do
  skill_dir=$(dirname "$skill_file")
  skill_name=$(basename "$skill_dir")
  frontmatter=$(awk '/^---$/{count++; next} count==1' "$skill_file")
  frontmatter_delimiters=$(grep -c '^---$' "$skill_file" || true)
  declared_name=$(printf "%s\n" "$frontmatter" | sed -n 's/^name:[[:space:]]*//p' | head -n 1 | sed 's/^"//; s/"$//')
  description=$(printf "%s\n" "$frontmatter" | sed -n 's/^description:[[:space:]]*//p' | head -n 1 | sed 's/^"//; s/"$//')
  metadata_version=$(printf "%s\n" "$frontmatter" | awk '
    /^metadata:/ { in_metadata = 1; next }
    /^[^[:space:]]/ { in_metadata = 0 }
    in_metadata && /^[[:space:]]+version:/ {
      sub(/^[[:space:]]+version:[[:space:]]*/, "")
      gsub(/"/, "")
      print
      exit
    }
  ')
  lines=$(wc -l < "$skill_file" | tr -d ' ')

  if [[ "$(sed -n '1p' "$skill_file")" != "---" || "$frontmatter_delimiters" -lt 2 ]]; then
    echo "Invalid frontmatter delimiters in $skill_file"
    issues=$((issues + 1))
  fi

  if [[ "$declared_name" != "$skill_name" ]]; then
    echo "Name mismatch: $skill_file declares '$declared_name'"
    issues=$((issues + 1))
  fi

  if [[ ! "$skill_name" =~ ^[a-z0-9]([a-z0-9-]{0,62}[a-z0-9])?$ ]]; then
    echo "Invalid skill name: $skill_name"
    issues=$((issues + 1))
  fi

  if [[ -z "$description" || ${#description} -gt 1024 ]]; then
    echo "Invalid description in $skill_file"
    issues=$((issues + 1))
  fi

  if [[ -z "$metadata_version" ]]; then
    echo "Missing metadata.version in $skill_file"
    issues=$((issues + 1))
  elif [[ ! "$metadata_version" =~ $semver_regex ]]; then
    echo "Invalid metadata.version in $skill_file: $metadata_version"
    issues=$((issues + 1))
  fi

  if ! printf "%s" "$description" | grep -Eiq "$trigger_regex"; then
    echo "Description lacks trigger language in $skill_file"
    issues=$((issues + 1))
  fi

  if [[ "$lines" -gt 500 ]]; then
    echo "Skill too long: $skill_file has $lines lines"
    issues=$((issues + 1))
  fi

  if [[ ! -d "$skill_dir/references" ]] || ! find "$skill_dir/references" -type f -print -quit | grep -q .; then
    echo "Missing references artifact in $skill_dir/references"
    issues=$((issues + 1))
  fi

  if ! grep -q '^## Output$' "$skill_file"; then
    echo "Missing Output section in $skill_file"
    issues=$((issues + 1))
  elif ! awk '
    /^## Output$/ { in_output = 1; next }
    /^## / && in_output { exit }
    in_output && /^- / { found = 1 }
    END { exit found ? 0 : 1 }
  ' "$skill_file"; then
    echo "Output section lacks a concrete artifact list in $skill_file"
    issues=$((issues + 1))
  fi

  if [[ "$skill_name" != "system-context" ]]; then
    first_workflow_step=$(awk '
      /^## Workflow$/ { in_workflow = 1; next }
      /^## / && in_workflow { exit }
      in_workflow && /^[0-9]+\./ { print; exit }
    ' "$skill_file")

    if ! printf "%s" "$first_workflow_step" | grep -qF '.agents/system-context.md'; then
      echo "First workflow step must check .agents/system-context.md in $skill_file"
      issues=$((issues + 1))
    fi

    if ! awk '
      /^## Related Skills$/ { in_related = 1; next }
      /^## / && in_related { exit }
      in_related { print }
    ' "$skill_file" | grep -qF '`system-context`'; then
      echo "Missing system-context related skill in $skill_file"
      issues=$((issues + 1))
    fi
  fi

  if [[ ! -f "$skill_dir/evals/evals.json" ]]; then
    echo "Missing evals/evals.json for $skill_name"
    issues=$((issues + 1))
  elif ! node -e '
const fs = require("fs");
const path = process.argv[1];
const expectedSkill = process.argv[2];
const fail = (message) => {
  console.error(`${path}: ${message}`);
  process.exit(1);
};
let data;
try {
  data = JSON.parse(fs.readFileSync(path, "utf8"));
} catch (error) {
  fail(error.message);
}
if (data.skill !== expectedSkill) {
  fail(`expected skill "${expectedSkill}", found "${data.skill}"`);
}
if (!Array.isArray(data.checks) || data.checks.length === 0) {
  fail("checks must be a non-empty array");
}
for (const check of data.checks) {
  if (typeof check !== "string" || check.trim() === "") {
    fail("checks must contain non-empty strings");
  }
}
' "$skill_dir/evals/evals.json" "$skill_name"; then
    echo "Invalid evals/evals.json for $skill_name"
    issues=$((issues + 1))
  fi
done

if [[ "$issues" -gt 0 ]]; then
  echo "Validation failed with $issues issue(s)."
  exit 1
fi

echo "All AI systems skills are valid."
