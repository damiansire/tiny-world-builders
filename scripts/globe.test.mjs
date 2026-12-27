// The module that the skill of the spinning planet gives away. `node --test` runs it, without a browser.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  angle,
  between,
  blend,
  compose,
  corner,
  createCamera,
  createGrid,
  dot,
  inOrder,
  outline,
  relay,
  rotation,
  scale,
  stand,
  tangent,
  traceArea,
  traceShore,
  unit,
  wall,
} from '../skills/spinning-planet/globe.js';

const grid = createGrid(4),
  R = 600;
/** Always the same places, spread over the whole ball. */
const some = (k) => {
  const y = 1 - (2 * ((k * 0.754877) % 1) || 0.001),
    a = k * 2.399963;
  return unit([Math.sqrt(1 - y * y) * Math.cos(a), y, Math.sqrt(1 - y * y) * Math.sin(a)]);
};
const turned = (k) => {
  const camera = createCamera(R);
  camera.place(700, 500, 0.7);
  camera.turnTo(compose(rotation(some(k), k * 1.7), rotation(some(k + 9), k * 0.9)));
  return camera;
};
/** A canvas that only remembers its path, as closed lines. */
function record() {
  const lines = [];
  return {
    lines,
    moveTo: (x, y) => lines.push([[x, y]]),
    lineTo: (x, y) => lines.at(-1).push([x, y]),
    closePath: () => undefined,
    arc(x, y, r, from, to, back) {
      // As the standard says: a whole turn backwards ends at 0, and one that begins there is nothing.
      const sweep = Math.max(0, back ? from - to : to - from);
      for (let k = 1; k <= 90; k++) {
        const a = from + (sweep * k * (back ? -1 : 1)) / 90;
        lines.at(-1).push([x + Math.cos(a) * r, y + Math.sin(a) * r]);
      }
    },
  };
}
/** What a canvas would fill. */
function filled(lines, x, y) {
  let n = 0;
  for (const l of lines)
    l.forEach(([x1, y1], i) => {
      const [x0, y0] = l.at(i - 1);
      if (y0 <= y !== y1 <= y && x0 + ((x1 - x0) * (y - y0)) / (y1 - y0) > x) n += y1 > y0 ? 1 : -1;
    });
  return n !== 0;
}

test('the grid has no seam, and finds the cell of any place', () => {
  assert.equal(grid.cells.length, 2562);
  assert.equal(grid.neighbours.filter((v) => v.length === 5).length, 12);
  assert.ok(grid.neighbours.every((v, c) => v.every((x) => grid.neighbours[x].includes(c))));
  for (let k = 0; k < 300; k++) {
    const p = some(k),
      best = grid.cells.reduce((a, c, i) => (dot(c, p) > dot(grid.cells[a], p) ? i : a), 0);
    assert.equal(grid.at(p), best);
    assert.equal(grid.at(p, (k * 37) % 2562), best);
  }
  assert.deepEqual(
    grid.rings(100, 2).map((r) => r.length),
    [1, 6, 12],
  );
});

test('an area is drawn where it is, from anywhere', () => {
  const near = (places, r) => (c) => +places.some((p) => angle(grid.cells[c], p) < r);
  const areas = {
    lake: near([some(3)], 0.5),
    lakes: near([some(3), some(8), some(20), some(31)], 0.3),
    // More than half of the planet, with holes.
    sea: (c) => 1 - near([some(3), some(8)], 0.6)(c),
    belt: (c) => +(Math.abs(grid.cells[c][1]) < 0.3),
    all: () => 1,
    nothing: () => 0,
  };
  for (const [name, value] of Object.entries(areas)) {
    const area = outline(grid, value);
    for (let k = 0; k < 40; k++) {
      const camera = turned(k),
        path = record();
      traceArea(path, camera, area);
      for (let i = 0; i < 60; i++) {
        const place = some(i * 3 + k),
          [x, y, z] = camera.project(place),
          v = area.field[grid.at(place)];
        // Next to the shore or to the rim, a pixel can be on either side.
        if (z < 0.1 || Math.abs(v - 0.5) < 0.45) continue;
        assert.equal(filled(path.lines, x, y), v > 0.5, `${name}, view ${k}, place ${i}`);
      }
    }
  }
});

