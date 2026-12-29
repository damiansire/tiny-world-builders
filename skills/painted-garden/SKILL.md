---
name: painted-garden
description: Build a small world on a web page that looks painted by hand and is seen from above, with a meadow of thousands of tufts that sway in the wind, where the hand pulls the ground up into hills or down until water comes in, and bridges, steps, lamps and plants appear by themselves. 2D canvas, no WebGL and no images. Use it when somebody asks for a garden or meadow builder, a cozy painted map, grass that moves with the wind or with the mouse, terrain to sculpt by dragging, or a top-down toy world. Not for tile maps, first-person views or real 3D.
---

# Painted garden

The person passes the mouse over the meadow and the grass lies down behind it. They take the ground, pull, and a
hill comes up under the grass. They pull down, and at some moment there is a pond. Nobody chose «water»: **the
ground is the only thing that the hand touches, and what is seen is what comes out of it.**

This skill teaches how to build that kind of world. The theme is yours: dunes with dry reeds, a coral bed that
moves with the tide, snow with ears of wheat under it, moss on a roof. Do not repeat green grass, pink trees and a
river unless somebody asks for them.

`meadow.js`, next to this file, has the hard part already solved: heights, pulling, the place under the pointer,
shores, tufts, wind, steps on the grass and which squares to paint again. It has no dependencies and draws
nothing. Copy it into the project, or rewrite it in its language.

## 1. Decide before writing code

Write these lines, and show them to the person if they are there:

- **What covers the ground** by thousands, and what makes it move.
- **What is under `level`**, and why it is nice to arrive there: water, fog, lava that glows.
- **One brush:** how a stroke looks, and three or four ramps of color, each from dark to light.
- **What the hand writes:** at most five or six kinds of thing. Each one is a tool.
- **What appears by itself:** at least five rules of the shape «when _this_ meets _that_, _something_ appears».
  One depends on the height of the ground, and one is a surprise.

## 2. Three layers that do not mix

```
what the hand wrote  →  what comes out of it  →  what is seen
lists, never edited     pure functions           canvas, no decisions
```

1. **Written.** `pulls: { x, y, by }`, `paths: { points }`, `houses`, `seeds`. A list is replaced by another one,
   never changed inside. That gives undo for free: a snapshot is the references to the lists.
2. **Derived.** `heights = f(pulls, houses)`, `shore = f(heights)`, `bridges = f(paths, heights)`,
   `grass = f(paths, houses)`, `plants = f(seeds, heights, grass)`. Each one is computed again only when what it
   read changes: signals with `computed`, or a `memo` that compares references.
3. **Seen.** It adds only what has no meaning: wind, light, sparkles.

The height of the grass is derived too. A path does not cut the grass: the grass is short **because** there is a
path. Take the path away and it is long again, with no code for that.

When two derived things meet (`dry(squares, heights)`), give back the list of before if it has the same things in it, or
each frame of a pull computes the whole world again.

## 3. Depth without 3D

```js
const ground = createGround({ half: 1200, cell: 12, squash: 0.8, lift: 0.64, level: -12 });
const heights = ground.pull(base, pulls, { loose }); // base: ground.field((x, y) => …) with hills from noise()
const sy = ground.seen(heights, x, y); // y - z * lift, and on the water its surface
const y = ground.under(heights, x, sy); // the other way: what place is under the pointer
const shores = ground.contours(heights); // closed lines of places: each point is seen at y - level * lift
```

- What is high is seen further up. That is all the projection. Hills as soft as these hide nearly nothing: if yours are
  steeper, what stands behind them and the blades that move there have to be skipped.
- **The ground is nearly from above, and what stands is drawn from the front**, with its feet at `(x, sy)`. The eye
  accepts it if every shadow goes to the same side.
- Circles on the ground are ellipses, `squash` as high as they are wide. Distances too: use `ground.distance`, or
  things get too close from the back to the front.
- Never look for the pointer with `y = sy + z * lift`: the `z` is the one of another place. `under` walks from the
  front to the back and stops at the first one that matches, so a hill wins over what it hides.
- What stands is touched where it is **seen**: its box around `(x, sy)`, the one in front first.

## 4. The same brush for everything

This is what makes it look painted, and it is decided by a few rules that nothing skips:

- **Ramps, not colors.** Eight greens from dark to light, and a place chooses its step: big soft patches of noise,
  plus small ones, plus the side of the hill. A color that is not in a ramp looks pasted.
