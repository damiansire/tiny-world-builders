// The notices of a world show the line of code that made something appear: it has to be a real line.
import { readFileSync } from 'node:fs';

const engine = new URL('../src/app/worlds/floating-islands/engine/', import.meta.url);
const read = (file) => readFileSync(new URL(file, engine), 'utf8').replace(/\s+/g, ' ');

const world = read('mundo.ts');
const lines = [...read('avisos.ts').matchAll(/'(\w+ = computed\([^']*\))'/g)].map((m) => m[1]);
const missing = lines.filter((line) => !world.includes(`const ${line};`));

if (!lines.length || missing.length) {
  console.error(
    'Lines of avisos.ts that are not in mundo.ts:',
    lines.length ? missing : 'none found',
  );
  process.exit(1);
}
