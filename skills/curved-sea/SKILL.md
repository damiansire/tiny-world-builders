---
name: curved-sea
description: Build a small round planet of water on a web page, where a ship sails and the world turns under it, islands come up over the horizon from their tops down, and land is pulled out of the sea with the hand. 2D canvas with real perspective on a sphere, no WebGL and no images. Use it when somebody asks for a sailing or exploring toy, an ocean planet, a tiny globe to build on, a world with a horizon that curves, or terrain that is raised by dragging. Not for a flat map seen from above, nor for a world that rolls only forward like a barrel, nor for maps of the real Earth.
---

# Curved sea

Somebody holds the pointer on the water and the ship goes there. A roof appears at the horizon, then the house, then
the island under it. They choose another tool, drag up on the open sea, and land comes out of it. **The ball is not a
decoration: it is what hides things and what makes them arrive.**

This skill teaches how to build that kind of world. The theme, the shapes and the colors are yours: sleds over a
frozen moon, whales with gardens over clouds, buoys in a night of plankton. Do not repeat the purple sky, the rocket
ship and the gem houses unless somebody asks for them.

`ball.js`, next to this file, has the hard part solved: places on a sphere, the eye, the horizon, the net of the waves
and the ground. It has no dependencies. Copy it into the project, or rewrite it in its language. It is a module, so
the page has to come from a server: from `file://` it does not load.

## 1. Decide before writing code

- **What is sailed, and on what.** What the surface does when nobody touches it.
- **How big the ball is.** With a house of 130 units, a radius of 3000 gives a horizon that is some 1600 units away:
  things arrive every few seconds. With 10 times more it looks flat, and with half of it, like a toy ball. For that
  size: the ship makes 330 units per second, grass is 15 over the sea and each terrace some 45 more.
- **What the hand writes:** four or five kinds of thing, each one a tool. Sailing is a tool that writes nothing.
- **What appears by itself:** at least five rules of the shape «when _this_ meets _that_, _something_ appears».
- **What there is to find.** Put islands all around the ball, each one with a character. Sailing without anything at
  the horizon is boring in ten seconds.

## 2. A place is a vector, never two angles

Latitude and longitude break at the poles, and every formula with them has a special case. Use a vector of length 1
from the center, and for a direction another one that lies along the ground there.

```js
const { go, far, mapAt } = createBall(3000);
const q = go(p, ahead, 12); // 12 units ahead
ahead = carry(ahead, p, q); // the same direction, there
ahead = turn(ahead, q, 0.03); // to the left
```

**`carry` is the rule that nobody remembers.** What moves takes its direction along, on every step: the ship, the eye,
somebody who walks. Without it the direction stops lying on the ground, and after some seconds the ship sails into the
sea or turns by itself.

To put things one by one (a village, a square, the six places around a door), use a small flat map: `mapAt(center)`
gives `at(x, y)` and `of(p)`. It is good up to some 1000 units from its center.

## 3. The ship stays and the world turns

The eye is behind the ship, higher, and looks down a bit. On each frame:

1. Move the ship along its direction, and carry the direction.
2. Take the point that is looked at toward the ship, a part of the way: `1 - exp(-dt * 7)`. Carry the direction of the
   eye from the old point to the new one, and turn it slowly toward the one of the ship.
3. Put the eye: `at` is that point moved backwards some 420 units, `high` some 500, and `down` whatever leaves the
   ship at 73 % of the height of the screen.

```js
const drop = Math.atan2(R + high - R * Math.cos(back / R), R * Math.sin(back / R)); // from the eye to the ship
const down = drop - Math.atan(((0.73 - 0.5) * height) / focus);
```

- `focus` is `Math.min(1.3 * height, 1.42 * width)`: with only the height, a phone looks through a keyhole. On a tall
  screen the eye is also 16 % higher, and the ship at 68 %.
- **Zoom is one number from 0 to 1** that moves everything at once: the eye goes up (`500 * 10.5 ** z`), what it looks
  at goes to the center and `down` arrives at 90°. At 1 the whole planet is seen, and it is the best picture of this
  world. Let them get there with the wheel.
