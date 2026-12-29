---
name: islands-by-the-hour
description: Give a world drawn on a 2D canvas an hour of the day that a person can move, where one number changes all the light - the colors, the side and the length of the shadows, sun beams, reflections, windows and lamps that turn on at night - without painting the drawings again. No WebGL and no images. Use it when somebody asks for a day and night cycle, a sunset, golden hour, a time slider, moonlight or lamps that light up in a canvas world, diorama, builder or game that exists or that has to be made. Not for a dark mode of a page, nor for real 3D lights.
---

# A world with an hour

The person moves a clock and the same place is another one: the shadows turn and get longer, the water takes the
color of the sky, and when it gets dark somebody turns on the windows. **The hand writes one number and all the
light comes out of it.**

The hard part is not to choose nice colors. It is to light a world that is already drawn, with hundreds of things in
it, **while the hour moves**. Painting everything again for each hour is too slow, and one dark layer over everything
looks like a dirty glass. This skill teaches what is between those two.

The world can be anything drawn with your own code: islands, a harbor, a street, a desk. The theme and the colors are
yours. `light.js`, next to this file, has the parts that are easy to get wrong: the mix of the hours, the shadows, the
layers that light a picture, and the turns. Copy it, or rewrite it in another language. It is a module: open the page
from a local server, not from the disk. **If the world is new, skip section 11. If it is already drawn, start there.**

## 1. Decide before writing code

- **Where the light is.** Put the sun **behind** the world, on the screen, and let it be seen: the edges of the things
  shine, the shadows come towards us, and there are beams. With the sun at our back everything is flat.
- **Four to six hours** that are worth seeing, each one with a name. They must not look like each other: if noon and
  morning are only a bit lighter or darker, one of them is not needed.
- **What turns on** when it gets dark, what color it gives, and what only exists at night: there is the surprise.
- **The first hour.** Begin with the most beautiful one, not at noon.

## 2. One number, and the rest is computed

```js
const hour = signal(18); // the only thing that the hand writes
const step = computed(() => Math.round(hour() * 20) / 20);
const light = computed(() => day(step())); // all the colors and strengths of that hour
const falls = computed(() => fall(light().from, light().lean, light().long)); // the shadows
const lamps = computed(() => (light().lampsA > 0.3 ? houses() : [])); // who has a halo and a pool of light
const fireflies = computed(() => (light().lamp === 'moon' ? besideThePlants(plants()) : []));
```

- **`step` is what makes it possible.** The clock moves with `hour`, and everything that has to be lit again with
  `step`, which changes 20 times in an hour. Nobody sees the difference, and most frames have nothing to do.
- No part of the drawing asks «is it night?» on its own. It reads `light()`, or a line like these. Without signals, a
  `memo` that compares what it read is the same. Undo does not change the hour: nobody built it.

## 3. The light of an hour is a row of a table

Choose by eye the light of each of your hours, and mix the two that are around the one you need.

```js
const day = createDay(
  [
    {
      h: 18,
      lamp: 'sun', // who gives the light
      from: [120, -300], // where it is, on the screen of the world
      discA: 1, // how much of it is seen in the sky, with its glow
      sky: ['#4a3f94', '#a05a9c', '#f08a78', '#ffc27a'],
      tone: ['#ffdca8', '#a084b8'], // what looks at the light, and what looks away
      ground: '#ffd9a0',
      edge: '#ffe6a0',
      edgeA: 0.9,
      shadow: '#5a4a9c',
      shadowA: 0.7,
      lean: 0.0012,
      long: 0.62,
      water: '#ffb48a',
      waterA: 0.5,
      beam: '#ffd890',
      beamA: 0.9,
      lampsA: 0.25, // how much the lamps and the windows give
    },
    // …the same names in each one
  ],
  { sets: 400, faded: { discA: 0, shadowA: 0, beamA: 0, edgeA: 0, tone: ['#a8a0d0', '#a8a0d0'] } },
);
```

- The colors of the drawings are **multiplied** by `tone` and `ground`. White leaves them as they are, so the hour when
  the drawings were painted is almost white. **A shadow has a color**, more or less the opposite of the light: purple
  at sunset, blue at noon.
- **The night** is a blue that still has light in it (some `#7f8fd6`), never gray, that only makes it dirty. `beamA` is
  near 0 and `edgeA` half of the one of the sunset, or the moon looks like a sun and the roofs, snowy.
