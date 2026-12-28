// The module that the skill of the curved sea gives away. `node --test` runs it, without a browser.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  carry,
  createBall,
  createEye,
  createGround,
  createNet,
  dot,
  leftOf,
  toward,
  turn,
  unit,
} from '../skills/curved-sea/ball.js';

const ball = createBall(3000);
const { R, go, far, mapAt } = ball;
const near = (a, b, by) => assert.ok(Math.abs(a - b) <= by, `${a} is not ${b}`);
/** From -1 to 1, the same numbers on every run. */
const some = (k, n) => (Math.sin(k * 127.1 + n * 311.7) * 43758.5453) % 1;
const place = (k) => unit([some(k, 1), some(k, 2), some(k, 3)]);

test('straight ahead for long enough comes back to the same place, over the poles too', () => {
  for (let k = 0; k < 20; k++) {
    const start = place(k),
      ahead = toward(start, place(k + 50));
    let [p, d] = [start, ahead];
    for (let i = 0; i < 360; i++) {
      const q = go(p, d, (2 * Math.PI * R) / 360);
      d = carry(d, p, q);
      p = q;
    }
    near(far(p, start), 0, 0.01);
    near(dot(d, ahead), 1, 1e-6);
  }
});

test('turning, measuring and going there agree', () => {
  for (let k = 0; k < 40; k++) {
    const p = place(k),
      d = toward(p, place(k + 9)),
      q = go(p, d, 700);
    near(far(p, q), 700, 1e-6);
    near(dot(toward(p, q), d), 1, 1e-9);
    near(leftOf(p, d, turn(d, p, 0.7)), 0.7, 1e-9);
    const map = mapAt(p),
      [x, y] = map.of(map.at(120, -340));
    near(x, 120, 1e-6);
    near(y, -340, 1e-6);
  }
});

const view = createEye(ball);
function lookFrom(k, high = 500) {
  const at = place(k);
  view.place({
    at,
    ahead: toward(at, place(k + 7)),
    high,
    down: 0.6,
    focus: 900,
    cx: 600,
    cy: 400,
  });
}

test('a pixel and its place are the same thing in both directions', () => {
  for (let k = 0; k < 20; k++) {
    lookFrom(k);
    let hits = 0;
    for (let x = 50; x < 1200; x += 130)
      for (let y = 50; y < 800; y += 90) {
        const p = view.touch(x, y, 60);
        if (!p) continue;
        hits++;
        const s = view.see(p, 60);
        near(s.x, x, 1e-6);
        near(s.y, y, 1e-6);
      }
    assert.ok(hits > 20);
  }
});

test('from far, the top of something is seen before its foot', () => {
  lookFrom(3);
  const { eye } = view,
    tower = 150,
    /** Whether the sea does not cover what is `h` high, `a` radians from the eye. */
    seen = (a, h) => {
      const p = go(eye.at, eye.ahead, a * R),
        s = view.see(p, h),
        water = view.touch(s.x, s.y);
      return !water || view.see(water).z >= s.z;
    };
  assert.ok(seen(eye.reach * 0.9, 0));
  assert.ok(!seen(eye.reach * 1.2, 0));
  assert.ok(seen(eye.reach * 1.2, tower));
  assert.ok(!seen(eye.reach * 3, tower));
});

test('a line that goes past the horizon is cut there, and is still closed', () => {
  lookFrom(5);
  const { eye } = view,
    ring = (away) => {
      const map = mapAt(go(eye.at, eye.ahead, away * R));
      return Array.from({ length: 80 }, (_, i) =>
        map.at(200 * Math.cos((i * Math.PI) / 40), 200 * Math.sin((i * Math.PI) / 40)),
      );
    };
  const edge = view.outline(view.circle(eye.reach));
  const top = Math.min(...edge.map(([, y]) => y));
  assert.equal(view.outline(ring(eye.reach * 0.6)).length, 80);
  const cut = view.outline(ring(eye.reach));
  assert.ok(cut.length > 20 && cut.length < 80);
  for (const [, y] of cut) assert.ok(y > top - 0.5);
  assert.deepEqual(view.outline(ring(eye.reach * 2)), []);
  assert.equal(view.outline(ring(eye.reach * 1.2), 0, true).length, 80);
});

