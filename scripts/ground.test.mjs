// The module that the skill of the floating islands gives away. `node --test` runs it, without a browser.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { area, createGround, even, hash, inside, walk } from '../skills/floating-islands/ground.js';

const ground = createGround({ x0: -1600, y0: -1200, x1: 1600, y1: 1200 });
const dab = (x, y, r, sign = 1) => ({ points: [[x, y, r]], sign });
const landOf = (...strokes) => ground.sweep(ground.createPile()(strokes));
const some = (k, n, from, to) => from + (to - from) * hash(k, n, 77);

/** Places where the field says one thing and the pieces that would be drawn say another. */
function disagreements(field) {
  const pieces = ground.pieces(field);
  let n = 0;
  for (let y = -1150; y < 1150; y += 23)
    for (let x = -1550; x < 1550; x += 23) {
      const v = ground.at(field, x, y);
      const drawn = pieces.some(
        (p) => inside(p.line, x, y) && !p.holes.some((h) => inside(h, x, y)),
      );
      if (Math.abs(v) > 6 && drawn !== v > 0) n++;
    }
  return n;
}

test('pieces join, split and have holes', () => {
  const two = [dab(-300, 0, 140), dab(300, 0, 140)];
  const bridge = { points: [[-300, 0, 90], [300, 0, 90]] }; // prettier-ignore
  const bite = { points: [[0, -300, 60], [0, 300, 60]], sign: -1 }; // prettier-ignore
  assert.equal(ground.pieces(landOf(...two)).length, 2);
  assert.equal(ground.pieces(landOf(...two, bridge)).length, 1);
  assert.equal(ground.pieces(landOf(...two, bridge, bite)).length, 2);
  assert.equal(ground.pieces(landOf(dab(0, 0, 400), dab(0, 0, 120, -1)))[0].holes.length, 1);
  assert.equal(ground.pieces(landOf()).length, 0);
});

test('nobody finds ground that is not drawn, nor void on solid ground', () => {
  // Between the size of the raw line and the size of the drawn one.
  for (const crumb of [dab(-800, 0, 35), dab(-700, 0, 31)]) {
    assert.equal(ground.pieces(landOf(crumb)).length, 0);
    assert.equal(ground.at(landOf(crumb), crumb.points[0][0], 0), -60);
  }
  for (let k = 0; k < 25; k++) {
    assert.equal(disagreements(landOf(dab(some(k, 1, -900, 900), 0, some(k, 2, 30, 62)))), 0);
    const bite = dab(some(k, 3, -150, 150), some(k, 4, -150, 150), some(k, 5, 20, 60), -1);
    assert.equal(disagreements(landOf(dab(0, 0, 300), bite)), 0);
  }
});

test('a hole that is filled leaves no shore, and the other lines do not move', () => {
  assert.ok(ground.at(landOf(dab(0, 0, 330), dab(-150, -100, 18, -1)), -130, -100) > 34);
  for (let k = 0; k < 25; k++) {
    const bites = [1, 2, 3, 4].map((n) =>
      dab(some(k, n * 3, -300, 300), some(k, n * 3 + 1, -260, 260), some(k, n * 3 + 2, 16, 66), -1),
    );
    const field = ground.createPile()([dab(0, 0, 300), ...bites]);
    assert.deepEqual(ground.pieces(ground.sweep(field)), ground.pieces(field));
  }
});

test('a smooth shore, a rough one and brushes that do not melt work too', () => {
  const smooth = createGround({ x0: -1600, y0: -1200, x1: 1600, y1: 1200, shore: 0 });
  const strokes = [dab(0, 0, 200), dab(0, 0, 16, -1)];
  const field = smooth.sweep(smooth.createPile({ rough: 0, join: 0 })(strokes));
  assert.equal(smooth.contours(field).length, 1);
  for (const [x, y] of [[0, 0], [16, 0], [0, 16], [0, -16]]) assert.ok(smooth.at(field, x, y) > 50); // prettier-ignore
  const rough = createGround({ x0: -1600, y0: -1200, x1: 1600, y1: 1200, shore: 100 });
  for (let x = -1600; x <= 1600; x += 16) assert.equal(rough.fits(x, -1184), false);
});