- **To build, the eye leaves the ship** and goes over the ground, a little higher. Then dragging the view grabs the
  ball: touch the two pixels, and turn by what there is between those two places. Sailing, a finger that is held is
  already the course: what turns the eye there is two fingers, or the other button of the mouse.
- **What the hand holds does not wait.** During a stroke or a drag the view stops going where it was going, and a
  wheel that moves then leaves the same place under the pointer.
- The ship goes to where the finger is, not where it was: ask again on each frame, because the view turns under a
  finger that is still. In the sky, `touchSea` gives the water right before the horizon, also under the planet.
- When land is ahead, try some degrees to each side before stopping. If land comes up under the ship, choose the free
  place where it goes once: chosen on each frame, it goes back and forth.
- **Moons and stars are not directions of the space**: sailing goes around the ball, and they would set in seconds.
  Each one is an angle to the right and another one over the horizon. Add up in `heading` how much the eye turned to
  the left, without what `carry` does, and paint it at `seeSky(moon.right + heading, moon.up)`.

## 4. The horizon

A place is on this side when `see(p).side > 0`. The horizon hides the foot of what is behind it and not its top, so a
far island arrives as it does at sea. There is no special effect for it. It comes out of **the order of one frame**:

1. The sky, with its haze down to the bottom of the screen: the horizon is lower at the sides.
2. **What is past the horizon, whole**, from the farthest to the nearest: land, trees, houses.
3. **The sea**: `outline(circle(eye.reach))`, filled. It covers all the feet at once.
4. What lies on the water on this side: the sea floor that shows through, foam, reflections, waves, the wake.
5. **What is on this side**, from far to near, with everything that stands on it.
6. What flies close to us, and the mark of the tool.

- An island in the middle of the horizon goes in both queues. On step 2 it is painted whole, and on step 5 with its
  lines cut: `outline(line, h)` cuts at the horizon, and `outline(line, h, true)` does not. A long bridge is the same,
  each part in its queue. So are the stairs and the people of a hill: in only one of them, they appear all at once.
- **Cut the lines, do not skip points.** A shape without the points that are hidden closes with a diagonal across the
  sea. The cut has to add a point right at the horizon, and another where the line passes behind the eye, or one point
  goes to the other end of the screen.
- To sort, the number is `dot(p, eye.at)`: the bigger, the nearer. An island goes right before the farthest thing that
  is on it. Each terrace is a thing apart, or its trees come out in front of the slope: its number is the one of the
  farthest place of its line, with something on it or not.
- **That is not enough for what is behind a hill.** A wide terrace also has a part that is nearer than a house, and it
  is painted already: the house comes out over it. Paint the house over the line where that part begins:
  `skyline(terrace, top, house.p, its width)`, a pixel for each column of the house. Turn the canvas as the house leans,
  draw one shape that ends at that height on each column, and `clip` with it **once**. A clip for the top and another
  one for the foot leaves pieces of wall between the two, and a clip for each terrace costs half of the frames.
  Only for the terraces that are painted before the house and have a nearer part: they are few. If less than a tenth
  of the house is hidden, paint it whole; what is small on the screen, all of it or nothing. Painting it before the
  terrace is no way out: the far part takes its roof.
- **Try that clip from high above too.** There a hill that is nearer to the eye may be at the side of the house on the
  screen, or over its roof, and a clip eats a house that nothing hides. `skyline` gives nothing unless the way from the
  house to the eye goes down the screen more than to a side. Keep the lines while neither the eye nor the land change.
- Past some 0.4 radians behind the horizon nothing is tall enough to be seen, and 0.6 for a cloud. Do not even project
  it. Count from `eye.reach`, that grows with the zoom: a fixed limit takes away what is still in sight.
- What stands leans outwards with the ball. On the screen that is `a = atan2(top.x - foot.x, foot.y - top.y)`, with
  `top` 80 units over its foot. All of it is too much at the sides, where houses fall over: turn the picture by
  `0.6 * sin(a)` sailing, and `0.25 * sin(a)` building.

## 5. Land that is pulled out

