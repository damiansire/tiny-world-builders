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

test('a stroke that follows another is one stroke with it', () => {
  const points = Array.from({ length: 41 }, (_, k) => [k * 20 - 400, 0, 20]);
  const pile = (strokes) => ground.createPile({ rough: 0.35, join: 26 })(strokes);
  const one = pile([{ points }]);
  const two = pile([{ points: points.slice(0, 21) }, { points: points.slice(20), follows: true }]);
  for (let y = -60; y <= 60; y += 4)
    assert.ok(Math.abs(ground.at(one, 0, y) - ground.at(two, 0, y)) < 1);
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
