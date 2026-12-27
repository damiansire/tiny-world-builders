---
name: inside-the-house
description: Build a doll's house on a web page. Somebody taps a building, its front swings open, and they furnish the rooms by hand while the light, the shadows, the stairs, the names of the rooms and what the neighbour does with each piece come out by themselves. 2D canvas with fake depth, no WebGL and no images. Use it when somebody asks for a doll's house, a cutaway building or ship, a room or home decorator, a cozy interior builder, or a house seen from the front that opens. Not for a floor plan seen from above, an isometric room, nor real 3D.
---

# Inside the house

From outside it is a building with a light on. A tap, the latch gives, the whole front swings away like a door,
and there it is: somebody's life in small rooms. They put a lamp down and its owner comes to read under it.

This skill teaches how to build that kind of world. The theme is yours: a submarine cut in half, a tree with a
family of owls, a clock where mice live, a theatre seen from its stage. Do not repeat a gem house, a mushroom
house and little round ships unless somebody asks for them.

`dollhouse.js`, next to this file, has the hard part of the drawing already solved: from a room to the picture
and back, a front that opens, and the closest place where a piece fits. It has no dependencies. Copy it into the
project, or rewrite it in its language.

## 1. Decide before writing code

Write these five lines, and show them to the person if they are there:

- **What opens,** and how: a wall that swings, a lid that goes up, a curtain, a hatch.
- **What a floor is worth:** what somebody gets by adding one, besides more room.
- **What the hand writes:** furniture, lamps, windows, and the size of the house. Each one is a list.
- **What appears by itself:** at least five rules of the shape «when _this_ meets _that_, _something_
  appears». One must need two tools together, and one must be a surprise.
- **Who lives there,** and what they can do with at least six of the pieces.

If a rule only says «the tool puts the thing», it is not a rule. It is a stamp.

## 2. Three layers that do not mix

```
what the hand wrote  →  what comes out of it  →  what is seen
lists, never edited     pure functions           canvas, no decisions
```

1. **Written.** The houses (`{ id, columns, storeys }`; `columns` is how wide all of its storeys are) and what is in
   them (`{ id, house, storey, type, x, y, z }`).
   A list is replaced by another one, never changed inside. That gives undo for free: a snapshot is the
   references to the lists.
2. **Derived.** `stairs = f(house, furniture)`, `lights = f(windows, lamps, stoves)`, `shadows = f(furniture, lights)`,
   `tasks = f(furniture, lamps)`. Each one computed again only when what it read changes: signals with
   `computed`, or a `memo` that compares references. Keep them **for each house**, so that a chair in one does not
   paint the others again.
3. **Seen.** It adds only what has no meaning: steam, dust in the light, a chair that gives when it falls.

The test: load the lists of a saved house and everything has to be there, the stairs included. If something is
missing, some tool added it by hand.

## 3. The room

```js
const house = createHouse({ height: 150, depth: 130, step: 18 });
const [x, y] = house.project(storey, X, Y, Z); // X from the middle, Y up from the floor, Z to the back
house.scale(Z); // how much smaller things are there
house.toFloor(storey, x, y); // { X, Z }: the pointer, on the floor
house.toWall(storey, x, y); // { X, Y }: the pointer, on the back wall
```

- **One vanishing point for each storey.** With a single eye for the whole house, the rooms upstairs are seen from
  below and lose their floor, which is where the furniture goes. Put the eye some 1.16 storeys over each floor, a
  bit lower the higher the storey is, and nobody sees the trick.
- **Four ways to paint, and nothing else:** a face that lies down (floors, tops), one that stands to a side, one
  that looks at us, and a flat drawing put in a plane at a depth (`translate` to its point, then `scale(s, s)`).
  A box is its front, its top if the eye is over it, and the side that looks to the middle of the house.
- **A piece is measured by its feet:** how wide and how deep on the floor, and how high. `z` is its front edge. What
  stands is only in the way of what stands: a bookcase can cover a window.
- **The opening of a room** is a shape: under the roof it has the shape of the roof. Clip to it everything that is
  inside. The same shape says how high the ceiling is at each X, for what hangs on that wall.
