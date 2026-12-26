// The module that the skill of the isometric village gives away. `node --test` runs it, without a browser.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  behind,
  createIso,
  hash,
  outline,
  sortBoxes,
  wobble,
} from '../skills/isometric-village/iso.js';

const iso = createIso(48);
const near = (a, b, much = 1e-9) => a.every((v, k) => Math.abs(v - b[k]) <= much);
const block = (x, y, w, h = w) =>
  Array.from({ length: w * h }, (_, k) => [x + (k % w), y + Math.floor(k / w)]);
/** The area inside of a line. Its sign says which way it turns. */
const area = (line) =>
  line.reduce((n, [x, y], k) => {
    const [x1, y1] = line[(k + 1) % line.length];
    return n + (x * y1 - x1 * y) / 2;
  }, 0);

test('a point goes to the screen and comes back', () => {
  assert.deepEqual(iso.toScreen(1, 0), [48, 24]);
  assert.deepEqual(iso.toScreen(0, 1), [-48, 24]);
  for (const [x, y, z] of [
    [3.2, -4.7, 0],
    [-6.1, 2.4, 40],
    [0, 0, -10],
  ])
    assert.ok(near(iso.toGround(...iso.toScreen(x, y, z), z), [x, y]));
});

/** What is seen at a point, the slow way: every square is painted from the back, and the last one stays. */
function painted(sx, sy, heights, size) {
  let seen = null;
  for (let sum = 0; sum <= 2 * size; sum++)
    for (let x = 0; x < size; x++) {
      const y = sum - x;
      if (y < 0 || y >= size) continue;
      const h = heights(x, y);
      for (let z = 0; z <= h; z += 0.5) {
        const [fx, fy] = iso.toGround(sx, sy, z);
        if (Math.floor(fx) === x && Math.floor(fy) === y) seen = { x, y };
      }
    }
  return seen;
}
test('the pointer finds the square that is seen, and not the one that is hidden', () => {
  const size = 8,
    level = (x, y) => Math.floor(hash(x, y, 3) ** 2 * 5) * 20,
    heightOf = (x, y) => (x < 0 || y < 0 || x >= size || y >= size ? null : level(x, y));
  let walls = 0;
  for (let k = 0; k < 900; k++) {
    const sx = (hash(k, 1) - 0.5) * 760,
      sy = hash(k, 2) * 460 - 80,
      hit = iso.pick(sx, sy, heightOf, { top: 80 }),
      slow = painted(sx, sy, level, size);
    // A pixel right on an edge can go to either side.
    const edge = [-1.5, 1.5].some((d) => {
      const other = painted(sx, sy + d, level, size);
      return other?.x !== slow?.x || other?.y !== slow?.y;
    });
    if (edge) continue;
    assert.equal(hit?.x, slow?.x);
    assert.equal(hit?.y, slow?.y);
    if (hit?.wall) walls++;
  }
  assert.ok(walls > 20);
});
test('it says which wall was touched', () => {
  const tower = (x, y) => (x === 2 && y === 2 ? 60 : 0),
    at = (x, y, z) => iso.pick(...iso.toScreen(x, y, z), tower, { top: 60 });
  assert.equal(at(2.5, 2.5, 60).wall, null);
  assert.deepEqual([at(3, 2.5, 30).wall, at(2.5, 3, 30).wall], ['right', 'left']);
  assert.equal(at(4.5, 4.5, 0).wall, null);
});

/** Things of any size that do not step on each other. */
function crowd(seed, n) {
  const placed = [];
  for (let k = 0; k < n * 6 && placed.length < n; k++) {
    const long = hash(k, seed, 1) < 0.5,
      size = 1 + Math.floor(hash(k, seed, 2) * 5),
      box = {
        x: Math.floor(hash(k, seed, 3) * 14),
        y: Math.floor(hash(k, seed, 4) * 14),
        w: long ? size : 1,
        h: long ? 1 : size,
      },
      free = (o) =>
        o.x + o.w <= box.x || box.x + box.w <= o.x || o.y + o.h <= box.y || box.y + box.h <= o.y;
    if (placed.every(free)) placed.push(box);
  }
  return placed;
}
/** Whether they share some column of the screen. */
const overlap = (a, b) => a.x - a.y - a.h < b.x + b.w - b.y && b.x - b.y - b.h < a.x + a.w - a.y;
const wrongPairs = (order) => {
  let n = 0;
  for (let i = 0; i < order.length; i++)
    for (let j = i + 1; j < order.length; j++)
      if (overlap(order[i], order[j]) && !behind(order[i], order[j])) n++;
  return n;
};
test('long things are put in order, where their middle is not enough', () => {
  const middle = (b) => b.x + b.w / 2 + b.y + b.h / 2;
  let byMiddle = 0;
  for (let seed = 0; seed < 30; seed++) {
    const all = crowd(seed, 24);
    byMiddle += wrongPairs([...all].sort((a, b) => middle(a) - middle(b)));
    assert.equal(wrongPairs(sortBoxes(all)), 0);
  }
  assert.ok(byMiddle > 0);
});
test('one square of difference is still right by the middle, and more is not', () => {
  const middle = (b) => b.x + b.w / 2 + b.y + b.h / 2;
  /** Every place of one beside the other, where they share a column of the screen. */
  const wrong = (sizes) => {
    let n = 0;
    for (const [w, h] of sizes)
      for (const [w1, h1] of sizes)
        for (const [x, y] of block(-6, -6, 13)) {
          const a = { x: 0, y: 0, w, h },
            b = { x, y, w: w1, h: h1 },
            apart = x >= w || x + w1 <= 0 || y >= h || y + h1 <= 0;
          if (!apart || !overlap(a, b)) continue;
          if (behind(a, b) ? middle(a) > middle(b) : middle(a) < middle(b)) n++;
        }
    return n;
  };
  assert.equal(wrong([[1, 1], [2, 2], [3, 2], [2, 3]]), 0); // prettier-ignore
  assert.ok(wrong([[1, 1], [5, 1]]) > 0); // prettier-ignore
});
test('for squares, the middle is enough', () => {
  for (let seed = 0; seed < 30; seed++) {
    const all = [];
    for (let k = 0; k < 200; k++) {
      const s = 1 + Math.floor(hash(k, seed, 2) * 3),
        box = { x: Math.floor(hash(k, seed, 3) * 20), y: Math.floor(hash(k, seed, 4) * 20), w: s, h: s }; // prettier-ignore
      if (all.every((o) => o.x + o.w <= box.x || box.x + s <= o.x || o.y + o.h <= box.y || box.y + s <= o.y)) all.push(box); // prettier-ignore
    }
    assert.equal(wrongPairs(all.sort((a, b) => a.x + a.w / 2 + a.y + a.h / 2 - (b.x + b.w / 2 + b.y + b.h / 2))), 0); // prettier-ignore
  }
});
test('what stands on something goes after it', () => {
  const table = { x: 0, y: 0, w: 2, h: 2, tall: 30 },
    cup = { x: 0, y: 0, w: 1, h: 1, z: 30, tall: 5 };
  assert.deepEqual(sortBoxes([cup, table]), [table, cup]);
});

