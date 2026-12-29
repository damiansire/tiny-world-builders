---
name: spinning-planet
description: Build a tiny round planet on a web page that turns with the hand and is built on by hand, like land, water, paths and houses over a whole ball, with things that stand away from its middle and hide behind the rim. 2D canvas, no WebGL and no images. Use it when somebody asks for a little planet to build on, a globe that spins with a drag, a world with no edges, an orbit view without a 3D library, or a toy planet with houses all around. Not for real maps of the Earth, for a flat or tile world, nor for scenes that need perspective, textures or a free camera.
---

# Spinning planet

The person drags the sky and a whole world turns. They begin a path, get to the edge, and the planet goes on
turning under their hand until the path bites its own tail. **There is no end of the map: that is the toy.**

This skill teaches how to build that kind of world. The theme, the shapes and the colors are yours: a planet of
ice, a ball of yarn, a cheese with mice. Do not repeat purple space, green grass and gem houses unless somebody
asks for them.

`globe.js`, next to this file, has the ball already solved: the grid, the turns, the camera, the areas that
close along the rim, and the frame of what stands up. It has no dependencies. Copy it into the project, or
rewrite it in its language.

## 1. Decide before writing code

- **What it is made of,** and what is seen where the ground goes down.
- **How big things are.** A planet looks tiny because its houses are huge: a house of 100 units on
  a radius of 600. With a smaller house, it is only a map.
- **What the hand writes:** four or five kinds of thing. Each one is a tool.
- **What appears by itself:** at least five rules of the shape «when _this_ meets _that_, _something_ appears».
  One of them must need the whole planet: a road that goes all the way round.
- **What is on the other side** when somebody arrives there for the first time. Never nothing.

## 2. Three layers that do not mix

1. **Written.** The level of each cell, the cells with a path, the houses, the seeds. Each one is replaced by
   another, never changed inside: a snapshot for undo is only their references.
2. **Derived.** `water = f(level)`, `bridges = f(path, water)`, `plants = f(seeds, level, water)`. Computed
   again when what they read changes: signals with `computed`, or a `memo` that compares references.
3. **Seen.** It depends on the turn, so it is worked out in each frame. **The turn is not part of the world:**
   if a derived thing reads the camera, the whole planet is computed again sixty times a second.

## 3. The ball

Use `createGrid(4)`: an icosahedron with its triangles cut in four, 2562 cells. Not latitude and longitude:
their cells become slivers at the poles, and somebody will build there.

```js
const grid = createGrid(4);
const camera = createCamera(600); // the radius, in the units of your drawings
grid.at(place); // the cell of a direction
grid.neighbours[c]; // six, in order. Twelve cells of the whole planet have five: never write «6»
grid.rings(c, 2); // the cells at 0, 1 and 2 steps: a brush
const lake = outline(grid, (c) => +water.has(c)); // rings for `traceArea`
```

- **A place is a direction,** `[x, y, z]` of length 1. Distances are angles times the radius. What is halfway
  between two places is `between(a, b, t)`, never a plain average.
- **There is no north.** «To the right of» needs a tangent: `tangent(place, towards)` gives where a thing looks,
  and `cross(place, front)` its right hand.
- Everything that asks «is this near that?» walks the neighbours, or compares `dot(a, b) > cos(d / radius)`.
- **A house is bigger than a cell.** It fits where its cell and the six around it are dry, at the same level and
  with nothing on them, and the tool of land says no there. Otherwise a corner hangs in the air.
- **A path goes through cells in zigzag.** Draw it through points that were moved towards the middle of their
  neighbours on the path, and put on those same points whatever walks on it, its bridges and its steps.
- **No ring is special on a ball,** so «all the way round» needs a rule: without the path, two pieces of the
  planet are left, and each one has a fifth of it or more. A ring around a hill does not count. Other paths that
  cross the ring leave only small pieces: join them again, the smallest first, until two are big enough. Each one
  goes with the neighbour that it touches most, and with a big one only when it has no other: otherwise many
  rings are lost. The way is the shortest ring between those two, and it does not matter how wide the path is.
- A stroke of the mouse is walked over the ground, with `between`, some 10 units at a time. A fast hand leaves
  gaps otherwise.

## 4. It turns, and it never jumps

Keep the turn as **one quaternion**, and add small turns to it, always seen from here: `camera.carry(from, to)`.
With two angles (yaw and pitch) the planet gets stuck at the poles, and there the hand goes one way and the
ground goes another.

