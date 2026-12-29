---
name: pop-up-book
description: Build a small world on a web page that is a pop-up book. The hand draws with ink on a flat page, and what it drew stands up as folded card, with sheets of land, cut-outs, bridges, shadows and a page that closes and opens. 2D canvas with fake depth, no WebGL and no images. Use it when somebody asks for a pop-up book, a paper or cardboard world, a papercraft or paper theatre scene, a diorama of cut-outs to build by hand, or a drawing or plan that unfolds into a scene. Not for real 3D or a turning camera, nor for books that are only read.
---

# Pop-up book

The person draws on a page as on any paper. Each line answers at once with something made of card: it comes out
of its fold, shows its white back, goes a bit too far and stands. Then they press the page flat, and there it is:
**only the ink that their hand wrote.** They write more on it, open it, and everything stands again.

This skill teaches how to build that kind of world. The theme is yours: a theatre with its stage, a harbour,
a kitchen with recipes, a city plan, the bottom of the sea. Do not repeat a round planet with green hills and
mushroom houses unless somebody asks for them.

`paper.js`, next to this file, has the numbers solved: how the page is seen, how a cut-out folds, how the book
opens, and the sheets of card with their cuts. It has no dependencies. Copy it into the project, or rewrite it in
its language. It is a module: a page opened from a file cannot import it, so try it from a small server.

## 1. Decide before writing code

Write these lines, and show them to the person if they are there:

- **What the flat page is:** a map, a plan, a score, a recipe. It must be nice to look at without any paper up.
- **The ink:** one mark for each thing that the hand writes, five or six at most. Each one is a tool. The mark
  is how a person would draw it in a hurry: a plan with its door, a dashed line, a sprout.
- **What stands up by itself:** at least five rules of the shape «when _this_ meets _that_, _something_ stands
  up». If a rule only says «the tool puts the thing», it is not a rule. It is a stamp.
- **What was printed there before:** three or four things that nobody can take away, with their names in dotted
  circles on the flat page. They tell where to begin.
- **The page behind,** which stands: a sky, a wall, a curtain. It is layers of card too, and it goes on standing
  while the page is flat.

## 2. One drawing, seen in two ways

This is the heart, and what usually goes wrong. There are not two scenes.

```
ink                  →  paper                     →  seen
lists the hand wrote    pure functions of the ink    flat: draw the ink. open: draw the paper
```

- The flat page reads **only** the lists, so it cannot tell what will grow. The open one reads **only** what comes
  out of them. Closing changes one flag, and copies nothing.
- Nothing is stored about the paper: no list of bridges, no «this tree is a pine». Load the lists of a saved
  book, open it, and everything has to be there.
- With signals that is `standing = computed(() => (open() ? paper() : null))`. While the book is flat nobody
  asks for the paper, so ten strokes cost nothing, and opening computes each thing once. Without signals, a `memo`
  that compares references does the same.
- Lists are replaced and never changed inside. Undo is then to put the old ones back, open or flat.
- **The ink and the paper take the same points.** If the path is made smooth to print it, the bridge, the ink, who
  walks on it and the eraser use that same smooth line. If a house moves to a free place, that is what is written.

## 3. How the page is seen

The page lies down in perspective, and what stands on it is only **scaled**. A cut-out never leans to the side:
it looks at the reader, and that is what makes it paper and not a bad 3D model.

```js
const stage = createStage(); // x to the right, z away from the reader, h up
stage.toPixel(view, x, z, h); // where the feet go. The drawing is scaled by view.zoom * stage.size(z)
stage.toPlane(view, X, Y, h); // the place under a pixel, on the plane that is h high
stage.planeMatrix(view, h); // to stamp a big picture that lies on the page
```

**The trick that makes it fluid:** paint each sheet once with `stage.project`, without camera. When the view moves
sideways, a picture of a plane only leans: `ctx.setTransform(...planeMatrix(view, h))` puts it there exactly. Each
height leans a bit differently, so the sheets slide one over the other, and the pile looks deep. Multiply all six
numbers by `devicePixelRatio`. One matrix is one height for the whole picture: that is enough also for a sheet that is
rising, with `planeMatrix(view, now, painted)`.