- **Never a flat fill for the ground.** First cover it with big dabs of the brush, some 34 by 21 and one each 25 by 17
  (each one uneven, with a few hairs of another tone), dark ones first. Then come the tufts, that let some of it be seen.
- **Everything on the ground ends in grass.** Paint the paths, the shore and the squares, and **after** them the tufts
  that are closer to us. The ones at the border of a path lean over it. That hides every hard edge.
- **Water is dabs too**, a bit darker inside `contours(heights, level - 9)` and `level - 20`, and a thin light line at
  the shore. The bank that looks at us shows some earth.
- **One ink for what can be touched**: a dark line, always as thick, around houses, trees and people. The ground has
  no ink. So the eye knows what is a thing and what is a place.
- **One light.** Choose where it comes from, once: the lit side of a hill, the dark side of a wall and the direction of
  every shadow obey it.
- Every variation comes from `hash(place, seed)`, never from `Math.random()`: a square that is painted again has to
  come out equal, or its border is seen.

## 5. The meadow: thousands of tufts for almost nothing

It is a trick in three parts, and it needs the three.

**A. The whole meadow is one painted picture.** Make some 6 tufts, each a list of 8 blades `[x, y, dx, dy, width,
tone]`: feet spread over 21 units, points 15 to 28 units up, 4 wide, tones one step up or down. Draw an atlas with each
tuft in each tone and leaning to 5 sides. Painting the ground is stamping the atlas once for each place of
`createTufts`, from the back to the front. A frame only stamps the painted ground.

```js
function addBlade(p, x, y, dx, dy, w) {
  p.moveTo(x - w / 2, y); // wide below, a point above, curved to where it leans
  p.quadraticCurveTo(x - w * 0.42 + dx * 0.24, y + dy * 0.62, x + dx, y + dy);
  p.quadraticCurveTo(x + w * 0.5 + dx * 0.36, y + dy * 0.52, x + w / 2, y);
}
```

**B. The wind draws again only the blades that move, over the painted ones.** Not a wave through all the field:
patches that travel, with calm between them.

```js
// The tufts are on the ground and the view is on the drawing: a hill brings to the view what is further down.
tufts.inBox(x0, y0, x1, y1 + 150 * lift, (cx, cy, own) => {
  const touched = steps.touches(cx, cy); // somebody passed by some part of the cell
  if (!touched && gust(cx, cy, t) < 0.03) return; // most of the cells stop here
  for (const k of own) {
    const x = tufts.x[k];
    const push = gust(x, tufts.y[k], t) * (0.42 + 0.2 * Math.sin(t * 6 + x * 0.045)); // leans and trembles
    if (Math.abs(push) < 0.07) continue; // the painted one is enough
    for (const [bx, by, dx, dy, w, tone] of bladesOf(k))
      addMoving(shapes[tone], bx, by, ...bend(dx, dy, push, 0), w);
  }
});
shapes.forEach((shape, tone) => {
  ctx.fillStyle = ramp[tone];
  ctx.fill(shape);
});
```

- `bladesOf(k)` gives **the same list** as the atlas, with the lean, the size and the place where it was stamped. So a
  blade that begins to move leaves exactly from a painted one. If different code draws the two, the field blinks at the
  border of each gust.
- `addMoving` is `addBlade` with its foot in a point: both curves begin and end in `(x, y)`. The next row covers the foot
  of a painted blade and nothing covers this one: with the flat foot, the wind is made of bricks.
- One `Path2D` for each tone, and eight fills in all. Thousands of small fills is what makes it slow.
- Move one blade of each two, and from far one of each three and wider: the painted ones hide the difference.
- A bent blade shows a lighter tone, and from far that is what makes the wind visible. Each tuft at its own moment,
  `push > 0.25 + 0.65 * hash(k)`: with one number for all, the gust has an edge.
- The wind goes in a layer of its own, painted 30 times each second. In every frame, only the grass that something
  touches.

**C. Only what changed is painted again.** Changing one house cannot paint the meadow again:

```js
const dirty = createDirty(ground, { z: 0.3, path: 0.7, grass: 0.03 });
const path = distanceToPath.map((d) => Math.min(d, 30)); // further than this, a path changes no color
dirty.compare({ z: heights, path, grass: lengthOfGrass }); // when one of them is another
for (const box of dirty.take(view)) paint(box); // now, what is seen
for (const box of dirty.take(undefined, 9)) paint(box); // and nine squares more in each frame
```

- **Show it whole.** When `paint` takes more than a frame, paint the boxes in another canvas during some frames, and copy
  all of them to the meadow at once. Otherwise the change is seen arriving in squares. Only what the hand has just moved is
  painted in its place at once, as a sketch if it has to be.