test('no sea ever covers the land, not even for one frame of a turn', () => {
  const places = [
      [0.013, 0.021],
      [0.51, 0.33],
      [-0.47, 0.39],
      [-0.4, -0.52],
      [0.44, -0.5],
    ],
    waves = ([x, y, z]) =>
      Math.sin(x * 5 + y * 3 + 1) + Math.sin(y * 6 - z * 4) + Math.sin(z * 7 + x * 2),
    wet = grid.cells.map((p) => +(waves(p) > 0.3)),
    sea = outline(grid, (c) => wet[c]),
    bad = [];
  for (let k = 0; k < 4 * 360; k++) {
    // Four turns, each one around another axis. In the last one a shore goes by the middle of the disc.
    const v = Math.floor(k / 360),
      camera = turned(v),
      path = record();
    camera.spin(scale(some(v + 20), ((k % 360) * Math.PI) / 180));
    traceArea(path, camera, sea);
    const said = places.flatMap(([x, y]) => {
      const c = grid.at(camera.toPlanet([x, y, Math.sqrt(1 - x * x - y * y)])),
        r = R * camera.view.scale;
      if (grid.neighbours[c].some((n) => wet[n] !== wet[c])) return [];
      return filled(path.lines, camera.view.x + x * r, camera.view.y - y * r) === !!wet[c];
    });
    if (said.length && !said.includes(true)) bad.push(k);
  }
  assert.deepEqual(bad, []);
});

test('a pond that touches the rim does not fill the planet', () => {
  const camera = createCamera(R),
    field = new Float32Array(grid.cells.length);
  camera.place(700, 500, 0.7);
  const chance = (k) => Math.abs((Math.sin(k * 12.9898) * 43758.5453) % 1);
  for (let k = 0; k < 4000; k++) {
    // Small crooked triangles in all the places next to the right end of the rim, most of them half behind.
    const [y, z] = [chance(k) - 0.5, chance(k + 0.5) - 0.5],
      ring = [0, 1, 2].map((i) => {
        const a = k + ((i + chance(k + i * 7) * 0.4) * Math.PI * 2) / 3,
          l = 0.2 + chance(k * 3 + i) * 0.5;
        return unit([1, (y + Math.cos(a) * l) * 0.03, (z + Math.sin(a) * l) * 0.03]);
      }),
      path = record();
    traceArea(path, camera, { rings: [ring], field, level: 0.5, grid });
    assert.equal(filled(path.lines, camera.view.x + 5.5, camera.view.y - 8.8), false, `${k}`);
  }
});

test('an area that is all behind leaves nothing on the canvas', () => {
  const camera = createCamera(R),
    lake = outline(grid, (c) => +(grid.cells[c][2] < -0.8)),
    path = record();
  traceArea(path, camera, lake);
  traceShore(path, camera, lake);
  assert.equal(path.lines.length, 0);
  camera.turnTo(rotation([0, 1, 0], Math.PI / 2));
  traceShore(path, camera, lake);
  // Its edge, without the piece along the rim.
  assert.ok(path.lines.every((l) => l.every(([x]) => x < 0 && x > -R * 0.85)));
});

test('the ground goes with the hand, also past the rim', () => {
  const camera = turned(5);
  for (let x = 0; x < 1400; x += 3)
    assert.ok(angle(camera.ball(x, 480), camera.ball(x + 3, 480)) < 0.03, `it jumps at ${x}`);
  const place = camera.toPlanet(camera.ball(760, 540));
  camera.carry(camera.ball(760, 540), camera.ball(640, 420));
  const [x, y] = camera.project(place);
  assert.ok(Math.hypot(x - 640, y - 420) < 1e-6);
  for (let k = 0; k < 20000; k++) camera.spin([0.01, 0.02, -0.013]);
  assert.ok(Math.abs(Math.hypot(...camera.view.q) - 1) < 1e-9);
});

test('a hill is picked before the ground behind it', () => {
  const camera = turned(2),
    top = camera.toPlanet([0, 0.6, 0.8]),
    heightAt = (p) => (angle(p, top) < 0.2 ? 80 : 0);
  const [x, y] = camera.project(top, 80);
  assert.ok(angle(camera.pick(x, y, heightAt, [80, 0]), top) < 1e-6);
  assert.equal(camera.pick(5, 5), null);
});

