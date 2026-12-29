---
name: one-tap-town
description: Build a small town on a web page where one tap is enough, because each piece looks at its neighbours and decides what it is. A house beside another becomes a row, a courtyard or a tower, and a path becomes a bridge, a square or stairs. It has an irregular grid, 2D canvas with fake height, no WebGL and no images. Use it when somebody asks for a toy town where every tap changes the houses around, autotiling with rules, a cozy builder of connected pieces, a city, castle, station or reef that builds itself around each click, or a grid that does not look like a grid. Not for land painted freely with strokes, nor for city management games, nor for real 3D.
---

# One tap, one town

The person taps, and there is a house. They tap beside it, and there are not two houses: there is a longer one, with
one roof. A third floor, and it is a tower with a flag. They never choose «corner», «bridge» or «arch». **The hand
says very little, and each piece finds out what it is by looking around.**

This skill teaches how to write those rules so that they never fight, and how to draw a piece that depends on the ones
beside it. The theme is yours: a reef where coral joins, a space station with corridors, a castle of books. Do not
repeat gem roofs, green grass and a purple sky unless somebody asks for them. The irregular grid is solved in
`board.js`, next to this file: copy it, or rewrite it in the language of the project. It has no dependencies.

## 1. Decide before writing code

- **What the hand writes on a piece:** at most four or five things (ground up or down, a house, a path, a seed). Each
  one is a tool, and each tap changes one thing.
- **What each one becomes:** a table with one row for each thing, and what is around it in the columns.
- **What needs two things together:** a path _between two houses_ is an arch. A path _over water_ is a bridge.
- **What needs a group:** an empty piece _closed by houses_ is a courtyard. Two towers _that are near_ get a rope.
- **What nobody expects,** at least one, and what never happens.

If a tool can put a tower, it is a stamp. The tower has to come out of the third tap.

## 2. Three layers that do not mix

```
written              →  decided                    →  seen
one record by piece     a pure function of it and     canvas, no decisions
                        of its neighbours
```

1. **Written.** `{ level, what, kind, floors, seed }` for each piece; `kind` is the style of a house. A record is
   replaced, never edited. A snapshot is the list of references: undo gives back exactly the same town.
2. **Decided.** `isTower`, `roof[side]`, `door`, `connects[side]`… Each one is one line that asks a pure function. Use
   `computed` signals, or a memo that is thrown away whole at each write: some hundred pieces are nothing to ask
   again. **Never write a decision down.** If a tap has to «update the neighbours», you are writing decisions, and
   they will be wrong after an undo.
3. **Seen.** All the decisions of a piece go in one plain record, its **sheet**: enough to draw it without looking at
   any other. It is the only thing that the drawing reads.

The sheet carries a key, its own JSON. With the same key give back the old sheet: a tap changes the one of the piece
and of some around it, and the rest of the town does not find out.

## 3. The rules: what each piece looks at, and in which order

Here is where these towns break. A door wants to look at the path, and the path wants to go to the door. A tower is
taller than what is beside it, and the arch beside it copies its height. **Put the questions in layers:**

| Layer          | It decides                                           | It may ask a neighbour                |
| -------------- | ---------------------------------------------------- | ------------------------------------- |
| 1. Itself      | is it water, a house, a path; its height             | nothing                               |
| 2. Its body    | what it fills in the air; the room over an arch      | what is of layer 1                    |
| 3. Its company | the roof at each side, tower, chimney, courtyard     | layers 1 and 2                        |
| 4. Its door    | the one wall that has it, balconies                  | layers 1 to 3                         |
| 5. Its way     | where the path goes, stairs, pier or bridge, squares | layers 1 to 4: here it finds the door |
| 6. Its details | fountain, lamp, what the seed becomes, falling water | everything                            |

**A rule asks its neighbours only for things of the layers above its own.** Of its own layer it can ask only what is
already decided in the piece itself. With that there are no circles, no «run it until nothing changes», and the order
of the taps does not matter. When two things want each other, one goes first: here the door chooses a side that _has_
a path (layer 1), and later the path goes to the side that _has_ the door (layer 4). When a rule does not fit in any
layer, it is two rules. Split it.

### Rules that do not fight