- **The ground goes with the hand.** On `pointerdown` keep `camera.ball(x, y)`. On each move, `carry` that point
  to the new `ball(x, y)`. It is not «so many degrees for each pixel»: what you took stays under your finger.
- **Past the rim** there is no ball under the hand, and the square root of a negative number turns the planet
  into nothing. `ball` goes on there, slower and slower, with no step. That is why the sky works too.
- **When it lets go,** the planet keeps the push of the last 90 ms, and slows down by itself. If the hand had
  stopped before letting go, there is no push. A new press stops it.
- **The wheel** changes the size and then does `carry(before, after)` with the ball under the pointer in both
  moments. Use the ball, not the hill: between a hill and the ground beside it there is a jump. While a hand
  holds the planet, the size changes under that hand: keep its pixel, and after each step of the wheel take
  `ball` there again.
- **Two fingers** do both things at once: their middle carries the ground and their distance is the size. When
  one goes up, take the planet again with the ones that stay, or it jumps. Also with three: the pair is
  another one.
- **Going back home** is `blend(turn, home, t)`. Offer it with a button as soon as home is past the rim.

**A stroke that gets to the edge turns the planet.** When the pointer is in the last tenth of a side of the
screen, or near the rim (the z of its `ball` below 0.38: on the rim itself it is 0.32), turn slowly so that this
point goes to the middle, and call the tool again with the same pixel: there is new ground under it. In the sky
`pick` gives null, and there the stroke goes on with `camera.toPlanet(camera.ball(x, y))`. Turn only when the
hand has come nearer to the edge than it was at the beginning. Without that, a stroke that begins near the edge
turns under the first click.

## 5. Drawing it

There is no perspective: it is seen from very far away. That is what makes everything else cheap. One place goes
to one pixel with a matrix of nine numbers, `camera.project(place, height)`, and its `z` says the rest: above 0
it is in front, near 0 it is on the rim, below 0 it is on the other side.

**Areas** (seas, forests, terraces, paths) are rings of points. Cutting them with the rim is the hard part, and
`traceArea` does it: the points that are behind go to the rim, and are joined along it. It has a trap: an area
that covers the point exactly behind us comes out inside out, and the sea fills the land for one frame. The
function finds out if the middle of the disc is inside, and puts it right. Do not replace it with a clip: try an
area bigger than half of the planet first. For a line along a shore use `traceShore`, or the rim gets a line
too. The circle of floor under a building is an area as well: skipping it because its middle, or one of its points,
is behind makes it vanish while half of it is still in sight.

**Steps of ground.** Height 0 is the ball itself, and it is the lowest ground. Each higher level is the area of
the cells that high or higher, traced with a bigger radius: `traceArea(ctx, camera, level2, 74)`. Paint one
whole level and then the next one. Water is a hole in the ball: its area in the color of the bank, and then,
clipped to it, the same area some 11 units lower.

- The wall between two levels joins the same outline at both radii. The inside is on the left, so a piece from
  `a` to `b` (both in the view) looks at us when `cross(b - a, b)[2] > 0`.
- **A hill does not end at the rim.** The top of its far side is still seen over it. Before the ball, paint the
  walls and the top of the rings with z between 0 and -0.6, without pushing them to the rim. Otherwise a whole
  hill is gone in one frame.

**Things stand away from the middle,** like pins on a ball. Do not draw them upright on the screen:

```js
const f = stand(camera, house.place, house.front, height);
if (f.front[2] > 0) {
  ctx.setTransform(...wall(f, [-50, 0, 40], 'right')); // the front wall, 40 units before its middle
  ctx.fillRect(0, 0, 100, 80); // plain 2D from here on: windows, doors, a sign
}
```

- Three axes, six faces. A face is seen when its axis comes towards us, `f.up[2]`, `f.front[2]` and
  `f.right[2]`, or its opposite. In a box, never more than three.
- Up goes with y: a text on a wall is upside down until you flip it with `scale(1, -1)`.
- What is round around its axis (trunks, towers, crowns) is drawn upright along `f.up`, and its base is an
  ellipse as flat as `|f.up[2]|`. From above, a tree is a circle over its foot. Look at it from there too.
