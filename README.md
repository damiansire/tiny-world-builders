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
  Code follows. Each world has one in [`skills/`](skills), which teaches how to build that kind of world,
  not how to copy the same drawing.

## Worlds

| Play                                                                                                                                                                  | World               | Skill                                                      | Code                                                                      |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------- | ---------------------------------------------------------- | ------------------------------------------------------------------------- |
| [<img src="public/worlds/floating-islands.webp" width="220" alt="Play Floating Islands">](https://damiansire.github.io/tiny-world-builders/floating-islands)          | Floating Islands    | [`skills/floating-islands`](skills/floating-islands)       | [`worlds/floating-islands`](src/app/worlds/floating-islands/engine)       |
| [<img src="public/worlds/islands-by-the-hour.webp" width="220" alt="Play Islands by the Hour">](https://damiansire.github.io/tiny-world-builders/islands-by-the-hour) | Islands by the Hour | [`skills/islands-by-the-hour`](skills/islands-by-the-hour) | [`worlds/islands-by-the-hour`](src/app/worlds/islands-by-the-hour/engine) |
| [<img src="public/worlds/isometric-village.webp" width="220" alt="Play Isometric Village">](https://damiansire.github.io/tiny-world-builders/isometric-village)       | Isometric Village   | [`skills/isometric-village`](skills/isometric-village)     | [`worlds/isometric-village`](src/app/worlds/isometric-village/engine)     |
| [<img src="public/worlds/curved-horizon.webp" width="220" alt="Play Curved Horizon">](https://damiansire.github.io/tiny-world-builders/curved-horizon)                | Curved Horizon      | [`skills/curved-horizon`](skills/curved-horizon)           | [`worlds/curved-horizon`](src/app/worlds/curved-horizon/engine)           |
| [<img src="public/worlds/one-tap-town.webp" width="220" alt="Play One Tap, One Town">](https://damiansire.github.io/tiny-world-builders/one-tap-town)                 | One Tap, One Town   | [`skills/one-tap-town`](skills/one-tap-town)               | [`worlds/one-tap-town`](src/app/worlds/one-tap-town/engine)               |
| [<img src="public/worlds/inside-the-house.webp" width="220" alt="Play Inside the House">](https://damiansire.github.io/tiny-world-builders/inside-the-house)          | Inside the House    | [`skills/inside-the-house`](skills/inside-the-house)       | [`worlds/inside-the-house`](src/app/worlds/inside-the-house/engine)       |
| [<img src="public/worlds/pop-up-book.webp" width="220" alt="Play Pop-up Book">](https://damiansire.github.io/tiny-world-builders/pop-up-book)                         | Pop-up Book         | [`skills/pop-up-book`](skills/pop-up-book)                 | [`worlds/pop-up-book`](src/app/worlds/pop-up-book/engine)                 |
| [<img src="public/worlds/painted-garden.webp" width="220" alt="Play Painted Garden">](https://damiansire.github.io/tiny-world-builders/painted-garden)                | Painted Garden      | [`skills/painted-garden`](skills/painted-garden)           | [`worlds/painted-garden`](src/app/worlds/painted-garden/engine)           |
| [<img src="public/worlds/curved-sea.webp" width="220" alt="Play Curved Sea">](https://damiansire.github.io/tiny-world-builders/curved-sea)                            | Curved Sea          | [`skills/curved-sea`](skills/curved-sea)                   | [`worlds/curved-sea`](src/app/worlds/curved-sea/engine)                   |
| [<img src="public/worlds/spinning-planet.webp" width="220" alt="Play Spinning Planet">](https://damiansire.github.io/tiny-world-builders/spinning-planet)             | Spinning Planet     | [`skills/spinning-planet`](skills/spinning-planet)         | [`worlds/spinning-planet`](src/app/worlds/spinning-planet/engine)         |

## Take a skill

Each folder of `skills/` works alone. In any world, the **Skill** button asks what yours is about and writes what to
tell your agent. For a world of pirates it is this:

> Copy the folder https://github.com/damiansire/tiny-world-builders/tree/main/skills/floating-islands to my
> skills folder. Then use that skill to make me a little world of pirates.

By hand, for Claude Code: clone this repository and copy `skills/floating-islands` to `~/.claude/skills/`
(`%USERPROFILE%\.claude\skills\` on Windows).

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