- The boxes are pieces of the drawing. `paint(box)` clips to it and stamps **every tuft that touches it**, also the ones
  with their feet out of it: the length of the longest blade more on each side, and the height of the highest hill below.
- `compare` keeps each sample as it was **painted**, not as it was a moment ago. Compare with the frame before, and a
  slow drag changes everything without any step being big enough.
- **Put a limit to every distance.** A new path changes the distance to the nearest one in half of the world, and all of
  that would be painted again to look the same.
- Mark by hand what is not in a field: the stones of a square and of a door, the steps of a path. What is painted in one
  piece moves whole with the ground under its middle: mark all of it, where it was seen and where it is seen now.

**Who passes through the grass.** `createSteps(ground)` keeps how bent it is on the grid. Press it under the mouse,
under who walks, and under a house that is born, and add it to the push of the wind. When somebody stops in the
tall grass, stamp the few tufts that are in front over the feet: now they are _in_ the meadow and not over it.
A touch sends a ring that pushes the grass outwards while it grows: the cells that it crosses are `touched` too.

## 6. Pulling the ground

- The hand takes a place and keeps it: only **how far up or down it goes** matters, never where to. Once and a half
  what the hand moved, between some -78 and 120, in steps of 2.
- A pull is **one entry that is replaced while the hand moves**, not many small ones: `[...before, { x, y, by }]`.
- The paint follows at some 25 times each second, and the hand is not slowed down by it. While the hand pulls, paint a
  **sketch**: less dabs, and one tuft of each two. Keep its boxes, `mark` them when it lets go, and paint them whole.
- `loose` is 0 where the ground never moves: the border of the world, and what nobody can take away. The no is said when
  the hand goes down: «It holds a building». What the person made goes up and down with the ground.
- A house makes its own ground flat, and the pull goes before it. Then a house on a slope never floats, and it can be
  taken up with its hill.
- **Most of the hills are of dry ground: then the shores are the same.** Work them out again only when a sample that
  changed is under the water, or was, or is next to one that is. Of what a pull has to work out it is the biggest part,
  and it always looks at the whole garden.
- Water has no tool. Pulling down under `level` is digging a pond, and pulling up fills it.
- A bridge with no water under it goes away, a tree on the top becomes a pine. Do not prevent it: it is the best part.

## 7. The order of one frame

1. What is around the world, only when a corner of the screen is out of it.
2. The painted ground, only the piece that is seen.
3. The sparkles of the water, and the blades that move.
4. **The light, one small picture over all of it**: the shadows of what stands, the light and dark sides of the hills,
   the warm side of the world. At a third of the scale it is soft and costs nothing. Paint it again when something
   changes.
5. The mark of the tool on the ground.
6. What stands and who walks, mixed and sorted by the `y` of their feet. A bridge is two drawings, the rail of the
   back and the one of the front, and who crosses goes between them.
7. What flies: flags, smoke, petals, butterflies.
8. If you want it to look like a miniature, two blurred copies of the picture over the top and the bottom, a bit and
   then a lot. Blur in canvases of its own, some eight times smaller, one for each pass: a canvas that is drawn over itself
   has to be copied whole first, and on a phone that alone is half of the frame.

The shadows go over the grass and under what stands. Put all of them in one picture with one color and **then** give it
its transparency: two shadows that meet must not be darker.

For the light of the hills, compute one number for each sample, `slope · light`, minus how much a hill beside it covers
it, and put it **where the sample is seen**. When the ground moves, only the columns that changed, and the ones that their
shadow reaches.

## 8. Rules that work

| What is found                                     | What appears                                            |
| ------------------------------------------------- | ------------------------------------------------------- |
| A path has water under it                         | A bridge. If it ends there, a pier                      |
| A path climbs (more than 0.3 up for each unit)    | Steps                                                   |
| Three arms or more leave from the same place      | A square. With four, a fountain                         |
| A house has a path at hand                        | Flat stones to its door, and somebody moves in          |
| A house is over the water                         | A wooden floor under it, and the ground stays as it was |
| Two houses are close                              | Flags between them, two strings for each house          |
| A path is long                                    | Lamps, on one side and on the other                     |
| A seed is high, by the water, in it, or by a path | Another plant for each one                              |

- **Ask the same function for the preview and for the real thing.** The plant that is seen in the hand is `grow(seed)`,
  and the place where the house will be is the one that is written. Two copies of a rule never agree for long.
