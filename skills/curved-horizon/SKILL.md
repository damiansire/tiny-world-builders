---
name: curved-horizon
description: Build a small world on a web page that curves away like a rolling log, where roofs and treetops come up over the horizon as you turn it, and where the person raises terraces, water, paths and houses by hand while bridges, stairs, waterfalls and neighbours appear by themselves. 2D canvas, no WebGL and no images. Use it when somebody asks for a curved or rolling horizon, a tiny planet to walk on, a cozy town builder on a log or barrel world, or a tile world that does not look like tiles. Not for a planet that is seen whole and round, nor for real 3D.
---

# Curved horizon

The world is flat for the program and round for the eye. It is rolled on a barrel that turns under whoever
looks at it: what goes away gets smaller, leans, and sinks behind the line, its foot first and its roof last.
That sinking is what makes it a place and not a map.

This skill teaches how to build that kind of world. The theme is yours: a whale that swims under a village, a
loaf of bread with a bakery on top, the back of a sleeping dragon. Do not repeat green hills, a river and gem
houses unless somebody asks for them.

`barrel.js`, next to this file, has the camera already solved: from the world to the screen, the horizon, and
from the pointer back to the ground. It has no dependencies. Copy it into the project, or rewrite it in its
language. It is an ES module: a page that imports it needs a local server, and does not open with a double click.

## 1. Decide before writing code

Write these five lines, and show them to the person if they are there:

- **What the barrel is,** and what is behind the horizon: the sky is a third of the screen.
- **The steps:** what the ground is made of on top, and what its walls are.
- **What the hand writes:** five or six kinds of thing. Each one is a tool.
- **What appears by itself:** at least five rules of the shape «when _this_ meets _that_, _something_
  appears». One must need two tools together, and one must be a surprise.
- **Who lives there,** and what makes them come.

If a rule only says «the tool puts the thing», it is not a rule. It is a stamp.

## 2. Three layers that do not mix

```
what the hand wrote  →  what comes out of it  →  what is seen
lists, never edited     pure functions           canvas, no decisions
```

1. **Written.** One number for each cell (its level), a mask for each thing that is painted by cells (water,
   paths), and a list of what is placed (houses, seeds). Change a copy and replace the old one. That gives undo
   for free: a snapshot is the references.
2. **Derived.** `water = flow(springs, level)`, `bridges = crossings(paths, water)`. Each one computed again
   only when what it read changes: signals with `computed`, or a `memo` that compares references.
3. **Seen.** It adds only what has no meaning: wind, smoke, shadows.

The test: load a saved world and everything has to be there, the bridges included.

## 3. The barrel

```js
const barrel = createBarrel({ width: 3200, depth: 2200 }); // cells of 50, some 64 x 44 of them
barrel.look({ u, v, zoom, W, H }); // when the view or the size changes
const p = barrel.project(u, v, h); // { x, y, s, c, n, k, d }, always the same object
```

`u` goes to the right, `v` away from us, `h` up. `project` gives everything that a drawing needs:

| It gives | What it is                                          | What it is for                                      |
| -------- | --------------------------------------------------- | --------------------------------------------------- |
| `x`, `y` | The pixel                                           |                                                     |
| `s`      | Pixels for each unit, there                         | The size of things, and of their ink                |
| `c`, `n` | Cosine and sine of its lean                         | What is at the sides stands outwards, as on a globe |
| `k`      | How flat the ground is seen: 1 from above, 0 beside | The height of a puddle, how much grass is needed    |
| `d`      | How far past the horizon                            | More than 0: only its top can be seen               |
| `f`      | How much of its height it has lost there, 0 to 1    | Nothing appears at once at the other end            |

- **Things stand up, they are not projected.** Take the point of their foot and draw them straight with
  `ctx.setTransform(s * c, s * n, -s * n, s * c, x, y + f * tall * s)`. Only the ground is projected point by point.
- **The ground goes through `clamp`.** Without it, an outline that crosses the horizon comes back down on the
  screen and fills it with a fold.
- **The numbers are a whole.** A smaller `radius` is a rounder and more toy-like world, but less of it is in
  sight. Below 40 degrees of `lean` it is a map, seen from above; over 60 there is almost no ground
  between the houses. Change one at a time and look.