test('of a hill, only the part that is nearer hides what stands behind it', () => {
  lookFrom(5);
  const { eye } = view,
    map = mapAt(go(eye.at, eye.ahead, 900)),
    // A ridge that goes across, with an arm that is farther than the house.
    hill = [
      [-300, -80],
      [300, -80],
      [300, 400],
      [200, 400],
      [200, 0],
      [-300, 0],
    ]
      // With a place every few units, as the lines of the ground have.
      .flatMap(([x, y], i, all) => {
        const [a, b] = all[(i + 1) % all.length];
        return Array.from({ length: 40 }, (_, k) => [
          x + ((a - x) * k) / 40,
          y + ((b - y) * k) / 40,
        ]);
      })
      .map(([x, y]) => map.at(...turned(x, y))),
    house = map.at(...turned(0, 60));
  /** `y` goes away from the eye, and `x` to its right. */
  function turned(x, y) {
    const [ax, ay] = map.of(go(map.at(0, 0), carry(eye.ahead, eye.at, map.at(0, 0)), 1));
    return [x * ay + y * ax, y * ay - x * ax];
  }
  const pixel = (x, y, h = 60) => view.see(map.at(...turned(x, y)), h),
    line = view.skyline([hill], 60, house, 90);
  // The far edge of the ridge, all along the house, and under it nothing of the house is seen.
  assert.equal(line.length, 25);
  for (const q of line) {
    assert.ok(q);
    assert.ok(Math.abs(q.y - pixel(0, 0).y) < 3, `${q.y} and ${pixel(0, 0).y}`);
  }
  assert.ok(line.at(-1).x > line[0].x);
  assert.ok(line[12].y < pixel(0, 60, 15).y, 'it hides the foot of the house');
  // Nothing in front of it, and only the arm at its side.
  assert.ok(view.skyline([hill], 60, map.at(...turned(0, -200)), 90).every((q) => !q));
  const beside = view.skyline([hill], 60, map.at(...turned(150, 200)), 90);
  // It is built against the arm: what hides it begins farther in front.
  assert.ok(beside.at(-1).y > pixel(230, 200).y + 5);
  // Through a hollow in the hill, the house is seen.
  const hollow = [
    [-40, -60],
    [40, -60],
    [40, -10],
    [-40, -10],
  ].map(([x, y]) => map.at(...turned(x, y)));
  const edge = view.skyline([hill, hollow], 60, map.at(...turned(0, -20)), 20);
  assert.ok(Math.abs(edge[12].y - pixel(0, -60).y) < 3);
});

test('from high above, a hill that is over the house on the screen does not hide it', () => {
  lookFrom(5, 3000);
  const { eye } = view,
    left = turn(eye.ahead, eye.at, Math.PI / 2),
    at = (x, y) => go(go(eye.at, eye.ahead, y), left, -x),
    hill = [
      [-200, -120],
      [200, -120],
      [200, -20],
      [-200, -20],
    ].map(([x, y]) => at(x, y));
  // Past the place under the eye, and at its side.
  for (const [x, y] of [
    [0, -160],
    [0, -300],
    [260, -70],
    [-300, -60],
  ])
    assert.ok(
      view.skyline([hill], 60, at(x, y), 60).every((q) => !q),
      `${x} ${y}`,
    );
});

test('the sky is the water that is nearest, also under the whole planet', () => {
  lookFrom(3, 5400);
  const { eye } = view;
  view.place({ ...eye, down: Math.PI / 2 - 0.02 });
  for (const [x, y] of [
    [0, 1],
    [0, -1],
    [1, 0],
    [-1, 0.4],
  ]) {
    const [px, py] = [eye.cx + x * 5000, eye.cy + y * 5000],
      q = view.see(view.touchSea(px, py));
    assert.equal(view.touch(px, py), null);
    assert.ok(q.side > 0);
    const angle = Math.atan2(q.y - eye.cy, q.x - eye.cx) - Math.atan2(y, x);
    assert.ok(Math.abs(Math.sin(angle / 2)) < 0.05);
  }
});

test('the sea is never empty: the circle of the horizon is not cut by the horizon', () => {
  for (let k = 0; k < 200; k++) {
    lookFrom(k, 300 + (k % 17) * 330);
    const { eye } = view,
      whole = view.outline(view.circle(eye.reach), 0, true);
    assert.equal(view.outline(view.circle(eye.reach)).length, whole.length);
    assert.ok(whole.length > 60);
  }
});

test('what is in the sky rests on the horizon, wherever the eye looks', () => {
  lookFrom(8);
  const { eye } = view;
  for (const right of [-0.5, 0, 0.7]) {
    const star = view.seeSky(right, 0),
      sea = view.see(go(eye.at, turn(eye.ahead, eye.at, -right), eye.reach * R));
    near(star.x, sea.x, 1e-6);
    near(star.y, sea.y, 1e-6);
    assert.ok(view.seeSky(right, 0.2).y < star.y);
  }
});

test('the net has no holes, and gives all that is near and nothing else', () => {
  const net = createNet(4000);
  for (let k = 0; k < 30; k++) {
    const p = k ? place(k) : [0, 1, 0],
      found = net.near(p, 0.2),
      all = net.places.flatMap((q, i) => (dot(p, q) > Math.cos(0.2) ? [i] : []));
    assert.deepEqual(found, all);
    assert.ok(net.near(p, 0.06).length > 0);
  }
});

