/**
 * A globe on a flat canvas: a grid over the ball, a camera that turns, areas that close along the rim, and things
 * that stand up away from the middle. Plain functions, no dependencies. Copy it, or read it and write your own.
 *
 * A place is a direction from the middle of the planet, [x, y, z] of length 1. It has no height: the radius is
 * added when it is drawn. Seen from here, x goes to the right, y goes up and z comes towards who looks.
 */

// --- Directions ------------------------------------------------------------------------------------------
export const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const scale = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const long = (a) => Math.hypot(a[0], a[1], a[2]);
export const unit = (a) => scale(a, 1 / (long(a) || 1));
/** How far apart two places are, in radians. Times the radius, it is the distance over the ground. */
export const angle = (a, b) => Math.acos(Math.max(-1, Math.min(1, dot(a, b))));
/** From one place to another over the shortest way, with `t` from 0 to 1. */
export function between(a, b, t) {
  const w = angle(a, b);
  if (w < 1e-5) return a;
  return unit(add(scale(a, Math.sin((1 - t) * w)), scale(b, Math.sin(t * w))));
}
/** What is left of `v` on the ground under `n`: where a thing that stands there looks. */
export const tangent = (n, v) => unit(add(v, scale(n, -dot(n, v))));

// --- Turns: quaternions, because they add up forever and have no pole where they get stuck ---------------
export function rotation(axis, a) {
  const s = Math.sin(a / 2);
  return [axis[0] * s, axis[1] * s, axis[2] * s, Math.cos(a / 2)];
}
/** First `b`, then `a`. */
export function compose(a, b) {
  const [x, y, z, w] = a,
    [X, Y, Z, W] = b;
  const q = [
    w * X + x * W + y * Z - z * Y,
    w * Y - x * Z + y * W + z * X,
    w * Z + x * Y - y * X + z * W,
    w * W - x * X - y * Y - z * Z,
  ];
  // The small errors of thousands of turns would swell the planet.
  const l = Math.hypot(...q);
  return q.map((v) => v / l);
}
/** From one turn to another, with `t` from 0 to 1: to fly back home. */
export function blend(a, b, t) {
  const c = a.reduce((s, v, i) => s + v * b[i], 0),
    side = c < 0 ? -1 : 1,
    w = Math.acos(Math.min(1, Math.abs(c)));
  const p = w < 1e-4 ? 1 - t : Math.sin((1 - t) * w) / Math.sin(w),
    q = side * (w < 1e-4 ? t : Math.sin(t * w) / Math.sin(w));
  return a.map((v, i) => v * p + b[i] * q);
}

// --- The grid: an icosahedron, each triangle cut in four. No poles, no seam, cells of almost the same size ---
const GOLD = (1 + Math.sqrt(5)) / 2;
// prettier-ignore
const CORNERS = [[-1, GOLD, 0], [1, GOLD, 0], [-1, -GOLD, 0], [1, -GOLD, 0], [0, -1, GOLD], [0, 1, GOLD],
  [0, -1, -GOLD], [0, 1, -GOLD], [GOLD, 0, -1], [GOLD, 0, 1], [-GOLD, 0, -1], [-GOLD, 0, 1]];
// prettier-ignore
const FACES = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2],
  [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11],
  [6, 2, 10], [8, 6, 7], [9, 8, 1]];
const pair = (a, b) => Math.min(a, b) * 65536 + Math.max(a, b);

/**
 * `cuts` says how many cells there are: 10 * 4^cuts + 2, which is 642 for 3 and 2562 for 4. The outlines of the
 * areas are traced on a mesh with one more cut. The cells are its first points: they keep their number.
 */
