// The module that the skill of the painted garden gives away. `node --test` runs it, without a browser.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  bend,
  createDirty,
  createGround,
  createSteps,
  createTufts,
  gust,
  hash,
  noise,
} from '../skills/painted-garden/meadow.js';

const ground = createGround({ half: 600 }),
  hills = ground.field((x, y) => (noise(x / 140, y / 120, 3) - 0.35) * 90),
  flat = ground.field(() => 4);
const some = (k, n, from, to) => from + (to - from) * hash(k, n, 77);

/** Whether a point is inside of some closed lines: in one that is inside another, it is out again. */
const inside = (loops, x, y) => {
  let odd = false;
  for (const loop of loops)
    loop.forEach(([ax, ay], k) => {
      const [bx, by] = loop[(k + 1) % loop.length];
      if (ay > y !== by > y && x < ax + ((y - ay) / (by - ay)) * (bx - ax)) odd = !odd;
    });
  return odd;
};

test('the place under the pointer is the one that is seen there', () => {
  for (let k = 0; k < 400; k++) {
    const x = some(k, 1, -480, 480),
      y = some(k, 2, -400, 400),
      sy = ground.seen(hills, x, y),
      found = ground.under(hills, x, sy);
    assert.ok(Math.abs(ground.seen(hills, x, found) - sy) < 0.8, `${x}, ${y}`);
    // If it is another place, it is in front of this one and hides it.
    assert.ok(found > y - 1, `${x}, ${y}: found ${found}`);
  }
});

test('on the water, the pointer is on its surface', () => {
  const lake = ground.pull(flat, [{ x: 0, y: 0, by: -48 }]);
  assert.ok(ground.at(lake, 0, 0) < ground.level);
  assert.ok(Math.abs(ground.under(lake, 0, -ground.level * ground.lift) - 0) < 1);
});

test('a pull changes only what is close, and nothing where the ground is not loose', () => {
  const loose = ground.field((x) => (x > 0 ? 1 : 0)),
    up = ground.pull(flat, [{ x: 0, y: 0, by: 90 }], { loose });
  assert.ok(ground.at(up, 30, 0) > 60);
  assert.equal(ground.at(up, -30, 0), 4);
  assert.equal(ground.at(up, 200, 0), 4);
  assert.equal(ground.at(flat, 30, 0), 4);
  const much = ground.pull(flat, Array(9).fill({ x: 0, y: 0, by: 120 }));
  assert.equal(Math.max(...much), 150);
});

test('the shore goes around all the water and around nothing else', () => {
  const loops = ground.contours(hills);
  assert.ok(loops.length > 1);
  for (let k = 0; k < 1500; k++) {
    const x = some(k, 3, -590, 590),
      y = some(k, 4, -590, 590),
      z = ground.at(hills, x, y);
    if (Math.abs(z - ground.level) > 3)
      assert.equal(inside(loops, x, y), z < ground.level, `${x}, ${y}`);
  }
  assert.deepEqual(ground.contours(flat), []);
});

test('the water that gets to the border of the grid ends there', () => {
  const small = createGround({ half: 60 }),
    river = small.contours(small.field((_x, y) => (Math.abs(y) < 20 ? -30 : 20)));
  assert.equal(river.length, 1);
  assert.equal(inside(river, -59, 0), true);
  assert.equal(inside(river, 0, 40), false);
  assert.equal(small.contours(small.field((x) => (x < 5 ? -30 : 20))).length, 1);
  assert.equal(small.contours(small.field(() => -30)).length, 1);
});

test('a house stands on flat ground', () => {
  const z = hills.slice();
  ground.flatten(z, 60, 40, 70);
  const h = ground.at(z, 60, 40);
  for (const [x, y] of [
    [20, 40],
    [100, 40],
    [60, 10],
    [60, 80],
  ])
    // prettier-ignore
    assert.ok(Math.abs(ground.at(z, x, y) - h) < 0.01);
  assert.equal(ground.at(z, 300, 300), ground.at(hills, 300, 300));
});

