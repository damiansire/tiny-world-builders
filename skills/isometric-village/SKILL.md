---
name: isometric-village
description: Build an isometric world on a web page where the hand drags along the squares of a grid, the ground goes up and down in steps, water fills what is low, and the buildings show two faces like in a picture book. 2D canvas, no WebGL and no images. Use it when somebody asks for an isometric builder, a diagonal or 2:1 tile map, a little farm, town or city to build by hand, a cozy tile editor, or when an isometric scene draws things in the wrong order, picks the wrong tile or looks like a spreadsheet. Not for land with free shapes, nor for real 3D.
---

# Isometric village

Everything is seen from one corner. The person drags along the squares and a street comes out; they lower the
ground, and water comes in by itself. Two things decide whether it works: **that nothing is ever drawn in the
wrong order**, and **that nobody sees the grid**.

This skill teaches both. The theme, the shapes and the colors are yours: a harbour of salt, a market on
rooftops, a monastery in the snow. Do not repeat a green meadow with gem houses unless somebody asks for it.

`iso.js`, next to this file, has the mathematics already solved: the projection and its way back with heights,
the order of things of any size, and outlines that hide the squares. Copy it into the project, or rewrite it in its
language. It is a module without dependencies: the page needs a local server, it does not open with a double click.

## 1. Decide before writing code

Write these lines, and show them to the person if they are there:

- **The land:** what it is made of on top, what its walls show when it goes up, and how the world ends.
- **What the hand writes:** at most five kinds of thing. Each one is a tool, and all of them work by squares.
- **What appears by itself:** at least six rules of the shape «when _this_ meets _that_, _something_
  appears». One must need two tools together, and one must be a surprise.
- **The buildings:** three styles that are told apart by their silhouette, with no color.
- **Who walks there,** and where they can go.

If a rule only says «the tool puts the thing», it is not a rule. It is a stamp.

## 2. Three layers that do not mix

```
what the hand wrote  →  what comes out of it  →  what is seen
maps and sets           pure functions           canvas, no decisions
```

1. **Written.** `heights: Map<square, steps>`, `paths: Set<square>`, `seeds: Set<square>` and a list of houses.
   A square is one number (`(y + 32) * 64 + x + 32`), compared and kept much faster than a pair. Past its sides (`x`
   under -32 or over 31) that is the number of another square: say that there is none. A collection is replaced by
   another one, never changed inside, so a snapshot for undo is only references.
2. **Derived.** `water = f(heights)`, `bridges = f(streets, water)`, `stairs = f(streets, heights)`. Each one is
   computed again only when what it read changes: signals with `computed`, or a `memo` that compares references.
3. **Seen.** The drawing asks the derived layer and adds only what has no meaning: wind, sparks, smoke.

**A tool writes only its own collection.** A house that is put over seeds does not delete them: a function
leaves out the seeds that have something on them, and when the house goes, they are there again. The same
function covers the path that a door made by itself, which no tool can know about.

## 3. The projection

```js
const iso = createIso(48); // a square is a rhombus of 96 by 48
iso.toScreen(x, y, z); // x goes down to the right, y down to the left, z up
iso.toGround(sx, sy, z); // the way back, if you know the height
iso.pick(sx, sy, heightOf, { top: 80, bottom: -10 }); // the square that is really seen there
```

- **Never use `toGround` alone for the pointer.** With hills, one point of the screen is several squares at
  different heights, and only the nearest one is seen. `pick` goes along the look from the highest level down and
  stops at the first ground. It also says which wall was touched.
- Paint what lies on the ground (paths, shadows, squares) with the points already projected, or inside
  `transform(1, 0.5, -1, 0.5, 0, 0)`, where the axes are x and y in units of the ground. A circle there comes out
  as an ellipse twice as wide as it is tall: `1.41 * r` by `0.71 * r`.
- Paint what lies on a wall inside its own transform: the left wall is `transform(1, 0.5, 0, 1, …)` and the
  right one `transform(1, -0.5, 0, 1, …)`. Then a window is a rectangle with round corners, in both of them.
- People and trees stand straight. They have no transform: only their feet at `toScreen(x, y, z)`.
- A step of height that is less than half of a square (20 of 48) lets the square behind be seen. With whole
  cubes, each hill hides what is behind it and the tools become guessing.

## 4. The order

From the back to the front, by the **middle of what each thing stands on**: `order = x + w / 2 + y + h / 2`, in
squares. That is exact while no side is more than one square longer than the other.

It fails with **long things**: a bridge of 5 by 1 has its middle far from its ends, and who walks beside one end is
drawn wrongly. **Cut them by squares:** one piece of bridge in each square, one piece of fence in each side. Only for
what is long and cannot be cut, as a ship, there is `sortBoxes(boxes)`: it compares the things two by two, so use it
when the world changes and not in each frame.