- **When the sun changes for the moon, the light jumps to another place**, and all that looks at it would turn at once.
  `createDay` hides the jump. The one that goes sinks as much as `sets`, and the one that comes rises from there. In
  the middle, `faded` leaves the world with **no sun and no moon in the sky**, no beams, no shadows and no lit side (two
  equal colors in `tone`). What is soft and always there cannot go away: the gradient of the ground, the dark of what
  is far, which side of the clouds shines. It goes around `light.middle`, that never jumps. Leave two hours or more
  between the last key of one and the first key of the other. Midnight is not an end: 25 is 1.

## 4. Nothing is painted again: it is lit again

Sort all that is drawn into these four. Each one has its own way:

| What                                        | How it gets its light                                              |
| ------------------------------------------- | ------------------------------------------------------------------ |
| Things that stand: houses, trees, lamps     | A picture in its own colors, and layers over it: `relight`         |
| The ground, which is big and does not move  | Its picture, multiplied by a **light map** painted apart           |
| What is painted in each frame: people, rope | Each color goes through the light before the canvas has it: `tint` |
| The air: beams, haze, the glare of the sun  | A small map of the whole world, stamped big at the end             |

So a drawing never knows that there are hours, and one that you add tomorrow is lit from the first day. **It has no light
of its own**: no dark side, no shadow at its feet. If the world was already drawn with them, paint those always with the
same constant color, and leave it out when you make the picture:

```js
const g = tint(canvas.getContext('2d'), (color) => (color === SHADE ? 'transparent' : color));
drawHouse(g); // the same function as always
```

For what is painted in each frame, the change is `times(color, mix(...light.tone, 0.4))`. Keep each result until the light
changes, and leave the ink of the outlines as it is: it holds the drawing.

## 5. A thing with light

**Light many at once, and never one by one.** Each layer needs another canvas, and a phone takes longer to go to one and
come back than to draw. So the pictures that are lit in the same frame go together, in a sheet:

```js
const now = light(), // the two of section 2
  at = step(),
  late = new Map(); // one for each kind of thing and side that is seen, and that is late
for (const thing of seen) {
  const side = sideOf(now.from, thing.x), // -1, 0 or 1
    key = [thing.kind, side].join();
  if (lit.get(key)?.at === at) continue;
  const { c, shines } = pictures[thing.kind];
  late.set(key, { key, c, shines, thick: 4, toward: towardSide(side, now.from) });
}
for (const sheet of onSheets([...late.values()])) {
  const out = freeContext(sheet.w, sheet.h); // yours: of a canvas that nobody is using
  relight(out, sheet, now, [flat, rim]);
  for (const { key, c, x, y } of sheet.places)
    lit.set(key, { at, canvas: out.canvas, x, y, w: c.width, h: c.height });
}
```

`c` and `shines` are canvases, and `out`, `flat` and `rim`, contexts of others, that `relight` makes bigger if the sheet
does not fit. `onSheets` keeps all the fields that you give it, as `key`, but in another order, and `x` and `y` are the
place in the sheet. To stamp one:

```js
const { canvas, x, y, w, h } = lit.get(key);
g.drawImage(canvas, x, y, w, h, left, top, w / k, h / k); // `k`: the pixels of a picture for each unit
```

When none of the pictures of a canvas is in use any more, it serves for the next sheet. Make them of a few sizes only
(256, 512 or 1024 on each side), or the ones that come back serve for nobody. If only a few are left in one, light them
again in another one.

The order of what it does is what matters:

1. **Copy** its picture, in its own colors.
2. **Multiply** by a gradient that goes from the light (`tone[0]`) to the other side (`tone[1]`).
3. **Add the edge** that looks at the light: the shape, minus the same shape moved a bit away from the light. Two of
   them: a wide one, soft, with `screen`, and a thin one with `lighter`. This is what says «the sun is there».
4. **Add what shines**: the windows, the lamp. After multiplying, or the night turns them off.
5. **Cut** all of it with the first picture (`destination-in`), because multiplying and adding paint the empty part too.

What shines is the same drawing, with every color in black except the ones of the glass. And the glass has another color
when it is off, or at noon the windows look lit:

```js
drawHouse(tint(base, (color) => (color === '#ffe08a' ? '#74869c' : color))); // the context of `c`
drawHouse(tint(other, onlyLight({ '#ffe08a': '#ffcf6a' }))); // the one of `shines`, in the same place
```

- **Three pictures of each kind of thing are enough**: at the left of the light, under it and at the right. Not one for
  each house. Their `toward` is the one of the side, never the one of the first house that asked for it.
- So all the houses of a kind light up at once. If each one has its own hour, do not give `shines` to `relight`: stamp
  it over the picture with light, with `lighter`, only in the houses that are awake.
