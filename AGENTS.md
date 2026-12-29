# AGENTS.md

Guide for agents, and people, that change this repository: an Angular 22 app where each page is a small
world to build by hand, and the skills that teach how to make one.

## Map

| Folder                     | What it has                                                                                                 |
| -------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `src/app/kit/`             | What every world shares: bars, tools, undo button, notices, labels, arrows, and mounting and unmounting it  |
| `src/app/drawings/`        | Drawings that more than one world can use                                                                   |
| `src/app/worlds/<world>/`  | One world: `world.ts` (what the kit needs), `texts.ts` (what it says) and `engine/` (its model and drawing) |
| `src/app/worlds/worlds.ts` | The list of worlds. The routes come from it                                                                 |
| `skills/<world>/`          | The skill of that world, to be copied alone                                                                 |

## Rules

- **The kit does not know any world, and a world does not know the page.** They only meet in `World` and
  `Frame` (`src/app/kit/world.ts` and `frame.ts`).
- **A world leaves nothing behind.** After `destroy()` there is no animation frame, listener, timer or
  canvas of it. `worlds.spec.ts` checks all of it in every world, except the timers. Every listener takes the
  signal of one `AbortController`.
- **The hand writes signals and the rest is `computed()`.** If something has to appear by itself, it is a
  pure function in `derivar.ts` and one line in `mundo.ts`, never something that a tool adds.
- **A notice shows a real line of code.** They are in `engine/avisos.ts`, and `npm run lint` fails when one of
  them is not in `engine/mundo.ts`.
- **2D canvas only.** No WebGL and no 3D library. What does not change is kept as a picture and stamped.
- **Measure it full.** A world is tried with hundreds of things in it before it is called done.
- What the page says goes in `texts.ts`, in English and in Spanish.
- Comments, commits, documentation and the kit are in English. The names inside `engine/` and `drawings/`
  are in Spanish, because they come from
  [Angular Signals, the adventure](https://github.com/damiansire/angular-signals-adventure): keep them
  that way inside the same engine.
- The modules of the skills are part of an engine written again to work alone. What is fixed in one is looked for in
  the other:
  - `floating-islands/ground.js`: `suelo.ts`
  - `isometric-village/iso.js`: `iso.ts` and `contorno.ts`
  - `one-tap-town/board.js`: `reja.ts`, `tablero.ts` and `contorno.ts`
  - `pop-up-book/paper.js`: `campo.ts`, `camara.ts` and `giro.ts`
  - `painted-garden/meadow.js`: `suelo.ts`, `contornos.ts` and the numbers of `pasto/`
  - `islands-by-the-hour/light.js`: `color.ts`, `luz-del-dia.ts`, `derivar.ts`, `alumbrar.ts`, `pliegos.ts`, `tenir.ts`,
    `talleres.ts`, `estampas.ts`, `encendidas.ts`, `isla.ts` and `aire.ts`
  - `curved-horizon/barrel.js`: `mapa.ts` and `camara.ts`
  - `inside-the-house/dollhouse.js`: `proyeccion.ts`, `derivar.ts`, `cabe.ts` and `fachada/abrir.ts`
  - `curved-sea/ball.js`: `esfera.ts`, `camara.ts`, `trazos.ts`, `orden.ts`, `red.ts`, `contornos.ts`, `levantar.ts` and
    `suelo.ts`
  - `spinning-planet/globe.js`: `vector.ts`, `malla.ts`, `region.ts`, `camara.ts`, `giro.ts`, `apuntar.ts`, `trazo.ts`,
    `volumen.ts`, `orden.ts` and `fotos.ts`
- No number that nobody regenerates goes in the documentation.

## Smooth on a phone

A step of the hand costs what changed, and not what there is in the world. The code only asks for a drawing, and the
graphics card makes it later: the time of the code tells little, and a computer hides the rest.

- **Only what changed is painted again.** A picture is kept with what it was painted with, to know which box of it is
  another one. That box also holds the shadow, the reflection and the light of what changed. It is cleared in whole
  pixels, and all that touches it is painted again inside of it, also what did not change.
- **What decorates and never ends does not ask for every frame.** With nobody touching it, a world draws half of them.
- **The pictures that are taken in one frame go in one sheet.** To go to another canvas and come back costs as much as many
  drawings. With some empty pixels around each one: when it is stamped, the ones beside its edge are looked at too. And a
  canvas is never drawn over itself: it is copied each time.
- **`source-in` and `destination-in` go to a hidden canvas and come back.** With a color that hides all, `source-atop`
  gives the same as `source-in` without going. What cannot be avoided is done once for a whole sheet.
- **What gets old all at once takes turns:** one job in each frame, in a round, and the oldest one first.
- **Hundreds of stamps never go inside a clip with the shape of something.** Inside a rectangle of whole pixels they can.
  Nor has each thing its own shape to be cut with: it goes in columns of whole pixels. And what is cut with the same shape
  goes together, in one clip.
- **Shapes of one color go in one path,** all turning the same way, unless one hides the ink of another from some side: then
  they go one by one, the farthest first. Big ones are not piled up to see only their edges: the edge is drawn.
- **What is left to paint when a gesture ends goes in parts,** one in each frame, and is shown when it is whole. What changes
  meanwhile is painted in both pictures. The first time, if there is nothing to show meanwhile, it goes at once: the parts
  together are more work.
- **A test compares it with the slow way:** in parts and all at once, one by one and together, from many sides, and
  interrupted in the middle. It has to be seen to fail when what it looks at is broken: a smaller box, or all the
  shapes together.
- **It is measured on a real phone:** when the world opens, at rest and with each gesture, empty and full. The two versions
  go one after the other, with gestures that the page makes by itself. `Tracing` of the DevTools protocol, through
  `adb forward`, tells how long `CrGpuMain` works. The pull request says so when it was not measured. And somebody looks at
  the pictures: a change can be faster, pass every test and leave a house out.

## Adding a world

1. Its folder in `src/app/worlds/<world>/`, with a `World` in `world.ts`.
2. One entry in `worlds.ts`, with its name. The route, the start page, the page and its
   address on GitHub Pages come out of it.
3. Its skill in `skills/<world>/`, and its row in the README. `npm run lint` fails without the skill,
   because the page offers it. Try it with an agent that sees nothing but that folder and builds a world
   with another theme: what it had to guess is what the skill is missing.
4. Its pictures for the start page and the README. With the app running,
   `node scripts/picture.mjs http://localhost:4200/ <world>` makes all of them in `public/worlds/`.

## Before a pull request

On your computer, only what the change touches. `--include` takes a spec or a folder:

```bash
npx ng test --watch=false --include <spec>
npx eslint --max-warnings 0 --no-warn-ignored <files> && npx prettier --check --ignore-unknown <files>
```

The module of a skill has its test in `scripts/` (`node --test scripts/<module>.test.mjs`), and a notice or a
skill has its check (`node scripts/check-notices.mjs`, `node scripts/check-skills.mjs`).

Everything together runs on GitHub Actions, on the branch: open the pull request as a draft, wait with
`gh pr checks --watch`, and mark it with `gh pr ready` when the checks are green. If one is red, only that
part is run on your computer to fix it.

`main` only takes pull requests, merged with rebase, so every commit has to work alone. Commits follow
[Conventional Commits](https://www.conventionalcommits.org/) with the area as the scope: `kit`,
`drawings`, `skills`, `ci`, or the short name of a world, as `islands`.