Then several things share a square. Write these numbers in one place. They count from its far corner, `x + y`:

| What                                                                            | Order                                             |
| ------------------------------------------------------------------------------- | ------------------------------------------------- |
| The deck of a bridge and its far rail                                           | 0.44: over the plants behind, under who crosses   |
| Raised ground                                                                   | 0.45, and the mark of the tool just after it      |
| Who moves                                                                       | `x + y` of their feet, but not less than 0.47     |
| What stands there                                                               | 1, or its real place when it is not in the middle |
| The near rail, and a fence or somebody with a hill or a building right in front | 1.445 at most: that ground is at 1.45             |
| Something of 3 by 2, whose middle is too near                                   | 2.4475: a rail behind is at 2.445, a hill at 2.45 |

A near rail at 1.9 looks safer, and it is painted over the hill in front. **What a bridge has over each shore is a piece
of that square:** the end of its near rail at 2.445, or at 1.445 when a hill or a house stands there; the first boards at
-0.56, or the far rail crosses the face of who comes. `behind(a, b)` says which one of two boxes goes first: it is for the
test of your own numbers, not for the page. Keep the still things sorted, sort in each frame the few that move, and merge.

**A hill has to hide what is behind it.** The ground is one flat picture under everything, so a tree behind
a hill is drawn over the hill. For each raised square, cut its piece from that picture (the top and its two walls,
down to the level zero) and stamp it again in the order of its square. Skip the squares that have nothing behind:
look some squares back along the diagonal, as many as the hill is tall.

- **Cut it by the round outline, not by the square,** that at each corner brings some ground of behind and paints it
  over the tree. Clip to the square and its column, and fill the outline of its level and of the ones below, each one a
  bit lower down to its very foot. **Take the clip away,** and put the picture only there (`source-in`): with it, its soft
  edge keeps some of that ink, and in some browsers each square has a thin dark line around.
- Let each piece go half a pixel into the next one, or a thin line is seen between them. Cut on whole pixels of the
  big picture, or the piece trembles against what it covers.
- What is under a big thing is stamped **just before that thing**, or its near corner would cover the wall.
- What is painted flat on the ground after that picture (marks, dots of a grid) goes in the order too, just over
  its square, or it shines through the hill in front.

**Picking follows the drawing.** A person who taps the roof of a house means the house, not the square behind it.
Go through the things from the front to the back, and ask whether the point is inside their silhouette: a small copy
of the drawing, made once while nothing happens, knows a ridge and its eaves better than a box. The ground that
`pick` finds there hides the thing only when it is nearer **and higher than its foot**, or the foot of a house does
not answer. **Every tool asks this:** over what is solid (a house, a peak, a bridge) the square is the one where that
stands, so a path says «There is a house». A wood is not solid, or nobody could sow behind a tree.

## 5. That it does not look like a spreadsheet

The rules live on hard squares, and no edge that is seen can show them. **Never draw a square: draw the outline of
all the squares that are together.**

```js
const lines = outline(squares, { radius: 0.46, margin: 0.06 }); // closed lines, in squares
const drawn = lines.map((line) => line.map((p) => iso.toScreen(...wobble(p), z)));
```

- The same function gives the shore of the water, the edge of a street, a hill and a kitchen garden. Change the
  margin and the radius for each one: water goes a bit past its squares, a street stays a bit inside. A margin
  over 0.5 turns a narrow river inside out: for deep water, outline the middles of each four squares of water.
- All the lines of one kind go in **one path with one fill**. That way the holes come out by themselves, and what
  is half transparent is not darker where two of them meet.
- `wobble` depends only on the place, so that the grass and the wall under it tremble together.
- **The points of a line have to be at fixed places of the ground,** as `outline` puts them. Spread along each
  stretch, a street that grows one square moves its whole edge, and a part that is painted again shows a seam.
- **A slope is a saw.** With any radius, a diagonal of squares comes out as waves as big as a square. With
  `outline(squares, { soft: 1 })` each point goes to the middle of the line around it, one square to each side, and
  the diagonal is straight.
- **A line closes where its squares end,** also where it should go on: where the water falls off the world, where a
  street gets to a bridge or to a stair. Put in the list some squares more on the other side, four or so, and clip to
  the land. Or cover the joint: the boards go 9 pixels over each shore.
- Where two squares only touch at a corner, choose once whether they join. Here they do not, and it has to be the
  same in the drawing and in who walks.
- Paint **several edges, one inside of the other**: dark ink, sand, wet sand, water, deep water. Three
  soft lines hide more grid than any texture.
- Inside, big spots of another tone that ignore the squares, and tufts and stones that sit by `hash(x, y)` away
  from the middle. Not one in each square: leave some with nothing.