- **The size of a canvas is a whole number.** Make the one of the picture `Math.ceil(width * k)`, paint past the edge, and
  stamp it `c.width / k` wide. With `width`, a bright line is left at the right and at the bottom.
- The edge of a thin thing (a lamp post, a fern, a reed) is half as thick, or it is nothing but edge.

## 6. The ground with light

Paint the light that falls on it in another canvas **at half its size**: light has no detail. In this order:

1. The sides and the rock, from light on top to dark at the bottom.
2. Clipped to the ground, a big gradient around the light: the nearer, the more light.
3. The shadows.
4. At night, the pool of each lamp: a radial gradient inside `scale(1, 0.5)`, with `source-over`. All of them in this
   canvas, that is put only once: one by one over the ground, ten lamps burn it.

Then: copy the picture of the ground, `multiply` by that canvas made bigger, and cut with `destination-in`. After that
comes its edge, like the one of the things: `edges(rim, picture, sheet, color)`, where `picture` is a canvas and `sheet` is
`{ w, h, places: [{ c: picture, x: 0, y: 0, toward, thick }] }`.

**The shadow of a thing is its own picture, lying on the ground.** No second drawing:

```js
g.save();
lay(g, thing.x, thing.footY, falls(thing.x)); // sideways away from the light, and towards us
g.drawImage(thing.picture, thing.left, thing.top); // where it is painted when it stands on 0,0
g.restore();
```

- Draw **all of them in one canvas**, whole. Then `source-atop` with the color of the shadow, and only then put that
  canvas over the light, with `shadowA`. One by one, they get darker where they cross. With a color that hides all,
  `source-in` gives the same, but the browser goes to a hidden canvas to do it.
- Two pieces of ground at the same height have the same shadows: draw them once.
- Clip them to the ground, or they fall on the sky. A step of the ground has its own shadow and its own things.
- What lies on the ground has no shadow. What stands always has a faint flat stain under it, or without shadows it floats.
- One big plain is too much for a frame: cut it in tiles, and each one has its turn.

**Water** is not a color. Do not multiply it like the grass, or at sunset it looks like sand: use a tone nearer to white.
Over it put the color of the sky, some short waves, and what is behind it upside down at some 0.4, stretched and cut
by thin horizontal lines. At night add the column of each lamp that is near. Keep the shape of the water as a mask:
to clip by its curves in each hour is slow.

## 7. The air

All of it is soft, so make it at 1/7 of the size, for the **whole world and not for the view**: then moving the view costs
nothing. **Beams**, from the sun and stopped by what is in front of it:

1. A white glow around the sun. Take out some thin triangles that begin in it, always the same ones.
2. Take out the shapes of what covers it: the ground, the houses, the trees.
3. Smear it away from the sun. For each `f` of `smears()`, put it in another canvas with `copy` at 0.5, and over it, bigger
   (`f`) from the place of the sun, with `lighter` at 0.5: with `source-over`, half and half is not an average. Seven
   passes do what a hundred copies do.
4. Multiply it by itself, so that the beams stay and the gray between them goes. Then give it its color with `source-atop`.

Add the haze and the glare of the sun to the same canvas, and put it over the world with `screen`. Under it goes one more
map, even smaller, with `source-over`: **the dark of what is far from the light**, which makes the light look like light.

What shines on its own goes after the air: halos (one round picture for each color, bigger or smaller), fireflies and the
sparkles of the water. With `screen`, that never burns; `lighter` only for what is weak and does not overlap.

## 8. The order of one frame

The sky (gradient, stars, sun or moon, clouds with their edge lit). The world, from the back to the front, as before it
had hours: where it stamped a picture, it stamps the one with light. The dark of what is far, and the beams. Halos,
fireflies, sparkles. At the end the mark of the tool, in its own colors: it is not in the world.

## 9. Fluid while the hour moves

When `step` changes, everything is old at once. **Do not light everything in that frame.**

- **While the hand builds, the hour is the same: light only the box that changed.** Keep, for each piece of ground, the
  boxes of the shadows, the reflections and the pools of light that it was lit with. The new box is the one that was
  painted, and all the ones that are only in one of the two lists. Clip to it every canvas that you use, two pixels bigger in
  the ones that are stretched, and as wide as the edge of light if there is an edge in it. Choose what to leave out with
  what is really cleared, that is a bit more than the box: if not, something loses a strip of its light at the border.
- **What the hand has just built is lit now.** What is old only because of the hour waits for its turn, with the light
  of a moment ago. Nobody sees that a tree at the back is 3 minutes late.