export function createGrid(cuts = 4) {
  const points = CORNERS.map(unit),
    parents = points.map((_, i) => [i, i]),
    levels = [FACES];
  for (let k = 0; k <= cuts; k++) {
    const middles = new Map();
    const middle = (a, b) => {
      const key = pair(a, b);
      if (!middles.has(key)) {
        middles.set(key, points.push(unit(add(points[a], points[b]))) - 1);
        parents.push([a, b]);
      }
      return middles.get(key);
    };
    levels.push(
      levels[k].flatMap(([a, b, c]) => {
        const x = middle(a, b),
          y = middle(b, c),
          z = middle(c, a);
        return [[a, x, z], [x, b, y], [z, y, c], [x, y, z]]; // prettier-ignore
      }),
    );
  }
  const count = 10 * 4 ** cuts + 2,
    cells = points.slice(0, count),
    fine = around(points, levels[cuts + 1], points.length),
    neighbours = around(points, levels[cuts], count);

  /** The cell under a place. With `from`, the cell of a place nearby, it only takes some steps. */
  function at(place, from = -1) {
    let best = Math.max(0, from),
      near = dot(cells[best], place);
    // The first cells are spread evenly over the whole ball: one of them is always close.
    for (let i = 0; from < 0 && i < Math.min(162, count); i++)
      if (dot(cells[i], place) > near) near = dot(cells[(best = i)], place);
    for (let moved = true; moved;) {
      moved = false;
      for (const v of neighbours[best])
        if (dot(cells[v], place) > near) {
          near = dot(cells[(best = v)], place);
          moved = true;
          break;
        }
    }
    return best;
  }
  /** The cells at 0, 1, 2… steps of one. */
  function rings(cell, steps) {
    const seen = new Set([cell]),
      out = [[cell]];
    for (let k = 0; k < steps; k++) {
      out.push([]);
      for (const c of out[k])
        for (const v of neighbours[c])
          if (!seen.has(v)) {
            seen.add(v);
            out[k + 1].push(v);
          }
    }
    return out;
  }
  return { cells, neighbours, at, rings, points, parents, fine, triangles: levels[cuts + 1] };
}
/** The points around each point, in order, against the clock as seen from outside. */
function around(points, triangles, count) {
  const sets = Array.from({ length: count }, () => new Set());
  for (const t of triangles) for (const a of t) for (const b of t) if (a !== b) sets[a].add(b);
  return sets.map((s, i) => {
    const n = points[i],
      e = tangent(n, Math.abs(n[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]),
      g = cross(n, e),
      turn = (p) => Math.atan2(dot(points[p], g), dot(points[p], e));
    return [...s].sort((p, q) => turn(p) - turn(q));
  });
}

// --- Areas: water, hills, paths --------------------------------------------------------------------------
/**
 * The rings around the cells where `value(cell)` is more than `level`, with the inside always on the left. The
 * value is softened first: otherwise everybody sees the triangles. Work it out when the world changes, not when
 * the planet turns.
 */
export function outline(grid, value, level = 0.5, passes = 1) {
  const { cells, points, parents, fine, triangles } = grid;
  let field = new Float32Array(points.length);
  points.forEach((_, i) => {
    field[i] = i < cells.length ? value(i) : (field[parents[i][0]] + field[parents[i][1]]) / 2;
  });
  for (let k = 0; k < passes; k++)
    field = field.map((v, i) => {
      let sum = 0;
      for (const p of fine[i]) sum += field[p];
      return v * 0.45 + (sum / fine[i].length) * 0.55;
    });
  // In each triangle that is cut, the line goes from the edge where it comes in to the one where it leaves.
  const next = new Map(),
    edges = new Map();
  for (const t of triangles) {
    const inside = [field[t[0]] >= level, field[t[1]] >= level, field[t[2]] >= level],
      n = +inside[0] + inside[1] + inside[2];
    if (n === 0 || n === 3) continue;
    // The corner that is alone, and the two edges that touch it.
    const k = inside.indexOf(n === 1),
      [a, b, c] = [t[k], t[(k + 1) % 3], t[(k + 2) % 3]],
      [ab, ca] = [pair(a, b), pair(c, a)];
    edges.set(ab, [a, b]).set(ca, [c, a]);
    if (n === 1) next.set(ab, ca);
    else next.set(ca, ab);
  }
  const rings = [];
  while (next.size) {
    const ring = [];
    for (let e = next.keys().next().value; next.has(e);) {
      const [p, q] = edges.get(e),
        t = (level - field[p]) / (field[q] - field[p]),
        to = next.get(e);
      ring.push(unit(add(scale(points[p], 1 - t), scale(points[q], t))));
      next.delete(e);
      e = to;
    }
    if (ring.length > 4) rings.push(round(round(ring)));
  }
  return { rings, field, level, grid };
}
const round = (ring) =>
  ring.map((p, i) => unit(add(scale(p, 2), add(ring.at(i - 1), ring[(i + 1) % ring.length]))));

// --- The camera -------------------------------------------------------------------------------------------
/** Where the ball under the hand stops being a ball, from its middle. */
const EDGE = 0.9;
/** How many steps it takes to look for a wall, for each radius: each one is much shorter than a cell. */
const STEPS = 80;

/**
 * Orthographic: it looks from so far away that nothing gets smaller. That is what lets a flat wall be drawn with
 * one `setTransform`. The camera never moves: the planet turns under it, and the light stays where it is.
 */
export function createCamera(radius) {
  const view = { x: 0, y: 0, scale: 1, q: [0, 0, 0, 1], m: [1, 0, 0, 0, 1, 0, 0, 0, 1] };
  /** The middle of the planet on the canvas, and how many pixels each unit takes. */
  function place(x, y, scale) {
    Object.assign(view, { x, y, scale });
  }
  function turnTo(q) {
    const [x, y, z, w] = q;
    view.q = q;
    // prettier-ignore
    view.m = [
      1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w),
      2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w),
      2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y),
    ];
  }
  const toView = ([x, y, z]) => {
    const { m } = view;
    return [
      m[0] * x + m[1] * y + m[2] * z,
      m[3] * x + m[4] * y + m[5] * z,
      m[6] * x + m[7] * y + m[8] * z,
    ];
  };
  const toPlanet = ([x, y, z]) => {
    const { m } = view;
    return [
      m[0] * x + m[3] * y + m[6] * z,
      m[1] * x + m[4] * y + m[7] * z,
      m[2] * x + m[5] * y + m[8] * z,
    ];
  };
  /** The pixel of a place, `h` over the ground. With z below 0 it is on the other side. */
  function project(place, h = 0) {
    const [x, y, z] = toView(place),
      r = (radius + h) * view.scale;
    return [view.x + x * r, view.y - y * r, z];
  }
  /**
   * The point of the ball under a pixel, seen from here. Past the rim it goes on, slower and slower: the planet can
   * be pushed from the sky, and nothing jumps when the hand crosses the rim.
   */
  function ball(px, py) {
    const r = radius * view.scale,
      x = (px - view.x) / r,
      y = (view.y - py) / r,
      l = Math.hypot(x, y);
    if (l < EDGE) return [x, y, Math.sqrt(1 - l * l)];
    return unit([x, y, Math.sqrt(1 - EDGE ** 2) * Math.exp(-(l - EDGE) * 2.6)]);
  }
  /**
   * The place under a pixel, or null in the sky. `heights` are the ones that there are, the highest first. It goes
   * along the line of sight: the first ground that it meets is what is seen, the top of a level or its wall.
   */
  function pick(px, py, heightAt, heights = [0]) {
    const x = (px - view.x) / view.scale,
      y = (view.y - py) / view.scale,
      depth = (h) => Math.sqrt(Math.max(0, (radius + h) ** 2 - x * x - y * y));
    let d = depth(heights[0]);
    for (const h of heights) {
      const top = depth(h);
      for (; ; d -= radius / STEPS) {
        const z = Math.max(d, top),
          l = Math.hypot(x, y, z),
          place = toPlanet([x / l, y / l, z / l]);
        if (l - radius < (heightAt ? heightAt(place) : h) + 1e-6) return place;
        if (z === top) break;
      }
    }
    return null;
  }
  /** Takes what is at `a` to `b`, both seen from here, and gives back the turn: its axis times its angle. */
  function carry(a, b) {
    const axis = cross(a, b),
      l = long(axis);
    if (l < 1e-9) return [0, 0, 0];
    const w = scale(axis, angle(a, b) / l);
    spin(w);
    return w;
  }
  /** Turns by an axis times an angle, seen from here. */
  function spin(w) {
    const l = long(w);
    if (l > 1e-9) turnTo(compose(rotation(scale(w, 1 / l), l), view.q));
  }
  return { radius, view, place, turnTo, toView, toPlanet, project, ball, pick, carry, spin };
}

