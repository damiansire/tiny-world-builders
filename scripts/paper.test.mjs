// The module that the skill of the pop-up book gives away. `node --test` runs it, without a browser.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  createOpening,
  createSheets,
  createStage,
  fold,
  hash,
  nearer,
  overshoot,
} from '../skills/pop-up-book/paper.js';

const stage = createStage();
const round = (x, z) => 1 - (x / 1100) ** 2 - ((z - 620) / 540) ** 2;
const sheets = createSheets({ x0: -1296, z0: -48, x1: 1296, z1: 1300, shape: round });
const up = (r, ...points) => ({ sign: 1, r, points });
const down = (r, ...points) => ({ sign: -1, r, points });
const near = (a, b, by = 1e-6) => assert.ok(Math.abs(a - b) < by, `${a} is not ${b}`);
/** Whether a place is inside of closed lines, and not in a hole of them. */
const inside = (lines, x, z) =>
  lines.reduce((odd, line) => {
    line.forEach(([ax, az], k) => {
      const [bx, bz] = line[(k + 1) % line.length];
      if (az > z !== bz > z && x < ax + ((z - az) * (bx - ax)) / (bz - az)) odd = !odd;
    });
    return odd;
  }, false);

test('a pixel and its place are the same thing, at any height and in any view', () => {
  for (let k = 0; k < 60; k++) {
    const view = { zoom: 0.4 + hash(k), x: (hash(k + 1) - 0.5) * 600, middle: 700, base: 640 },
      [x, z, h] = [(hash(k + 2) - 0.5) * 2000, hash(k + 3) * 1200, (hash(k + 4) - 0.3) * 200];
    const [X, Y] = stage.toPixel(view, x, z, h),
      [x2, z2] = stage.toPlane(view, X, Y, h);
    near(x2, x, 1e-6);
    near(z2, z, 1e-6);
    // The picture that was painted once falls on the same pixel.
    const [a, b, c, d, e, f] = stage.planeMatrix(view, h),
      [u, v] = stage.project(x, z, h);
    near(a * u + c * v + e, X);
    near(b * u + d * v + f, Y);
    // And also when it was painted for the height where it ends, and is still rising.
    const m = stage.planeMatrix(view, h * hash(k + 5), h),
      now = stage.toPixel(view, x, z, h * hash(k + 5));
    near(m[0] * u + m[2] * v + m[4], now[0]);
    near(m[1] * u + m[3] * v + m[5], now[1]);
  }
});

test('a cut-out goes from its slot to its feet, and shows its back only in between', () => {
  const lean = stage.lean(600);
  assert.deepEqual([fold(1, lean).tall, fold(0, lean).tall], [1, 0]);
  const talls = Array.from({ length: 101 }, (_, k) => fold(k / 100, lean).tall);
  const back = talls.indexOf(Math.min(...talls)),
    first = talls.findIndex((t) => t < 0);
  assert.ok(talls[back] < -0.05);
  // Coming out of its slot it is only a sliver, and after its back it only rises.
  assert.ok(Math.max(...talls.slice(0, first)) < 0.06);
  for (let k = back + 1; k <= 100; k++) assert.ok(talls[k] > talls[k - 1]);
  // Where the skill says that the white back is seen.
  for (const z of [0, 600, 1270])
    for (const v of [0.05, 0.1, 0.4, 0.6, 0.9]) assert.ok(fold(v, stage.lean(z)).tall > 0);
  assert.ok(fold(0.25, stage.lean(1270)).tall < 0);
  assert.ok(Math.max(...talls.map((_, k) => overshoot(k / 100))) > 1.02);
  near(overshoot(0), 0);
  near(overshoot(1), 1);
});

test('nothing stands where the roll has not passed, and everything does when it ends', () => {
  const depth = 1270,
    { opens, closes } = createOpening({ depth });
  for (let t = 0; t < opens.lasts; t += 0.05)
    for (let z = 0; z <= depth; z += 127) {
      if (z < opens.roll(t)) assert.equal(opens.up(t, z), 0);
      if (z < closes.roll(t)) near(closes.up(t, z), 0);
    }
  for (let z = 0; z <= depth; z += 127) {
    near(opens.up(opens.lasts, z), 1);
    assert.equal(closes.up(0, z), 1);
    near(closes.up(closes.lasts, z), 0);
  }
});