The page behind stands at the depth of the fold. Its layers move by a small part of the camera, each one by a
different part, inside the clip of its frame.

## 4. Land is card glued on card

Raising the land glues a sheet, and lowering it cuts one. The hand draws strokes, and a field on a grid says how
many sheets there are at each place:

```js
const shape = (x, z) => 1 - (x / 1100) ** 2 - ((z - 620) / 540) ** 2; // 1 in the middle, below 0 outside
const sheets = createSheets({ x0, z0, x1, z1, shape, keep }); // keep: 0 under a building, 1 where the hand can
const field = sheets.pile(strokes); // [{ sign: 1, r: 92, points: [[x, z], …] }, …]
const lines = sheets.cut(field, k - 0.5); // the cut of the sheet k, closed lines
sheets.level(field, x, z); // -1 is a hole, 0 the first sheet: ask it for everything that stands
sheets.pick(field, (h) => stage.toPlane(view, X, Y, h), thick); // the sheet that a pixel shows
```

- Each 1/18 of `shape` admits one more sheet. If yours is a distance to the edge, divide it by some 700.
- With no strokes all of it is ground. For islands, the first stroke is printed: sign -1, over everything. Then come
  the ones of +1.
- The ink of a stroke of land is its own cut, `sheets.cut(sheets.share(stroke), 0.5)`, with small marks to the side
  of the sheet.
- Sweep the crumbs, pieces of less than some 8 nodes, from the field and not from the lines. If not, a tree stands
  on a sheet that nobody sees.

Paint each sheet with `project`, from below, each one in this order. With a sheet some 29 units thick:

1. Two soft shadows of its shape, moved `(15, 9)` and `(7, 4)`: to the right and towards the reader.
2. Its thickness: for each piece of its lines, a small wall that goes down, all of them in one path and turning the same way.
   First the whole height, dark, and then the upper half, lighter: they are two plies. Do not stamp the whole shape lower
   and lower: a sheet is nearly as big as the page, and ten of them stop a phone.
3. One line of ink around the whole, before the plies, and another around its face.
4. Its face, and clipped to it all that is **printed**: paths, stains, the light circle where a thing stands. What is
   printed goes under the wet ink of the hand.
5. A pale line inside its edge, where the scissors went. Without it, it looks like plastic.
6. The grain of the paper over everything, with `source-atop`.

The water is not a sheet: it is what is seen through a hole. Paint it below the first sheet, less deep than a
sheet is thick, with foam that follows the cut.

Give each sheet a key made from its lines and from what is printed on **it**. Only the ones whose key changed are
painted again, one for each frame, and the ground is changed when all of them are ready: half of a change is seen as
a flash.

## 5. A cut-out

A drawing becomes paper by what is around it. Paint it once for each size, on its own canvas:

1. The drawing, with ink outlines and flat colors, its feet at `(0, 0)`.
2. The fold: a cold color at 10–15% over the half that is away from the light (`source-atop`), and a pale line in
   the middle.
3. The grain.
4. Behind it, the same shape in cream, 3 units wider: stamp it 12 times around a circle.
5. Behind that, the edge of the card: the cream shape in brown, moved four times to one side, up to `(2.6, 1.2)`.
   For something of thick card, more times, and with the ink of its back edge.
6. Its shadow, the cream shape in dark at half of the size. Its white back comes from the same shape: do it only
   for what falls.

**Where does it hold on?** Everything that stands has to have a slot: two small tabs at its feet, printed darker
than the ground. Without them it floats.

## 6. How it folds

`fold(up, stage.lean(z))` gives how tall it is seen, from 0 in the page to 1 standing:

```js
const { tall, shadowX, shadowY } = fold(up, stage.lean(z));
ctx.setTransform(s, 0, 0, tall * s, X, Y); // its front, or its white back when tall is below 0
ctx.setTransform(s, 0, shadowX * s, shadowY * s, X, Y); // its shadow, from the same canvas
```

