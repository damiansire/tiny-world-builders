---
name: floating-islands
description: Build a small world on a web page where the hand draws land over a void and everything else appears by itself, such as cliffs, hanging bridges, waterfalls, stairs, plants and neighbours. 2D canvas with fake depth, no WebGL and no images. Use it when somebody asks for a floating islands builder, a cozy or toy world editor, a sandbox where you paint land and it reacts, a diorama to build by hand, or a game map made with strokes instead of tiles. Not for tile or grid maps, nor for real 3D.
---

# Floating islands

The person drags and land grows out of nothing. They take a path over the edge, and a bridge hangs there
although nobody asked for a bridge. That is the whole toy: **the hand writes very little and the world answers
with a lot.**

This skill teaches how to build that kind of world. The theme, the shapes and the colors are yours: whales
that carry villages, ice over a dark sea, rooftops over fog. Do not repeat purple sky, green grass and gem
houses unless somebody asks for them.

`ground.js`, next to this file, has the ground already solved: strokes, shore, pieces, contours. It has no
dependencies. Copy it into the project, or rewrite it in its language.

## 1. Decide before writing code

Write these five lines, and show them to the person if they are there:

- **The void:** what is under everything, and why falling into it is not sad.
- **The ground:** what it is made of on top, what is seen on its side, and how it hangs there.
- **What the hand writes:** at most five or six kinds of thing. Each one is a tool.
- **What appears by itself:** at least five rules of the shape «when _this_ meets _that_, _something_
  appears». One must need two tools together, and one must be a surprise.
- **Who lives there,** and what makes them come.

If a rule only says «the tool puts the thing», it is not a rule. It is a stamp.

## 2. Three layers that do not mix

```
what the hand wrote  →  what comes out of it  →  what is seen
lists, never edited     pure functions           canvas, no decisions
```

1. **Written.** Lists of strokes (`{ points: [[x, y, radius]…], sign, … }`), and of things placed on a point.
   A list is replaced by another one, never changed inside. That gives undo for free: a snapshot is the
   references to the lists.
2. **Derived.** `bridges = f(paths, ground)`, `plants = f(seeds, ground, water)`. Each one computed again only
   when what it read changes: signals with `computed`, or a `memo` that compares references.
3. **Seen.** The drawing asks the derived layer and adds only what has no meaning: swaying, sparks, shadows.

The test: load the lists of a saved world and everything has to be there, the bridges included. If something
is missing, some tool added it by hand.

## 3. The ground is a field, not a polygon

Keep a grid of numbers: more than 0 is ground, less is void, 0 is the shore. A stroke adds a capsule to it
with a **smooth union**, so two islands that touch melt into one, and with `sign: -1` it bites. The islands
are the closed contours of that field. Joining, splitting and holes need no code of their own.

```js
const ground = createGround({ x0: -2000, y0: -1500, x1: 2000, y1: 1500 });
const pileLand = ground.createPile(); // one for each kind of stroke, always the same one
const pileWater = ground.createPile({ rough: 0.35, join: 26 }); // a thin brush, a calmer shore
const field = ground.sweep(pileLand(strokes)); // only piles the strokes that are new
const islands = ground.pieces(field); // [{ line, holes, box, area }], the front one last
ground.at(field, x, y); // how far inside, up to 60: use it for every «is there ground here?»
ground.toGround(field, x, y); // the direction of the nearest ground, or null if it is far
ground.fits(x, y); // false near the end of the world
```

- The shore gets noise, or everybody sees the circle of the brush.
- Water, paths and terraces are more fields. «Near the water» is `at(water, x, y) > -40`.
- The world has an end. The land that gets there finds a shore, and the tool asks `fits` to say why it stops.
- `sweep` takes out the crumbs and the pinholes that a bite leaves. Without it, a house can stand on ground
  that nobody sees, and a bridge can hang over solid grass.
- The stroke that the hand is drawing is piled whole in each frame. When it has some 100 points, begin another
  from its last point, with `follows: true`: without that, the smooth union leaves a lump where they meet.
