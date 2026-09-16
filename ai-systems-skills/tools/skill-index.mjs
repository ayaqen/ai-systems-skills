import { readdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

// Builds tools/skill-index.json from each skill's frontmatter. The output is deterministic so the
// committed file can be verified: `node tools/skill-index.mjs --check` exits 1 when it is stale.
const skillsPath = fileURLToPath(new URL("../skills/", import.meta.url));
const indexPath = fileURLToPath(new URL("./skill-index.json", import.meta.url));
const check = process.argv.includes("--check");

const entries = await readdir(skillsPath, { withFileTypes: true });
const skills = [];
for (const entry of entries.filter((item) => item.isDirectory()).sort((a, b) => a.name.localeCompare(b.name))) {
  const file = join(skillsPath, entry.name, "SKILL.md");
  const body = await readFile(file, "utf8");
  const frontmatter = body.match(/^---\n([\s\S]*?)\n---/);
  if (!frontmatter) throw new Error(`Missing frontmatter in ${file}`);
  const description = frontmatter[1].match(/^description:\s*"?(.+?)"?\s*$/m)?.[1]?.trim();
  const version = frontmatter[1].match(/^\s+version:\s*"?([^"\n]+?)"?\s*$/m)?.[1]?.trim();
  if (!description) throw new Error(`Missing description in ${file}`);
  if (!version) throw new Error(`Missing metadata.version in ${file}`);
  skills.push({ name: entry.name, version, description });
}

const output = `${JSON.stringify({ skills }, null, 2)}\n`;
if (check) {
  const current = await readFile(indexPath, "utf8").catch(() => "");
  if (current !== output) {
    console.error("tools/skill-index.json is stale. Run `npm run index` inside ai-systems-skills and commit the result.");
    process.exit(1);
  }
  console.log(`skill-index.json is current (${skills.length} skills).`);
} else {
  await writeFile(indexPath, output);
  console.log(`Indexed ${skills.length} skills.`);
}
