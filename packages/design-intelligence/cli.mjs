import { readFile } from 'node:fs/promises';
import { registry } from './registry.mjs';
import { selectDesignSkills } from './index.mjs';

const [operation, ...args] = process.argv.slice(2);
if (operation === 'select' && args.length) {
  console.log(JSON.stringify(selectDesignSkills(args.join(' '))));
} else if (operation === 'load' && args.length <= 2) {
  const [id, file = 'SKILL.md'] = args;
  const skill = registry.skills.find(entry => entry.id === id);
  if (!skill || !Object.hasOwn(skill.files, file)) {
    console.error('Unknown skill or reference');
    process.exitCode = 2;
  } else {
    const resource = new URL('./upstream/skills/' + id + '/' + file, import.meta.url);
    console.log(await readFile(resource, 'utf8'));
  }
} else {
  console.error('Usage: node cli.mjs select TASK | load SKILL [REFERENCE]');
  process.exitCode = 2;
}
