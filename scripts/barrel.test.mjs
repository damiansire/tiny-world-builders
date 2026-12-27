// The module that the skill of the curved horizon gives away. `node --test` runs it, without a browser.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createBarrel, hash } from '../skills/curved-horizon/barrel.js';

const SCREENS = [
  { W: 1663, H: 740 },
  { W: 3396, H: 1220 },
  { W: 390, H: 700 },
];
const world = { width: 3200, depth: 2200 };
const looking = (at) => {
  const barrel = createBarrel(world);
  barrel.look({ u: 1480, v: 690, ...at });
  return barrel;
};
const some = (k, n, from, to) => from + (to - from) * hash(k, n, 77);

test('the horizon stays at its part of the screen, with any size and zoom', () => {
  for (const screen of SCREENS)
    for (const zoom of [0.7, 1, 1.9]) {
      const { project, horizonAt } = looking({ ...screen, zoom });
      const { y, d } = project(1480, horizonAt(1480));
      assert.ok(Math.abs(y - 0.27 * screen.H) < 1);
      assert.ok(Math.abs(d) < 1e-6);
    }
});

test('further away is higher, smaller and seen from its side', () => {
  for (const screen of SCREENS) {
    const { project, horizonAt, cam } = looking(screen);
    let before = { ...project(cam.u, cam.v + cam.near) };
    assert.ok(before.y >= screen.H - 1);
    for (let v = cam.v + cam.near + 10; v < horizonAt(cam.u); v += 10) {
      const now = { ...project(cam.u, v) };
      assert.ok(now.y < before.y && now.s < before.s && now.k <= before.k);
      before = now;
    }
  }
});

test('what is past the horizon hides from its foot up', () => {
  const { project, horizonAt, cam } = looking(SCREENS[0]);
  const edge = horizonAt(cam.u),
    line = project(cam.u, edge).y;
  const foot = { ...project(cam.u, edge + 220) };
  assert.ok(foot.d > 0 && foot.y > line);
  assert.ok(project(cam.u, edge + 220, 120).y < line);
  assert.ok(Math.abs(project(cam.u, edge + 220, 0, true).y - line) < 1e-6);
});

test('the sides go down and lean outwards', () => {
  const { project, cam } = looking(SCREENS[0]);
  const middle = { ...project(cam.u, cam.v) },
    right = { ...project(cam.u + 700, cam.v) },
    left = { ...project(cam.u - 700, cam.v) };
  assert.ok(right.y > middle.y && Math.abs(right.y - left.y) < 1e-6);
  assert.ok(right.n > 0 && left.n < 0 && middle.n === 0);
  assert.ok(Math.abs(right.x + left.x - SCREENS[0].W) < 1e-6);
});

test('from a pixel to the ground, and back to the same pixel', () => {
  for (const screen of SCREENS)
    for (const zoom of [1, 1.9]) {
      const barrel = looking({ ...screen, zoom });
      for (let k = 0; k < 120; k++) {
        const h = 56 * (k % 5),
          x = some(k, 1, 2, screen.W - 2),
          y = some(k, 2, 0.42 * screen.H, screen.H - 1);
        const place = barrel.toGround(x, y, h);
        assert.ok(place, `nothing at ${x}, ${y}`);
        const p = barrel.project(...place, h);
        assert.ok(Math.hypot(p.x - x, p.y - y) < 1);
      }
      assert.equal(barrel.toGround(screen.W / 2, 0.1 * screen.H), null);
    }
});

test('the wall of a terrace is the terrace, and what it hides cannot be picked', () => {
  const barrel = looking(SCREENS[0]),
    { cam } = barrel,
    steps = { rise: 56, most: 4 },
    // Two steps high, from the middle of the screen backwards.
    levelAt = (_, v) => (v > cam.v && v < cam.v + 200 ? 2 : 0);
  const at = (v, h) => {
    const { x, y } = barrel.project(cam.u, v, h);
    return barrel.pick(x, y, levelAt, steps);
  };
  assert.ok(Math.abs(at(cam.v + 100, 112).v - (cam.v + 100)) < 1);
  const wall = at(cam.v, 50);
  assert.equal(levelAt(wall.u, wall.v), 2);
  assert.ok(Math.abs(at(cam.v - 60, 0).v - (cam.v - 60)) < 1);
  // Right behind it, the ground is covered by its top.
  assert.equal(levelAt(cam.u, at(cam.v + 210, 0).v), 2);
});

test('the wall of a terrace is found, however narrow, low or far it is', () => {
  for (const screen of SCREENS) {
    const barrel = looking(screen),
      { cam, project, pick } = barrel;
    for (let k = 0; k < 200; k++) {
      const front = cam.v + some(k, 7, cam.near, 420),
        deep = 50 * (1 + (k % 4)),
        level = 1 + (k % 3),
        levelAt = (_, v) => (v >= front && v < front + deep ? level : 0);
      const { x, y, d } = project(cam.u, front, some(k, 8, 0.05, 0.95) * level * 56);
      if (d > 0 || y > screen.H) continue;
      const { u, v } = pick(x, y, levelAt, { rise: 56, most: 4 });
      assert.equal(levelAt(u, v), level);
    }
  }
});