/**
 * Adds an area to the path of the canvas, with its ground `h` over the ball. What is behind the rim is pushed out to
 * the rim, so the part in sight closes along it. Fill it with the rule that canvas uses by itself, never with
 * `evenodd`. To draw only its edge, use `traceShore`: this one also goes along the rim.
 */
export function traceArea(ctx, camera, area, h = 0) {
  const { view, toView } = camera,
    r = (camera.radius + h) * view.scale;
  let drawn = 0,
    nearest = -Infinity,
    inside = null;
  for (const ring of area.rings) {
    const seen = [];
    let own = 0;
    for (const p of ring) {
      const [x, y, z] = toView(p),
        l = z < 0 ? Math.hypot(x, y) || 1e-9 : 1;
      seen.push([x / l, y / l, z / l]);
    }
    seen.push(seen[0]);
    for (let i = 1; i < seen.length; i++) {
      // How many times it goes round the middle of the disc: it crosses the line to the right, up or down.
      const [x0, y0, z0] = seen[i - 1],
        [x, y, z] = seen[i],
        side = x0 * y - x * y0;
      if (y0 < 0 === y < 0 || side / (y - y0) <= 0) continue;
      own += y > y0 ? 1 : -1;
      // The inside is on the left: if the nearest edge goes up, the middle is in. Nearest over the ball, and not on
      // the screen: next to the rim, an edge behind it is as far to the right as one in front.
      const up = (z0 * y - z * y0) / side;
      if (up > nearest) [nearest, inside] = [up, y > y0];
    }
    // A ring that is all behind would leave a thin line around the rim.
    if (!seen.some((p) => p[2] > 0)) continue;
    drawn += own;
    seen.forEach(([x, y, z], i) => {
      if (!i) return ctx.moveTo(view.x + x * r, view.y - y * r);
      const [x0, y0, z0] = seen[i - 1];
      if (z < 0 && z0 < 0) alongRim(ctx, view, r, x0, y0, x, y);
      ctx.lineTo(view.x + x * r, view.y - y * r);
    });
    ctx.closePath();
  }
  // An area that covers the point right behind us comes out inside out: one more turn of the whole disc fixes it.
  const missing = +(inside ?? allInside(camera, area)) - drawn;
  if (!missing) return;
  ctx.moveTo(view.x + r, view.y);
  // Backwards it has to end at 0: from 0 to a whole turn, the standard says that it is nothing.
  const from = missing > 0 ? Math.PI * 2 : 0;
  ctx.arc(view.x, view.y, r, from, Math.PI * 2 - from, missing > 0);
}
/** With no edge from the middle to the rim, all that line is the same. A place next to a shore can be wrong. */
function allInside({ toPlanet }, { field, level, grid }) {
  const line = [0.1, 0.25, 0.4, 0.55, 0.7, 0.85].map((x) => [x, 0, Math.sqrt(1 - x * x)]);
  return line.reduce((sum, p) => sum + field[grid.at(toPlanet(p))] - level, 0) > 0;
}
/** Adds only the edge of an area, where it is in sight: for a line of foam, or the border of a path. */
export function traceShore(ctx, camera, area, h = 0) {
  for (const ring of area.rings) {
    let on = false;
    for (const p of [...ring, ring[0]]) {
      const [x, y, z] = camera.project(p, h);
      if (z > 0) ctx[on ? 'lineTo' : 'moveTo'](x, y);
      on = z > 0;
    }
  }
}
/** Two points on the rim that are far apart are joined along it, not across the disc. */
function alongRim(ctx, view, r, x0, y0, x, y) {
  const d = Math.atan2(x0 * y - y0 * x, x0 * x + y0 * y),
    a0 = Math.atan2(y0, x0),
    steps = Math.ceil(Math.abs(d) / 0.06);
  for (let k = 1; k < steps; k++) {
    const a = a0 + (d * k) / steps;
    ctx.lineTo(view.x + Math.cos(a) * r, view.y - Math.sin(a) * r);
  }
}
// --- Things that stand up --------------------------------------------------------------------------------
/**
 * The frame of a thing that stands at `place` and looks towards `front` (a tangent). `right`, `up` and `front` are
 * where one unit of each goes on the canvas, in pixels and with y down, and their third number is how much it comes
 * towards us, from -1 to 1. So: a wall that faces `front` is drawn with `ctx.setTransform(...wall(f, corner))`, and it
 * is only seen when `f.front[2] > 0`. The light needs them in the view and not in pixels: `camera.toView(front)`.
 */