- Nothing random at draw time. Every variation comes from `hash(place, seed)`. **Take the place, not the
  index in the list:** with the index, all the rocks change each time an island grows a little. The points of
  the shore slide with each stroke, so round their place first: `hash(floor(x / 33), floor(y / 40), seed)`.

## 4. Depth without 3D

One line projects everything. The ground is flat and seen from above at an angle:

```js
const K = 0.56; // a circle on the ground is an ellipse this much lower
const toScreen = (x, y, z = 0) => [x, y * K - z]; // y goes to the front, z goes up
```

- **Things stand up, they do not lie down.** Paint paths, squares and water inside `scale(1, K)`. Draw houses,
  trees and people straight, with their feet at `toScreen(x, y, z)`.
- **A box** is its front, plus a side and a top that go up and to one side: one unit of depth moves
  `(0.42, -0.36)` on the screen. Use the same numbers and the same side for the light everywhere.
- **From the pointer to the ground** you undo it: `y = (sy + z) / K`. Try the terrace first, because it covers
  what is behind it, and take away how far the island is floating at this moment. On the wall of a terrace
  neither is right: send it to the foot. A tool that paints an area keeps the level where it began, and also how far
  that place was from the pointer: without it, a stroke that begins on a wall jumps behind the edge.
- **One light.** Choose where it comes from, once. The lit edge, the dark faces and the shadows obey it.

**The cliff** is what makes it float. Only the part of the shore that looks at us has one: there, the normal
points down on the screen. Go on a bit past the sides, or the ends of the island look cut. From each point of the shore go down in rings, and join them in flat faces:

| Ring                                   | 0   | 1    | 2    | 3    | 4    | 5   |
| -------------------------------------- | --- | ---- | ---- | ---- | ---- | --- |
| How far down, from 0 to the full depth | 0   | 0.15 | 0.38 | 0.62 | 0.83 | 1   |
| How far to the center, sideways        | 0   | 0    | 0.05 | 0.17 | 0.36 | 0.6 |
| How far to the center, backwards       | 0   | 0    | 0.03 | 0.08 | 0.17 | 0.3 |

- The full depth is `58 + 0.21 * sqrt(area)`, and it is smaller at the two ends of the island: multiply it by
  `0.5 + 0.5 * sqrt(1 - u * u)`, with `u` from -1 to 1 across its box, and by some slow noise (a period of
  about 120).
- If two joined islands make the bottom fold over itself, go inwards by the normal of the shore, averaged
  over some points, and not only to the center.
- Each face has one tone: where it looks, how far down it is, and some `hash`. Sort the faces by `y`.
- Stroke all the outlines first and fill afterwards, so only the silhouette keeps the ink. Then comes a strip
  of earth, and on top the grass that hangs over it. The cliff inside a hole goes before the top.

**A terrace** is a second field, a step up (`z = 60`), with a straight wall.

- Cut it to the land, a bit inside: `terrace[n] = min(terrace[n], land[n] - 26)`, or a bite leaves a piece of it
  in the air.
- Somebody will bite its middle. `pieces` gives each pit in `holes`: draw it, or a house in there stands lower than
  what is seen. Through its mouth there is the ground of the island, and the wall at the back.
- All the terraces have the same height, so a wall is never in front of a top. Paint the walls of all the edges
  together, the ones of the pits too, sorted by the `y` of their edge; then the tops, with their holes. It is also
  right for a terrace that stands in a pit.
- The smallest terrace can be smaller than the smallest island. Then give the same size to both functions:
  `sweep(terrace, 3400)` and `pieces(terrace, 3400)`.
- It covers a strip of ground behind it, `60 / K` units deep: at its back, and at the front edge of a pit. What stands
  in that strip would be drawn on top of the terrace. Cut it in thin columns, each one down to the first edge that is
  lower than `y * K - 60` in that place. Falling water is the same, from the place where it begins. Clip to rectangles
  of whole pixels: a clip with another shape for each thing, in each frame, makes a phone slow. Stairs are in the
  picture of the island: there the shape can be the exact one, only for the ones that have a terrace before them.