- Where the house is cut, **draw the cut**: the thickness of the walls, the ends of the beams, the roof as a slice.
  Without it, it looks like a poster and not like a house without its front.

### What covers what

In each storey: floor and walls → windows → rugs → the hole of the stairs that come from below, which finds its own
place and no rug can hide → everything that stands or hangs, **sorted by `z`, from the back to the front** → the cut.

Whoever walks goes along a line near the front, `z = 26` or so. Paint what is farther than that line in one
picture and what is nearer in another one, and draw who walks **between the two**. That is all the sorting that a
moving person needs. When they sit on a chair that is in front of the line, draw them after both. The same for what
moves in a piece, and for the glow of a lamp: right after the picture where that piece is.

## 4. Light

Rooms with flat colors look like a catalog. This is what makes them warm:

1. Paint the room as at noon, with no light in it.
2. Paint a **light map** aside, at less than half of the size: the color of the room in the dark, then each light as
   a soft circle on the wall and a flat one on the floor with `screen`, then the corners and the shadows with
   `multiply`.
3. Put it over the room with `multiply`. The furniture gets another map without the shadows, or it would be in
   its own shade. `multiply` also paints where there was nothing: keep the shape and cut it again with
   `destination-in`.
4. The bulbs, and the light in the air, go on top with `screen`. Keep them small, some 30 units around each bulb: they
   add up, and a room with many lamps is washed out.

- `screen` and not `lighter`: two lamps close together burn the wall, and the edge of their circles is seen. A soft
  circle needs five or six stops with a curve.
- **A window throws its own shape on the floor.** Each pane, corner by corner: `X + 0.62 * Y` and
  `depth - 0.78 * Y` (`fallsAt`). Cut the shadows of the furniture out of that patch. Move the window up, and the
  patch goes into the room: nobody has to explain that there is a sun.
- **A shadow** is the smallest shape that has inside the feet of the piece and those same feet moved away from the
  closest lamp, by `height of the piece * distance / height of the lamp`, from 8 to 58 units. It takes some 40 % of
  the light. If the piece is against the wall, it climbs it.
- Read the light map once into a small array. With it, who walks and the piece in the hand are darkened by the
  place where they are. Reading pixels in each frame stops everything.

## 5. The front that opens

```js
const { back, strips, corners } = swing(box, angle, { strips: 120 });
const picture = back ? otherSide : front;
for (const s of strips) {
  const from = [s.from * picture.width, 0, (s.to - s.from) * picture.width, picture.height];
  ctx.drawImage(picture, ...from, s.x - 0.25, s.y, s.w + 0.5, s.h);
}
```

A 2D canvas has no perspective, so the picture of the front is cut in vertical strips, and each one is drawn with
the height that it has at its distance. A lid of a roof is the same in rows.

- **One strip for each two pixels of the screen.** With fewer, the slanted edges look like stairs.
- Half a pixel of overlap, or the background is seen through the seams.
- Past a quarter of a turn, its **other side** is seen: paint it too, mirrored, with the wallpaper and the curtains.
- Make holes in the picture where the glass is, and paint no glass in them: what is translucent is painted twice where
  two strips overlap, and gets stripes. The rooms are drawn behind also when it is closed: that life is what makes
  somebody tap.
- **The acting is what sells it.** The latch gives a bit (0.2 s), the wall waits an instant, it swings, goes past its
  place and comes back. The lid begins later. The camera goes in at the same time. Closing is faster: it hits,
  the whole house shakes, there is dust at its foot and smoke out of the chimney.
- Move the camera by `zoom = a * (b / a) ** k`, and the point that it looks at by `(1/a - 1/zoom) / (1/a - 1/b)` of its
  way, or by `k` when `a` and `b` are the same. With anything else, the house first goes away from the middle.
- On a phone, a wide house that is seen whole is a toy. Fill the height, begin from its left, and let it be dragged.
- While it moves, nothing can be put. What is asked for meanwhile (close it, open another one) is kept and done when
  it stops, not lost.