- A dome of radius `a` and height `c` is that ellipse and, over it, half of another one that goes up `hypot(c *
cos, a * sin)`, where `sin` is `f.up[2]`.
- **Shadows** lie on the ground: the ellipse of the foot, another one moved away from the light, and the two
  lines that touch both. All of them go in one path with one `fill()`, or they get darker where they meet. In
  the night there are none.
- The line of ink does not go through the matrix: come back to `setTransform(1, 0, 0, 1, 0, 0)` before
  `stroke()`, or the lines get thin on the sides.
- **One light, and it does not turn with the planet.** Then there is a day and a night, and to turn is to see
  the sun set. The tone of each face comes from where it looks _in the view_, `dot(camera.toView(front),
light)`. Round it to some 30 steps and remember the strings: mixing colors in each frame is slow.

**The order of a frame,** from the back to the front:

1. The sky, painted once.
2. What is past the rim but tall enough to peep over it (`inOrder(…).behind`). Without this, trees pop up. A
   hill that peeps too, with the shade of the night on it: the one of the ground does not get there.
3. The ground, with all that is flat on it: water, paths, shadows.
4. What stands (`inOrder(…).front`), sorted by how near it is. Somebody who walks goes in the same list. What
   floats flat on the water goes before all of them, or a lily comes out over the planks of a bridge.
5. The mark of the tool goes between 3 and 4.

**A hill hides what is behind it,** but it is painted before everything that stands. From the foot of each
thing go some steps towards us, over the ball, each one shorter than a cell and until the line is over the
highest hill: near the rim that is far away. If there is ground higher than that line, the thing is behind
that level. Paint it before that level, inside step 3. Ask the same question before letting a click touch it,
and before painting its grass. If the night is a shade over the whole ground, paint what is hidden there as if it
were day, or it gets dark twice, and make the shade go past the rim until the highest roof on the highest hill.
Somebody who walks cannot be in that picture: draw them in step 4, but first on a small canvas of their own, and
erase there (`destination-out`) the hills in front, tops and walls. Only the ones nearer than their feet, or the
hill behind them erases them too. Stamping the ground again over them would take away the grass and the trees
that are already painted. Their shadow is not drawn while the feet are hidden. What moves by itself and is tall
enough to show over the hill, as a fountain, goes the same way, or it stops when the planet does. So does, at
night, what has a light: in the picture of the ground the shade falls on the lamp too. A bridge is long: ask for
its two ends and its middle, from the foot of its posts, and let the hand touch only the planks that are seen. And
the glints of the water are painted over the ground: leave out the ones that a hill hides.

## 6. The hand

- From the pixel to the ground, the highest level first: `camera.pick(x, y, heightAt, [118, 74, 36, 0])`. It
  walks along the line of sight, because most of what is seen of a hill near the rim is its wall: asking only
  each height, a click on it falls on the ground behind, or in the sky. For `pick` water is also height 0, though
  it is drawn lower: with a height below 0 it gives `null`, and water cannot be touched. Houses are tapped by what
  is seen of them, from the front to the back.
- With an empty hand, a drag turns. With a tool, it builds on the planet and turns from the sky. The right
  button and two fingers always turn. A roof past the rim has only the sky behind, and it is not the sky: ask
  first what stands there, or its label says one thing and the click does another.
- The world changes **while** the finger moves. The first finger waits some 90 ms, or 9 pixels: it may be the
  first of two. Cancel the stroke with Escape, with another tool, with `pointercancel` and with a second
  finger. To cancel is also to forget that wait, or the tap is done later with the new tool.
- **A button can go up where the page does not see it.** When the mouse moves with `event.buttons === 0` in the
  middle of a stroke, it ends at the last place that was known, not where the pointer came back.
- Show what is going to happen before the click, with a circle **on the ground** and not on the screen: near the
  rim it gets flat, and it teaches that the world is round. Every no says why, next to the pointer.
- A tool of land goes up from how the ground was **before the stroke**. Otherwise going back over a hill makes
  a tower. If it grows while the hand stays, it goes on with the first cell: the ground that went up leaves
  another one under the pointer.
- **A click shakes.** Until the pointer is some 5 pixels away from where it went down, 14 with a finger, the
  stroke is still on its first place. Otherwise one click erases two things. An eraser that waits some pixels
  before the next thing has to count also how far the ground has gone: at the edge the planet turns under a hand
  that is still.
- **What is touched is what is seen in front,** whatever it is. If each tool asks only for its own kind, a click
  on a tree erases the house behind it.