The ground is a number at each place: how high it is. The hand writes **pushes**, `{ p, r, high, sinks }`: each one
takes the ground to its height in the middle, and less and less toward `r`. An island is the lines where that number
goes through some levels, and joining, splitting and lakes need no code.

```js
const ground = createGround(ball, { levels: [0.07, 0.4, 0.6, 1.5, 2.5] }); // shallow, beach, grass, hills
const islands = ground.raise(pushes); // the ones that nobody touched are the same objects as before
islands[0].lines[1]; // the closed lines of the beach, in places of the ball
ground.levelAt(islands, p); // 0 in the open sea, 1 where it is shallow, 2 on the beach: ask it for everything
```

- **Shallow water is water**: stilts, piers and bridges ask for `levelAt(...) < 2`, and never for 0. Never ask a formula
  instead: the lines come from the grid, and there would be a bridge where nobody sees water.
- `r` is not the size of the island: with `high` 1, grass ends near `0.67 * r` and the beach near `0.75 * r`.
- `cross(add(next, previous, -1), p)` leaves the land at each place of a line. A lake is a line that goes around the
  other way: on `mapAt`, the sign of its area is the contrary. Fill it in the same path as the line around it, with
  `evenodd`, on the terraces too: alone, a hill that was sunk in the middle keeps a solid top over the water.
- `cell` is the distance between two places of the grid, 12.5. With 16 it costs half, for a bit less detail. `most` is
  how many there are on a side, so a long chain of islands does not cost more than a big one.

**Give two ways to use the land, and let the first one stretch it.** People want a bigger island before they want a
mountain, and a drag to the side that does nothing looks broken.

**To stretch:**

- The stroke is a row of pushes along the way of the hand, all as high as the ground where it began. From the sea or a
  beach, as high as a meadow. With `r` 115, one every 50 units.
- Leave out the ones where there was that much ground already, all around: a stroke inside of the island writes
  nothing, and the label says to go outwards. Leave out too the ones that fall on another one of the same stroke.
- Each one comes up in a third of a second, so that the land follows the hand. It never begins higher than where it
  ends: on the slope of a hill that would be a peak that comes and goes.
- A hill does not go over the ground of a building that stays, and with a mouse the label says it before the press.
- They all keep the number of the stroke. The eraser takes the nearest one and the ones of its row that are less than
  `r` away: with only one of them gone, the others fill its place and nothing is seen.

**To raise or to sink:**

- `begin`: keep the place, how high it was (`before`) and the pixel. Write nothing.
- `move`: `goal = before + how far up the hand went / (12 % of the height of the screen)`. One push, that is replaced
  again and again, not one for each move. The radius grows with the height: some `85 + 30 * high`, and
  `90 + 26 * (before - high)` for one that sinks.
- On each frame: the ground goes to `goal` with a spring, and passes it a little. That is what makes it heavy and wet.
  Write it some 30 times per second, not more: each time the island is worked out again.
- `end`: let the spring settle for almost a second, with drops and rings around. **If another gesture or an undo comes
  before that, put the ground in its place first**, or half of a push is what is saved.
- A tap without a drag goes up one level. The first bit of land has to be grass already: a beach alone looks like a
  mistake.
- Down it is the same, with `sinks`, and in the open sea it is nothing: a goal that is cut at the bottom is higher
  than the water, and it pulls an island. What was built there asks again what is under it, and it gets stilts.

**Paint it from the water up**, always with the same lines, moved a bit in or out by the direction that leaves them:
the floor under the water in two blues, foam (that breathes), sand, a dark line, grass with a lighter border. A
terrace is the slope between its line at the lower height and the same line higher up: join them with faces, and paint
only the ones that look at us **on the screen** (on the map, the slopes at the sides come out wrong), in three tones by
where they look. Leave out only the faces behind the eye, and not the line: a long island always has some.

## 6. Water that moves and costs nothing

What makes a sea expensive is to make waves. Do not. The blue is five or six filled circles, `circle(reach * k)`,
darker towards us. Over it there is a **net** of some 40000 places that never move from the ball:

