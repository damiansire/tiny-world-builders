/**
 * The board of a town made of pieces: an irregular net of four-sided cells inside of an ellipse. Who is beside
 * whom, in which order they are drawn, which one is under a point, and the outline of any group of them.
 * Plain functions, no dependencies and no drawing. Copy it, or read it and write your own.
 *
 * x goes to the right and y to the front, on the ground. The sides of a cell are numbered from 0 to 3: side k
 * goes from corner k to corner k + 1. With the same options, the board is always the same one.
 */
const TAU = Math.PI * 2;

/** Numbers from 0 to 1, always the same ones for the same seed. Use it instead of Math.random(). */
export function createDice(seed) {
  let s = seed | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Is (x, y) inside of that closed line? */
export function inside(line, x, y) {
  let yes = false;
  for (let i = 0, j = line.length - 1; i < line.length; j = i++) {
    const [ax, ay] = line[i],
      [bx, by] = line[j];
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) yes = !yes;
  }
  return yes;
}

/** One name for the line between two corners, whichever goes first. */
const link = (a, b) => (a < b ? `${a}-${b}` : `${b}-${a}`);

/** Triangles of a plain net, only the ones that are whole inside of the ellipse. */
function triangles(points, rx, ry, step) {
  const at = new Map(),
    out = [],
    rows = Math.ceil(ry / (step * 0.866)),
    columns = Math.ceil(rx / step) + 1;
  for (let r = -rows; r <= rows; r++)
    for (let c = -columns; c <= columns; c++) {
      const x = (c + (r & 1) / 2) * step,
        y = r * step * 0.866;
      if ((x / rx) ** 2 + (y / ry) ** 2 > 0.97) continue;
      at.set(`${c},${r}`, points.length);
      points.push([x, y]);
    }
  for (let r = -rows; r <= rows; r++)
    for (let c = -columns; c <= columns; c++)
      for (const next of [1, -1]) {
        const corners = [`${c},${r}`, `${c + 1},${r}`, `${c + (r & 1)},${r + next}`];
        if (corners.every((key) => at.has(key))) out.push(corners.map((key) => at.get(key)));
      }
  return out;
}

/** Joins triangles two by two, by luck. The ones that stay alone are what makes the net irregular. */
function pair(faces, dice) {
  const byLink = new Map();
  faces.forEach((face, i) =>
    face.forEach((v, k) => {
      const key = link(v, face[(k + 1) % 3]);
      byLink.set(key, [...(byLink.get(key) ?? []), i]);
    }),
  );
  const shared = [...byLink.values()]
    .filter((two) => two.length === 2)
    .map((two) => ({ two, luck: dice() }))
    .sort((a, b) => a.luck - b.luck);
  const used = new Set(),
    out = [];
  for (const { two } of shared) {
    if (two.some((i) => used.has(i))) continue;
    const [f, g] = two.map((i) => faces[i]),
      k = f.findIndex((v) => !g.includes(v));
    for (const i of two) used.add(i);
    out.push([f[k], f[(k + 1) % 3], g.find((v) => !f.includes(v)), f[(k + 2) % 3]]);
  }
  faces.forEach((face, i) => used.has(i) || out.push(face));
  return out;
}

/** Cuts each face from its middle to the middle of its sides. Whatever it was, now it is all four-sided. */
function cut(points, faces) {
  const middles = new Map();
  const middle = (a, b) => {
    const key = link(a, b);
    if (!middles.has(key)) {
      middles.set(key, points.length);
      points.push([(points[a][0] + points[b][0]) / 2, (points[a][1] + points[b][1]) / 2]);
    }
    return middles.get(key);
  };
  const turn = (cell) =>
    cell.reduce((sum, v, k) => {
      const w = cell[(k + 1) % 4];
      return sum + points[v][0] * points[w][1] - points[w][0] * points[v][1];
    }, 0);
  const cells = faces.flatMap((face) => {
    const n = face.length,
      m = points.length;
    points.push([0, 1].map((axis) => face.reduce((sum, v) => sum + points[v][axis], 0) / n));
    return face.map((v, k) => [
      v,
      middle(v, face[(k + 1) % n]),
      m,
      middle(face[(k + n - 1) % n], v),
    ]);
  });
  // All of them turn the same way. That is why the neighbour walks the same side backwards.
  return cells.map((cell) => (turn(cell) < 0 ? cell.reverse() : cell));
}

