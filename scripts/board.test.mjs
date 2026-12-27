// The module that the skill of the town gives away. `node --test` runs it, without a browser.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createBoard, createDice, inside } from '../skills/one-tap-town/board.js';

const SIZES = [
  { rx: 1060, ry: 565, step: 200 },
  { rx: 500, ry: 500, step: 120 },
  { rx: 1400, ry: 420, step: 160 },
  { rx: 700, ry: 900, step: 220, wobble: 0 },
  { rx: 300, ry: 260, step: 140 },
];
const boards = SIZES.flatMap((size) =>
  [1, 2, 3, 107].map((seed) => createBoard({ ...size, seed })),
);
const cross = ([ax, ay], [bx, by], [cx, cy]) => (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
const area = (line) =>
  line.reduce((sum, [x, y], k) => {
    const [a, b] = line[(k + 1) % line.length];
    return sum + (x * b - a * y) / 2;
  }, 0);
const flat = (loop) => loop.map(({ x, y }) => [x, y]);

test('the same options give the same board, and another seed another one', () => {
  const [a, b, c] = [5, 5, 6].map((seed) => JSON.stringify(createBoard({ seed }).cells));
  assert.equal(a, b);
  assert.notEqual(a, c);
});

test('each cell is a whole piece, without hollows, and it says how small the smallest one is', () => {
  for (const { cells, even } of boards) {
    const sizes = cells.map((c) => area(c.line)).sort((a, b) => a - b),
      usual = sizes[sizes.length >> 1];
    assert.ok(Math.abs(even - sizes[0] / usual) < 1e-9);
    assert.ok(even > 0.1 && sizes.at(-1) < usual * 3);
    for (const { line } of cells)
      line.forEach((p, k) => assert.ok(cross(p, line[(k + 1) % 4], line[(k + 2) % 4]) > 0));
  }
});

test('trying some seeds is enough for a board without tiny cells', () => {
  assert.ok([1, 2, 3, 4, 5, 6].some((seed) => createBoard({ seed }).even > 0.4));
});

test('a board so narrow that a part of it hangs from a corner is an error, and not an endless loop', () => {
  for (const size of [
    { rx: 230, ry: 700 },
    { rx: 285, ry: 950 },
  ])
    // prettier-ignore
    assert.throws(() => createBoard({ ...size, step: 200 }), /more than one edge/);
});

test('a shore that is too rough is an error, never an order without some cells', () => {
  const build = (wobble) => (seed) => {
    const { cells, order } = createBoard({ seed, wobble });
    assert.equal(new Set(order).size, cells.length);
  };
  const seeds = Array.from({ length: 12 }, (_, k) => k + 1);
  seeds.forEach(build(0.1));
  let folded = 0;
  for (const seed of seeds)
    try {
      build(0.2)(seed);
    } catch (e) {
      assert.match(e.message, /wobble/);
      folded++;
    }
  assert.ok(folded > 0);
});

test('two neighbours know each other by the same side', () => {
  for (const board of boards)
    for (const c of board.cells)
      c.sides.forEach((j, k) => {
        if (j < 0) return;
        const back = board.opposite(c, k),
          other = board.cells[j];
        assert.equal(other.sides[back], c.id);
        assert.equal(other.corners[back], c.corners[(k + 1) % 4]);
        assert.equal(other.corners[(back + 1) % 4], c.corners[k]);
      });
});

test('nobody is drawn before the ones that are behind', () => {
  for (const { cells, order } of boards) {
    const turn = new Map(order.map((id, n) => [id, n]));
    assert.equal(turn.size, cells.length);
    for (const c of cells) assert.equal(c.turn, turn.get(c.id));
    for (const c of cells)
      for (const k of c.fronts)
        if (c.sides[k] >= 0) assert.ok(turn.get(c.sides[k]) > turn.get(c.id));
  }
});

test('a door goes in a side that is seen, and not in one that is nearly a line', () => {
  for (const { cells } of boards)
    for (const { line, width, fronts, facing } of cells) {
      const slope = (k) => width(k) / Math.hypot(width(k), line[k][1] - line[(k + 1) % 4][1]);
      assert.deepEqual(facing, fronts.filter((k) => slope(k) >= 0.2)); // prettier-ignore
      assert.ok(facing.length > 0);
    }
  assert.ok(boards[0].cells.some((c) => c.facing.length < c.fronts.length));
});

test('every point of the ground is of one cell', () => {
  for (const board of boards)
    for (const c of board.cells)
      for (const [u, v] of [
        [0.5, 0.5],
        [0.1, 0.1],
        [0.9, 0.2],
        [0.8, 0.9],
      ])
        // prettier-ignore
        assert.equal(board.cellAt(...board.point(c, u, v)), c);
  assert.equal(boards[0].cellAt(5000, 0), null);
});

test('the outline has inside the cells that are in, and nothing else', () => {
  boards.forEach((board, n) => {
    const dice = createDice(n + 1),
      isIn = board.cells.map(() => dice() < 0.55),
      loops = board.outline((id) => isIn[id]).map(flat);
    for (const c of board.cells) {
      const times = loops.filter((loop) => inside(loop, c.x, c.y)).length;
      assert.equal(times % 2 === 1, isIn[c.id]);
    }
  });
});

test('all the cells together are one piece that ends where the board ends', () => {
  for (const board of boards) {
    const loops = board.outline(() => true);
    assert.equal(loops.length, 1);
    assert.ok(loops[0].every((p) => p.ends));
    const cells = board.cells.reduce((sum, c) => sum + area(c.line), 0);
    assert.ok(Math.abs(area(flat(loops[0])) / cells - 1) < 0.06);
    assert.equal(board.outline(() => false).length, 0);
  }
});

test('a hole turns the other way', () => {
  const board = boards[0],
    hole = board.cells.find((c) => c.onEdge.every((v) => !v)),
    turns = board.outline((id) => id !== hole.id).map((loop) => Math.sign(area(flat(loop))));
  assert.deepEqual(turns.sort(), [-1, 1]);
});