- The shadow of what stands goes to the right too, but **away** from the reader: it never covers who is in front.
- Near `tall` = 0 it is seen by its edge: a thin line in the color of the card, and not nothing. Its white back is a
  sliver, only seen while `up` is between some 0.12 and 0.38.
- Going up takes half a second and goes a bit too far. Falling takes half of that, and does not bounce.
- What is new stands up in a wave from **where the hand was**: wait one millisecond for each unit, 0.7 seconds
  at most.
- A thing that is still there but changed does not fold again. Go on from `up` = 0.75, or it looks like another one.
- Paper that nobody touches is dead. A breeze that crosses the page now and then, and a shake when the pointer goes
  by, are enough: lean it by some 0.07 and let it stop.

**Not all of it is a cut-out.** What goes from one place to another, such as a bridge, a stair or a string of flags,
is folded in the space of the page. Write it as one function `draw(ctx, P, up)` where `P(x, z, h)` gives a pixel, and
every point of it is computed from `up`: the bridge comes out of one bank like an accordion, the stair opens step by
step. With `up` = 1 it is painted once, with `P = (x, z, h) => stage.project(x - view.x, z, h)`. Its points have many
heights, so no matrix is exact in another view: lean it with its middle height only while the view moves, and paint
it again when the view stops. With the height of the ground, the flags come off the eaves.

A box, such as a house, unfolds in order: each floor of its front, then its side and roof, then the chimney.

## 7. Closing and opening

The ground is **one roll** that comes out of the fold of the book and goes to the reader. In front of it the ink is
seen, and behind it the ground. `createOpening({ depth })` gives where the roll is and how much each depth stands:

- Paint in this order: the page, the ink over all of it, the ground clipped to what is behind the roll, all the
  shadows **inside that same clip**, the roll, and what stands, each one with its `up(t, z)`.
- The sheets rise with the wave too: each one begins almost on the page, and goes up to its height when the roll has
  passed its nearest edge.
- Closing is the same from the reader to the fold, and first the things fall.
- Paint the new ground **before** the book begins to move, one sheet for each frame. If it is painted while it opens,
  the best second of the whole toy stops.
- While it moves nobody writes. The first time it opens alone: that says what this is without a word. The button
  says what it will do, «Flatten» or «Open».

## 8. The order of one frame

1. What is behind the book, and the layers of the page that stands, clipped to its frame.
2. The page. If something of it is flat, the ink.
3. The sheets, from below.
4. All the shadows, before anything that stands, or a shadow falls on the face of the tree in front.
5. What stands and who walks, sorted by `z`, the farthest first. A bridge is two pieces: its boards with the far
   rail, and the near rail, so somebody can walk in between.
   **A hill hides the feet of what is behind it:** draw that thing in its place of this order, and clip out of it
   `nearer(line, z)`, the part of the higher sheets that is in front of its feet: the lines of one sheet and a big
   `rect` in one path, and `clip('evenodd')`. One clip for **each** sheet: two sheets in the same path cancel each
   other. Look in front of both sides of a house too, and for what floats the bank is a hill. A clip is dear: while
   nothing moves, keep the result as a picture and stamp it.
6. The wet ink of the hand, once on the ground and once more over everything at half of its strength: the
   hand has to see its line behind a tree.

## 9. Rules that work

| What is found                                | What stands up                                    |
| -------------------------------------------- | ------------------------------------------------- |
| A path over a hole, and ground on both sides | A bridge                                          |
| A path that ends in a hole                   | A pier                                            |
| A path that goes to a higher sheet           | A stair, looking up the hill                      |
| Three arms of paths around a crossing        | A square with its lamps. The first has a fountain |
| Three sheets one over the other              | A peak                                            |
| Two houses side by side                      | A string of flags, each one with its nearest      |
| A house with less ground at one side         | It puts out legs                                  |
| Enough water together                        | A paper boat                                      |

- What a seed becomes depends on where it fell: in the water, near it, on a hill, by a path, by a house.
- A seed under a house or a path is not lost: it waits, and stands when they go.
- What stands up by itself looks first at what it would cover behind it, and at the size of its sheet: a peak on a
  crumb is ridiculous.