/** The corners at the edge of the board, one after the other. */
function rim(cells) {
  const count = new Map(),
    next = new Map(),
    sides = cells.flatMap((cell) => cell.map((v, k) => [v, cell[(k + 1) % 4]]));
  for (const [v, w] of sides) count.set(link(v, w), (count.get(link(v, w)) ?? 0) + 1);
  let one = true;
  for (const [v, w] of sides) {
    if (count.get(link(v, w)) !== 1) continue;
    // Two parts of the board that touch only at a corner: from there the edge goes on by two ways.
    if (next.has(v)) one = false;
    next.set(v, w);
  }
  const [first] = next.keys(),
    out = [first];
  if (one) for (let v = next.get(first); v !== first; v = next.get(v)) out.push(v);
  if (out.length !== next.size)
    throw new Error('This board has more than one edge: use a smaller step');
  return out;
}

/** (x, y) after `k` quarters of a turn. They are two and not a list: this runs many thousands of times. */
const turnedX = (x, y, k) => (k === 0 ? x : k === 1 ? -y : k === 2 ? -x : y);
const turnedY = (x, y, k) => (k === 0 ? y : k === 1 ? x : k === 2 ? -y : -x);

/** In `sum`, where each corner is pulled to for every cell to be a square of its size: x, y and how many pull. */
function pulls(sum, points, cells, half) {
  sum.fill(0);
  for (const cell of cells) {
    let [cx, cy, sx, sy] = [0, 0, 0, 0];
    for (const v of cell) {
      cx += points[v][0] / 4;
      cy += points[v][1] / 4;
    }
    // The four corners, turned to the same place: their average is a corner of the square that fits best.
    for (let k = 0; k < 4; k++) {
      const x = points[cell[k]][0] - cx,
        y = points[cell[k]][1] - cy;
      sx += turnedX(x, y, (4 - k) % 4) / 4;
      sy += turnedY(x, y, (4 - k) % 4) / 4;
    }
    const long = Math.hypot(sx, sy) || 1,
      size = (long * 0.6 + half * Math.SQRT1_2 * 0.4) / long;
    sx *= size;
    sy *= size;
    for (let k = 0; k < 4; k++) {
      const v = cell[k];
      sum[v * 3] += cx + turnedX(sx, sy, k) - points[v][0];
      sum[v * 3 + 1] += cy + turnedY(sx, sy, k) - points[v][1];
      sum[v * 3 + 2]++;
    }
  }
}

/** Moves all the corners, little by little, until each cell is nearly a square and the edge is the shore. */
function relax(points, cells, half, shore, angleOf) {
  const edge = rim(cells),
    n = edge.length,
    onEdge = new Set(edge),
    pull = new Float64Array(points.length * 3),
    angles = edge.map((v) => angleOf(points[v]));
  for (let k = 1; k < n; k++) while (angles[k] < angles[k - 1] - Math.PI) angles[k] += TAU;
  for (let round = 0; round < 160; round++) {
    pulls(pull, points, cells, half);
    points.forEach((p, v) => {
      const many = pull[v * 3 + 2];
      if (onEdge.has(v) || !many) return;
      p[0] += (pull[v * 3] / many) * 0.34;
      p[1] += (pull[v * 3 + 1] / many) * 0.34;
    });
    // The ones of the edge only slide along it, and keep apart from each other.
    edge.forEach((v, k) => {
      const [x, y] = points[v],
        away = angleOf([x + pull[v * 3] * 0.3, y + pull[v * 3 + 1] * 0.3]) - angles[k],
        before = angles[(k + n - 1) % n] - (k ? 0 : TAU),
        after = angles[(k + 1) % n] + (k < n - 1 ? 0 : TAU);
      angles[k] += (away - Math.round(away / TAU) * TAU) * 0.4;
      angles[k] += ((before + after) / 2 - angles[k]) * 0.18;
    });
    edge.forEach((v, k) => (points[v] = shore(angles[k])));
  }
  return new Map(edge.map((v, k) => [v, angles[k]]));
}