## 6. Rules that work

| What there is                             | What appears                                                  |
| ----------------------------------------- | ------------------------------------------------------------- |
| One more storey                           | Stairs, in a free stretch of the back wall                    |
| A stove                                   | A pipe, through every floor over it, to a chimney that smokes |
| A chair near a table, a desk or a bench   | It turns to it                                                |
| A plant where the light of a window falls | It flowers                                                    |
| A lamp                                    | Every shadow of that room moves                               |
| A bed, a stove, two bookcases…            | The room gets its name, on a sign                             |
| Something on in a storey                  | From outside, the windows of that storey are lit              |
| A bookcase and a lamp near it             | Somebody can read there                                       |

- **The stairs need a place always.** They take the same stretch of floor below and above. Before accepting a piece,
  ask whether they still fit; if not, the answer is «It blocks the stairs». Before accepting a storey, ask too, and
  before a wider house: the places are counted from the walls, and move with them.
  Everything that stands on the floor counts, also the lamps, which are in another list.
- They are some 150 units long and 40 deep. They leave free the hole of the ones from below, but if there is no other
  place, one goes over the other, as in any building.
- **The pipe blocks nothing.** It is sorted by its depth: behind a bed, in front of a window. Smoke goes behind the house.
- The sign of a room goes on the beam under it. Inside, it covers the windows.
- What a drawing shows and what a rule computes must read **the same function**. If the drawing turns the chair by one
  rule and the piece in the hand by another, one day they do not agree.
- The first time that a rule happens, say it in one short line, with its real line of code if the audience programs.

## 7. Who lives there

`tasks(furniture, lamps)` gives a list: `{ what, with, storey, x, z, look }`. Each piece that somebody can use is one
task, with the place where to stand. If there is none, they look through a window.

- **What was just put goes first.** They run to try it: walking through a big house takes half a minute. It is the best
  answer that this world can give. Then, anything but the same again, for some 8 to 13 seconds.
- **They never walk in a straight line.** To the front line, along it, and into the room only at the end. With that,
  nothing is ever in their way, and no path has to be searched.
- Between storeys: to the foot of the stairs, along them, and out. While they climb, the floor above cuts them: draw
  them in the room of below until almost the top, and then in the one above, clipped to its hole.
- Compare the task that they do with the new list in each frame. If its piece was moved, they go there. If it is
  gone, or its storey is, they choose again, but on the stairs they first get to the end of them. Somebody who sleeps
  in the air is the first thing that people try.

## 8. The hand

- The tools of inside mean nothing outside. Outside, a tap opens and a drag moves the view. Bring the drawer of
  furniture when the front stops, not while it swings.
- A piece can be **dragged out of the drawer, or tapped and then put**. Both have to work: a finger drags, and who
  cannot drag taps.
- A finger covers what it holds. Carry a piece that stands with the pointer at a third of its height, not at its foot.
- Look for the closest place that fits, up to some 44 units away (`settle`). A piece that is almost right has to go in.
  Only when there is none, say why not: «It is taken», «It does not fit».
- Outside of the house, a piece goes nowhere: let it follow the pointer, and give it back when it is let go. Under a
  drawer or a bar nobody sees it, so that is outside too (`document.elementFromPoint`).
- What came out of the drawer goes back to it, however the drag ends. When the house closes, nothing stays chosen.
- **Show what it will do before it is let go:** the patch of light of a window, the circle of a lamp, the chair already
  turned. Use the same rules on the piece that is in the hand, which already has the id of its random look.
- **What is under the pointer is what is seen in front there**, whatever its kind: use the order of painting, only once
  for all the pieces. The few pixels of help around a small piece only count where there is nothing else. The box of a
  rug comes from its four corners: at a side of the house it is slanted.
- A tap is where the pointer went down. A mouse trembles some 6 pixels, and a finger 12. If it went down before the
  house was open, it is for nothing that is there when it goes up. A mouse that moves with no button down, or that goes
  down twice, was let go where nobody saw it: end what it was doing at the last point that is known.