export function stand(camera, place, front, h = 0) {
  const { view, toView, project } = camera,
    up = toView(place),
    f = toView(front),
    a = cross(up, f),
    s = view.scale,
    axis = ([x, y, z]) => [x * s, -y * s, z],
    [x, y] = project(place, h);
  return { x, y, right: axis(a), up: axis(up), front: axis(f) };
}
/** The pixel of (x, y, z), in units of the thing: to its right, up, and to its front. */
export const corner = (f, x, y, z) => [
  f.x + f.right[0] * x + f.up[0] * y + f.front[0] * z,
  f.y + f.right[1] * x + f.up[1] * y + f.front[1] * z,
];
/**
 * The canvas laid on a face, from one of its corners: x goes along one axis of the thing and y along another. The sides
 * are `wall(f, p, 'front')`, and a flat top is `wall(f, p, 'right', 'front')`.
 */
export const wall = (f, [x, y, z], along = 'right', rise = 'up') => [
  f[along][0],
  f[along][1],
  f[rise][0],
  f[rise][1],
  ...corner(f, x, y, z),
];
/**
 * A picture of a thing that was taken before, laid as the thing is seen now: the first four numbers for `setTransform`.
 * The other two are the pixel where its foot is now, and the picture is drawn with its own foot at (0, 0). `then` is what
 * `camera.view` said (`m` and `scale`) when it was taken. The picture is taken for a flat one that goes through the
 * axis of the thing, so its foot and its top fall where they have to. Its corners do not, and from right above the
 * top does not either: with more than some 15 degrees between them, take another one.
 */
