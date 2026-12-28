/**
 * The ground and the grass of a world seen from above: a grid of heights that the hand pulls, and thousands of
 * tufts over it. Plain functions, no dependencies and no drawing. Copy it, or read it and write your own.
 *
 * Three numbers for each place: x to the right, y towards us, z up. On the screen it is at (x, y - z * lift).
 * What is long on the ground is `squash` as deep as it is wide: a circle there is an ellipse here.
 */

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const mix = (a, b, t) => a + (b - a) * t;
/** From 0 at `a` to 1 at `b`, slow at both ends. `a` can be the bigger one. */
export const smooth = (a, b, v) => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
/** The same number from 0 to 1 for the same place, always. Use it instead of Math.random(). */
export function hash(i, j = 0, seed = 0) {
  let h =
    Math.imul(i | 0, 374761393) ^ Math.imul(j | 0, 668265263) ^ Math.imul(seed | 0, 1440662683);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
/** The same, but soft from one place to the next. */
export function noise(x, y, seed = 0) {
  const i = Math.floor(x),
    j = Math.floor(y),
    u = smooth(0, 1, x - i),
    v = smooth(0, 1, y - j);
  return mix(
    mix(hash(i, j, seed), hash(i + 1, j, seed), u),
    mix(hash(i, j + 1, seed), hash(i + 1, j + 1, seed), u),
    v,
  );
}

/**
 * The grid goes from (-half, -half) to (half, half), with a sample each `cell` units. `level` is the height
 * under which there is water, `top` and `bottom` how far the ground can be pulled.
 */
export function createGround({
  half = 1200,
  cell = 12,
  squash = 0.8,
  lift = 0.64,
  level = -12,
  top = 150,
  bottom = -44,
} = {}) {
  const n = Math.round((2 * half) / cell) + 1,
    placeOf = (k) => [(k % n) * cell - half, Math.floor(k / n) * cell - half];

  /** How far two places are, walking on the ground. */
  const distance = (ax, ay, bx, by) => Math.hypot(bx - ax, (by - ay) / squash);
  /** One number for each sample, from its place. */
  function field(value) {
    const f = new Float32Array(n * n);
    for (let k = 0; k < f.length; k++) f[k] = value(...placeOf(k), k);
    return f;
  }
  /** The value of a field at any place. Out of the grid, the one of its border. */
  function at(f, x, y) {
    const u = clamp((x + half) / cell, 0, n - 1.001),
      v = clamp((y + half) / cell, 0, n - 1.001),
      i = Math.floor(u),
      j = Math.floor(v),
      k = j * n + i;
    return mix(mix(f[k], f[k + 1], u - i), mix(f[k + n], f[k + n + 1], u - i), v - j);
  }
  /** Calls `fn(k, d)` with each sample that is closer than `r`, and how far it is. */
  function near(x, y, r, fn) {
    const from = (v, d) => Math.max(0, Math.ceil((v - d + half) / cell)),
      to = (v, d) => Math.min(n - 1, Math.floor((v + d + half) / cell));
    for (let j = from(y, r * squash); j <= to(y, r * squash); j++) {
      const b = (j * cell - half - y) / squash;
      for (let i = from(x, r); i <= to(x, r); i++) {
        const a = i * cell - half - x,
          d = a * a + b * b;
        if (d < r * r) fn(j * n + i, Math.sqrt(d));
      }
    }
  }

  /**
   * The heights after every pull: `{ x, y, by }`, with `by` more than 0 for a hill. `base` does not change.
   * `loose` is a field from 0 to 1: where it is 0 nothing moves, because something is built there.
   */
  function pull(base, pulls, { reach = 138, loose = null, tremble = 22 } = {}) {
    const z = base.slice();
    for (const { x, y, by } of pulls)
      near(x, y, reach, (k, d) => {
        // Without the noise, everybody sees the circle of the brush.
        const shake = (noise((k % n) / 3.1, k / n / 3.1, 14) - 0.5) * tremble,
          stays = 1 - smooth(reach * 0.36, reach, Math.max(d, Math.min(d + shake, reach)));
        z[k] = clamp(z[k] + by * stays * (loose ? loose[k] : 1), bottom, top);
      });
    return z;
  }
  /** Makes the ground flat around a place, for a house. It changes `z`. */
  function flatten(z, x, y, r, border = 46) {
    const h = at(z, x, y);
    near(x, y, r + border, (k, d) => {
      z[k] = mix(z[k], h, smooth(r + border, r, d));
    });
  }

  /** Where a place is seen, from the top of the drawing. In the water, its surface and not its bed. */
  const seen = (z, x, y) => y - Math.max(level, at(z, x, y)) * lift;
  /** The place that is seen there. When a hill hides another place, the hill: it is closer to us. */
  function under(z, x, sy, step = 4) {
    const miss = (y) => seen(z, x, y) - sy;
    for (let y = sy + top * lift + step; y > sy + level * lift - step; y -= step) {
      const a = miss(y);
      if (a > 0) continue;
      const b = miss(y + step);
      return y + (a === b ? 0 : (step * -a) / (b - a));
    }
    return sy + level * lift;
  }

  /**
   * The closed lines around everything that is lower than `h`: the shore, or a deeper one. They are places of
   * the ground: each point is seen at `y - h * lift`. Around the grid all is dry, so the water ends at its border.
   */
  function contours(f, h = level) {
    const next = new Map(),
      cuts = new Map(),
      out = (i, j) => i < 0 || j < 0 || i >= n || j >= n,
      isLow = (i, j) => !out(i, j) && f[j * n + i] < h;
    /** The point where a side of a square crosses `h`. Each side has one number, for its two squares. */
    function cut(i, j, down) {
      const side = 2 * ((j + 1) * (n + 1) + i + 1) + (down ? 1 : 0);
      if (!cuts.has(side)) {
        const [i1, j1] = down ? [i, j + 1] : [i + 1, j],
          a = f[j * n + i],
          t = out(i, j) ? 1 : out(i1, j1) ? 0 : (h - a) / (f[j1 * n + i1] - a);
        cuts.set(side, [(i + (down ? 0 : t)) * cell - half, (j + (down ? t : 0)) * cell - half]);
      }
      return side;
    }
    for (let j = -1; j < n; j++)
      for (let i = -1; i < n; i++) {
        const low = [isLow(i, j), isLow(i + 1, j), isLow(i + 1, j + 1), isLow(i, j + 1)],
          sides = [
            () => cut(i, j, false),
            () => cut(i + 1, j, true),
            () => cut(i, j + 1, false),
            () => cut(i, j, true),
          ];
        // Around the square, a line comes in where it gets dry and goes out where it gets wet before that.
        for (let q = 0; q < 4; q++) {
          if (low[q] || !low[(q + 3) % 4]) continue;
          let end = q;
          while (!low[(end + 1) % 4]) end = (end + 1) % 4;
          next.set(sides[end](), sides[(q + 3) % 4]());
        }
      }
    const loops = [];
    for (const [start] of next) {
      const loop = [];
      for (let e = start; next.has(e);) {
        loop.push(cuts.get(e));
        const after = next.get(e);
        next.delete(e);
        e = after;
      }
      if (loop.length > 2) loops.push(loop);
    }
    return loops;
  }

  return { n, half, cell, squash, lift, level, top, bottom, placeOf, distance, field, at, near, pull, flatten, seen, under, contours }; // prettier-ignore
}

/**
 * The places of all the tufts, from the back to the front: painting them in this order is enough for the ones
 * in front to cover the ones behind. `inside(x, y)` says where the meadow is.
 */
export function createTufts({
  half = 1200,
  dx = 12.5,
  dy = 8.2,
  cell = 48,
  inside = () => true,
} = {}) {
  const xs = [],
    ys = [],
    rows = [];
  for (let j = 0, y = -half; y < half + dy; j++, y += dy) {
    rows.push(xs.length);
    for (let i = 0, x = -half + ((j % 2) * dx) / 2; x < half; i++, x += dx) {
      const px = x + (hash(i, j, 1) - 0.5) * dx * 0.7,
        py = y + (hash(i, j, 2) - 0.5) * dy * 0.6;
      if (!inside(px, py)) continue;
      xs.push(px);
      ys.push(py);
    }
  }
  const across = Math.ceil((2 * half) / cell) + 1,
    column = (v) => clamp(Math.floor((v + half) / cell), 0, across - 1),
    cells = Array.from({ length: across * across }, () => []);
  xs.forEach((x, k) => cells[column(ys[k]) * across + column(x)].push(k));
  const row = (y) => rows[clamp(Math.floor((y + half) / dy), 0, rows.length)] ?? xs.length;
  return {
    x: Float32Array.from(xs),
    y: Float32Array.from(ys),
    /** From which tuft to which one are the rows between two places. */
    between: (y0, y1) => [row(y0 - dy), row(y1 + 2 * dy)],
    /** Calls `fn(cx, cy, tufts)` with the middle of each cell that touches a box, and what it has. */
    inBox(x0, y0, x1, y1, fn) {
      for (let j = column(y0); j <= column(y1); j++)
        for (let i = column(x0); i <= column(x1); i++) {
          const own = cells[j * across + i];
          if (own.length) fn((i + 0.5) * cell - half, (j + 0.5) * cell - half, own);
        }
    },
  };
}

/**
 * How strong the wind is there, from 0 to 1: big soft patches that travel, with calm between them. If the sides
 * of a patch look straight, bend `x` and `y` a little with a sine of the other one before asking.
 */
export const gust = (x, y, t, seed = 6) =>
  smooth(0.58, 0.88, noise((x - t * 165 + y * 0.4) / 390, (y - t * 26) / 210, seed));

/**
 * Where the point of a blade goes when something pushes it by (px, py). It bends and it does not get longer.
 * With no push it is exactly (dx, dy), where it was painted.
 */
export function bend(dx, dy, px, py) {
  const long = Math.hypot(dx, dy),
    a = dx + px * long,
    b = dy + (py + Math.min(0.6, px * px * 0.4)) * long,
    k = long / (Math.hypot(a, b) || 1);
  return [a * k, b * k];
}

/** How bent the grass is where somebody passed. It stands up by itself in some `rise` seconds. */
export function createSteps(ground, rise = 2.6) {
  const x = new Float32Array(ground.n * ground.n),
    y = new Float32Array(ground.n * ground.n),
    bent = new Set();
  return {
    x,
    y,
    any: () => bent.size > 0,
    /** Whether the grass is bent in some part of a cell: one question for all its tufts. */
    touches(cx, cy, cell = 48) {
      const column = (v) => clamp(Math.floor((v + ground.half) / ground.cell), 0, ground.n - 1),
        r = cell / 2,
        // One more, because a tuft asks the samples around it. After the last one comes the next row.
        end = r + ground.cell;
      for (let j = column(cy - r); bent.size && j <= column(cy + end); j++)
        for (let i = column(cx - r); i <= column(cx + end); i++)
          if (bent.has(j * ground.n + i)) return true;
      return false;
    },
    /**
     * The grass falls away from the foot, and to where it goes: (vx, vy), some 1.3 long for a hand that combs.
     * `strength` goes from 0 to 1: lying down.
     */
    press(px, py, radius, strength, vx = 0, vy = 0) {
      ground.near(px, py, radius, (k, d) => {
        const here = strength * (1 - (d / radius) ** 2),
          [sx, sy] = ground.placeOf(k),
          u = (d > 1 ? (sx - px) / d : 0) + vx,
          v = (d > 1 ? (sy - py) / ground.squash / d : 0) + vy,
          long = Math.hypot(u, v);
        if (!long || Math.hypot(x[k], y[k]) >= here) return;
        x[k] = mix(x[k], (u / long) * here, 0.55);
        y[k] = mix(y[k], (v / long) * here, 0.55);
        bent.add(k);
      });
    },
    /** Once in each frame. */
    rise(dt) {
      const left = Math.exp(-dt / rise);
      for (const k of bent) {
        x[k] *= left;
        y[k] *= left;
        if (Math.abs(x[k]) + Math.abs(y[k]) > 0.05) continue;
        x[k] = y[k] = 0;
        bent.delete(k);
      }
    },
  };
}

/**
 * Which squares of the painted ground are not as they were painted. `fields` says from which change a sample
 * is seen, for example `{ z: 0.3, path: 0.7, grass: 0.03 }`, and `z` is always one of them.
 */
export function createDirty(ground, fields, { side = 120, above = 32, around = 26 } = {}) {
  const { n, half, lift, placeOf } = ground,
    across = Math.ceil((2 * half) / side),
    dirty = new Uint8Array(across * across).fill(1),
    square = (v) => clamp(Math.floor((v + half) / side), 0, across - 1),
    names = Object.keys(fields);
  /** Each sample as it was when its square was painted. */
  let painted = null;
  function mark(x0, y0, x1, y1) {
    // A box that ends where a square begins does not touch it: the ones of `take` can be marked again.
    const last = (v) => Math.min(across, Math.ceil((v + half) / side));
    for (let j = square(y0); j < last(y1); j++)
      for (let i = square(x0); i < last(x1); i++) dirty[j * across + i] = 1;
  }
  return {
    /** For what is not in a field: a square of stones, the steps of a path. A box of the drawing. */
    mark,
    /** Looks for what changed. A small change that is not seen is kept, and adds up with the next one. */
    compare(now) {
      if (!painted) {
        painted = Object.fromEntries(names.map((q) => [q, now[q].slice()]));
        return;
      }
      for (let k = 0; k < n * n; k++) {
        if (!names.some((q) => Math.abs(now[q][k] - painted[q][k]) >= fields[q])) continue;
        const [x, y] = placeOf(k),
          a = y - now.z[k] * lift,
          b = y - painted.z[k] * lift;
        // Where it is seen now, and where it was seen: the hill that went down leaves a hole behind.
        mark(x - around, Math.min(a, b) - above, x + around, Math.max(a, b) + around);
        for (const q of names) painted[q][k] = now[q][k];
      }
    },
    /**
     * The boxes to paint again inside a view, joined in the biggest pieces, and no more than `most` squares.
     * They are clean after this.
     */
    take([x0, y0, x1, y1] = [-half, -half, half, half], most = Infinity) {
      const boxes = [];
      let left = most;
      const needs = (i, j) =>
        dirty[j * across + i] && i >= square(x0) && i <= square(x1) && j >= square(y0) && j <= square(y1); // prettier-ignore
      for (let j = square(y0); j <= square(y1); j++)
        for (let i = square(x0); i <= square(x1) && left > 0; i++) {
          if (!needs(i, j)) continue;
          let i1 = i,
            j1 = j;
          while (i1 + 1 < across && i1 - i + 1 < left && needs(i1 + 1, j)) i1++;
          const wide = i1 - i + 1,
            whole = (row) =>
              Array.from({ length: wide }, (_, q) => needs(i + q, row)).every(Boolean);
          while (j1 + 1 < across && wide * (j1 - j + 2) <= left && whole(j1 + 1)) j1++;
          for (let q = j; q <= j1; q++) dirty.fill(0, q * across + i, q * across + i1 + 1);
          left -= wide * (j1 - j + 1);
          boxes.push([i * side - half, j * side - half, (i1 + 1) * side - half, (j1 + 1) * side - half]); // prettier-ignore
        }
      return boxes;
    },
    any: () => dirty.includes(1),
  };
}