test('a wall is found at the sides of the screen too, and up to the horizon', () => {
  for (const screen of SCREENS) {
    const barrel = looking(screen),
      { cam, project, pick, horizonAt } = barrel;
    let far = 0;
    for (let k = 0; k < 600; k++) {
      const u = cam.u + some(k, 11, -0.9, 0.9) * cam.side,
        // One of every three is on the last strip of ground that is seen.
        front = k % 3 ? some(k, 12, cam.v, horizonAt(u) - 60) : horizonAt(u) - some(k, 12, 1, 9),
        level = 1 + (k % 4),
        levelAt = (a, b) => (Math.abs(a - u) < 25 && b >= front && b < front + 50 ? level : 0);
      const { x, y, d } = project(u, front, some(k, 13, 0.05, 0.95) * level * 56);
      if (d > 0 || x < 0 || x > screen.W || y > screen.H) continue;
      if (!barrel.toGround(x, y)) far++;
      const at = pick(x, y, levelAt, { rise: 56, most: 4 });
      assert.ok(at && levelAt(at.u, at.v) === level, `level ${level} at ${u}, ${front}`);
    }
    assert.ok(far > 20);
  }
});

test('the world closes: every turn of a place is the same one on the screen', () => {
  const { near, wave, cam } = looking(SCREENS[0]);
  for (let k = 0; k < 60; k++) {
    const u = some(k, 3, 0, world.width),
      v = some(k, 4, 0, world.depth);
    const one = near(u, v),
      other = near(u - 3 * world.width, v + 2 * world.depth);
    one.forEach((a, i) => assert.ok(Math.abs(a - other[i]) < 1e-6));
    assert.ok(Math.abs(one[0] - cam.u) <= world.width / 2);
    const [wu, wv] = wave(u, v),
      [xu, xv] = wave(u + world.width, v + world.depth);
    assert.ok(Math.abs(xu - wu - world.width) < 1e-6 && Math.abs(xv - wv - world.depth) < 1e-6);
  }
});

test('the same thing is never seen twice', () => {
  for (const screen of SCREENS)
    for (const zoom of [0.1, 1]) {
      const { cam } = looking({ ...screen, zoom });
      assert.ok(cam.side <= world.width / 2);
    }
});

test('nothing appears at once: it is all under the line where its turn changes', () => {
  for (const screen of SCREENS)
    for (const zoom of [0.7, 1, 1.9]) {
      const { near, project, cam } = looking({ ...screen, zoom });
      for (const side of [-0.9, 0, 0.9])
        for (const [h, tall] of [
          [0, 40],
          [168, 0],
          [168, 900],
        ]) {
          const u = cam.u + side * cam.side;
          // Its other turn has just gone out of sight, below the screen.
          const [, v] = near(u, cam.from - 1);
          const line = project(u, v, 0, true).y,
            foot = project(u, v, h);
          assert.equal(foot.f, 1);
          assert.ok(foot.y + (foot.f - foot.c) * tall * foot.s > line);
        }
    }
});

test('nothing goes away at once: 640 below the screen, all of a tall house on a high hill is out', () => {
  for (const screen of SCREENS)
    for (const zoom of [0.7, 1, 1.9]) {
      const { project, cam } = looking({ ...screen, zoom });
      for (const side of [-0.9, 0, 0.9]) {
        const foot = project(cam.u + side * cam.side, cam.v + cam.near - 640, 168);
        assert.ok(foot.y - foot.c * 300 * foot.s > screen.H);
      }
    }
});

test('the height goes away little by little, from the horizon on', () => {
  const { project, horizonAt, cam } = looking(SCREENS[0]);
  const edge = horizonAt(cam.u);
  assert.equal(project(cam.u, edge - 1).f, 0);
  let before = 0;
  for (let v = edge + 5; v < edge + 900; v += 5) {
    const { f } = project(cam.u, v);
    assert.ok(f >= before && f - before < 0.05);
    before = f;
  }
  assert.equal(before, 1);
});

test('there is room past the horizon for what is tall to go down', () => {
  for (const screen of SCREENS) {
    const { near, horizonAt, cam } = looking(screen);
    assert.ok(near(cam.u, cam.from - 1)[1] - horizonAt(cam.u) > 500);
  }
});

test('the depth that the guide asks for is enough, with any radius', () => {
  for (const radius of [400, 800, 1500, 2400])
    for (const screen of SCREENS)
      for (const zoom of [0.7, 1, 1.6, 1.9]) {
        const { near, horizonAt, look, cam, project } = createBarrel({
          width: 3200,
          depth: Math.ceil((1.6 * radius + 500) / 50) * 50,
          radius,
        });
        look({ u: 1480, v: 690, ...screen, zoom });
        assert.ok(near(cam.u, cam.from - 1)[1] - horizonAt(cam.u) > 200);
        assert.ok(project(cam.u, cam.v + cam.near + 20).y < screen.H);
      }
});

test('a push can be taken back', () => {
  const { wave, unwave } = looking(SCREENS[0]);
  for (let k = 0; k < 200; k++) {
    const u = some(k, 5, -world.width, world.width),
      v = some(k, 6, -world.depth, world.depth);
    const [a, b] = unwave(...wave(u, v));
    assert.ok(Math.hypot(a - u, b - v) < 0.01);
  }
});