- **Sizes that work** with cells of 50: steps of 30 to 56, a house as wide as one or two cells and some 60 high
  for its first floor, a person of 40. The zoom goes from 0.7 to 1.9.
- **The horizon goes down at the sides.** Paint the sky well below its line, or a flat band is left there.
- **The horizon does not move with the zoom.** `look` takes care of it: if it did, a zoom would feel like a fall.

**The world closes.** Going straight on you come back to the same place, so there is no edge to explain.
Every neighbour is asked with `mod`, every distance is the short way around, and everything that is drawn goes
through `near(u, v)`, which gives its turn that is in sight. `look` never goes so far that the same house is seen
twice at the sides. Give the world a `depth` of 1.6 times the `radius` and 500 more, at least: with less, the ground ends
before it gets to the horizon, or what is tall goes down there at once.

**What is tall is painted in two turns for a moment.** Its foot goes out below before its roof does, and then `near`
already gives the far side of the planet. While `v - depth` is more than `cam.v + cam.near - 640`, paint it there too: that is
enough for a house 300 high on a hill of 170. Do not make `behind` larger for it: that takes from the stretch where things
sink past the horizon, and they go down at once.

**Something long, as a pier, is all in the turn of the place where it stands.** Ask `near` once, there, and move all of
its points by the same turns. If each plank asks by itself, the ones that already went out below come back in the
middle of the screen, from the far side of the planet. The points nearer than `cam.from` stay at that depth.
It starts to be seen by its near end, while the place where it stands is still a turn further on: when that end is this
side of the horizon, paint it in that turn too. The same at the sides, with the view far away: what is wide is also painted one
`width` away, on the other side, when `width - |u - cam.u|` is less than `cam.side` and half of it.

## 4. A grid that nobody sees

Cells make the rules simple. The eye must not find them:

1. **Outlines and not tiles.** Take the cells of a terrace, a lake or a path, and walk their edge into a closed
   loop. Put a point in the middle of each side too, move it some units inwards, and average each point with
   its two neighbours three or four times (1, 2, 1).
2. **Push every point** with `wave(u, v)`. It is the same push for the same place, so two outlines that touch
   still touch, and it closes with the world. Houses, trees and the pointer live in the same pushed ground.
   Lakes go in 2 to 4 units and paths 4 to 8, so that there is a bank. A terrace, almost nothing.
3. **Join the points with curves** through the middle of each side (`quadraticCurveTo`).
4. **Two cells that only touch at a corner** are two loops. Choose the turn that closes each one, or the outline
   crosses itself and the fill turns inside out.
5. **Large stains of two more tones** over the grass, from some periodic noise, hide the rhythm that is left.

Nothing random at draw time: every variation is `hash(place, seed)`, and the place after `mod`. With the place
before `mod`, all the stones change when the planet goes around.

**Terraces.** Each level is the cells that touch and are _at least_ that high, so a hill of three steps is
three pieces, one on another. Each one has its outline at its height, and a wall below the sides of it that look at
us. Ask it on the screen and not on the map, side by side: with the outline at its height (`top`) and at the level
below (`foot`), the wall is seen where the foot falls outside of the ground on top. That is when, in the order of the loop,
`(top2 - top1) x (foot - top)` has the sign that it has at the nearest side. What stands at the sides of the planet leans
outwards, so there a hill hides its outer wall and shows the inner one. Cut the wall in flat facets, each with a tone that
comes from where it looks and from its place. Let the grass hang over the edge.

**Trace a window, not the planet.** A terrace or a river that goes all the way around has no edge that closes. Take
as many cells as the planet has, from `cam.from` on, and let the window jump two or three cells at a
time. A hole inside of a terrace is one more loop, that turns the other way: with the fill rule
`evenodd` or `nonzero`, it stays open.

## 5. The order of one frame

Four canvases, one on another. Each is painted only when it has to:

1. **The sky**, when the view moves.
2. **What is past the horizon**, the farthest first: houses, treetops and the walls of the terraces there. The
   next layer covers their feet. Nothing has to be cut. These walls are projected without `clamp`, and carry the
   same edge, ink and grass as the others, or they change when they cross the line.
3. **The plain**, up to the line: tones, water, paths, shadows. Then its rim, in ink.
4. **The terraces and all that stands**, from the back to the front.

The fourth is the hard one. Sorting by depth is not enough: a house _on_ a terrace goes after it, and one
_behind_ it goes before, although they can be at the same depth.