- **Both sides of a wall have to say the same.** The roof at a side is one of four answers, and both pieces ask with
  the same function: `0` nobody, `1` same roof, `2` a taller wall, `3` lower, or of another kind. If I say `1` you say
  `1`; if I say `2` you say `3`. Test that on every side of random towns.
- **Compare what is seen, not what was written.** A tower is higher than its neighbours counting the hill they stand
  on, and counting the room over the arch beside it. Write one function, `top(body)`, and use it in all the rules and
  in the drawing. A floor and a step of the ground may measure different: compare with a tolerance. Two roofs are
  one only if both tops are the same: a step of a few units between them is seen as a crack.
- **Only one of a group.** A chimney is in the piece whose number is lower than the ones of the same roof that touch
  it: at least one for each roof, and never two together. Compare only with the ones that _could_ have it, and that is
  another rule, of a layer above: an arch with the lowest number would leave the whole row without a chimney.
- **The first that fits, in a written order:** a seed on a house is ivy, on water reeds, on a path pots, high up a
  pine, near water a willow, near a house a garden, with two other seeds a wood, and alone a tree. From the most
  particular to the most general, and never a sum of points.
- **A closed place** is a flood: begin at the empty piece, go through empty ones, and stop with a no at the edge of
  the board, or after some four pieces, or a ring of houses turns half of the town into a courtyard.
- **Free means free.** A door or a balcony needs a side with nobody there **and** ground that is not higher, or it
  opens inside of a hill. A side seen nearly as a line has room for neither: ask `facing`, not `fronts`.
- **The drawing adds no rule.** That a wall is too narrow for a balcony is for the rule to say, not for the pencil.
  Otherwise its door opens to nothing, and the notice tells of a balcony that nobody sees.
- **Steps go on the lower piece,** and only there.
- **A bridge is at the height of the meadow, not of the water.** Ask for `foot(level) = height(max(1, level))` in
  every rule about paths, and also for what stands on the bridge.
- **Who lives in a house is not its number.** When a row loses a piece, its chimney may move, and its people stay.
- **Chance comes from the number of the piece,** never from `Math.random()` nor from the order of the taps.

### Knowing what will happen

Run a **second town with the same rules**, whose records are the ones of the first, except for one: the piece under
the pointer, with what the tool would write. Its sheet gives the name for the label («Tower», «One more floor»,
«Pier») and the half transparent picture. The neighbours that would change are the ones whose key is different: look
as far as two pieces away. No rule is written twice. Ask it once for each frame, not for each piece that a fast drag
goes over.

## 4. The board

```js
// wobble: how rough the shore is. With more than 0.1, some seeds fold the cells of the edge, and it throws.
const board = createBoard({ rx: 1060, ry: 565, step: 200, seed: 1, wobble: 0.02 });
board.cells; // [{ id, line, x, y, corners, sides, onEdge, fronts, backs, facing, turn, width(k) }]
board.cells[7].sides[2]; // the piece at that side, or -1 where the board ends
board.opposite(cell, 2); // which side of the neighbour touches mine
board.points[corner]; // where that corner is, and board.around[corner], the pieces there: three, four, five…
board.order; // from the back to the front. The place of a piece in it is its `turn`
board.outline((id) => level(id) >= 2); // closed lines, [{ x, y, ends }]: a terrace, a lake, a square
board.even; // how small the smallest piece is. Try some seeds, and keep the best
inside(line, x, y); // and createDice(seed), the chance that is always the same
```

- It is a net of triangles, joined two by two by luck, cut in four-sided pieces and relaxed until each one is nearly a
  square. Nothing repeats, and the rules stay simple: everything has four sides.
- **Never say «up» or «left».** There are only `side k`, the side in front of it `(k + 2) % 4`, and the side of the
  neighbour that touches it, `opposite`. That one is not `(k + 2) % 4`: each piece has its own turn.
- A corner can have three or five pieces. «A square is where all the pieces _around a corner_ are path» works; «two by
  two» does not. At the edge of the board, `onEdge` says that somebody is missing.
- Make the board once, when the program begins. The numbers of the pieces do not change, so a saved town is a short
  list. With another seed or another size, old towns do not fit.

## 5. Height without 3D

The ground is seen from above, at an angle: `toScreen = (x, y, h = 0) => [x, y * K - h]`, with `K = 0.64`. `y` goes to
the front, and `h` goes up.