test('an edge is only where there is ground', () => {
  const gone = landOf(dab(0, 0, 80), dab(0, 0, 130, -1));
  assert.ok(gone.every((v) => v <= 0));
  assert.ok(ground.at(gone, 0, 105) > -44);
  assert.equal(ground.toGround(gone, 0, 105), null);
  const [dx, dy] = ground.toGround(landOf(dab(0, 0, 80)), 0, 105);
  assert.ok(dy < -4 * Math.abs(dx));
  // A rougher shore can be further from where the field says -30.
  for (const shore of [0, 26, 60]) {
    const other = createGround({ x0: -1600, y0: -1200, x1: 1600, y1: 1200, shore });
    for (let k = 0; k < 30; k++) {
      const [cx, cy, r] = [some(k, 1, -900, 900), some(k, 2, -600, 600), some(k, 3, 60, 200)];
      const land = other.createPile()([dab(cx, cy, r)]);
      for (let y = cy - r - 150; y < cy + r + 150; y += 16)
        for (let x = cx - r - 150; x < cx + r + 150; x += 16)
          if (other.at(land, x, y) > -30) assert.ok(other.toGround(land, x, y));
    }
  }
  // The land at the left is gone, and the field still slopes up to it.
  const left = landOf(dab(0, 0, 80), dab(310, 0, 100), dab(0, 0, 100, -1));
  assert.ok(ground.at(left, 118, 0) > ground.at(left, 142, 0));
  assert.ok(ground.toGround(left, 130, 0)[0] > 0);
});

test('a hole that is filled near the shore is near the shore', () => {
  const whole = landOf(dab(0, 0, 300));
  let filled = 0;
  for (let k = 0; k < 120; k++) {
    const [turn, away] = [some(k, 1, 0, 6.28), some(k, 2, 230, 330)];
    const [x, y] = [Math.cos(turn) * away, Math.sin(turn) * away];
    const before = ground.at(whole, x, y);
    const field = landOf(dab(0, 0, 300), dab(x, y, 18, -1));
    // Only where the bite left a tiny hole and did not reach the shore.
    if (before < 22 || before > 34 || ground.at(field, x, y) <= 0) continue;
    filled++;
    assert.ok(ground.at(field, x, y) < before + 14);
  }
  assert.ok(filled > 4);
});

test('piling only what is new gives the same as piling all', () => {
  const strokes = Array.from({ length: 60 }, (_, k) =>
    dab(some(k, 1, -1200, 1200), some(k, 2, -800, 800), some(k, 3, 50, 130), k % 5 ? 1 : -1),
  );
  const pile = ground.createPile();
  for (const n of [60, 20, 59, 5, 60])
    assert.deepEqual(pile(strokes.slice(0, n)), ground.createPile()(strokes.slice(0, n)));
});

test('a brush is not cut where its reach ends', () => {
  const rough = createGround({ x0: -1600, y0: -1200, x1: 1600, y1: 1200, shore: 80 });
  for (let k = 0; k < 40; k++) {
    const field = rough.createPile()([dab(some(k, 1, -900, 900), some(k, 2, -600, 600), 60)]);
    const row = Math.ceil(3200 / 16) + 1;
    field.forEach((v, n) => {
      if (v > 0) assert.ok(field[n + 1] > -60 && field[n + row] > -60 && field[n - row] > -60);
    });
  }
});

test('strokes that follow each other give the same ground as one', () => {
  const points = Array.from({ length: 61 }, (_, k) => [k * 14 - 420, 40 * Math.sin(k / 9), 50]);
  const near = [dab(400, 150, 140), dab(-300, -160, 120)];
  for (const sign of [1, -1]) {
    const first = sign > 0 ? near : [dab(0, 0, 380)];
    const parts = [0, 20, 40].map((from) => ({
      points: points.slice(from, from + 21),
      sign,
      follows: from > 0,
    }));
    const one = ground.createPile()([...first, { points, sign }]);
    const three = ground.createPile()([...first, ...parts]);
    assert.ok(one.every((v, n) => Math.abs(v - three[n]) < 1e-3));
    // And also while the hand draws, when only the last one is piled.
    const pile = ground.createPile();
    for (const n of [1, 2, 3]) pile([...first, ...parts.slice(0, n)]);
    assert.deepEqual(pile([...first, ...parts]), three);
  }
});

test('a thin brush gives one river, and the world has an end', () => {
  const river = { points: [[-900, 100, 20], [900, -200, 20]] }; // prettier-ignore
  assert.equal(ground.contours(ground.createPile({ rough: 0.35, join: 26 })([river])).length, 1);
  assert.equal(ground.fits(0, 0), true);
  assert.equal(ground.fits(1590, 0), false);
  assert.equal(ground.pieces(landOf(dab(0, 0, 9000))).length, 1);
});

test('lines keep their direction and small ones do not vanish', () => {
  const end = walk([[0, 0], [16, 0], [16, 6]], 8).at(-1); // prettier-ignore
  assert.deepEqual(end, { x: 16, y: 6, dx: 0, dy: 1 });
  const square = even([[0, 0], [4, 0], [4, 4], [0, 4]], 15); // prettier-ignore
  assert.equal(square.length, 8);
  assert.ok(area(square) > 0);
});