- A seed that is covered by a path is not deleted: it waits. When the path goes away, the plant comes back.
- Two paths that go together share a bridge: compare **their two ends**, not the middle, or a crossing path has none.
- Give each derived thing a **key made from what it comes from** (`path 3, bridge 1`): it says which one is new.
  That number changes when the path is cut or when water comes in before the bridge, and then the ones that nobody
  touched are born again. Know a bridge by its place, and move how much it had grown to its new key.
- The first time that a rule happens, say it in one short line, when the hand lets go: half a path is a pier.

## 9. The hand

- With no tool, the hand is already a toy: it combs the grass, trees drop leaves, water splashes. Start with it.
- One gesture is `begin`, `move`, `end`, and it belongs to the tool that began it. Take the snapshot at `begin`. If at
  the end the lists are the same ones, there is nothing to undo.
- Cancel with Escape, with another tool, with `pointercancel`, and with a **second finger**: it was a pinch. The first
  finger waits some 90 ms, or 9 pixels, before it does anything, and cancelling ends that wait too.
- A mouse that moves with no button down let it go out of the window: the stroke ends where it was.
- A fast hand sends few points. Walk the straight line between one and the next, also to comb and to erase.
- A house that does not fit slides to the nearest place where it does, up to its own width. Only then it says no.
- **Every no says why, next to the pointer**, and on a touch screen it stays a moment.
- **The eraser takes what is seen**: the one in front, and not the house behind that flower. A tap shakes: until the hand
  is some 18 pixels from where it went down it takes one thing, and then all that there was on its way.
- **What is written can always be erased.** A seed or a path that is whole behind a building says no, and what is left of
  a path behind a hill goes away with the rest: if the hand cannot get there, it stays for ever and nobody knows.
- What is left of a path keeps its points, and from which one of the whole path it begins: its lamps and the chance of its
  stones are counted from there. If not, a cut moves the lamps of the other side of the garden.
- Right button, arrow keys and wheel for the view. When it zooms, the place under the pointer stays there. Two fingers
  send two events in one frame: move the view in each one, not in the next frame.

## 10. Fluid with hundreds of things

- Paint first what is seen, and the rest little by little. The first frame cannot wait for the whole meadow.
- One picture for each kind of plant, 4 different ones of each, and one for each house. The list of pictures that are kept
  must never throw away one that was used in this frame, or it paints them all again each time.
- What is out of the view is not drawn: ask with the size of its picture, or a long bridge goes away with its middle.
- While the hand works, draw every frame. When nobody touches it, half of them. With `prefers-reduced-motion` there is
  no wind and what grows is already there, but the grass under the hand still answers.
- **Derive once for each frame, not once for each point** of the pointer: walk all its way, then write each list once.
  The eraser is the one that forgets it, because it asks what is left after each point.
- Count the frames that really arrive: with no graphics card, or in Firefox, the same blades cost far more. When
  they do not arrive, stop the wind first, and then paint with less pixels. The grass that is touched still moves.
- `devicePixelRatio` up to 2. The painted ground is one canvas of the size of the world: count its pixels, and lower its
  scale before a phone runs out of memory.

## 11. Before saying that it is done

- [ ] Look at one square of the ground that was painted again next to one that was not. No border may be seen.
- [ ] Look at the edge of a gust, close: no blade blinks when it begins to move or stops.
- [ ] Pull a hill **slowly**, let go, and look for pieces of grass that stayed where they were.
- [ ] Pull a pond under a path, a tree, a square and a house. Pull it up again.
- [ ] Fill it with houses and plants, and **measure the frames while the ground is pulled there**, which is the worst case,
      and on a processor four times slower.
- [ ] Undo until the beginning: it has to be exactly the first world.
- [ ] Forty clicks as fast as possible, a drag that leaves the window, another tool in the middle of a drag.
- [ ] A phone: one finger works, two move the view, and the hints fit.
- [ ] Look at a big picture of it. Say what does not look painted by the same hand, and fix it.

## What went wrong before

| What is seen                                    | Why                                                                |
| ----------------------------------------------- | ------------------------------------------------------------------ |
| A line of cut grass around what was built       | The tufts born under the box, that reach into it, were not stamped |
| Grass that floats over a pond after a slow pull | Compared with the frame before and not with what was painted       |
| The field blinks where the wind passes          | The moving blades and the painted ones are not the same list       |
| The pointer marks one place and works in other  | It used the bed of the water, or the height of another place       |
| It looks like a map with stickers               | The ground has ink, or the things have none                        |