test('what the scissors cut is what the hand finds', () => {
  const strokes = [
    up(150, [-500, 600], [-300, 560]),
    up(90, [-420, 600]),
    down(74, [100, 200], [200, 700], [500, 800]),
    up(120, [600, 500], [800, 640]),
    down(60, [700, 560]),
  ];
  const field = sheets.pile(strokes);
  for (let k = 0; k <= 4; k++) {
    const lines = sheets.cut(field, k - 0.5);
    for (let x = -1200; x < 1200; x += 37)
      for (let z = 0; z < 1240; z += 29) {
        // Next to the cut the corners are round, and nobody sees which side it is.
        if (Math.abs(sheets.at(field, x, z) - (k - 0.5)) < 0.12) continue;
        assert.equal(inside(lines, x, z), sheets.level(field, x, z) >= k, `${k}: ${x}, ${z}`);
      }
  }
});

test('strokes pile up, are cut down to the hole, and keep off what is not to be touched', () => {
  const kept = createSheets({
    x0: -1296,
    z0: -48,
    x1: 1296,
    z1: 1300,
    shape: round,
    keep: (x, z) => (Math.hypot(x, z - 600) < 200 ? 0 : 1),
  });
  const hill = up(150, [-600, 600], [-560, 600]);
  assert.equal(sheets.level(sheets.pile([hill, hill]), -580, 600), 2);
  assert.equal(sheets.level(sheets.pile([hill, down(150, ...hill.points)]), -580, 600), 0);
  assert.equal(sheets.level(sheets.pile([down(150, ...hill.points)]), -580, 600), -1);
  assert.equal(kept.level(kept.pile([up(300, [0, 600])]), 0, 600), 0);
  // At the edge of the ground no pile stays in the air.
  const field = sheets.pile(Array.from({ length: 6 }, () => up(260, [900, 600], [1200, 600])));
  for (let x = 900; x < 1290; x += 10)
    if (round(x, 600) < -0.03) assert.equal(sheets.level(field, x, 600), -1);
});

test('a pixel on a pile finds the pile, and not the ground that it hides', () => {
  const thick = 29,
    view = { zoom: 0.6, x: 0, middle: 700, base: 640 },
    field = sheets.pile([1, 2, 3].map(() => up(200, [0, 600], [40, 600])));
  const pick = (X, Y) => sheets.pick(field, (h) => stage.toPlane(view, X, Y, h), thick);
  for (let z = 520; z < 680; z += 20) {
    const [X, Y] = stage.toPixel(view, 20, z, 3 * thick),
      p = pick(X, Y);
    assert.equal(p.level, 3);
    near(p.z, z, 1e-6);
  }
});

test('what is nearer than the feet of a cut-out is cut out of a sheet', () => {
  const [line] = sheets.cut(sheets.pile([up(200, [-200, 600], [240, 600])]), 0.5),
    part = nearer(line, 610);
  for (let x = -480; x < 520; x += 23)
    for (let z = 330; z < 880; z += 19)
      assert.equal(inside([part], x, z), z < 610 && inside([line], x, z), `${x}, ${z}`);
  assert.deepEqual(nearer(line, 0), []);
  assert.deepEqual(nearer(line, 5000), line);
});

test('the ground is closed although its shape has no end, and it can begin as only water', () => {
  const box = { x0: 0, z0: 0, x1: 1000, z1: 1000 },
    all = createSheets({ ...box, shape: () => 1 });
  assert.equal(all.cut(all.pile([]), -0.5).length, 1);
  assert.equal(all.level(all.pile([]), 500, 500), 0);
  const water = down(1500, [500, 500]),
    field = all.pile([water, up(120, [300, 300]), up(120, [700, 700])]);
  assert.equal(all.cut(field, -0.5).length, 2);
  assert.equal(all.level(field, 300, 300), 0);
  assert.equal(all.level(field, 500, 500), -1);
  // The ink of a stroke, before there is any sheet: one closed line, also when it goes out of the grid.
  for (const points of [
    [
      [300, 300],
      [600, 300],
    ],
    [
      [0, 500],
      [60, 500],
    ],
    [
      [500, 20],
      [980, 990],
    ],
  ]) {
    const lines = all.cut(all.share(up(90, ...points)), 0.5);
    assert.equal(lines.length, 1);
    lines[0].forEach(([x, z], k) => {
      const [x2, z2] = lines[0][(k + 1) % lines[0].length];
      assert.ok(Math.hypot(x2 - x, z2 - z) < 48);
    });
  }
});