test('the tufts come from the back to the front, and each one is in its cell', () => {
  const round = (x, y) => Math.hypot(x, y) < 560,
    tufts = createTufts({ half: 600, inside: round });
  assert.ok(tufts.x.length > 5000);
  for (let k = 1; k < tufts.y.length; k++) assert.ok(tufts.y[k] > tufts.y[k - 1] - 8.2);
  const [a, b] = tufts.between(-50, 50);
  tufts.y.forEach((y, k) => {
    if (y > -50 && y < 50) assert.ok(k >= a && k < b);
  });
  let n = 0;
  tufts.inBox(-600, -600, 600, 600, (cx, cy, own) => {
    n += own.length;
    for (const k of own)
      assert.ok(Math.abs(tufts.x[k] - cx) <= 24.01 && Math.abs(tufts.y[k] - cy) <= 24.01);
  });
  assert.equal(n, tufts.x.length);
  assert.ok(createTufts().x.length > n);
});

test('a blade that nothing pushes is where it was painted, and it never gets longer', () => {
  assert.deepEqual(bend(3, -20, 0, 0), [3, -20]);
  for (let k = 0; k < 200; k++) {
    const [x, y] = bend(3, -20, some(k, 5, -2, 2), some(k, 6, -1, 1));
    assert.ok(Math.abs(Math.hypot(x, y) - Math.hypot(3, 20)) < 1e-9);
  }
});

test('the wind leaves most of the meadow quiet', () => {
  let calm = 0;
  for (let k = 0; k < 4000; k++)
    if (gust(some(k, 7, -900, 900), some(k, 8, -900, 900), k / 40) < 0.03) calm++;
  assert.ok(calm > 2000 && calm < 3800, `${calm}`);
});

test('the grass stands up again, and then costs nothing', () => {
  const steps = createSteps(ground);
  steps.press(0, 0, 60, 0.9);
  const k = ground.field((x, y) => (x === 24 && y === 0 ? 1 : 0)).indexOf(1);
  assert.ok(steps.x[k] > 0.2);
  // The cell of a tuft knows it, also when the foot was in the next one.
  assert.ok(steps.touches(0, 0) && steps.touches(72, 0));
  assert.ok(!steps.touches(240, 0) && !steps.touches(0, -240));
  // The foot at one border is not at the other one.
  steps.press(-600, 12, 30, 0.9);
  assert.ok(steps.touches(-588, 0) && !steps.touches(588, 0));
  for (let t = 0; t < 12; t += 0.05) steps.rise(0.05);
  assert.equal(steps.any() || steps.touches(0, 0), false);
  assert.equal(steps.x[k], 0);
});

test('only what changed is painted again, and small changes add up', () => {
  const dirty = createDirty(ground, { z: 0.3 });
  const area = (boxes) => boxes.reduce((s, [a, b, c, d]) => s + (c - a) * (d - b), 0);
  dirty.compare({ z: flat });
  assert.equal(area(dirty.take()), 1200 * 1200);
  dirty.compare({ z: flat });
  assert.deepEqual(dirty.take(), []);
  const up = ground.pull(flat, [{ x: 0, y: 0, by: 90 }]);
  dirty.compare({ z: up });
  const boxes = dirty.take();
  // The box has the hill where it is seen now and where it was.
  assert.ok(boxes.some(([a, b, c, d]) => a <= 0 && c >= 0 && b <= -58 && d >= -58));
  assert.ok(area(boxes) < 1200 * 1200 * 0.25);
  // Twenty steps that nobody sees are one that everybody does.
  let seen = 0;
  for (let k = 1; k <= 20; k++) {
    dirty.compare({ z: up.map((h) => h + k * 0.1) });
    seen += dirty.take().length;
  }
  assert.ok(seen > 0);
});

test('a box that was taken can be marked again, and it is the same one', () => {
  const dirty = createDirty(ground, { z: 0.3 });
  dirty.take();
  dirty.mark(-120, -120, 120, 120);
  assert.deepEqual(dirty.take(), [[-120, -120, 120, 120]]);
});

test('takes a few squares at a time', () => {
  const dirty = createDirty(ground, { z: 0.3 });
  let squares = 0,
    turns = 0;
  while (dirty.any() && turns < 200) {
    const boxes = dirty.take(undefined, 9);
    for (const [a, b, c, d] of boxes) squares += ((c - a) * (d - b)) / 120 ** 2;
    turns++;
  }
  assert.equal(squares, 100);
  assert.equal(turns, 12);
});