/** From the back to the front: a cell waits for the ones that are behind it through one of its sides. */
function sortCells(cells) {
  const waits = cells.map(() => 0),
    covers = cells.map((c) => c.sides.filter((j, k) => j >= 0 && c.width(k) > 0.5));
  for (const list of covers) for (const j of list) waits[j]++;
  const ready = cells.filter((c) => !waits[c.id]),
    order = [];
  while (ready.length) {
    const c = ready.sort((a, b) => a.y - b.y).shift();
    order.push(c.id);
    for (const j of covers[c.id]) if (!--waits[j]) ready.push(cells[j]);
  }
  if (order.length < cells.length)
    throw new Error('Some cells at the edge are folded: use less wobble, or another seed');
  return order;
}

/**
 * `rx` and `ry`: half of the width and of the depth of the board. `step`: two times the side of a cell. `wobble`:
 * how much the shore goes in and out, from 0, a clean ellipse, to 0.1. With more, the cells of the edge get folded:
 * they cover each other in a circle, nothing can be the first one to be drawn, and this throws. Some seeds leave a
 * tiny cell at the edge: try some of them, and keep the one with the biggest `even`.
 */
export function createBoard({ rx = 1060, ry = 565, step = 200, seed = 1, wobble = 0.02 } = {}) {
  const shore = (a) => {
    const r = 1 + wobble * (Math.sin(3 * a + seed) + Math.sin(5 * a + seed * 2));
    return [Math.cos(a) * rx * r, Math.sin(a) * ry * r];
  };
  const points = [],
    quads = cut(points, pair(triangles(points, rx, ry, step), createDice(seed)));
  if (!quads.length) throw new Error('No cell fits: use a smaller step');
  const edge = relax(points, quads, step / 2, shore, ([x, y]) => Math.atan2(y / ry, x / rx));

  const owner = new Map();
  quads.forEach((cell, id) => cell.forEach((v, k) => owner.set(`${v}>${cell[(k + 1) % 4]}`, id)));
  const cells = quads.map((corners, id) => {
    const line = corners.map((v) => points[v]),
      // How much of side k is seen from the front. Less than 0: it looks away.
      width = (k) => line[k][0] - line[(k + 1) % 4][0],
      slope = (k) => width(k) / Math.hypot(width(k), line[k][1] - line[(k + 1) % 4][1]),
      all = [0, 1, 2, 3],
      fronts = all.filter((k) => width(k) > step * 0.06).sort((a, b) => width(b) - width(a));
    return {
      id,
      corners,
      line,
      x: line.reduce((s, p) => s + p[0], 0) / 4,
      y: line.reduce((s, p) => s + p[1], 0) / 4,
      /** The cell at each side, or -1 where the board ends. */
      sides: corners.map((v, k) => owner.get(`${corners[(k + 1) % 4]}>${v}`) ?? -1),
      onEdge: corners.map((v) => edge.has(v)),
      width,
      /** The sides that look at us, the widest first, and the ones that look away. */
      fronts,
      backs: all.filter((k) => width(k) < -step * 0.06).sort((a, b) => width(a) - width(b)),
      /** The fronts where a door is seen. The others are nearly a line. */
      facing: fronts.filter((k) => slope(k) >= 0.2),
    };
  });
  const order = sortCells(cells);
  /** Its place in that order: of the cells that share something, the last one is in front and draws it. */
  order.forEach((id, turn) => (cells[id].turn = turn));
  /** The cells around each corner. */
  const around = points.map(() => []);
  for (const c of cells) for (const v of c.corners) around[v].push(c.id);

  /** Walks around the cells that are `isIn`. Each corner says if the board ends along the side after it. */
  function loops(isIn) {
    const seen = new Set(),
      out = [],
      goesOn = (j) => j >= 0 && isIn(j);
    for (const from of cells) {
      if (!isIn(from.id)) continue;
      for (let start = 0; start < 4; start++) {
        if (goesOn(from.sides[start]) || seen.has(from.id * 4 + start)) continue;
        const loop = [];
        let c = from,
          k = start;
        while (!seen.has(c.id * 4 + k)) {
          seen.add(c.id * 4 + k);
          loop.push({ corner: c.corners[k], ends: c.sides[k] < 0 });
          k = (k + 1) % 4;
          // Through the cells that share this corner, until one of them has a side that is outside.
          while (goesOn(c.sides[k])) {
            const next = cells[c.sides[k]];
            k = (next.sides.indexOf(c.id) + 1) % 4;
            c = next;
          }
        }
        out.push(loop);
      }
    }
    return out;
  }
  const bend = (a, c, b, t) =>
    [0, 1].map((i) => (1 - t) ** 2 * a[i] + 2 * (1 - t) * t * c[i] + t * t * b[i]);
  /** From p towards q, as far as the curve of the corner begins. */
  const towards = (p, q, radius) => {
    const long = Math.hypot(q[0] - p[0], q[1] - p[1]),
      t = Math.min(radius, long * 0.48) / long;
    return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
  };
  const angles = (v, w) => {
    const a = edge.get(v),
      b = edge.get(w);
    return [a, b - Math.round((b - a) / TAU) * TAU];
  };

  const areas = cells
    .map(({ line: [a, b, c, d] }) =>
      Math.abs((c[0] - a[0]) * (d[1] - b[1]) - (d[0] - b[0]) * (c[1] - a[1])),
    )
    .sort((a, b) => a - b);

  return {
    cells,
    /** The smallest cell, next to the usual one: 1 is the same size. It is what changes most with the seed. */
    even: areas[0] / areas[areas.length >> 1],
    order,
    around,
    points,
    /** The side of the neighbour that touches side k. */
    opposite: (cell, k) => cells[cell.sides[k]].sides.indexOf(cell.id),
    cellAt: (x, y) => cells.find((c) => inside(c.line, x, y)) ?? null,
    /** A point of a cell: u and v go from 0 to 1, from corner 0 to 1 and from corner 0 to 3. */
    point: ({ line: [a, b, c, d] }, u, v) =>
      [0, 1].map((i) => (a[i] * (1 - u) + b[i] * u) * (1 - v) + (d[i] * (1 - u) + c[i] * u) * v),
    /**
     * The outline of the cells that are `isIn(id)`, as closed lines with soft corners: [{ x, y, ends }]. The
     * holes are lines too, that turn the other way: fill them all in one path. `ends`: the board ends there.
     */
    outline(isIn, radius = step * 0.19) {
      return loops(isIn).map((loop) =>
        loop.flatMap(({ corner, ends }, i) => {
          const before = loop[(i + loop.length - 1) % loop.length],
            after = loop[(i + 1) % loop.length],
            p = points[corner],
            out = [],
            put = ([x, y], end) => out.push({ x, y, ends: end });
          if (ends) {
            // Along the edge, the line is the shore and not the straight side of the cell.
            const [a, b] = angles(corner, after.corner),
              from = before.ends ? 0 : 0.3,
              to = after.ends ? 1 : 0.7;
            if (!before.ends) {
              const start = towards(p, points[before.corner], radius);
              for (let s = 0; s < 5; s++)
                put(bend(start, p, shore(a + (b - a) * 0.3), s / 5), s > 1);
            }
            for (let s = 0; s < 6; s++)
              put(shore(a + (b - a) * (from + ((to - from) * s) / 6)), true);
            return out;
          }
          const [a, b] = before.ends ? angles(before.corner, corner) : [0, 0],
            start = before.ends
              ? shore(a + (b - a) * 0.7)
              : towards(p, points[before.corner], radius),
            end = towards(p, points[after.corner], radius);
          for (let s = 0; s <= 6; s++) put(bend(start, p, end, s / 6), before.ends && s < 3);
          return out;
        }),
      );
    },
  };
}