- Sort the terraces by their nearest row, the farthest first, and each one's own terraces right after it.
- For each thing, look at the cells in front of it, row by row, until not even the highest hill of the world would cover
  it: that can be ten rows. If one is higher than its foot and covers it (about `rise * steps > distance * k`), it is
  painted **right before that terrace**. If none does, after all of them. Things for the same terrace go sorted by `v`.
- Not always in its own column: the line to the eye comes to the middle, and at the sides of the planet the hills lean
  out. In each row, look at the column where that line passes.
- `distance` goes from its foot to the far edge of the cell that covers it, in units of the ground. Skip the
  terraces that go before the one it stands on: the grass under its feet would cover it.
- Ground that is rising goes in that same order, after what is behind it and before what it carries.
- **What is hidden cannot be touched.** Before a house or a plant answers to the pointer, look at which ground is
  seen there: if its terrace goes after that thing, the hand is on the hill and not on the house.
- What is hidden drags along what it covers further back, or a tree jumps in front of its house.
- Something long that goes over the horizon is painted twice: all of it with what is past the line, and with what stands
  this side, only as far as `horizonAt(u)`. With one place for all of it, a bridge disappears in one frame.
- A terrace that goes over the horizon has, this side, no wall nor ink for the part that is past the line: with `clamp`
  they would be left standing on it.
- What stands on something long, as a pier or a bridge, goes right after it, wherever its foot is. What comes out
  of a hole goes after the terrace that has the hole.

**Shadows are one stain.** Paint all of them opaque on a canvas of half the size, and stamp it once, half
transparent, over each piece of ground, cut to its outline. Two together are not darker. Each one is the picture of the thing in
one color, lying down with a skewed transform.

**One light.** Choose where it comes from, once. The lit facets, the dark side and the shadows obey it.

## 6. Rules that work

| What is found                                  | What appears                                                |
| ---------------------------------------------- | ----------------------------------------------------------- |
| Water beside a lower cell                      | It falls, and makes a pool below that looks for its way out |
| Path and water in the same cell                | A bridge if there is path at both ends. If not, a pier      |
| Path that changes level                        | Stairs, as wide as the path                                 |
| Nine cells of path in a square                 | A place to meet: a fountain, bunting, a lamp in each corner |
| A door with a path less than four cells away   | A trail to it, and somebody moves in                        |
| A path, and no other lamp close                | A lamp, never in front of a door                            |
| A seed by the water, on a hill, beside a house | Another plant. When the place changes, so does the plant    |

- Steps side by side with the same two levels are one, wider. Otherwise a wide river is four thin falls.
- Flowing water needs an order for its four ways (front first), and a cell that already has a way out does not
  look for another. If not, one spring floods the planet. When no neighbour is lower, it stays there: a pool.
- Stairs at the side of a hill are only seen if no nearer cell of that terrace sticks out. In the first world, put
  the paths where they come up from the front.
- For lamps, benches or anything spread along a path: give each cell a `hash`, and put one where no cell
  close by has a bigger number. Moving one path does not move the lamps of another.
- Give each derived thing a **key made from its place**. That is how you know which one is new, to make it
  grow, and which one was there.
- The first time that a rule happens, say it in one short line. If the audience programs, show the real line of
  code that did it.

## 7. The hand

- **From the pointer to the ground:** `barrel.pick(x, y, levelAt, { rise, most })`. It tries from the highest
  level down, so the wall of a terrace is that terrace. The ground that is seen is pushed, so the cell of a place
  comes from `barrel.unwave(u, v)`, both inside `levelAt` and with what `pick` gives back.
- **A stroke decides once.** Raise and lower only touch cells of the level where the stroke began. If not, one
  drag over a hill makes a tower.
- Lower than the plain is water: it is the only surprise that this tool needs.
- New ground rises in a third of a second, and what is under it stays low until it arrives. Draw those cells as a
  piece of their own, on its way up, and join them to the terrace when it ends.
- A fast hand sends few points. Walk the line between one and the next, and in a grid go one cell at a time
  and never in diagonal, or the river has holes.
- One gesture is `begin`, `move`, `end`, and it belongs to the tool that began it. Take the snapshot at `begin`.
  Escape, another tool, `pointercancel` and a second finger go back to it.