## 5. The order of one frame

From the back to the front, and the islands sorted by their front edge:

1. The sky. It moves less than the world when the view moves.
2. For each island: its ground picture (cliff, top, water, paths, shadows), its falling water, and the bridges
   **whose front island is this one**. Before that, the front island would cover them.
3. On it, what stands and who walks, mixed and sorted by `y`. Somebody who walks behind a tree must be hidden
   by it.
4. The mark of the tool.

The shadows of one level of an island go in **a single path with one fill**, all with the same winding, or
their overlaps become holes. If each
has its own fill, they get darker where they meet. Clip them, the water and the paths to the shape of the island.

Each island floats with its own rhythm, some pixels up and down. **A bridge is drawn between where its two
islands are now**, and who crosses it stands at the height of its boards: one function gives the height of
the bridge at `s` from 0 to 1, and both use it.

An island that grows is a new object for the program and the same one for the person. Match the new islands
with the ones before (one contains a point that is inside the other) and keep their rhythm, or they all jump
with each stroke.

## 6. Rules that work

Take a path, walk it every 8 units and ask the fields:

| What is found                                 | What appears                                       |
| --------------------------------------------- | -------------------------------------------------- |
| No ground, and ground on both sides           | A hanging bridge                                   |
| No ground until the end of the path           | A pier, short                                      |
| Water, and ground under it                    | An arched bridge                                   |
| The field of the terrace changes sign         | Stairs, if there is room in front                  |
| Three or more arms around a crossing          | A square. With four, a fountain                    |
| The path passes near the door of a house      | Somebody moves in, and the chimney starts to smoke |
| Water where the shore of an island looks down | It falls                                           |

- What a seed becomes depends on where it fell: in the water, near it, on a terrace, by a square.
- What is already there moves aside. Nobody has to clean flowers to put a house.
- Two paths side by side share one bridge. Without that, a trembling hand makes a pile of them.
- Two paths cross where their steps are less than some 9 units apart. They also cross, in a T, when one ends less
  than 34 units from the other: move that end onto the other path. Most squares are born like this.
- An arm of a square is a piece of path that gets 90 units away from there. Join the crossings that are closer
  than 130 into one.
- Water falls where a point of the shore that looks at us is inside the water field, before that field is cut
  to the shape of the land: after, it is 0 there.
- Give each derived thing a **key made from its place**, rounded. That is how you know which one is new, to
  make it grow, and which one was already there.
- The first time that a rule happens, say it in one short line, when the finger goes up. Half of a bridge is a
  pier, and during the drag it would be announced as one. If the audience programs, show the real line
  of code that did it.

## 7. The hand

- The world changes **while** the finger moves, not when it goes up.
- What the hand draws trembles. Smooth a path when you write it, but keep its real last point, or it stops
  short of the other island.
- Something has to erase, and undo is not enough: a tool that cuts a path or a river in two where it touches,
  and takes a house or a plant away. Cut the points that the path has: sampling and smoothing on each step
  moves what nobody touched. After it takes something, nothing more until the hand goes some pixels away, or
  a click that trembles takes the tree and the path behind it too.
- One gesture is `begin`, `move`, `end`, and it belongs to the tool that began it. Take the snapshot at
  `begin`. If `end` says that nothing was made, or the gesture is cancelled, go back to it.
- Cancel with Escape, with another tool, with `pointercancel`, and with a **second finger**: it was a pinch,
  not a stroke. When one of three fingers goes up, the two that stay are another pair: measure them again.
- A fast hand sends few points. Walk the straight line between one and the next, some pixels at a time.
- On an edge (some 30 units to each side of the shore), the direction of the drag decides: outwards grows,
  inwards bites. Wait for some 12 units of drag to know. The brush goes behind the pointer, by a third of its
  radius or more, so that the edge is what the hand is pulling.