- A wall is some units inside of its piece where nobody is beside it, and goes up to the border where there is a
  house, as high as it may be. If two sides have a house and the piece at the corner between them does not, that
  corner is a notch. **Draw only the walls that look at us,** as `fronts` says. What is painted on a wall (window,
  door, bricks) goes in its plane: `transform(dx / width, dy / width, 0, 1, x, y)` and then it is drawn flat.
- A wall with a neighbour as high as itself is not drawn. If it is lower, draw all of the wall, and it covers it.
- **One light.** The tone of a wall comes from its normal, the same function for houses, cliffs and stairs. The shadow
  of a house is its footprint, the same one moved as far as it is high, and the strip between both.
- Ground of level 2 or more is a cliff around the outline of all the pieces with that level _or more_. Paint from the
  lowest level to the highest, each one with its grass on top.

### A piece that depends on the ones beside it

With four sides and four answers there are 256 combinations, and each piece has another shape. **Draw by parts, and
let each side answer for itself.**

- **The roof** is a small height map over the piece. The middle is high. At a side with answer `1` it keeps the height
  of the ridge until the border, and at any other it goes down to the eaves. A corner is high only if _all_ the pieces
  around it are under that roof. Two neighbours calculate the same height at the border that they share, and the seam
  is not there. Rows, corners, crosses and big blocks come out of the same code.
- **Another theme is another profile and another material,** not other colors on the same roof. Choose the eaves, the
  door and the height of a floor together, or a roof that comes down low cuts the door.
- **The ink goes around the whole, not around each part.** A line between two pieces under the same roof gives the
  trick away. Stroke only the sides with an answer that is not `1`.
- **The borders between floors** and the eaves come out some pixels, except at a side with a neighbour: there they end
  flush, and the ones of the next house go on.
- **The path** is a wide stroke from each side that connects to the opposite one, or to the middle. Join the strokes
  of all the pieces in one path and paint it once for each color, or there is a line at every border.
- **What two pieces share is drawn by one,** the front one: a fountain at a corner, a rope between towers.

## 6. The order of one frame

1. The sky, in its own canvas.
2. The ground, one picture: cliffs, grass, water, paths and all the shadows.
3. The pieces in `board.order`. For each one: its ground again, if it is high; its house, bridge or steps; what stands
   or walks on it, sorted by `y`; and what is in front of that, as a rail or the room of an arch.
4. The preview, the sparks and the labels.

**High ground is stamped again in its turn,** cut from the picture of the ground, with its cliff down to the lowest
neighbour. If not, a house that is behind a hill is drawn over the hill, because that picture is under everything. A
rope between two towers goes in the turn of the one in front, or it crosses over the houses that are nearer.

**Do not sort the pieces by the `y` of their middle.** In an irregular net, a long piece can have its middle behind
and still cover the one beside it. In `board.order` each piece waits for the ones behind it.

**The pointer** goes the other way: from the front piece to the back one, the first whose silhouette has the point
inside. The silhouette is its ground, the cut that is seen under it, its house and the crowns of its trees. With only
the ground, a tap on a roof changes something behind it, where nobody sees it.

- **The silhouettes do not change during a stroke.** Use the ones of its beginning until the hand goes up. If not, the
  house that was just put covers the next piece, and a slow hand towards the back skips what a fast one touches.
- **Behind something that nobody can take away, a piece cannot be touched.** Count at the beginning the ones whose
  ground is behind it, and give them an owner, with their trees. Never say no because of a house or a tree in front:
  the hand can take them away.

## 7. The wave

The rules answer all at once, and nobody can follow it. The piece that was touched changes now, and the others some
tenths later, the farther the later. Keep `seen[i]`, the sheet that is on the screen, apart from the decided one.

- Everything that is drawn comes from `seen`: also the outline of the ground, the paths, and whoever walks on them,
  whose height is the one of the steps. If one part asks the rules directly, a hill appears before its house goes up.
- If a piece changes again while it waits, throw the old wait away, or a tower arrives after its undo.
- A house that is being put together stops being so when its sheet changes, or the undo leaves a ghost. A jump ends by
  the clock, not when its piece is drawn, or one that is out of sight never lets the frames rest.
