/**
 * The ground of a world made of strokes: a field on a grid, more than 0 where there is ground.
 * Plain functions, no dependencies and no drawing. Copy it, or read it and write your own.
 *
 * A stroke is { points: [[x, y, radius], …], sign: 1 | -1 }. With sign -1 it takes ground away. Every point needs
 * its radius, the ones of a path too. One with `follows: true` goes on from the stroke before it, and the ground is the same as with both in one.
 */

/** The same number from 0 to 1 for the same place, always. Use it instead of Math.random(). */
export function hash(i, j, seed) {
  let h =
    Math.imul(i | 0, 374761393) + Math.imul(j | 0, 668265263) + Math.imul(seed | 0, 1610612741);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
/** The same, but smooth from one place to the next. */
export function noise(x, y, seed = 0) {
  const i = Math.floor(x),
    j = Math.floor(y),
    u = x - i,
    v = y - j;
  const su = u * u * (3 - 2 * u),
    sv = v * v * (3 - 2 * v);
  const a = hash(i, j, seed),
    b = hash(i + 1, j, seed),
    c = hash(i, j + 1, seed),
    d = hash(i + 1, j + 1, seed);
  return a + (b - a) * su + (c - a) * sv + (a - b - c + d) * su * sv;
}

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smoothMax = (a, b, k) => {
  if (!k) return Math.max(a, b);
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.max(a, b) + h * h * k * 0.25;
};

/**
 * The world goes from (x0, y0) to (x1, y1), and the land stops some 100 units before, more if `shore` is big. `cell` is how fine the ground
 * is: 16 is enough for brushes with a radius of 20 or more. What is asked together (land, water, paths) uses one
 * ground, with a pile for each. `shore` is how much the noise moves the shore, and `far` how far from it the field
 * goes on counting.
 */
export function createGround({ x0, y0, x1, y1, cell = 16, shore = 26, far = 60 }) {
  const nx = Math.ceil((x1 - x0) / cell) + 1,
    ny = Math.ceil((y1 - y0) / cell) + 1,
    size = nx * ny;
  /** The most that the noise can move the shore: `wobble` never goes past it. */
  const swing = 1.5 * shore,
    margin = Math.max(100, swing + 3 * cell);
  /** What the shore goes in and out, so that nobody sees the circle of the brush. */
  const wobble = new Float32Array(size),
    edge = new Float32Array(size),
    own = new Float32Array(size);
  for (let j = 0; j < ny; j++)
    for (let i = 0; i < nx; i++) {
      const x = x0 + i * cell,
        y = y0 + j * cell,
        n = j * nx + i;
      wobble[n] =
        (noise(x / 150, y / 170, 3) - 0.5) * 2 * shore + (noise(x / 62, y / 70, 8) - 0.5) * shore;
      // The world ends in a shore too, not in a straight cut.
      edge[n] = Math.min(i, nx - 1 - i, j, ny - 1 - j) * cell - margin + wobble[n];
    }

  /**
   * Piles one stroke on a field, only where it reaches. `base` is what was there before the first of the strokes
   * that follow each other: each one melts with that and not with its brothers, which would leave a lump.
   */
  function pileOne(field, base, { points, sign = 1 }, rough, join) {
    // Past this it changes nothing. With less, the box where it stops would be seen as a straight cut.
    const reach = far + swing * rough + Math.max(join, 18);
    const parts =
      points.length === 1
        ? [[points[0], points[0]]]
        : points.slice(1).map((b, k) => [points[k], b]);
    const boxes = parts.map(([a, b]) => {
      const r = Math.max(a[2], b[2]) + reach;
      return [
        clamp(Math.floor((Math.min(a[0], b[0]) - r - x0) / cell), 1, nx - 2),
        clamp(Math.ceil((Math.max(a[0], b[0]) + r - x0) / cell), 1, nx - 2),
        clamp(Math.floor((Math.min(a[1], b[1]) - r - y0) / cell), 1, ny - 2),
        clamp(Math.ceil((Math.max(a[1], b[1]) + r - y0) / cell), 1, ny - 2),
      ];
    });
    const i0 = Math.min(...boxes.map((b) => b[0])),
      i1 = Math.max(...boxes.map((b) => b[1]));
    const j0 = Math.min(...boxes.map((b) => b[2])),
      j1 = Math.max(...boxes.map((b) => b[3]));
    for (let j = j0; j <= j1; j++) own.fill(-1e6, j * nx + i0, j * nx + i1 + 1);
    parts.forEach(([a, b], k) => {
      const dx = b[0] - a[0],
        dy = b[1] - a[1],
        l2 = dx * dx + dy * dy || 1,
        [ia, ib, ja, jb] = boxes[k];
      for (let j = ja; j <= jb; j++)
        for (let i = ia; i <= ib; i++) {
          const x = x0 + i * cell - a[0],
            y = y0 + j * cell - a[1],
            t = clamp((x * dx + y * dy) / l2, 0, 1);
          const v = a[2] + (b[2] - a[2]) * t - Math.hypot(x - dx * t, y - dy * t),
            n = j * nx + i;
          if (v > own[n]) own[n] = v;
        }
    });
    for (let j = j0; j <= j1; j++)
      for (let i = i0; i <= i1; i++) {
        const n = j * nx + i,
          v = own[n] + wobble[n] * rough;
        field[n] =
          sign < 0
            ? Math.min(field[n], clamp(-smoothMax(-base[n], v, 18), -far, far))
            : Math.max(field[n], clamp(smoothMax(base[n], v, join), -far, far));
      }
  }

  /**
   * All the strokes, one over the other. It keeps what was piled the last time and only does the strokes from the
   * first one that is another object: while the hand draws, that is one. So a stroke never changes in place.
   *
   * `rough` is how much of the noise of the shore it takes, and `join` how far two strokes reach for each other.
   * A thin brush needs less of both, or the noise breaks it in pieces: 0.35 and 26 for a river, 0 and 1 for a path.
   *
   * To undo without starting from zero it keeps the field after every `every` strokes, and after the last `recent`.
   */
  function createPile({ rough = 1, join = 46, every = 24, recent = 4 } = {}) {
    const empty = new Float32Array(size).fill(-far),
      done = new Map();
    let before = [];
    return (strokes) => {
      let same = 0;
      while (same < strokes.length && same < before.length && strokes[same] === before[same])
        same++;
      before = strokes;
      for (const k of done.keys()) if (k >= same) done.delete(k);
      let from = same - 1;
      while (from >= 0 && !done.has(from)) from--;
      let { field, base } = done.get(from) ?? { field: empty, base: empty };
      for (let k = from + 1; k < strokes.length; k++) {
        const { follows, sign = 1 } = strokes[k];
        if (!follows || !k || (strokes[k - 1].sign ?? 1) !== sign) base = field;
        field = field.slice();
        pileOne(field, base, strokes[k], rough, join);
        if (k % every === every - 1 || k >= strokes.length - recent) done.set(k, { field, base });
      }
      for (const k of done.keys())
        if (k % every !== every - 1 && k < strokes.length - recent) done.delete(k);
      return field.map((v, n) => Math.min(v, edge[n]));
    };
  }

  /**
   * How far inside the ground a place is: more than 0 inside, less than 0 outside, 0 on the shore. It never says
   * more than `far`, so with 60 a rule cannot ask for 100.
   */
  function at(field, x, y) {
    const a = (x - x0) / cell,
      b = (y - y0) / cell,
      i = Math.floor(a),
      j = Math.floor(b);
    if (i < 0 || j < 0 || i >= nx - 1 || j >= ny - 1) return -far;
    const u = a - i,
      v = b - j,
      n = j * nx + i;
    return (
      (field[n] * (1 - u) + field[n + 1] * u) * (1 - v) +
      (field[n + nx] * (1 - u) + field[n + nx + 1] * u) * v
    );
  }

  /** The closed lines where the field is `level` (marching squares). Clockwise on the screen; a hole goes the other way. */
  function contours(field, level = 0) {
    const NEXT = [
      [],
      ['TL'],
      ['RT'],
      ['RL'],
      ['BR'],
      null,
      ['BT'],
      ['BL'],
      ['LB'],
      ['TB'],
      null,
      ['RB'],
      ['LR'],
      ['TR'],
      ['LT'],
      [],
    ];
    const side = {
      T: (n) => n * 2,
      B: (n) => (n + nx) * 2,
      L: (n) => n * 2 + 1,
      R: (n) => (n + 1) * 2 + 1,
    };
    const next = new Map();
    for (let j = 0; j < ny - 1; j++)
      for (let i = 0, n = j * nx; i < nx - 1; i++, n++) {
        const kind =
          (field[n] > level ? 1 : 0) +
          (field[n + 1] > level ? 2 : 0) +
          (field[n + nx + 1] > level ? 4 : 0) +
          (field[n + nx] > level ? 8 : 0);
        let steps = NEXT[kind];
        if (!steps) {
          const full = field[n] + field[n + 1] + field[n + nx] + field[n + nx + 1] > 4 * level;
          steps =
            kind === 5 ? (full ? ['TR', 'BL'] : ['TL', 'BR']) : full ? ['LT', 'RB'] : ['RT', 'LB'];
        }
        for (const [a, b] of steps) next.set(side[a](n), side[b](n));
      }
    const place = (e) => {
      const n = e >> 1,
        down = e & 1,
        i = n % nx,
        j = (n - i) / nx,
        a = field[n],
        b = field[down ? n + nx : n + 1];
      const t = (level - a) / (b - a || 1);
      return down ? [x0 + i * cell, y0 + (j + t) * cell] : [x0 + (i + t) * cell, y0 + j * cell];
    };
    const lines = [];
    while (next.size) {
      const [first] = next.keys(),
        line = [];
      for (let e = first; e !== undefined;) {
        line.push(place(e));
        const s = next.get(e);
        next.delete(e);
        e = s === first ? undefined : s;
      }
      if (line.length > 3) lines.push(line);
    }
    return lines;
  }

  /** A shore as it is drawn. `sweep` and `pieces` measure this one: with two, they would not agree. */
  const asDrawn = (line) => even(line, 15);

  /** Every place of the grid in the box of a line, and `more` cells around it. */
  function around(line, more, each) {
    const b = box(line);
    const i1 = Math.min(nx - 1, Math.ceil((b.x1 - x0) / cell) + more),
      j1 = Math.min(ny - 1, Math.ceil((b.y1 - y0) / cell) + more);
    for (let j = Math.max(0, Math.floor((b.y0 - y0) / cell) - more); j <= j1; j++)
      for (let i = Math.max(0, Math.floor((b.x0 - x0) / cell) - more); i <= i1; i++)
        each(i, j, j * nx + i);
  }
  /** How far the nearest void is from a place of the grid, or Infinity when it is further than `far`. */
  function toVoid(field, i, j) {
    const span = Math.ceil(far / cell) + 1;
    let d2 = Infinity;
    for (let b = Math.max(0, j - span); b <= Math.min(ny - 1, j + span); b++)
      for (let a = Math.max(0, i - span); a <= Math.min(nx - 1, i + span); a++)
        if (field[b * nx + a] <= 0) d2 = Math.min(d2, (a - i) ** 2 + (b - j) ** 2);
    return Math.sqrt(d2) * cell;
  }
  /**
   * The same field without crumbs (pieces too small to be an island) and without pinholes. Do it before anything
   * else reads the field: `pieces` does not give them, but `at` would still see ground, or void, in there. Give
   * both functions the same sizes.
   */
  function sweep(field, crumb = 5200, pinhole = 900) {
    // Not 0: a line that goes exactly through a place of the grid would leave it out when it is filled.
    const clean = field.map((v) => v || -0.001);
    const fill = (line, value) =>
      around(line, 0, (i, j, n) => {
        if (inside(line, x0 + i * cell, y0 + j * cell)) clean[n] = value;
      });
    // First the holes: a crumb with a hole in it would leave a speck.
    const holes = contours(clean).filter((l) => {
      const size = -area(asDrawn(l));
      return size > 0 && size <= pinhole;
    });
    for (const hole of holes) fill(hole, 1);
    // It is ground now, there and around, and how far the shore is has to be measured again. A place next to a real
    // shore is one cell away from the void: with one cell less it keeps its value, and no line moves.
    for (const hole of holes)
      around(hole, Math.ceil((far + swing) / cell) + 1, (i, j, n) => {
        if (clean[n] > 0 && clean[n] < far)
          clean[n] = Math.max(clean[n], Math.min(far, toVoid(clean, i, j) - cell));
      });
    for (const line of contours(clean)) {
      const size = area(asDrawn(line));
      if (size > 0 && size <= crumb) fill(line, -far);
    }
    return clean;
  }

  /** One piece for each ground that does not touch another, the ones in front last. */
  function pieces(field, crumb = 5200, pinhole = 900) {
    const lines = contours(field).map(asDrawn);
    const found = lines
      .filter((l) => area(l) > crumb)
      .map((line) => ({ line, area: area(line), holes: [], box: box(line) }));
    for (const l of lines)
      if (area(l) < -pinhole)
        found
          .filter((p) => inside(p.line, l[0][0], l[0][1]))
          .sort((a, b) => a.area - b.area)[0]
          ?.holes.push(l);
    return found.sort((a, b) => a.box.y1 - b.box.y1);
  }

  /**
   * Where the nearest ground is from a place, as a direction, or null when there is none at `r` or less. The field
   * cannot say it: around what a bite took away, `at` still tells of the shore that was there.
   *
   * `r` is for an edge of 30 units, as far as `at` says -30. It is measured in many random worlds and not proved:
   * the 30, what the noise moves the shore, and some more, because only the places of the grid are looked at. For a
   * wider edge give a bigger one, but not much: too big, it finds again the shores that are gone.
   */
  function toGround(field, x, y, r = 40 + swing + cell) {
    const found = [];
    around([[x, y]], Math.ceil(r / cell), (i, j, n) => {
      const dx = x0 + i * cell - x,
        dy = y0 + j * cell - y,
        d = Math.hypot(dx, dy);
      if (field[n] > 0 && d <= r) found.push({ dx, dy, d });
    });
    if (!found.length) return null;
    // The grid is coarse, so one place would give a crooked direction: the closest ones give it together.
    const limit = Math.min(...found.map((p) => p.d)) + cell * 1.5,
      close = found.filter((p) => p.d <= limit);
    return [close.reduce((s, p) => s + p.dx, 0), close.reduce((s, p) => s + p.dy, 0)];
  }

  /** Whether land can be there. Near the end of the world it cannot, and the tool should say so. */
  const fits = (x, y) => at(edge, x, y) > 24;

  return { createPile, sweep, at, toGround, fits, contours, pieces };
}

export function area(line) {
  return (
    line.reduce((s, p, k) => {
      const q = line[(k + 1) % line.length];
      return s + p[0] * q[1] - q[0] * p[1];
    }, 0) / 2
  );
}
export function box(line) {
  const xs = line.map((p) => p[0]),
    ys = line.map((p) => p[1]);
  return { x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys) };
}
export function inside(line, x, y) {
  let is = false;
  for (let k = 0, m = line.length - 1; k < line.length; m = k++) {
    const a = line[k],
      b = line[m];
    if (a[1] > y !== b[1] > y && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) is = !is;
  }
  return is;
}
/** The same closed line with a point every `step`, never less than 8, and its corners softened. */
export function even(line, step, times = 2) {
  const closed = [...line, line[0]];
  const long = closed.reduce(
    (s, p, k) => (k ? s + Math.hypot(p[0] - closed[k - 1][0], p[1] - closed[k - 1][1]) : 0),
    0,
  );
  if (!long) return line;
  const n = Math.max(8, Math.round(long / step));
  let r = walk(closed, long / n)
    .slice(0, n)
    .map((p) => [p.x, p.y]);
  for (let t = 0; t < times; t++)
    r = r.map((p, k) =>
      [0, 1].map((c) => (r[(k + n - 1) % n][c] + 2 * p[c] + r[(k + 1) % n][c]) / 4),
    );
  return r;
}
/** Places every `step` along a stroke, each with the direction it goes. Bridges, stairs and lamps come from here. */
export function walk(points, step = 8) {
  const r = [];
  let left = 0,
    way = { dx: 1, dy: 0 };
  for (let k = 1; k < points.length; k++) {
    const [ax, ay] = points[k - 1],
      [bx, by] = points[k],
      l = Math.hypot(bx - ax, by - ay);
    if (!l) continue;
    const dx = (bx - ax) / l,
      dy = (by - ay) / l;
    for (; left <= l; left += step) r.push({ x: ax + dx * left, y: ay + dy * left, dx, dy });
    left -= l;
    way = { dx, dy };
  }
  const end = points[points.length - 1],
    last = r[r.length - 1];
  if (last && Math.hypot(last.x - end[0], last.y - end[1]) > 1)
    r.push({ x: end[0], y: end[1], ...way });
  return r;
}
