/*
 * The mathematics of an isometric world on a grid: the projection and its way back with heights, what goes in
 * front of what, and outlines that do not look like a grid. No dependencies.
 *
 * x goes down to the right, y goes down to the left, and both are in squares. z goes up, in pixels.
 */

/** The same place always gives the same number, from 0 to 1. Use it for every variation. */
export function hash(x, y = 0, seed = 0) {
  let h = Math.imul(Math.round(x) ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(Math.round(y), 0xc2b2ae35);
  h = Math.imul(h ^ (h >>> 15) ^ Math.imul(Math.round(seed) + 1, 0x27d4eb2f), 0x165667b1);
  h = Math.imul(h ^ (h >>> 13), 0x9e3779b1);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/**
 * `unit` is half the width of a square on the screen, and its whole height: a square is a rhombus of
 * `2 * unit` by `unit`.
 */
export function createIso(unit = 48) {
  const toScreen = (x, y, z = 0) => [(x - y) * unit, ((x + y) * unit) / 2 - z];
  /** The point of the ground that is seen there, if the ground was all at the height z. */
  const toGround = (sx, sy, z = 0) => [(sy + z + sx / 2) / unit, (sy + z - sx / 2) / unit];
  /**
   * The square that is really seen at a point of the screen, or null. It goes along the look, from the highest
   * ground down, until something stops it. `heightOf(x, y)` gives the height of a square, or null where there
   * is no ground. `top` and `bottom` are the highest and the lowest that there can be.
   *
   * `wall` says what was hit: 'left' or 'right' for the two walls that are seen, null for the top.
   */
  function pick(sx, sy, heightOf, { top = 0, bottom = 0 } = {}) {
    let before = null;
    for (let z = top; ; z = Math.max(bottom, z - 1)) {
      const [fx, fy] = toGround(sx, sy, z),
        x = Math.floor(fx),
        y = Math.floor(fy),
        h = heightOf(x, y);
      if (h !== null && h >= z) {
        // It got into this square under its top: through the side by which it came.
        const under = before && h > z + 1;
        const wall = under ? (before.x !== x ? 'right' : 'left') : null;
        return { x, y, fx, fy, z: Math.min(h, z), wall };
      }
      if (z <= bottom) return null;
      before = { x, y };
    }
  }
  return { unit, toScreen, toGround, pick };
}

/**
 * Whether `a` has to be drawn before `b`, when they are seen one over the other. Each one is
 * `{ x, y, w, h, z?, tall? }`: `w` squares along x, `h` along y, and the heights of its foot and of its body.
 */
export function behind(a, b) {
  if (a.x + a.w <= b.x || a.y + a.h <= b.y) return true;
  if (b.x + b.w <= a.x || b.y + b.h <= a.y) return false;
  // The same ground: the one that stands on the other.
  return (a.z ?? 0) + (a.tall ?? 0) <= (b.z ?? 0);
}

/**
 * From the back to the front, for things of any size that do not step on each other. Only for what is long and
 * cannot be cut: while no side is more than one square longer than the other, sorting by
 * `x + w / 2 + y + h / 2` gives the same and costs nothing.
 */
export function sortBoxes(boxes) {
  /** Only the ones that share a column of the screen have to agree. */
  const overlap = (a, b) => a.x - a.y - a.h < b.x + b.w - b.y && b.x - b.y - b.h < a.x + a.w - a.y;
  const middle = (b) => b.x + b.w / 2 + b.y + b.h / 2;
  const all = [...boxes].sort((a, b) => middle(a) - middle(b)),
    before = all.map(() => []);
  for (let i = 0; i < all.length; i++)
    for (let j = i + 1; j < all.length; j++) {
      if (!overlap(all[i], all[j])) continue;
      if (behind(all[i], all[j])) before[j].push(i);
      else before[i].push(j);
    }
  const done = new Array(all.length).fill(false),
    order = [];
  function put(k) {
    if (done[k]) return;
    // It is marked first, so three things that hide each other in a ring do not go around for ever.
    done[k] = true;
    before[k].forEach(put);
    order.push(all[k]);
  }
  all.forEach((_, k) => put(k));
  return order;
}

/**
 * The closed lines around some squares, in squares, with round corners. This is what hides the grid.
 *
 * - `cells`: a list of [x, y].
 * - `margin`: how far inside of the squares the line goes. Below zero, outside. Over 0.5, what is one square wide
 *   turns inside out.
 * - `radius`: of its corners.
 * - `soft`: in the place of `radius`, for what has slopes. Each point goes to the middle of this much line to each
 *   side of it. A diagonal of squares turns the same way every two squares, so with 1 it comes out straight, where
 *   round corners only make waves as big as a square.
 * - `every`: how far apart the points of a straight side are. They are always on the same places of the ground,
 *   so a side that grows on one end does not move on the other one.
 *
 * Outer lines turn one way and holes turn the other: fill them all in one path. Two squares that only touch at a
 * corner get two lines.
 */
export function outline(cells, { margin = 0, radius = 0.46, soft = 0, every = 1 / 3 } = {}) {
  return chain(sidesOf(cells)).flatMap((sides) => {
    const corners = cornersOf(sides, margin);
    if (corners.length < 3) return [];
    return [soft ? soften(corners, soft, every) : round(corners, radius, every)];
  });
}
/** Moves each point a bit, by where it is. Two lines that meet move together. In squares. */
export const wobble = ([x, y], much = 0.035) => [
  x + much * Math.sin(y * 3.4 + x * 0.6) + much * 0.5 * Math.sin(y * 9.1 + 2),
  y + much * Math.sin(x * 3.2 + y * 0.8 + 1) + much * 0.5 * Math.sin(x * 8.2 + 4),
];

const key = (x, y) => `${x},${y}`;
/** The sides with nothing on the other side, by the corner where they begin. */
function sidesOf(cells) {
  // A square that is twice in the list counts once.
  const has = new Map(cells.map((cell) => [key(...cell), cell])),
    from = new Map();
  const add = (x0, y0, x1, y1) => {
    const k = key(x0, y0);
    if (!from.has(k)) from.set(k, []);
    from.get(k).push({ a: [x0, y0], b: [x1, y1], d: [x1 - x0, y1 - y0] });
  };
  for (const [x, y] of has.values()) {
    if (!has.has(key(x, y - 1))) add(x, y, x + 1, y);
    if (!has.has(key(x + 1, y))) add(x + 1, y, x + 1, y + 1);
    if (!has.has(key(x, y + 1))) add(x + 1, y + 1, x, y + 1);
    if (!has.has(key(x - 1, y))) add(x, y + 1, x, y);
  }
  return from;
}
function chain(from) {
  const lines = [];
  for (const list of from.values())
    while (list.length) {
      let last = list.pop();
      const line = [last];
      for (;;) {
        const next = from.get(key(...last.b));
        if (!next?.length) break;
        // At a corner that two squares share, it stays with its own square.
        const own = next.findIndex((s) => s.d[0] === -last.d[1] && s.d[1] === last.d[0]);
        // Its own side was the first one: the line is closed, and what is left there is of the other square.
        if (own < 0 && key(...last.b) === key(...line[0].a)) break;
        [last] = next.splice(Math.max(0, own), 1);
        line.push(last);
      }
      lines.push(line);
    }
  return lines;
}
function cornersOf(sides, margin) {
  return sides.flatMap(({ a, d }, k) => {
    const from = sides.at(k - 1).d;
    if (from[0] === d[0] && from[1] === d[1]) return [];
    const p = [a[0] - margin * (from[1] + d[1]), a[1] + margin * (from[0] + d[0])];
    return [{ p, from, to: d }];
  });
}
function round(corners, radius, every) {
  const n = corners.length,
    at = (k) => corners[(k + n) % n],
    long = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]),
    // A corner never takes more than half of a side.
    radiusOf = (k) =>
      Math.min(radius, long(at(k).p, at(k - 1).p) / 2, long(at(k).p, at(k + 1).p) / 2),
    points = [];
  for (let k = 0; k < n; k++) {
    const { p, from, to } = at(k),
      r = radiusOf(k),
      r1 = radiusOf(k + 1),
      next = at(k + 1).p,
      enters = [p[0] - from[0] * r, p[1] - from[1] * r],
      leaves = [p[0] + to[0] * r, p[1] + to[1] * r];
    for (let q = 0; q <= 5; q++) {
      const t = q / 5,
        u = 1 - t;
      points.push([0, 1].map((i) => u * u * enters[i] + 2 * u * t * p[i] + t * t * leaves[i]));
    }
    points.push(...straight(leaves, [next[0] - to[0] * r1, next[1] - to[1] * r1], every));
  }
  return points;
}
function soften(corners, soft, every) {
  const line = corners.flatMap(({ p }, k) => [
      p,
      ...straight(p, corners[(k + 1) % corners.length].p, every),
    ]),
    at = (k) => line[(k + line.length) % line.length],
    long = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]),
    // A small shape would melt.
    far = Math.min(soft, line.reduce((sum, p, k) => sum + long(p, at(k + 1)), 0) / 8);
  return line.map((_, k) => {
    const sum = [0, 0];
    for (const way of [1, -1])
      for (let i = k, left = far; left > 1e-9; i += way) {
        const [a, b] = [at(i), at(i + way)],
          all = long(a, b),
          part = Math.min(all, left);
        for (const q of [0, 1]) sum[q] += part * (a[q] + ((b[q] - a[q]) * part) / (all || 1) / 2);
        left -= all;
      }
    return sum.map((v) => v / far / 2);
  });
}
function straight(a, b, every) {
  const i = Math.abs(a[0] - b[0]) < 1e-9 ? 1 : 0,
    way = Math.sign(b[i] - a[i]),
    points = [];
  if (!way) return points;
  let k = way > 0 ? Math.floor(a[i] / every) + 1 : Math.ceil(a[i] / every) - 1;
  for (; (b[i] - k * every) * way > 0.02; k += way)
    if ((k * every - a[i]) * way > 0.02) points.push(i ? [a[0], k * every] : [k * every, a[1]]);
  return points;
}
