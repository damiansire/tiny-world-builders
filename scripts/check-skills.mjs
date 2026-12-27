// The page of a world offers its skill: the folder has to be there, with the same name. And the list of worlds shows
// its picture.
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

const unseen = worlds.filter((world) => !existsSync(new URL(`public/worlds/${world}.webp`, root)));
if (unseen.length) {
  console.error('Without a picture for the list of worlds (scripts/picture.mjs makes it):', unseen);
  process.exit(1);
}