export function relay({ view }, then, place) {
  const turned = (i, j) => [0, 1, 2].reduce((s, k) => s + view.m[i * 3 + k] * then.m[j * 3 + k], 0),
    [ux, uy, uz] = [0, 1, 2].map((i) => dot(then.m.slice(i * 3, i * 3 + 3), place)),
    // Seen from right above it has no height on the screen, and there is nothing to tip.
    tip = uz / Math.max(ux * ux + uy * uy, 0.2),
    k = view.scale / then.scale;
  return [
    (turned(0, 0) + turned(0, 2) * ux * tip) * k,
    -(turned(1, 0) + turned(1, 2) * ux * tip) * k,
    -(turned(0, 1) + turned(0, 2) * uy * tip) * k,
    (turned(1, 1) + turned(1, 2) * uy * tip) * k,
  ];
}
/**
 * What is painted, and in which order: the farthest first. Each thing has its `place`, its height over the ground
 * `h`, how `tall` it is and how `wide` its foot is. The ones past the rim that are tall enough to peep over it are in
 * `behind`: they go before the ground.
 */
export function inOrder(camera, things) {
  const behind = [],
    front = [];
  for (const thing of things) {
    const { place, h = 0, tall, wide = 0 } = thing,
      z = camera.toView(place)[2],
      r = camera.radius;
    if (z < 0 && (r + h + tall) * Math.sqrt(1 - z * z) < r + wide * z) continue;
    (z < 0 ? behind : front).push({ near: (r + h + tall * 0.22) * z, thing });
  }
  const sorted = (l) => l.sort((a, b) => a.near - b.near).map((x) => x.thing);
  return { behind: sorted(behind), front: sorted(front) };
}
