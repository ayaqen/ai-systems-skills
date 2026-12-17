import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { validateLibrary } from './skill-library.mjs';

const pluginDirectory = fileURLToPath(new URL('../', import.meta.url));
const indexFile = new URL('./skill-index.json', import.meta.url);

function main(args) {
  if (args.length > 1 || (args.length && !['--check', '--validate'].includes(args[0]))) {
    throw new Error('Usage: node tools/skill-index.mjs [--check | --validate]');
  }

  // All three operations use the same parsed records. Never write a partial index.
  const skills = validateLibrary(pluginDirectory);
  const output = JSON.stringify({ skills }, null, 2) + '\n';
  if (args[0] === '--validate') {
    console.log(`Validated ${skills.length} skills.`);
  } else if (args[0] === '--check') {
    if (readFileSync(indexFile, 'utf8').replaceAll('\r\n', '\n') !== output) {
      throw new Error('tools/skill-index.json is stale. Run npm run index inside ai-systems-skills.');
    }
    console.log(`Validated ${skills.length} skills. The index is current.`);
  } else {
    writeFileSync(indexFile, output);
    console.log(`Indexed ${skills.length} skills.`);
  }
}

try {
  main(process.argv.slice(2));
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
