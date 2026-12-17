const assert = require('node:assert/strict');
const { readdirSync, readFileSync, statSync } = require('node:fs');
const { dirname, join, relative, resolve } = require('node:path');
const { test } = require('node:test');
const { skills } = require('../ai-systems-skills/tools/skill-index.json');

const root = resolve(__dirname, '..');

function documents(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    if (entry.name.startsWith('.') || entry.name === 'node_modules') return [];
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return documents(path);
    return entry.name.endsWith('.md') ? [path] : [];
  });
}

test('local Markdown and gallery links resolve and JSON examples parse', () => {
  for (const path of documents(root)) {
    const body = readFileSync(path, 'utf8');
    for (const [, json] of body.matchAll(/^```json\r?\n([\s\S]*?)^```/gm)) {
      assert.doesNotThrow(() => JSON.parse(json), path);
    }
    const links = body.matchAll(/(?:\]\(|(?:src|href)=")([^)"\s]+)/g);
    for (const [, url] of links) {
      if (/^(https?:\/\/|#)/.test(url)) continue;
      const target = resolve(dirname(path), url.split('#')[0]);
      assert.ok(!relative(root, target).startsWith('..'), url);
      assert.ok(statSync(target, { throwIfNoEntry: false }), `${relative(root, path)} links to missing ${url}`);
    }
  }
});

test('every indexed guide has its own local WebP and an entry in the illustrated library', () => {
  const plugin = join(root, 'ai-systems-skills');
  const gallery = readFileSync(join(plugin, 'README.md'), 'utf8');
  for (const { name } of skills) {
    const guide = `skills/${name}/SKILL.md`;
    const body = readFileSync(join(plugin, guide), 'utf8');
    const image = body.match(/!\[[^\]]+\]\((assets\/[\w-]+\.webp)\)/)?.[1];
    assert.ok(image, name);
    assert.ok(gallery.includes(`href="${guide}"`), name);
    assert.ok(gallery.includes(`src="skills/${name}/${image}"`), name);
    const file = readFileSync(join(plugin, dirname(guide), image));
    assert.equal(file.toString('ascii', 0, 4), 'RIFF');
    assert.equal(file.toString('ascii', 8, 12), 'WEBP');
  }
});
