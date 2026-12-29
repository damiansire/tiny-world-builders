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
- **On a phone, a clip, another canvas and each separate fill have a price.** Hundreds of stamps never go inside a clip, a
  canvas is never drawn over itself, and what the hand changes is painted again only where it changed.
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
  - `islands-by-the-hour/light.js`: `color.ts`, `luz-del-dia.ts`, `derivar.ts`, `alumbrar.ts`, `tenir.ts`, `talleres.ts`,
    `estampas.ts`, `encendidas.ts`, `isla.ts` and `aire.ts`
  - `curved-horizon/barrel.js`: `mapa.ts` and `camara.ts`
  - `inside-the-house/dollhouse.js`: `proyeccion.ts`, `derivar.ts`, `cabe.ts` and `fachada/abrir.ts`
  - `curved-sea/ball.js`: `esfera.ts`, `camara.ts`, `trazos.ts`, `orden.ts`, `red.ts`, `contornos.ts`, `levantar.ts` and
    `suelo.ts`
  - `spinning-planet/globe.js`: `vector.ts`, `malla.ts`, `region.ts`, `camara.ts`, `giro.ts`, `apuntar.ts`, `trazo.ts`,
    `volumen.ts`, `orden.ts` and `fotos.ts`
- No number that nobody regenerates goes in the documentation.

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

```bash
npm run lint && npm run format:check && npm test && npm run build
```

`main` only takes pull requests, merged with rebase, so every commit has to work alone. Commits follow
[Conventional Commits](https://www.conventionalcommits.org/) with the area as the scope: `kit`,
`drawings`, `skills`, `ci`, or the short name of a world, as `islands`.