- Outside the land, ask `toGround` which way is inwards, and if it says null that is no edge. Do not use the
  slope of the field: it remembers the shore of what was bitten away, and the drag would go backwards.
- Show what is going to happen before the click: the ring of the brush, the house half transparent.
- **Every no says why, next to the pointer:** «Not enough land», «There is water». On a touch screen it stays
  a moment, because nobody moves the finger to make it go away.
- Do not let the land under a house be bitten. Say that something is built there.
- Right button, arrow keys and wheel for the view. On touch, two fingers and buttons on the screen.
- Start with a small world already built, never with an empty sky. The first drag should have something to
  join.

## 8. Fluid with hundreds of things

Do this from the beginning. It is hard to add later.

- **One picture for each island** with all that does not move, painted again only when its signature (a number
  made from its shape and what is on it) changes. A frame only stamps it.
- **When its shape is the same, paint again only the box that changed.** A path that grows changes its last stones,
  and an island is thousands of strokes. Compare what was painted with what there is now, join the boxes of what is
  not in both, clip the same canvas to it (in whole pixels), clear it, and paint skipping what does not touch it. Each
  thing needs its box with everything that sticks out: grass, sand, ink. In the middle of the grass, the rock and the
  shore can be skipped whole. Test it: painted in steps and painted at once have to be the same picture.
- **One picture for each kind of thing** (each tree, each house by its size and floors). Paint at the scale of
  the view, and again when a zoom ends, not during it. Meanwhile, stretch the old one.
- **A budget for each frame:** some 9 ms to paint again what changed, the nearest first. A big island that
  changed its shape takes longer than that alone: then wait three times what it took before painting it again, and fill the new
  land with a flat color until its picture arrives.
- Put a limit to the size of a picture, about 11 million pixels, and to `devicePixelRatio`, 2. Phones run out
  of memory without a warning. Use the big canvases again instead of making new ones.
- Do not draw what is out of the view.
- When nothing happens, draw half of the frames. With `prefers-reduced-motion`, nothing sways.
- **Derive once for each frame, not once for each point.** A fast hand gives several points between two frames.
  Keep them, walk them all in the next frame, and ask the big lists only after the last one.
- Cut the search: houses by blocks, and the sides of a line by rows. Asking all the houses for each flower is
  what breaks it.

## 9. It has to be able to leave

Mounting gives back a `destroy()` that stops the frame, the listeners (one `AbortController` for all), the
timers and the subscriptions, and takes the canvases out. Nothing lives in `window`.

## 10. Before saying that it is done

- [ ] Fill it: draw until no more houses fit, with hundreds of plants. **Measure the frames while a path is
      drawn there**, which is the worst case, and on a processor four times slower.
- [ ] Undo until the beginning: it has to be exactly the first world.
- [ ] Join two islands, bite one in two, make a hole, and arrive at the end of the world.
- [ ] A path from a terrace to another island, over a river.
- [ ] Bite the middle of a terrace, and take a path, a river and a tree down there. Then undo it.
- [ ] Forty clicks as fast as possible, a drag that leaves the window, another tool in the middle of a drag.
- [ ] A phone: one finger draws, two move, and the hints fit.
- [ ] Look at a picture of it, big. Say what the worst part is, and fix it.
- [ ] Mount and destroy it twice: no frame keeps running.

## What went wrong before

| What is seen                                   | Why                                                         |
| ---------------------------------------------- | ----------------------------------------------------------- |
| Everything on an island jumps at each stroke   | The variation came from the index and not from the place    |
| The bridge is cut by the island in front       | It was drawn with the island of the back                    |
| It is fluid until it is full                   | Something is laid or searched again in each frame of a drag |
| Undo leaves a bridge behind                    | A tool added it, instead of a rule                          |
| The pointer marks one place and draws in other | The terrace or the floating was not taken away              |
| The canvas stays blurry after a zoom           | The pictures were never painted again at the new scale      |