- Two fingers are a pinch: let go of the piece without writing it. Escape too. When one of three goes up, begin again
  with the two that are left. Do the sums with where the camera goes, not with where it was in the last frame, because two
  moves can come in one. A press stops a camera that was still on its way.
- A pinch that makes the house small, the wheel out, a tap outside and a button: all of them close it.
- One more storey comes from under the roof, which goes up with what hangs from the gable, and comes down with it.
  **What was added can be taken away**, a storey or a column, if everything still fits. If not, say why.
- The view goes as far to a side as the drawer is wide, or nobody reaches what is under it.

## 9. Fluid with hundreds of pieces

- **Two pictures for each house**, behind and in front of who walks. A frame stamps two pictures, however many pieces
  there are. Paint them again only when their lists change. The old one fades into the new one in a quarter of a second,
  and meanwhile the piece that was let go falls on top.
- **Never paint a whole house in one frame.** Write it as a generator that rests after each storey and each dozen of
  pieces, and give it 5 ms of each frame. The old picture stays until the new one is whole. If something changes
  meanwhile, begin again, but do not make somebody who never stops wait: after 0.3 s, finish at once.
- The empty rooms are almost half of that work, and do not change with the furniture: keep them as one more picture
  while the house is open. When a lamp changes, only the windows of the front do, and only if the storey was dark.
  With a picture for each storey, only the one that changed is painted again, but still in steps.
- When a piece is taken, paint the room without it, and also without its shadow and its light.
- Paint at the size that it is seen, up to some 4000 pixels wide, and again when a zoom ends, not during it. Make the
  pictures small again when the house closes, or a phone keeps all of them big.
- A browser leaves a picture for when it is used. Draw both sides of the front once, very small, before anybody opens it,
  or it stops in the middle of the swing.
- With a house open, everything outside is one still picture, dark and far. Paint it once.
- Fire, steam, a pendulum and dust are drawn over the picture, in each frame. Keep them few. When nothing happens, draw
  half of the frames. With `prefers-reduced-motion`, the house opens at once, and somebody is already doing something.

## 10. It has to be able to leave

Mounting gives back a `destroy()` that stops the frame, the listeners (one `AbortController` for all), the timers and
the subscriptions, and takes the canvases out. Set the width of the ones that were kept to 0: they are big, and a phone
runs out of memory before anybody collects them.

## 11. Before saying that it is done

- [ ] Fill it: every house at its biggest, and pieces until none fits. Measure it closed, opening, open, and while a
      piece is put, also on a processor four times slower.
- [ ] Every piece of the first house passes the same check as the ones that somebody puts. Undo until the beginning: it
      has to be exactly the first world.
- [ ] Take away the bed while somebody sleeps in it, and the storey where they are. Undo with a piece in the hand, take
      another tool in the middle of a drag, and let go out of the window.
- [ ] Move the view with the keys while a piece is in the hand: it stays under the pointer.
- [ ] Take a table away from its chair: nothing has to be told. A notice is about something that is seen now.
- [ ] Close while it opens, and open another one while it closes. Undo a storey in the middle: the view does not jump.
- [ ] A phone: the drawer scrolls to a side, and a piece comes out of it upwards.
- [ ] Look at a picture of it, big, and fix its worst part. Mount and destroy it twice: no frame keeps running.

## What went wrong before

| What is seen                                       | Why                                                              |
| -------------------------------------------------- | ---------------------------------------------------------------- |
| The rooms upstairs have no floor                   | One vanishing point for the whole house                          |
| The stairs go through a lamp                       | The rule only looked at the list of furniture                    |
| The plant flowers in the hand and not on the floor | The preview had its own rule                                     |
| A soft light with a hard border                    | A gradient with two stops, or `lighter`                          |
| The furniture is dirty, as if it had soot          | It was multiplied by the map that has its own shadow             |
| A dark box around each piece                       | `multiply` without cutting the shape again                       |
| White lines on the front while it opens            | Strips without overlap                                           |
| The glass of the front has stripes                 | It is translucent, and it is painted twice where two strips meet |
| It stops for an instant after each piece           | The whole house is painted again in one frame                    |