- Plants do not stand right in the middle: move each one by up to a fifth of its square, always the same.
- The grid is only seen while there is a tool in the hand: a dot in each corner, and lines only around the
  pointer, fading out.
- The end of the world is not a rhombus: choose the squares that fit inside of a bitten oval, and paint the land
  a bit past them.

## 6. Buildings with two faces

- **The light comes from one side, once for all.** One wall is lit, the other one is darker and colder, and the
  roof is the lightest. The shades on the ground go away from that light. It is the only depth there is.
- Build a house from the ground up as a **list of pieces**: base, wall, floor, windows, door, roof, chimney. The
  picture is all of them in order, and the animation of building it is the same list with each piece arriving
  later. There is never a second drawing to keep up to date.
- What goes along a wall (its stones, a dark line, the grass that hangs) is one strip along the whole wall, and then
  the next strip. Piece by piece, each one covers what hung from the one beside it.
- The eaves go past the walls and throw a dark strip on them. The base is a bit wider than the wall. Without these
  two, a house is a box with stickers.
- The windows have depth: the hole, its frame, and the side of the wall that is seen inside of the hole, which is the
  left one on one face and the right one on the other.
- A few lines that are not straight: a roof whose edge falls a bit, stones of different sizes. And the same dark
  ink around the silhouette, thicker than the lines inside.
- What is round (a tower, a pot, a mushroom) is an ellipse below, two vertical lines and an ellipse above, with a
  gradient from left to right.
- **The door knows which wall it is on.** Two styles, three heights and two doors are twelve pictures of a function,
  not twelve functions.

**Shadows.** Take the outline of the foot, move a copy of it by `height * sun` along the ground, and wrap both in
the smallest convex shape. Project it at the height where it falls. Put all of them in one path with one fill, or
they get darker where they meet; the convex wrapping gives them all the same winding, so they do not make
holes. A tree is its trunk plus a circle for its crown. A hill is the outline of its step, moved along the sun all at
once and not square by square. Then a smaller, darker shape right around each foot, or the things float.

## 7. Rules that work

| What meets                                        | What appears                                               |
| ------------------------------------------------- | ---------------------------------------------------------- |
| Ground under the level zero                       | Water. At the edge of the world, it falls                  |
| A street and water                                | A bridge, one for each straight stretch                    |
| A street and a step of the ground                 | A stair, drawn on the low square                           |
| Three by three squares of street, all level       | A square with a fountain                                   |
| Every few squares of street                       | A lamp, on a side where nothing stands                     |
| A house and a street some squares away            | Its door turns to the nearest one and paves the way        |
| A house with one corner over water or over a drop | Stilts                                                     |
| Two by two seeds, all level                       | A kitchen garden, with a fence that opens towards a street |
| The highest ground with nothing on it             | A peak with snow                                           |

- What a seed becomes depends on its square: by the water, by a street, up high, in the water. In the open,
  choose the kind of wood by slow waves over the map and not by chance, or the forest is confetti.
- The stair takes only half of its square, the one by the step: on the other half, the street goes on to the sides.
  Paint its steps from the lowest one, each on top of the one before: from the ground up, its front hides that tread.
- **One function says whether somebody can go from one square to the next,** and the stairs, the doors and who
  walks all use it. If each one has its own idea, somebody climbs a wall.
- **One function gives the height under a foot,** with its stairs and its arched bridges. The boards of the bridge
  are drawn with that same function.
- Give each derived thing a key made from its place and its kind. The new keys grow, the others do not move.
- **The door** looks for a street from the two walls that are seen, some six squares far, around houses and water: it
  also finds one that is behind. The shorter way wins. With none, it stays on the left wall and nothing is paved. A
  wall of two squares has no middle one, so the way always begins at the same one. The house that is shown before the
  click asks all this too, or it turns around when it is put.
- The first time that a rule happens, say it in one short line, and one at a time. Speak only when there is one more
  **and its reason grew too**: a street that is cut moves its lamps, and there can be more of them.

## 8. The hand

- The world changes **while** the finger moves. Each square answers with a small jump.
- **The ground tool takes one level for the whole stroke:** the first square goes one step up, and no other goes past
  it, or a drag back and forth makes needles. Each square changes once for each stroke, and only one step: what was
  two steps below does not jump to the level.
- Its brush is the square under the pointer and the ones whose middle is near it, or the hills are needles too.
- A fast hand sends few points. Walk the straight line between them some pixels at a time, and for a street go also
  by the sides of the squares: a street that goes through a corner is broken for who walks. Of the two ways around a
  corner, take the one that has ground.
- Erase one kind of thing in each stroke: the first one that it touches. **After something goes, nothing more goes
  until the hand is 6 pixels away,** 12 with a finger: every hand trembles, and behind a tree there is another one.