- Give each piece a **key made from its place**, and make it unique when two fall in the same one. The key tells what
  is new, what goes and what stays. It is a rounded place, so a picture that was painted in the space of the page
  needs the **exact** one too: a stair that moves a bit keeps its key, and has to be painted again.
- Two paths side by side share a bridge only if **every** wet step is on it. Or somebody walks on the water.
- Never choose by the index in a list («every second house has a neighbour»), nor count from where a path begins
  («a lamp every 300 units»). When one end is erased they all change. Use its own number, or its place.

## 10. The hand

- The stroke is wet ink until the finger goes up, and is written then, in one go. Animate the sheet that arrives, but
  write first: if the sheet writes when it lands, a second quick stroke loses the first.
- The wet ink stays on the ground until the ground is painted with it, or the path blinks.
- A fast hand sends few points. Walk the line between one and the next, some 14 pixels at a time.
- To touch a thing, look at the pixels of its cut-out, and not at its feet nor at its box: people touch the roof, and
  what they see. Keep one small mask for each look. The nearest to the reader wins, and a hill in front hides it. Ask
  the cut-outs **before** the edge of the page: a roof can be seen over the sky.
- A house that does not fit slides to the nearest free place. Show it half transparent there, before it is folded.
- The eraser takes one kind of thing for each stroke, the first one that it touches. Mark in red what goes. After
  it takes one, nothing more until the hand goes 6 pixels away, or 12 with a finger: hands tremble.
- **Every no says why, next to the pointer.** A stroke of land that changes nothing is also a no. On a touch screen
  the reason stays a moment.
- One finger draws, two move the view. The first one waits some 90 ms: it can be the first of two. Cancelling ends
  that wait too. Each finger sends its own event: read both once in each frame. When one goes, hold the view again
  with the ones that stay, or it jumps.

## 11. Fluid with hundreds of things

- **The ground with its shadows is one still picture, without what stands.** The canvas keeps the last frame, and each
  new one repairs only the rectangles where something moves: copy that rectangle from the still picture, clip to
  it, and draw what stands there again. When there are more than some 140 rectangles, or while the hand draws, paint
  the whole frame.
- A cut-out is shared by all that look the same: three or four looks for each tree, chosen by its number. Look for
  neighbours in blocks of the page, and not in the whole list for each seed.
- After a zoom, paint again at most three cut-outs in each frame, and stamp the old ones meanwhile. Remember that some
  are old, or they stay blurry forever.
- Everything big is a job in a queue, one for each frame. Put limits to `devicePixelRatio` (2) and to the size of the
  sheets, and give the memory back: `canvas.width = 0`. The air around a cut-out is memory too, and what is out of the
  screen is not painted again after a zoom. Its margin comes from its own size, or a long bridge vanishes.
- When nothing happens draw half of the frames. With `prefers-reduced-motion` nothing sways, and the book
  opens at once.
- Mounting gives back a `destroy()` that stops the frame, the listeners (one `AbortController`), the timers, and
  empties the canvases.

## 12. Before saying that it is done

- [ ] Flatten it and open it: it is the same picture as before. Write ten things on the flat page and open it.
- [ ] Stop in the middle of opening and look: white backs, the roll as wide as the ground, ink in front of it.
- [ ] Press the button many times fast, and draw while it moves.
- [ ] Undo until the beginning, once open and once flat: it has to be exactly the first book.
- [ ] Fill it with hundreds of houses and trees. Measure it still, moving and with the hand drawing, on a
      processor four times slower.
- [ ] A phone: the screen is taller than wide there. Fit the height of the book and let the person walk along it.
- [ ] Look at a picture of it, big: say what the worst part is, and fix it.

## What went wrong before

| What is seen                                    | Why                                                           |
| ----------------------------------------------- | ------------------------------------------------------------- |
| It looks like stickers and not like paper       | No cut line, no thickness, or no slot at the feet             |
| The trees slide over the ground                 | The ground leans with one height, and the feet use another    |
| The book is open and something is missing       | A tool stood it up by itself, and no rule knows it            |
| Reeds that are behind a house are seen in front | A hill hides its feet, and it was drawn before all the others |