// --- The ground ---------------------------------------------------------------------------------------
const sea = mapAt(unit([0.2, -0.7, 0.6]));
const push = (x, y, r, high = 1, sinks = false) => ({ p: sea.at(x, y), r, high, sinks });
/** Whether `p` is inside an odd number of lines: a lake is inside its island. */
function inside(lines, p) {
  const map = mapAt(p);
  let odd = false;
  for (const line of lines) {
    const flat = line.map((q) => map.of(q));
    flat.forEach(([x, y], i) => {
      const [a, b] = flat.at(i - 1);
      if (y > 0 !== b > 0 && x + ((a - x) * -y) / (b - y) > 0) odd = !odd;
    });
  }
  return odd;
}

test('land comes up, joins, rises and sinks', () => {
  const ground = createGround(ball);
  assert.deepEqual(ground.raise([]), []);
  const two = [push(-300, 0, 150), push(300, 0, 150)];
  assert.equal(ground.raise(two).length, 2);
  assert.equal(ground.raise([...two, push(0, 0, 300)]).length, 1);
  assert.equal(ground.levelAt(ground.raise(two), sea.at(-300, 0)), 3);
  assert.equal(ground.levelAt(ground.raise([...two, push(-300, 0, 90, 2)]), sea.at(-300, 0)), 4);
  const sunk = ground.raise([...two, push(-300, 0, 260, 0, true)]);
  assert.equal(ground.levelAt(sunk, sea.at(-300, 0)), 0);
  assert.equal(ground.levelAt(sunk, sea.at(300, 0)), 3);
  // Around the land the water is shallow, and it is still water.
  const shore = ground.levelAt(sunk, sea.at(300, 130));
  assert.ok(shore > 0 && shore < 2);
  // A lake is one more line of the same level.
  const lake = ground.raise([push(0, 0, 300), push(0, 0, 110, 0, true)]);
  assert.equal(lake[0].lines[1].length, 2);
});

test('firm ground is the one that is drawn, wherever its island grows', () => {
  const ground = createGround(ball),
    hill = [push(0, 0, 300), push(60, 0, 170, 2)];
  for (const [x, y] of [
    [480, 0],
    [-470, 120],
    [0, 500],
    [350, -350],
  ]) {
    const pushes = [...hill, push(x, y, 240)],
      islands = ground.raise(pushes),
      found = new Set();
    assert.equal(islands.length, 1);
    for (let i = -260; i <= 260; i += 5)
      for (let j = -260; j <= 260; j += 5) {
        const p = sea.at(i, j),
          level = ground.firmAt(pushes, p);
        if (level) assert.equal(ground.levelAt(islands, p), level);
        found.add(level);
      }
    // Shallow water, grass and the hill. The beach is too narrow there.
    assert.deepEqual([...found].sort(), [0, 1, 3, 4]);
  }
});

test('a long chain of islands does not have a bigger grid than a big island', () => {
  const ground = createGround(ball, { most: 90 }),
    chain = Array.from({ length: 14 }, (_, k) => push(k * 150 - 975, 0, 120)),
    islands = ground.raise(chain);
  assert.equal(islands.length, 1);
  assert.equal(islands[0].n, 90);
  for (const { p } of chain) assert.equal(ground.levelAt(islands, p), 3);
  assert.equal(ground.levelAt(islands, sea.at(0, 200)), 0);
  assert.ok(islands[0].lines[1].length > 0);
});

test('the islands that nobody touched are the same objects', () => {
  const ground = createGround(ball),
    two = [push(-300, 0, 150), push(300, 0, 150)],
    [a, b] = ground.raise(two),
    after = ground.raise([...two, push(300, 40, 100, 2)]);
  assert.ok(after.includes(a));
  assert.ok(!after.includes(b));
});

test('nobody finds land that is not drawn, nor water where land is drawn', () => {
  const ground = createGround(ball);
  for (let k = 0; k < 14; k++) {
    const pushes = [0, 1, 2, 3].map((n) =>
        push(
          160 * some(k, n),
          160 * some(k, n + 9),
          100 + 50 * some(k, n + 5),
          n === 3 ? 0 : 1,
          n === 3,
        ),
      ),
      islands = ground.raise(pushes);
    for (const { heights, n } of islands)
      for (let j = 0; j < n; j++)
        for (const border of [j + n, j + n * (n - 2), j * n + 1, j * n + n - 2])
          assert.ok(heights[border] < ground.levels[0]);
    ground.levels.slice(0, 3).forEach((u, level) => {
      const lines = islands.flatMap((i) => i.lines[level]);
      for (let x = -330; x <= 330; x += 31)
        for (let y = -330; y <= 330; y += 31) {
          const p = sea.at(x, y),
            h = ground.heightAt(islands, p);
          if (Math.abs(h - u) > 0.05) assert.equal(inside(lines, p), h > u);
        }
    });
  }
});