- **All that can be written has to be able to go.** A street that is drawn past a building goes on behind it, where no
  pointer gets: the eraser walks the same squares as the street, and takes also the ones that cannot be touched. A
  plant can be all behind a house while some of its square is seen: a stroke that begins where no thing answers asks
  the square.
- One gesture is `begin`, `move`, `end`, and it belongs to the tool that began it, even if another one is chosen
  before it ends. Take the snapshot at `begin`, and go back to it if the gesture is cancelled.
- Cancel with Escape, with another tool, with `pointercancel`, and with a **second finger**. The first finger waits
  a moment (some 90 ms, or 9 pixels) before it writes: maybe it is a pinch. Cancelling ends that wait too.
  A mouse that comes back with no button down let go somewhere else: end the stroke where it was last seen.
- **Every no says why, next to the pointer:** «Too steep», «There is a path». On a touch screen it stays a
  moment. It is a no only when nothing would change: under a house, the brush may still move the other squares.
- Show what will happen before the click: the house half transparent with its real door, the name of what will
  grow there, in red what is about to be erased. It is the same derived function with one thing more in its list.

## 9. Fluid with hundreds of things

- **The ground is one picture:** grass, water, streets, walls and shadows. When the world changes, find the squares
  that are different, and paint only the rectangle around them again, clipped. Give it margin for the longest
  shadow, the highest hill, what an outline goes past its squares and the water that falls; and put its sides on whole
  pixels **counted from the corner of the picture**, or a thin frame stays there.
- Ask whether something changed **in the frame itself, after the hand wrote.** A signal that tells it later leaves one
  frame with the new things at their whole size over the old ground.
- **What did not change is kept,** or a drag jumps when there are a hundred houses. A new street computes again the
  outlines of the streets, and not the ones of the water or the hills. Only the pieces of hill inside of the rectangle
  are cut again, and a house is another picture only when its floors, its door or its stakes change.
- **One picture for each kind of thing,** at the scale of the view, painted again when a zoom or a resize ends, and
  meanwhile stretched. Some 3 ms for each frame, and the rest in the next one: the graphics card of a phone needs several
  times what the page takes. From near, one house is some megabytes:
  past a limit, close the ones that were not seen for longest.
- **The ground at another scale is painted in parts,** squares of some 512 pixels, one in each frame, in a canvas that is
  shown when it is whole. What changes meanwhile is painted in the old one, and its squares go back to the queue. The
  pieces of hill are cut again little by little too. A zoom that goes back in the middle starts again: what was painted
  meanwhile has the slab of the other scale. And the frame that ends it is drawn, though nothing else moves.
- **Never pile up big shapes to make one.** The side of the slab is its outline, worked out once: all of its cuts,
  each one as big as the picture, one over the other, look the same and stop a phone, also when they are in one path.
- Stamp the feet on whole pixels. The wind is the same picture with a bit of skew. A box that is a bit short
  cuts a chimney flat: measure every picture in a test.
- What is drawn live (water, people) is the only cost of each frame. Smoke and clouds are pictures too. Do not draw
  what is out of the view: what counts is the box of the picture, not the foot.
- Put a limit to `devicePixelRatio`, 2, and to the size of the ground picture.
- When nothing happens, draw half of the frames. With `prefers-reduced-motion`, nothing sways, and what is new is
  already in its place, at its whole size. The clock that sways stops, and the one that tells and arrives goes on: do
  not mix them.

## 10. It has to be able to leave

Mounting gives back a `destroy()` that stops the frame, the listeners (one `AbortController` for all), the timers
and the subscriptions, closes the pictures and takes the canvases out. Nothing lives in `window`.

## 11. Before saying that it is done

- [ ] Raise the highest hill in front of a house, a tree, a bridge, a fence and who walks. Then behind them.
- [ ] Tap the top of a hill, its walls, the lowest corner of a house, the tip of its eaves, and a tree behind a hill.
- [ ] A long bridge, somebody crossing it, and trees on its four sides.
- [ ] A house on each side of a street, two houses that touch, one over a corner of water.
- [ ] Draw a street along another one, and look at the edge of the old one: it cannot move.
- [ ] Hide the pointer and look at a picture of it, big. Can you count the squares? Say where, and fix it.
- [ ] Fill it until no more houses fit, and measure the frames: still, moving, and on a processor four times slower.
- [ ] Undo until the beginning: it has to be exactly the first world. Then erase all of it, until nothing is left.
- [ ] Another tool in the middle of a drag, a drag that leaves the window, two fingers on a phone.
- [ ] Paint a part again, then everything: loose pixels of a soft edge can change, and never a whole row or column.
- [ ] Mount and destroy it twice: no frame keeps running.