test('an outline goes around its squares', () => {
  const [line, ...more] = outline(block(0, 0, 3, 2), { radius: 0 });
  assert.equal(more.length, 0);
  assert.ok(Math.abs(Math.abs(area(line)) - 6) < 1e-6);
  const inner = outline(block(0, 0, 3, 2), { radius: 0, margin: 0.1 })[0];
  assert.ok(Math.abs(Math.abs(area(inner)) - 2.8 * 1.8) < 1e-6);
});
test('a hole turns the other way', () => {
  const ring = block(0, 0, 3).filter(([x, y]) => x !== 1 || y !== 1);
  const [a, b] = outline(ring).map(area);
  assert.ok(a * b < 0);
});
test('squares that only touch at a corner stay apart, whichever comes first', () => {
  const without = (cells, ...out) => cells.filter((c) => !out.some((o) => o.join() === c.join())),
    shapes = [
      [block(0, 0, 2).filter(([x, y]) => x === y), 2],
      [block(0, 0, 2).filter(([x, y]) => x !== y), 2],
      // A ring that touches itself is one line, and two holes that touch are one hole.
      [without(block(0, 0, 3), [1, 1], [2, 2]), 1],
      [without(block(0, 0, 4), [1, 1], [2, 2]), 2],
    ];
  for (const [cells, lines] of shapes)
    for (let k = 0; k < 40; k++) {
      const some = [...cells].sort((a, b) => hash(...a, k) - hash(...b, k));
      for (const all of [some, [...some].reverse()]) {
        const shape = outline(all, { radius: 0 });
        assert.equal(shape.length, lines, JSON.stringify(all));
        assert.ok(Math.abs(shape.reduce((sum, l) => sum + area(l), 0) - cells.length) < 1e-6);
      }
    }
});
test('a square that is twice in the list counts once', () => {
  const strip = block(0, 0, 3, 1);
  for (const twice of [strip, strip.slice(0, 1), strip.slice(1, 2), strip.slice(2)])
    assert.deepEqual(outline([...strip, ...twice]), outline(strip));
});
test('a side that grows does not move on its other end', () => {
  for (const how of [{}, { soft: 1 }]) {
    const points = (n) => new Set(outline(block(0, 0, n, 1), how)[0].map((p) => wobble(p).map((v) => v.toFixed(6)).join())), // prettier-ignore
      before = points(6),
      after = points(7),
      // All but its last corners.
      kept = [...before].filter((p) => after.has(p));
    assert.ok(kept.length > before.size * 0.6);
  }
});
test('a slope is a saw with round corners, and it is straight when it is soft', () => {
  const slope = block(0, 0, 9).filter(([x, y]) => x + y < 9),
    /** How far from a straight line its middle goes. */
    waves = (how) => {
      const sums = outline(slope, how)[0]
        .filter(([x, y]) => x > 2.5 && y > 2.5)
        .map(([x, y]) => x + y);
      return Math.max(...sums) - Math.min(...sums);
    };
  assert.ok(waves({ radius: 0.5 }) > 0.4);
  assert.ok(waves({ soft: 1 }) < 1e-6);
  // What is small does not melt, and a hole is still a hole.
  assert.ok(Math.abs(area(outline([[0, 0]], { soft: 1 })[0])) > 0.7);
  const ring = block(0, 0, 3).filter(([x, y]) => x !== 1 || y !== 1);
  assert.ok(outline(ring, { soft: 1 }).map(area).reduce((a, b) => a * b) < 0); // prettier-ignore
});
