// The module that the skill of the houses gives away. `node --test` runs it, without a browser.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createHouse, fallsAt, settle, swing } from '../skills/inside-the-house/dollhouse.js';

const house = createHouse();
const near = (a, b, by = 1e-6) => assert.ok(Math.abs(a - b) < by, `${a} is not ${b}`);

test('the pointer goes back to the place that was drawn', () => {
  for (const storey of [0, 1, 2])
    for (const X of [-300, 0, 80]) {
      for (const Z of [0, 50, house.depth]) {
        const floor = house.toFloor(storey, ...house.project(storey, X, 0, Z));
        near(floor.X, X);
        near(floor.Z, Z);
      }
      const wall = house.toWall(storey, ...house.project(storey, X, 90, house.depth));
      near(wall.X, X);
      near(wall.Y, 90);
      near(house.toWall(storey, ...house.project(storey, X, 90, 46), 46).Y, 90);
    }
});

test('the floor of every storey is seen, and none of them covers the next one', () => {
  for (const storey of [0, 1, 2, 5]) {
    const [, front] = house.project(storey, 0, 0, 0),
      [, back] = house.project(storey, 0, 0, house.depth);
    near(front, house.base(storey));
    assert.ok(back < front - 20);
    assert.ok(back > house.base(storey + 1));
    assert.equal(house.storeyAt((front + back) / 2, 6), storey);
    // Its ceiling is not seen from below.
    assert.ok(
      house.project(storey, 0, house.height, house.depth)[1] < house.base(storey + 1) + 1e-6,
    );
  }
});

test('a front that is closed is its own picture, and open it shows its other side', () => {
  const box = { x: -200, y: -320, w: 400, h: 300 };
  const closed = swing(box, 0, { strips: 10 });
  assert.equal(closed.back, false);
  closed.strips.forEach((s, k) => {
    near(s.x, box.x + k * 40);
    near(s.w, 40);
    near(s.y, box.y);
    near(s.h, box.h);
  });
  for (const angle of [0.4, 1.2, 1.86, 2.6]) {
    const { back, strips, corners } = swing(box, angle, { strips: 60 });
    assert.equal(back, angle > 1.6);
    // Its hinge does not move, and there is no gap between two strips.
    near(corners[0][0], box.x);
    near(corners[0][1], box.y);
    for (let k = 1; k < strips.length; k++) {
      const [a, b] = back ? [strips[k], strips[k - 1]] : [strips[k - 1], strips[k]];
      near(a.x + a.w, b.x);
    }
    // All of its picture is used, once.
    near(strips.reduce((n, s) => n + s.to - s.from, 0), 1); // prettier-ignore
    // The free edge comes to us: it is the tallest.
    assert.ok(strips.at(-1).h > strips[0].h);
  }
});

test('a front of two leaves opens the same to both sides', () => {
  for (const angle of [0, 0.4, 1.86]) {
    const box = { y: -320, w: 200, h: 300 },
      left = swing({ ...box, x: -200 }, angle, { strips: 8 }),
      right = swing({ ...box, x: 0 }, angle, { strips: 8, hinge: 'right' });
    assert.equal(left.back, right.back);
    left.strips.forEach((a, k) => {
      const b = right.strips[k];
      near(b.x + b.w, -a.x);
      near(b.h, a.h);
      near(b.from, 1 - a.to);
    });
  }
});

test('something goes to the closest place where it fits', () => {
  const taken = ([x]) => x > -10 && x < 30;
  assert.deepEqual(
    settle([50, 0], (p) => !taken(p)),
    [50, 0],
  );
  assert.deepEqual(
    settle([0, 0], (p) => !taken(p)),
    [-12, 0],
  );
  assert.equal(
    settle([0, 0], () => false),
    null,
  );
});

test('a higher window throws its light farther into the room', () => {
  const low = fallsAt(0, 60, house.depth),
    high = fallsAt(0, 120, house.depth);
  assert.ok(high.X > low.X && high.Z < low.Z);
});