- With `prefers-reduced-motion` there is no wave, no jump and no wind.

## 8. The hand

- On a tap, write when it goes up. A hand trembles: until it goes some 6 pixels far (14 a finger) it is a tap on the
  piece where it came down, or a tap at a border changes two. On a drag, write a piece when the pointer leaves it, the
  last one when it goes up, and each one only once. One gesture is one undo.
- A fast hand sends few points and a slow one many. Take steps of a few pixels over the silhouettes of the beginning,
  each one from the end of the last and not from where the hand was heard, and the same line writes the same pieces at
  any speed.
- Cancel with Escape, with another tool, with `pointercancel` and with a second finger, which was a pinch: the first
  one waits some 90 ms before writing, and to cancel stops that wait too. When one of three fingers goes up, grab the
  view again from there. If `pointerup` was never heard, end the stroke at its last point, not where the mouse comes
  back. It may come back with a move without buttons, or with another `pointerdown`.
- The view moves with a tool of its own, with the other buttons of the mouse, with the arrows and with two fingers.
  The wheel comes closer to what is under it. While the hand writes, nothing moves the view.
- **Every no says why,** next to the piece, and the piece shakes. On a touch screen the words stay a moment.
- After a tap, hide the preview until the pointer moves away. The tool that takes away begins from the top.
- The first time that something appears by itself, say it in one short line, or show the line of code that did it.
  Compare the town before and after the whole stroke: half of a bridge is a pier. Look again before saying it, and say
  nothing on an undo.
- Begin with a town already built, with one of each surprise in it.

## 9. Fluid when it is full

- **One picture for each house,** taken from its sheet at the scale of the view, and again only when the key changes.
  Split it in two if somebody can stand between: what is behind them and what is in front.
- **One picture for the ground,** with a limit of size when the view is near: some eight million dots. When a piece
  changes, paint again only the box around it, clipped, and rest after it for some times what it took. Two boxes that
  are far apart stay apart. What is scattered (stones, tufts) comes from its place, never from counting along an
  outline: a change here would move it over there. Test that the boxes give the same ground as painting it whole.
- **A budget by frame** for the pictures that are missing, some 3 milliseconds, the visible ones first: a phone needs
  several times that to put them on the screen. Of the trees, three in each frame. The ground goes in strips, but the first
  time all at once, because there is nothing to show meanwhile and the strips together are more work. While they
  arrive, stretch the old one. Each time that the view moved and rests, close the ones out of sight, even if none is
  missing: from near, the ones of a whole town do not fit in a phone.
- Leave out what is out of sight by the box of all that a piece draws (tower, trees, falling water), kept with its
  sheet. By its middle and a margin, a long thing vanishes while it is still on the screen.
- Take the pictures again when the zoom ends, not during it. Limit `devicePixelRatio` to 2. With nothing new, draw
  half of the frames.
- `destroy()` stops the frame, the timers and the listeners (one `AbortController` for all), and closes the pictures.

## 10. Before saying that it is done

Test the rules without a browser, with some dozens of **random towns**, always the same ones:

- [ ] Write the same town in two orders, reading it in the middle: the sheets are equal.
- [ ] At every side, both pieces agree: the roof, the door and the path that gets there, steps on one side only.
- [ ] No door and no balcony looks at a wall or at a higher ground.
- [ ] Every roof has a chimney or a tower. Every square has a fountain, and no two of them touch.
- [ ] A change on one side of the town leaves the very same objects on the other side.
- [ ] What the preview says is what there is after writing it.
- [ ] Undo until the beginning: exactly the first town.

And with the hand:

- [ ] One house in the middle of others, on a hill, on the water, at the edge of the board.
- [ ] Nine quick taps on one piece, and an undo while it goes up.
- [ ] A drag from one side to the other in two events, the same one slowly, and one that ends out of the window.
- [ ] Every piece, after erasing and digging all that it lets: it can still be touched, or its owner says no.
- [ ] Taps that tremble at a border, with the mouse and with a finger: one thing changes.
- [ ] All the pieces with a house and a seed: measure the frames while the view moves, on a slow processor.
- [ ] A phone: one finger builds, two move, and the words are not under the finger.
- [ ] Look at a big picture of it. Say what the worst part is, and fix it.
