// The notices of a world show the line of code that made something appear: it has to be a real line.
import { readFileSync, readdirSync } from 'node:fs';

const root = new URL('../src/app/worlds/', import.meta.url);
const worlds = readdirSync(root, { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name);
let wrong = !worlds.length;

for (const id of worlds) {
  const read = (file) =>
    readFileSync(new URL(`${id}/engine/${file}`, root), 'utf8').replace(/\s+/g, ' ');
  const world = read('mundo.ts');
  const notices = read('avisos.ts');
  const lines = [...notices.matchAll(/(['"])(\w+ = computed\((?:(?!\1).)*\))\1/g)].map((m) => m[2]);
  const missing = lines.filter((line) => !world.includes(`const ${line};`));
  // One that is written in another way would go by without being looked at.
  const all = lines.length === notices.split('= computed').length - 1;
  if (lines.length && all && !missing.length) continue;
  wrong = true;
  console.error(
    `Lines of ${id}/engine/avisos.ts that are not in mundo.ts:`,
    missing.length ? missing : 'some of them are not between quotes',
  );
}
if (wrong) process.exit(1);