test('the wall of a hill is picked where it is seen, also against the sky', () => {
  const camera = createCamera(R),
    heights = [118, 74, 36, 0];
  camera.place(700, 500, 0.7);
  for (const z of [0.15, 0.4, 0.7]) {
    const top = [0, Math.sqrt(1 - z * z), z],
      heightAt = (p) => (angle(p, top) < 0.15 ? 118 : 0);
    let walls = 0,
      wrong = 0;
    for (let px = 500; px < 900; px += 6)
      for (let py = 0; py < 400; py += 6) {
        const x = (px - 700) / 0.7,
          y = (500 - py) / 0.7;
        let seen = null;
        for (let d = R + 118; d > 0 && !seen; d--) {
          const l = Math.hypot(x, y, d),
            p = [x / l, y / l, d / l];
          if (l - R <= heightAt(p)) seen = p;
        }
        if (!seen || !heightAt(seen)) continue;
        walls++;
        const place = camera.pick(px, py, heightAt, heights);
        if (!place || angle(place, seen) > 0.03) wrong++;
      }
    assert.ok(walls > 100 && wrong < walls * 0.02, `${z}: ${wrong} of ${walls}`);
  }
});

test('a thing stands away from the middle, with its walls on its corners', () => {
  const camera = turned(4),
    place = some(12),
    front = tangent(place, [0.2, -1, 0.1]),
    f = stand(camera, place, front, 30);
  const [x, y] = camera.project(place, 130);
  assert.ok(Math.hypot(corner(f, 0, 100, 0)[0] - x, corner(f, 0, 100, 0)[1] - y) < 1e-6);
  const [a, b, c, d, e, g] = wall(f, [-40, 0, 25], 'right'),
    far = corner(f, -40 + 80, 60, 25);
  assert.ok(Math.hypot(a * 80 + c * 60 + e - far[0], b * 80 + d * 60 + g - far[1]) < 1e-6);
  // A flat top, from its corner at the back.
  const [p, q, u, v, m, n] = wall(f, [-40, 60, -25], 'right', 'front');
  assert.ok(Math.hypot(p * 80 + u * 50 + m - far[0], q * 80 + v * 50 + n - far[1]) < 1e-6);
  // Its right is on our right when it looks at us, and on our left when it looks away.
  const up = camera.toPlanet(unit([0, 0.8, 0.6]));
  for (const side of [1, -1]) {
    const it = stand(camera, up, tangent(up, camera.toPlanet([0, 0, side])));
    assert.equal(Math.sign(it.right[0]), side);
    assert.equal(Math.sign(it.front[2]), side);
  }
});

test('an old picture is laid with its foot and its top in their place', () => {
  const camera = turned(4),
    place = camera.toPlanet(unit([0.5, 0.45, 0.74])),
    pixels = () => [camera.project(place), camera.project(place, 100)],
    [foot, top] = pixels(),
    then = { ...camera.view };
  const same = relay(camera, then, place);
  [1, 0, 0, 1].forEach((v, i) => assert.ok(Math.abs(same[i] - v) < 1e-9));
  camera.spin([0.1, -0.14, 0.05]);
  camera.place(700, 500, 0.8);
  const [a, b, c, d] = relay(camera, then, place),
    [dx, dy] = [top[0] - foot[0], top[1] - foot[1]],
    [now, topNow] = pixels();
  assert.ok(Math.abs(now[0] + a * dx + c * dy - topNow[0]) < 1e-6);
  assert.ok(Math.abs(now[1] + b * dx + d * dy - topNow[1]) < 1e-6);
});

test('the farthest goes first, and what peeps over the rim goes behind the ground', () => {
  const camera = createCamera(R),
    at = (a) => [Math.sin(a), 0, Math.cos(a)],
    tree = (a) => ({ place: at(a), tall: 90, wide: 30, a });
  camera.place(0, 0, 1);
  const { behind, front } = inOrder(camera, [0, 0.4, 1.2, 1.7, 3].map(tree));
  assert.deepEqual(
    front.map((t) => t.a),
    [1.2, 0.4, 0],
  );
  assert.deepEqual(
    behind.map((t) => t.a),
    [1.7],
  );
});

test('it flies home over the shortest way', () => {
  const a = rotation(some(1), 0.4),
    b = rotation(some(2), 2);
  blend(a, b, 1).forEach((v, i) => assert.ok(Math.abs(Math.abs(v) - Math.abs(b[i])) < 1e-9));
  assert.ok(angle(between(some(1), some(2), 0.5), some(1)) < angle(some(1), some(2)));
});