- **Every no says why, next to the pointer:** «Not on the water», «It would cover the path». On a touch screen it
  stays a moment, because nobody moves the finger to make it go away.
- **Turning is the toy.** Wheel (down comes nearer, with Ctrl it is the zoom), arrow keys, right button, two
  fingers. When it is let go it keeps turning and slows down: its speed by `exp(-4 * dt)`, and never more than
  2600 units in a second. The far ground moves faster under the hand than the near one: divide the drag by something that
  grows from 0.4 at the horizon to 0.9 at the bottom. While it goes fast, mark nothing under the pointer.
- The planet arrives turning when the page opens, for less than two seconds. The first touch ends it.
- Start with a world already built, with something on the horizon at the first look.

## 8. Fluid with hundreds of things

- **Turning is the worst case,** because everything moves. Measure that, full, and not the quiet scene.
- **Project each outline once** for each position of the camera, and keep it: the same loop is stroked and
  filled five times in a frame. The corners of the cells too: the grass and the pointer read them.
- **Trace again only what changed.** Remember each outline by its cells, with their place in the world and not in
  the window: when the window jumps, only what its edge cuts is traced again. Remember some thousands.
- **One picture for each kind of thing:** each tree, each house by its size and floors, each tuft of grass.
  Also for what moves a lot and is small: a puff of smoke, a butterfly in eight positions of its wings, the
  body of whoever lives there. A hundred little `arc` with their ink cost more than all the houses.
- **Never stamp the tufts inside a clip.** On a phone, hundreds of small pictures cost some ten times more there. Clip to
  the terrace for its tones, its water and its paths, take the clip away, stamp the grass, and clip again for the shadows.
  In a canvas that has only the ground, `source-atop` does the same as a clip for what is big, but not for the grass.
- **When the view stops,** each terrace becomes a picture until **it** changes, and not until anything does: keep with it
  what it was painted with (its outlines, its grass, the shadows that fall on it) and compare. Half of the frames are
  enough then. With `prefers-reduced-motion`, nothing sways and the planet does not arrive turning.
- What is past the horizon is still drawn, and nearly all of it is under the line. Leave out a wall when none of its top
  comes over that line.
- Fewer tufts where `k` is small: seen from its side, the ground is covered with half of them.
- Do not draw a pebble smaller than a pixel. Limit `devicePixelRatio` to 2.
- `project` writes in one object. A new object for each point is thousands in a frame, and the pauses to clean
  them are seen as jumps.

## 9. It has to be able to leave

Mounting gives back a `destroy()` that stops the frame, the listeners (one `AbortController` for all), the timers
and the subscriptions, takes the canvases out and closes the pictures. Nothing lives in `window`.

## 10. Before saying that it is done

- [ ] Go around the whole planet, in both directions. Nothing jumps, repeats or is cut where it closes.
- [ ] Put a tall house and a terrace just behind the horizon, and turn slowly: they come up without a jump.
- [ ] A house behind a terrace, one on it and one in front, with a tree beside each one.
- [ ] A river that falls two steps, a path over it, and a square on a hill.
- [ ] Undo until the beginning: it has to be exactly the first world.
- [ ] Fill it with hundreds of houses and plants, and measure the frames while it turns. Also on a processor
      four times slower.
- [ ] A phone: one finger draws, two turn, and the hints fit.
- [ ] Look at a picture of it, big. Say what the worst part is, and fix it.
- [ ] Mount and destroy it twice: no frame keeps running.

## What went wrong before

| What is seen                                      | Why                                                              |
| ------------------------------------------------- | ---------------------------------------------------------------- |
| A green fold crosses the sky                      | An outline went past the horizon without `clamp`                 |
| A tall house far away is there all at once        | It was drawn without `f`: past the horizon it has to go down     |
| Whoever fishes on the pier is under it            | It was sorted by its foot, and not after what it stands on       |
| The planks of a path stick out at its corners     | The texture was not cut to the outline of the path               |
| The feet of a house are seen through a hill       | It was sorted by depth, and not by the terrace that hides it     |
| All the stones change while it turns              | The variation came from the index or the turn, and not the place |
| The pointer marks one cell and draws in the next  | The push of `wave` was in the drawing and not in the pointer     |
| It is fluid until somebody turns it               | Outlines are projected or traced again for each stroke and fill  |
| The same bridge is announced and grows many times | Its key came from its place in the list                          |