- **Tell only what is new.** Compare the cells that each thing takes before and after, and not how many there
  are nor a name made with its first cell: a path cut in two has two bridges, and none of them appeared. After
  erasing, tell nothing, nor what was still waiting to be told. If a notice says why something grew, check
  that this is the reason.
- Undo everything has to give exactly the first world. Do not undo the turn.

## 7. Fluid, also while it turns

When it turns everything changes at once. This is the worst case, and the usual one.

- **At rest nothing is drawn twice.** The ground is one picture. Each thing that stands is another one. A frame
  only stamps them.
- **While it turns, the old pictures still serve.** Without perspective, a flat picture seen from a bit
  further round is the same picture times a 2×2 matrix. Keep `{ m, scale }` of `camera.view` when you take
  one, and lay it with `ctx.setTransform(...relay(camera, then, place), x, y)`, with its foot at the pixel
  where the foot is now. In each frame take only some of them again, the oldest first. After some 15 degrees
  the corners of an old one are visibly out of place, so with `n` things and a turn of `a` in this frame,
  `n * a / 0.26` of them are enough; stop too when some 3 ms have gone. The ones that move by themselves (flags,
  smoke, water) have no picture: draw them. Neither has what is so near that its picture would be huge: do not
  count those in the `n * a / 0.26`, or they use it all and the others are never taken again.
- **All the pictures of a frame go in one sheet.** To go to another canvas and come back costs a phone as much as many
  drawings. Choose which ones first, find a place for each box in rows, draw all of them in one canvas, and keep for each
  thing its sheet and its box. Let a sheet go when nobody uses it any more. As the time cannot be looked at in the
  middle, remember how long one takes, and choose as many as fit, rounded up: a sheet with only one takes nearly as long
  as one with some, and it would never be known that more fit. What is so near that it has no picture is not in that
  average, and the ones that are missing go first and use the time of the others.
- **The first pictures** are all missing at once. Take them during some frames with only the sky, before the
  planet comes in, and with the camera already where its entrance begins.
- **Something long** (a bridge, a pier) is cut in pieces, each one with its own place. With one place in its
  middle, it disappears when that is past the rim, and it is painted before or after a hill all at once. They are
  short enough when, with the middle of one on the rim, its two ends still show outside of the ball.
- When it stops, go on until all of them are new.
- Work the outlines out when the world changes, never when it turns, and once in each frame even if the stroke
  went over ten cells. One cell that goes up changes the outline of one level: compare the cells of each level
  with the ones before, and trace only that one again. While it turns fast, use half of their points: nobody
  can tell.
- Grass goes in one path for each color and distance, not one for each blade.
- Leave out early what is on the other side: one product, and half of the world is gone.
- The camera works in the pixels of the canvas, with a `devicePixelRatio` up to 2: multiply the pointer by it.
  Nothing sways with `prefers-reduced-motion`, and it does not go on turning by itself.

## 8. It has to be able to leave

Mounting gives back a `destroy()` that stops the frame, the listeners (one `AbortController` for all) and the
timers, closes the pictures and takes the canvases out. Nothing lives in `window`.

## 9. Before saying that it is done

- [ ] Turn it to the twelve corners of the icosahedron and build there.
- [ ] A sea over more than half of the planet, turned all around. No flash in any frame.
- [ ] A hill with a tree behind it and a house behind the rim: turn slowly, and nothing pops.
- [ ] Drag from the middle to the sky and back, without letting go. Throw it. Stop it with a tap.
- [ ] One stroke of path all the way round, without letting go.
- [ ] Fill it with houses and trees. **Measure the frames while it turns,** also on a processor four times
      slower.
- [ ] Forty clicks as fast as possible, another tool in the middle of a drag, a drag that leaves the window.
- [ ] Undo until the beginning: it has to be exactly the first world.
- [ ] Look at a picture of it from above a house, from its side and on the rim. Say what the worst part is, and
      fix it.

## What went wrong before

| What is seen                                         | Why                                                                         |
| ---------------------------------------------------- | --------------------------------------------------------------------------- |
| A stroke dies in the sky                             | There is no ground under the pointer there: it goes on along the rim        |
| A pier with no shore, a path over water with no wood | The rule looked for two shores: ask that every wet cell of a path has wood  |
| Something half grown stays like that                 | It grew behind a hill, in a picture that was only taken when the view moved |
| It never rests again after a tap                     | The shake was only forgotten when it was painted, and the thing was erased  |