- **One job in each frame, in a round:** half of the things that are late, the sky, one big piece of ground or some small
  ones, the air. Two of them in the same frame and the hand feels it. All of them are at most some frames late. Half is
  `Math.max(12, Math.ceil(late.size / 2))`: rounded down, the last one never gets its turn. Count the late ones before you ask
  `createTurns` for them.
- **What will be missing is lit with the others.** When the sun leaves its place to the moon, all the things change of
  side at once, and none of them has that picture. Before drawing a frame, look at what was stamped in the last one.
- **The ground goes after what it reflects**, and `createTurns` does not know it. When its turn comes, light first the
  things that are on it, together.
- What moves on its own, as somebody who walks, is drawn again every 33 ms, also when the world is drawn at 60.
- **The turn is for the one that has waited longest** (`createTurns`), not for the first of the list: while the hand
  does not stop, the first ones would be lit all the time and the last ones never. With `rest`, the ones that have just
  been lit wait some frames before they are lit again.
- **The goal**, with hundreds of things: 60 frames in a second on your computer, also while the hour is dragged. On a real
  phone whose screen shows 60, more than 40 while it is dragged, and no frame late when nobody touches it. A slower
  processor does not say it: what takes long is the work of the graphics card.

**Memory is the other limit**: a picture with light is as big as the one without it, and a phone that has no more gives no
context for the next canvas. So only what is seen, or about to be, has a copy with light. The masks and the maps are cut
to what they cover, with less detail when the view goes near. To work, two big canvases for the ground, and `flat` and
`rim` for the sheets, are enough. When the hour stops for a while, give back the ones to work on and the ones that nobody
uses, never the ones with a picture that is seen. In all the ones that you let go, set `canvas.width = 0`: if not, their
memory comes back much later. `relight` gives them a size again.

## 10. The clock

- **The clock shows the hour without reading it**: an arc painted with `light().sky`, the same sky as in the world, and
  the sun or the moon on it. Next to it, the name of the hour and its digits.
- **Give more room to the hours that change more.** From noon to four almost nothing happens; sunset needs half of the
  arc. Use a table from the hour to the place, and the same one backwards.
- Marks at the hours that are worth seeing. A tap near one goes there, in about a second; a drag follows the finger. And
  a button that lets time go by, until the hand takes the clock.
- For the keyboard it is a slider: `role="slider"`, `aria-valuetext` with «Sunset, 18:00», arrows, Home and End. If the
  arc ends at midnight, the keys go on until dawn.
- With `prefers-reduced-motion`, a tap goes there at once.

## 11. Only for a world that is already drawn: how to give it hours

Each step leaves it working:

1. Write a `step` that never changes and a table with one row, all in white. Nothing should look different.
2. Take the baked shade out of the drawings, and give the shadows back with `lay`.
3. Send the pictures of the things through `relight`, then the ground through its light map, then `tint` for the rest.
4. Look for what was left with its own colors: go to midnight, and all that is still bright is that.
5. Write the other rows, that is only choosing colors. Then the lamps, the air and the clock.

If it also has to live without hours, its drawing **receives** what gives it light: by default, one that does nothing.

## 12. Before saying that it is done

- [ ] A picture of each of your hours, big, one beside the other. Each one has to be another place.
- [ ] Go slowly through the whole day, midnight included, and stop at the two changes of sun and moon: look at the
      shadows, at the sky and at which side of the things is lit. Nothing jumps, and no disc appears at once.
- [ ] At night, look for anything that does not have the light of the night: people, ropes, water, the far things.
- [ ] Build something at sunset. In the same frame it has light, shadow and reflection, and it stops the beams. Undo it:
      its shadow goes too, and the hour does not change.
- [ ] Fill it with hundreds of things. **Measure the frames while the hour is dragged**, which is the worst case, on a
      real phone. Without one, say that it was not measured. Then let go: in less than a second everything has the
      same hour.
- [ ] Go as near as the view can, and add up the pixels of all the canvases, also while the hour is dragged. Once all of
      them were lit, dragging it again makes hardly any new one.
- [ ] The clock with the keyboard, and with a finger on a phone. There, the world is framed over the bars.

## What went wrong before

| What is seen                                      | Why                                                              |
| ------------------------------------------------- | ---------------------------------------------------------------- |
| The night is a gray layer over everything         | One dark rectangle, instead of multiplying each thing by a color |
| A square of light around each house               | The cut with the first picture is missing, or it is not the last |
| All the light turns at once in the evening        | The sun changed for the moon, and something was not faded        |
| Dragging the hour is slow, but standing still not | Everything is lit again in one frame, or a drawing is painted    |
| Some things stay in another hour                  | Nobody asks for a frame while they wait for their turn           |
| The beams go through a new house                  | Their map was only made again when the hour changed              |
