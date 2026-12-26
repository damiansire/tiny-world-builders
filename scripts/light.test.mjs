// The module that the skill of the islands by the hour gives away. `node --test` runs it, without a browser.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  createDay,
  createTurns,
  css,
  fall,
  lay,
  onlyLight,
  readColor,
  sideOf,
  smears,
  tint,
  toLight,
  towardSide,
} from '../skills/islands-by-the-hour/light.js';

const KEYS = [
  { h: 18, lamp: 'sun', from: [300, -200], sky: ['#ff8040', '#402060'], shadowA: 0.6, lamps: 0.2 },
  { h: 7, lamp: 'sun', from: [-900, -100], sky: ['#80a0ff', '#ffe0c0'], shadowA: 0.5, lamps: 0 },
  { h: 12, lamp: 'sun', from: [-200, -900], sky: ['#4080ff', '#c0e0ff'], shadowA: 0.4, lamps: 0 },
  { h: 23, lamp: 'moon', from: [500, -400], sky: ['#080820', '#202060'], shadowA: 0.3, lamps: 1 },
];
const day = createDay(KEYS, { faded: { shadowA: 0 } });

test('each key is there as it was written, and its hours go round', () => {
  for (const key of KEYS) {
    const { h, lamp, from, sky, shadowA } = day(key.h);
    assert.deepEqual([h, lamp, from, shadowA], [key.h, key.lamp, key.from, key.shadowA]);
    assert.deepEqual(sky, key.sky.map((c) => readColor(c).color)); // prettier-ignore
  }
  assert.deepEqual(day(25.5), day(1.5));
  assert.deepEqual(day(-1), day(23));
});

test('no color jumps in the whole day, midnight included', () => {
  for (let k = 1; k <= 24 * 20; k++) {
    const a = day((k - 1) / 20),
      b = day(k / 20);
    a.sky.flat().forEach((v, n) => assert.ok(Math.abs(v - b.sky.flat()[n]) < 8, `at ${k / 20}`));
    assert.ok(Math.abs(a.shadowA - b.shadowA) < 0.05, `at ${k / 20}`);
    assert.ok(
      Math.hypot(a.middle[0] - b.middle[0], a.middle[1] - b.middle[1]) < 40,
      `at ${k / 20}`,
    );
  }
});

test('a key can be written past midnight, or before it', () => {
  const [sunset, , , moon] = KEYS,
    late = createDay([...KEYS.slice(0, 3), { ...moon, h: 25 }], { faded: { shadowA: 0 } }),
    early = createDay([...KEYS.slice(0, 3), { ...moon, h: -1 }], { faded: { shadowA: 0 } });
  assert.deepEqual(late(1).sky, day(23).sky);
  for (let h = 0; h < 24; h += 0.1) {
    assert.deepEqual(early(h), day(h));
    // Always between two keys, and never past one of them.
    for (const { shadowA, lamps } of [late(h)])
      assert.ok(shadowA >= 0 && shadowA <= sunset.shadowA && lamps >= 0 && lamps <= 1, `at ${h}`);
  }
});

test('a lamp sinks before it goes, and the other one rises', () => {
  const sets = createDay(KEYS, { sets: 500 }),
    low = (h) => sets(h).from[1] - day(h).from[1];
  assert.deepEqual([18, 23, 12].map(low), [0, 0, 0]);
  assert.ok(low(19) > 0 && low(20) > low(19) && low(20.49) > 495 && low(20.51) > 495);
  assert.ok(low(21) < 495 && low(22) < low(21));
});

test('one lamp takes the place of the other while there are no shadows', () => {
  let changes = 0;
  for (let k = 1; k <= 24 * 100; k++) {
    const a = day((k - 1) / 100),
      b = day(k / 100);
    if (a.lamp === b.lamp) continue;
    changes++;
    assert.ok(Math.max(a.shadowA, b.shadowA) < 0.02);
  }
  assert.equal(changes, 2);
});

test('a shadow falls away from the light, with its foot where its thing stands', () => {
  const falls = fall([100, -300], 0.001, 0.4);
  assert.ok(falls(-500)[0] < 0 && falls(700)[0] > 0);
  let m;
  lay({ transform: (...q) => (m = q) }, 700, 50, falls(700));
  const at = (x, y) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
  assert.deepEqual(at(0, 0), [700, 50]);
  const [x, y] = at(0, -100); // the top of something that is 100 high
  assert.ok(Math.abs(x - 760) < 1e-9 && Math.abs(y - 90) < 1e-9);
});

test('the light comes from above also when the sun is lower than the thing', () => {
  assert.ok(toLight([0, 500], 0, 0)[1] < 0);
  const [x, y] = toLight([900, -300], 0, 0);
  assert.ok(x > 0 && Math.abs(Math.hypot(x, y) - 1) < 1e-9);
  assert.deepEqual([sideOf([0, 0], -900), sideOf([0, 0], 40), sideOf([0, 0], 900)], [-1, 0, 1]);
});

test('the picture of a side looks at the light, and the one under it looks up', () => {
  const sun = [300, -400];
  assert.ok(towardSide(-1, sun)[0] > 0.5 && towardSide(1, sun)[0] < -0.5);
  assert.deepEqual(towardSide(0, sun), [0, -1]);
});

test('each smear takes the double of the one before', () => {
  const all = smears(7, 1.02);
  assert.equal(all.length, 7);
  for (let k = 1; k < all.length; k++) assert.ok(Math.abs(all[k] - all[k - 1] ** 2) < 1e-9);
});

test('a canvas can have its colors changed on the way', () => {
  class Context {
    #fill = '#000';
    get fillStyle() {
      return this.#fill;
    }
    set fillStyle(v) {
      this.#fill = v;
    }
    get strokeStyle() {
      return null;
    }
    set strokeStyle(_) {}
  }
  const g = tint(new Context(), onlyLight({ '#ffe08a': '#ffcf6a' }));
  const given = (v) => ((g.fillStyle = v), g.fillStyle);
  assert.equal(given('#ffe08a'), '#ffcf6a');
  assert.equal(given('rgba(9, 9, 9, 0.4)'), 'rgba(0,0,0,0.4)');
  assert.equal(given('transparent'), 'rgba(0,0,0,0)');
  assert.equal(given({ a: 'gradient' }), '#000');
  assert.equal(new Context().fillStyle, '#000');
});

test('colors are read as they are written', () => {
  assert.deepEqual(readColor('#fa0').color, [255, 170, 0]);
  assert.equal(readColor('#00000080').a.toFixed(1), '0.5');
  assert.equal(readColor('red'), null);
  assert.deepEqual(readColor('rgb(10 20 30 / 50%)'), { color: [10, 20, 30], a: 0.5 });
  assert.equal(readColor('transparent').a, 0);
  assert.equal(css([1.4, 2, 3], 0.5), 'rgba(1,2,3,0.5)');
});

test('nobody is left without a turn while the hour does not stop', () => {
  const turns = createTurns(),
    keys = ['a', 'b', 'c', 'd', 'e'],
    times = {};
  for (let step = 0; step < 50; step++)
    for (const key of turns.next(keys, step, 2)) times[key] = (times[key] ?? 0) + 1;
  assert.deepEqual(Object.values(times), [20, 20, 20, 20, 20]);
  assert.deepEqual(turns.next(keys, 49, 9).sort(), ['a', 'b', 'c']);
  assert.deepEqual(turns.next(keys, 49, 9), []);
  // Just lit: it can wait some frames for the next light.
  assert.deepEqual(turns.next(keys, 50, 9, 3), ['d', 'e']);
});
