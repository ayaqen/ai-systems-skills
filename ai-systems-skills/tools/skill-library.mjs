import { lstatSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const integer = '(?:0|[1-9][0-9]*)';
const prerelease = `(?:${integer}|[0-9]*[a-zA-Z-][0-9a-zA-Z-]*)`;
const semver = new RegExp(
  `^${integer}[.]${integer}[.]${integer}(?:-${prerelease}(?:[.]${prerelease})*)?(?:[+][0-9a-zA-Z-]+(?:[.][0-9a-zA-Z-]+)*)?$`,
);

function readJson(file) {
  try {
    return JSON.parse(readFileSync(file, 'utf8'));
  } catch (error) {
    throw new Error(`${file}: ${error.message}`);
  }
}

function checkManifests(root) {
  const pkg = readJson(join(root, 'package.json'));
  const repo = readJson(join(root, '../package.json'));
  const plugin = readJson(join(root, '.claude-plugin/plugin.json'));
  const marketplace = readJson(join(root, '../.claude-plugin/marketplace.json'));
  const matches = marketplace.plugins?.filter(entry => entry.name === plugin.name);
  if (pkg.name !== 'ai-systems-skills' || pkg.name !== plugin.name || plugin.skills !== './skills'
    || matches?.length !== 1 || matches[0].source !== './ai-systems-skills') {
    throw new Error('Marketplace must register the ai-systems-skills plugin once with source ./ai-systems-skills and skills ./skills');
  }
  if (typeof pkg.version !== 'string' || !semver.test(pkg.version)
    || [repo, plugin, matches[0]].some(item => item.version !== pkg.version)) {
    throw new Error('Root package, plugin package, plugin manifest and marketplace entry versions must match and use SemVer');
  }
}

// Only accept the six-line header used by this repository. Requiring a JSON
// string for the description gives quoted YAML with unambiguous escaping.
export function parseHeader(lines) {
  const [open, nameLine, descriptionLine, metadata, versionLine, close] = lines;
  if (open !== '---' || close !== '---' || metadata !== 'metadata:') {
    throw new Error('Expected a six-line header with name, description and metadata.version in order');
  }
  const name = nameLine.match(/^name: ([a-z0-9]+(?:-[a-z0-9]+)*)$/)?.[1];
  if (!name || name.length > 64 || !/[a-z]/.test(name) || /^(true|false|null|yes|no|on|off)$/.test(name)) {
    throw new Error('Use a lowercase kebab-case skill name of at most 64 characters');
  }
  const version = versionLine.match(/^  version: (\S+)$/)?.[1];
  if (!version || !semver.test(version)) throw new Error('Invalid metadata.version or indentation');

  let description;
  try {
    const quoted = descriptionLine.match(/^description: (".*")$/)?.[1];
    description = JSON.parse(quoted);
  } catch {
    throw new Error('Use a single JSON double-quoted string for description');
  }
  if (!description.trim() || [...description].length > 1024 || /[\p{Cc}\p{Cs}\p{Zl}\p{Zp}]/u.test(description)) {
    throw new Error('Description must contain 1–1024 printable characters on one line');
  }
  if (!/\b(?:when|use|mentions)\b/i.test(description)) {
    throw new Error('Description lacks trigger language (when, use or mentions)');
  }
  return { name, version, description };
}

function section(lines, heading) {
  const start = lines.indexOf(`## ${heading}`);
  if (start === -1) throw new Error(`Missing ${heading} section`);
  const end = lines.findIndex((line, i) => i > start && line.startsWith('## '));
  return lines.slice(start + 1, end === -1 ? undefined : end);
}

function checkReferences(folder, body) {
  const links = [...body.matchAll(/(?<!!)\[[^\]\n]+\]\((?:\.\/)?references\/([^)#\n]+)(?:#[^)\n]+)?\)/g)];
  if (!links.length) throw new Error('Link a reference in the body using [label](references/file.md)');
  const references = join(folder, 'references');
  if (!lstatSync(references).isDirectory()) throw new Error('Missing references directory');
  for (const [, file] of links) {
    if (!/^[a-zA-Z0-9_-]+\.md$/.test(file) || !lstatSync(join(references, file)).isFile()) {
      throw new Error(`Expected a local Markdown reference in references/ for ${file}`);
    }
  }
}

function readSkill(root, name) {
  const folder = join(root, 'skills', name);
  const lines = readFileSync(join(folder, 'SKILL.md'), 'utf8').split(/\r?\n/);
  if (lines.at(-1) === '') lines.pop();
  if (lines.length > 500) throw new Error('SKILL.md exceeds 500 lines');
  const skill = parseHeader(lines);
  if (skill.name !== name) throw new Error(`Directory name does not match declared name ${skill.name}`);

  const body = lines.slice(6);
  checkReferences(folder, body.join('\n'));
  if (!section(body, 'Output').some(line => /^- \s*\S/.test(line))) {
    throw new Error('List concrete artifacts under Output');
  }
  if (name !== 'system-context') {
    const firstStep = section(body, 'Workflow').find(line => /^\d+\./.test(line));
    if (!firstStep?.includes('.agents/system-context.md')) {
      throw new Error('First workflow step must check .agents/system-context.md');
    }
    if (!section(body, 'Related Skills').some(line => /`system-context`|\[system-context\]/.test(line))) {
      throw new Error('Include system-context under Related Skills');
    }
  }
  const rubric = readJson(join(folder, 'evals/evals.json'));
  if (rubric.skill !== name || !Array.isArray(rubric.checks) || !rubric.checks.length
    || rubric.checks.some(check => typeof check !== 'string' || !check.trim())) {
    throw new Error('evals/evals.json must name this skill and contain a nonempty list of check strings');
  }
  return skill;
}

export function validateLibrary(root) {
  checkManifests(root);
  const names = readdirSync(join(root, 'skills'), { withFileTypes: true })
    .filter(entry => entry.isDirectory()).map(entry => entry.name).sort();
  if (!names.length) throw new Error('No skills found');
  const skills = [];
  const errors = [];
  for (const name of names) {
    try {
      skills.push(readSkill(root, name));
    } catch (error) {
      errors.push(`skills/${name}: ${error.message}`);
    }
  }
  if (errors.length) throw new Error(errors.join('\n'));
  return skills;
}
