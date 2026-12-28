// The page of a world offers its skill: the folder has to be there, with the same name. And the start page and
// the list of worlds show its pictures.
import { existsSync, readFileSync, readdirSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const worlds = readdirSync(new URL('src/app/worlds/', root), { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name);

const wrong = worlds.filter((world) => {
  try {
    const skill = readFileSync(new URL(`skills/${world}/SKILL.md`, root), 'utf8');
    return !new RegExp(`^---\\r?\\nname: ${world}\\r?\\ndescription: \\S`).test(skill);
  } catch {
    return true;
  }
});

if (!worlds.length || wrong.length) {
  console.error(
    'Each world needs skills/<world>/SKILL.md, which starts with its name and a description:',
    wrong,
  );
  process.exit(1);
}

const unseen = worlds
  .flatMap((world) => ['', '-tile', '-wide', '-tall'].map((end) => world + end))
  .filter((picture) => !existsSync(new URL(`public/worlds/${picture}.webp`, root)));
if (unseen.length) {
  console.error('Pictures of worlds that are missing (scripts/picture.mjs makes them):', unseen);
  process.exit(1);
}