- At one of each two there is a short stroke that grows and goes out with a sine, each one with its own rhythm. All of
  them go around the same axis, bent a little: next to each other they look combed by the wind.
- At all of them there may be a sparkle. Most of the ones that light up are on the road of the moon.
- **Because they are places of the ball, sailing is seen in the water.** With waves painted on the screen, the ship
  does not go anywhere.
- Neighbors have numbers that are 89, 144, 233 or 377 apart, always from the Fibonacci series. Take the rhythm and the
  choice of each one from a **hash** of its number: from `k` or `k % n` they come out in rows.
- `net.near(p, angle)` gives the ones that may be in sight. Keep that list, with some 4° to spare, and ask for it
  again only when the eye went that far.
- Put all the strokes with the same color and width in **one path with one `stroke()`**. Six groups are enough.
- Far away, one of each four, and none in the last 2 % before the horizon: there they would be a line.

The same net gives the grass and the stones of the land, by the number of each place. When land comes up they are
always in the same places, and nothing jumps.

A reflection is the picture of the thing upside down, in some ten strips that move to the sides, fainter each time. It
leans as the thing does: `scale(1, -1)` after the same turn, or it is crooked at the sides of the screen. Only for what
has water in front of it. The wake is two lines that open behind the ship: keep where it was, with its time, and forget
it after three seconds.

## 7. What the hand writes and what comes out of it

```
what the hand wrote  →  what comes out of it  →  what is seen
lists, never edited     pure functions           canvas, no decisions
```

The hand writes pushes, houses, paths and seeds. A list is replaced by another one and never changed inside, so a
snapshot for undo is the references to the lists. The rest is computed when what it read changes: signals with
`computed`, or a `memo` that compares references. The test: load the lists of a saved world and everything has to be
there, the bridges included.

| What is found                                    | What appears                                      |
| ------------------------------------------------ | ------------------------------------------------- |
| A path over water, with land on both sides       | A bridge. If it is narrow, stones to jump on      |
| A path that ends in the water                    | A pier with a lamp. When land comes up, a bridge  |
| A path that changes level                        | Stairs, right at the edge                         |
| Three paths that leave the same place            | A square. With four, a fountain                   |
| A house over the water                           | Its stilts                                        |
| An island with a house and no light              | A lighthouse, as far as it can be from the houses |
| A seed: how high it fell, and what is around     | Coral, water lilies, a palm tree, a pine          |
| Something new near the ship, the whale or a buoy | They make room                                    |

- Water is crossed only where it goes from one edge of the path to the other. When it is shorter than the path is wide,
  follow it inside of that width, some steps before and after too: a channel may cross at an angle. The tip of a pond
  that ends under the path is ground, or there are stones on a dry path, that come and go when the island grows far
  from there. Leaving out all the short ones is worse.
- The grid of an island moves a bit when the island grows, also far from there, and what is chosen by asking it beside a
  border comes and goes alone. For something that is one of many, such as a lamp every so often along a path, count the
  steps from where the path began, also in the pieces that an eraser leaves, and not from where the ground changes.
  And leave the borders out: `ground.firmAt(pushes, p)` is the level that will still be there, or 0 beside a border.
  Ask `levelAt(islands, p)` first, that says where the ground is and costs less, and use the place when it is land and
  both are the same.
- When a tip is ground, the middle of that stretch of path may be over water. Do not look for the island that carries
  the path only there, or that stretch is not painted.
- Give each derived thing a key from what made it. That is how you know which one is new, to make it grow, and which
  one was there. Do not put its place in the key: stairs that move a step with the ground are the same ones, and so is
  the bridge of a path that was cut somewhere else. Each place of a path remembers only the last thing that it was a part
  of. What is worked out together chooses together: first the one that keeps more of its places, and water never takes a
  key of the ground. If not, something new takes the key of what was there. Going back is not a birth: with undo nothing
  grows.
- The first time that a rule happens say it in one line, **with the finger up**: a path that is still crossing the
  water looks like a pier.
- The variation of each thing comes from its number, never from where it is in the list.

## 8. The hand

