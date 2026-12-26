<div align="center">

<a href="https://damiansire.github.io/tiny-world-builders/">
  <img src="public/preview.jpg" width="820" alt="Islands that float in a purple sky, with rope bridges between them, houses with gem and mushroom roofs, a river that falls to the void and a square with a fountain.">
</a>

# Tiny World Builders

**Build a tiny world by hand and watch the rest of it appear by itself.**

### [▶ Play it now](https://damiansire.github.io/tiny-world-builders/)

</div>

Drag, and land grows out of the void. Take a path over the edge and a rope bridge hangs there. Bring a
river to the border and it falls. Nothing costs anything and everything can be undone.

This repository has two halves:

- **Worlds to play with**, each one with its own way of drawing and building a small place.
- **Skills to make your own.** A skill is a folder with instructions that a coding agent such as Claude
  Code follows. Each world gets one that teaches how to build that kind of world, not how to copy the
  same drawing. They go in `skills/`, one folder for each world.

## Worlds

| World            | Play                                                                      | Code                                                                |
| ---------------- | ------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| Floating Islands | [Open](https://damiansire.github.io/tiny-world-builders/floating-islands) | [`worlds/floating-islands`](src/app/worlds/floating-islands/engine) |

## How it works

The hand only writes a few signals: strokes of land, strokes of water, paths, houses and seeds. All
the rest is `computed()` from them. No code says «add a bridge»: a bridge is what comes out when a path
crosses a place without ground.

```ts
const suelo = computed(() => amontonar(tierra()));
const islas = computed(() => separar(suelo()));
const colgantes = computed(() => cruces(camino(), suelo()));
```

When something appears by itself, the page shows the line that made it. Those lines are the real ones,
from [`mundo.ts`](src/app/worlds/floating-islands/engine/mundo.ts). The names of the engine are in
Spanish because it was born in [Angular Signals, the adventure](https://github.com/damiansire/angular-signals-adventure).

Everything is drawn on a 2D canvas, without WebGL and without images: the pictures are code too.

## Run it

```bash
npm ci
npm start
```

It needs the Node version of [`.nvmrc`](.nvmrc). The tests run in a headless Chromium: the first time,
`npx playwright install chromium --only-shell`, and then `npm test`.

## License

[MIT](LICENSE)