- One gesture is `begin`, `move`, `end`, and it belongs to the tool that began it. Take the snapshot at `begin`, and
  go back to it if the gesture is cancelled: Escape, another tool, `pointercancel`, or a **second finger**.
- A fast hand sends few points: walk the line between them. A finger may be the first of two: wait some 90 ms, or 9
  pixels, before writing, and forget that wait too when the gesture is cancelled. A mouse that moves without `buttons`
  was let go over another window: end where it was last seen.
- **To touch the ground, begin with the highest terrace:** `touch(x, y, height)` for each level from the top down, and
  take the first one where the ground is that high. A house is touched on the screen, by its box, unless that ground
  is higher and nearer: it is a hill in front of it.
- The eraser takes one thing and waits until the hand goes some pixels away: it trembles, and what was behind goes
  too. It never goes through what stays, as a tower that nobody can take away. A bridge is touched by its boards, and
  not by the water that is seen behind them.
- Before the click, say next to the pointer what will be there: «Meadow», «House on stilts», «Here: palm tree». Ask
  the same functions with the same number that the new thing will have, or the label lies.
- **Every no says why:** «The sea is too deep here». After a finger goes up it stays a moment.
- Everything can be done without a mouse wheel and without two fingers: buttons on the screen for the view, and arrow
  keys. While sailing, a key that is held is the rudder.

## 9. Fluid with hundreds of things

- **One picture for each kind of thing** (each tree, each house by its size, the ship every 6°), with a big copy and a
  small one. Shrinking the big one on each frame costs more, and it sparkles.
- Ask `see` once for each thing, and leave out what is outside of the screen before anything else: its whole box, with
  its light, and never its middle with a fixed margin, or what is long goes away while it is still seen.
- **In a full town the reflections cost more than the houses**: each one is ten pictures. Do not paint the ones that
  have another house in front, and use three strips when they are small.
- **While somebody builds, the eye does not move: keep each piece of land as a picture.** The floor, the plain and each
  terrace, with what lies on it, in a canvas of its size, painted again only when the eye or that piece changes. Its size
  comes from the same lines that are painted, cut by the horizon and also whole, and from how far its shadows, paths and
  squares go: a box around some places of the island forgets that the ball bulges, and cuts the far shore. Take two in
  each frame, and paint the others meanwhile. The foam, the plants and the people go apart, in their order. For
  it to be still, the eye has to arrive: the last bit of a soft move takes seconds, and nobody sees it.
- Smoke, drops and sparkles are pictures or one path for all of them, never a path for each one. Far islands take one
  of 2 or 4 points of their lines. Close the pictures that nobody has looked at for some seconds.
- With nothing in the hand and the ship at rest, half of the frames are enough for the wind.
- **A pull of the land only works out again what is near it.** Keep the islands that did not change as the same objects,
  and next to each plant and path, the ones that are around it: with the same ones, it is the same. And what is worked
  out and comes out equal, as a house on its level, is the old object, or all that depends on it is made again.
- `devicePixelRatio`, 2 at most. With `prefers-reduced-motion` the sea stays still, the eye arrives at once and the
  ground does not bounce.

Mounting gives back a `destroy()` that stops the frame, the listeners (one `AbortController` for all) and the timers,
closes the pictures and takes the canvas out. Nothing lives in `window`.

## 10. Before saying that it is done

- [ ] In a sea without land, sail straight ahead until you are back: it is the same place, and nothing turned by
      itself.
- [ ] Stop in front of the first island that arrives: roof, wall, ground, in that order. No line across the sea.
- [ ] Put an island right at the edge of the screen, and another under the eye with the whole planet in sight.
- [ ] Pull land, and undo while it still moves. Pull it under a bridge, and sink an island with a house.
- [ ] Undo until the beginning: it has to be exactly the first world.
- [ ] Fill it with hundreds of houses and plants, and measure the frames sailing and pulling land, also on a processor
      four times slower.
- [ ] A phone: one finger sails and builds, two move, three do not make the view jump, and the hints fit.
- [ ] Look at a picture of it, big. Say what the worst part is, and fix it.
