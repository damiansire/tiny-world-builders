/**
 * A planet of water to sail around, with islands that are pulled out of it by hand. Plain functions, no dependencies
 * and no drawing. Copy it, or read it and write your own.
 *
 * A place is a vector of length 1 from the center of the ball: [x, y, z]. A direction along the ground is another
 * one, at a right angle with it. Distances are in units, and the ball has a radius of `R` units.
 */

export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
/** a + b * k */
export const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export function unit(a) {
  const n = Math.hypot(...a) || 1;
  return [a[0] / n, a[1] / n, a[2] / n];
}
/** What is left of `a` along the ground at `p`. */
export const along = (a, p) => unit(add(a, p, -dot(p, a)));
/** The direction at `p` that points to `q`. */
export const toward = (p, q) => along(q, p);
/** A direction at `p`, turned `angle` to the left. */
export function turn(dir, p, angle) {
  return unit(add(add([0, 0, 0], dir, Math.cos(angle)), cross(p, dir), Math.sin(angle)));
}
/** A direction taken along the ground from `p` to `q` without turning it. Do it each time something moves. */
export function carry(dir, p, q) {
  const k = dot(dir, q) / (1 + dot(p, q));
  return unit([0, 1, 2].map((i) => dir[i] - k * (p[i] + q[i])));
}
/** How much `a` has to turn to the left, at `p`, to be `b`. */
export const leftOf = (p, a, b) => Math.atan2(dot(cross(p, a), b), dot(a, b));

const mix = (a, b, t) => a + (b - a) * t;
const smooth = (t) => t * t * (3 - 2 * t);

export function createBall(R = 3000) {
  /** From `p`, `d` units toward `dir`. */
  function go(p, dir, d) {
    const c = Math.cos(d / R),
      s = Math.sin(d / R);
    return [0, 1, 2].map((i) => p[i] * c + dir[i] * s);
  }
  /** Units along the ground. It is asked thousands of times on each frame: it makes no array. */
  function far(a, b) {
    const x = a[0] - b[0],
      y = a[1] - b[1],
      z = a[2] - b[2];
    return 2 * R * Math.asin(Math.min(1, Math.sqrt(x * x + y * y + z * z) / 2));
  }
  /** A flat map around `c`, with x to the right and y to the north, in units. Good near `c`. */
  function mapAt(c, north = Math.abs(c[1]) > 0.9 ? [0, 0, 1] : [0, 1, 0]) {
    const n = along(north, c),
      e = cross(n, c);
    return {
      at(x, y) {
        const d = Math.hypot(x, y);
        return d < 1e-6 ? c : go(c, add(add([0, 0, 0], e, x / d), n, y / d), d);
      },
      of(p) {
        const x = dot(p, e),
          y = dot(p, n),
          s = Math.hypot(x, y);
        const k = s < 1e-9 ? 0 : (R * Math.atan2(s, dot(p, c))) / s;
        return [x * k, y * k];
      },
    };
  }
  return { R, go, far, mapAt };
}

/** Nearer than this to the eye, in units, nothing is drawn. */
const NEAR = 30;
/** The eye over the ball: what turns a place into a pixel, and a pixel into a place. */
export function createEye({ R, go }) {
  const eye = {};
  /**
   * `at` is the place under the eye, `ahead` where it looks along the ground, `high` how many units it is over the
   * sea and `down` how much it looks down, in radians. `focus`, `cx` and `cy` are in pixels.
   */
  function place({ at, ahead, high, down, focus, cx, cy }) {
    const horizon = R / (R + high);
    Object.assign(eye, { at, ahead, high, down, focus, cx, cy, horizon });
    eye.right = cross(ahead, at);
    /** How far the horizon is, in radians around the ball. */
    eye.reach = Math.acos(horizon);
  }
  /** `side` is over 0 on this side of the horizon, and under 0 past it. `z` has to be more than some 30 to draw. */
  function see(p, h = 0) {
    const { at, ahead, right, high, down, focus, cx, cy, horizon } = eye,
      c = dot(p, at),
      a = dot(p, ahead) * (R + h),
      b = c * (R + h) - R - high,
      z = a * Math.cos(down) - b * Math.sin(down),
      scale = focus / z;
    return {
      x: cx + dot(p, right) * (R + h) * scale,
      y: cy - (a * Math.sin(down) + b * Math.cos(down)) * scale,
      z,
      scale,
      side: c - horizon,
    };
  }
  /**
   * Something of the sky, that has no place on the ball: `right` radians to the right of where the eye looks and `up`
   * over the horizon. `z` under 0 is behind the eye. `scale` is the pixels of a radian.
   */
  function seeSky(right, up) {
    const { down, focus, cx, cy, reach } = eye,
      e = up - reach,
      a = Math.cos(e) * Math.cos(right),
      b = Math.sin(e),
      z = a * Math.cos(down) - b * Math.sin(down),
      scale = focus / z;
    return {
      x: cx + Math.cos(e) * Math.sin(right) * scale,
      y: cy - (a * Math.sin(down) + b * Math.cos(down)) * scale,
      z,
      scale,
    };
  }
  /** Where the eye looks at through a pixel. */
  function rayAt(x, y) {
    const { at, ahead, right, down, focus, cx, cy } = eye,
      u = (x - cx) / focus,
      v = -(y - cy) / focus;
    return unit(
      [0, 1, 2].map(
        (i) =>
          right[i] * u +
          ahead[i] * (v * Math.sin(down) + Math.cos(down)) +
          at[i] * (v * Math.cos(down) - Math.sin(down)),
      ),
    );
  }
  /** What a pixel touches on the ball that is `h` over the sea. In the sky, null. */
  function touch(x, y, h = 0) {
    const ray = rayAt(x, y),
      E = R + eye.high,
      b = dot(eye.at, ray) * E,
      d = b * b - (E * E - (R + h) ** 2);
    const t = d < 0 ? -1 : -b - Math.sqrt(d);
    return t > 0 ? unit(add(add([0, 0, 0], eye.at, E), ray, t)) : null;
  }
  /** The same to sail there: the sky, that is also under the whole planet, gives the nearest water. */
  const touchSea = (x, y) =>
    touch(x, y) ?? go(eye.at, along(rayAt(x, y), eye.at), eye.reach * R * 0.96);
  /**
   * The pixels of a closed line. What is past the horizon is cut away right at the horizon, and what is behind the
   * eye too, so it is still a closed line that can be filled. With `whole` only the second cut is made: it is for
   * the land past the horizon, that is painted before the sea.
   */
  function outline(line, h = 0, whole = false) {
    let q = line.map((p) => ({ p, ...see(p, h) }));
    // The circle of the horizon is right at the limit, and it is not cut because of how numbers are rounded.
    if (!whole) q = clip(q, h, (o) => o.side + 1e-9);
    q = clip(q, h, (o) => o.z - NEAR);
    return q.map(({ x, y }) => [x, y]);
  }
  /** What of some places is kept: where `keeps` is 0 or more, with one new place at each cut. */
  function clip(points, h, keeps) {
    return points.flatMap((a, i) => {
      const b = points[(i + 1) % points.length],
        [ka, kb] = [keeps(a), keeps(b)],
        kept = ka >= 0 ? [a] : [];
      if (ka >= 0 === kb >= 0) return kept;
      // The cut is made on the ball and not on the screen, where a place behind the eye has no sense.
      const p = add(a.p, add(b.p, a.p, -1), ka / (ka - kb));
      return [...kept, { p, ...see(p, h) }];
    });
  }
  /**
   * Where a hill begins to hide what stands at `p`, `wide` units to each side: one pixel for each column, from left to
   * right, or null where it hides nothing. `lines` are the one around the hill and the ones of its hollows, and `h`
   * how high its top is. From high above, what is between it and the eye is at its side or over its roof on the
   * screen: a picture that stands up is not hidden by that, and there is no skyline.
   */
  function skyline(lines, h, p, wide, columns = 24) {
    // Which way something is from the eye, and how far: the sine of the angle over the ball.
    const polar = (o) => {
        const [a, b] = [dot(o, eye.ahead), dot(o, eye.right)];
        return [Math.atan2(b, a), Math.hypot(a, b)];
      },
      [way, far] = polar(p),
      there = (d, a) =>
        add(
          add(add([0, 0, 0], eye.at, Math.sqrt(1 - d * d)), eye.ahead, d * Math.cos(a)),
          eye.right,
          d * Math.sin(a),
        ),
      foot = see(p),
      nearer = see(there(Math.max(0, far - 40 / R), way)),
      open = Math.atan(wide / (R * far)),
      angle = (i) => open * ((2 * i) / columns - 1),
      crossings = Array.from({ length: columns + 1 }, () => []);
    if (nearer.y - foot.y <= Math.abs(nearer.x - foot.x)) return crossings.map(() => null);
    for (const line of lines) {
      const q = line.map(polar);
      q.forEach(([to, d1], k) => {
        const [from, d0] = q.at(k - 1),
          a = Math.atan2(Math.sin(from - way), Math.cos(from - way)),
          b = a + Math.atan2(Math.sin(to - from), Math.cos(to - from)),
          first = Math.ceil(((Math.min(a, b) / open + 1) * columns) / 2);
        for (let i = Math.max(0, first); i <= columns && angle(i) < Math.max(a, b); i++)
          crossings[i].push(mix(d0, d1, (angle(i) - a) / (b - a)));
      });
    }
    const isIn = (all, d) => all.filter((c) => c > d).length % 2 === 1,
      own = (i) => far / Math.cos(angle(i)),
      // A slope at its side would come out of the middle of its wall: the wider it is there, the farther in front of
      // it the hill has to be to hide something.
      beside = crossings.filter((all, i) => isIn(all, own(i))).length / (columns + 1),
      gap = (4 * wide * beside * Math.sqrt(1 - far * far)) / R;
    return crossings.map((all, i) => {
      const from = own(i) - gap,
        d = isIn(all, from) ? from : Math.max(0, ...all.filter((c) => c <= from)),
        a = way + angle(i);
      if (!d) return null;
      const q = see(there(d, a), h);
      return q.z > NEAR ? q : null;
    });
  }
  /** The places of a circle of the ball, `angle` radians around the eye. At `eye.reach` it is the edge of the sea. */
  const circle = (angle, n = 200) =>
    Array.from({ length: n }, (_, i) =>
      go(eye.at, turn(eye.ahead, eye.at, (i / n) * 2 * Math.PI), angle * R),
    );
  return { eye, place, see, seeSky, touch, touchSea, outline, skyline, circle };
}

/** `count` places spread evenly over the ball, for the waves and the grass. `near` gives the ones around `p`. */
export function createNet(count = 40000) {
  const at = (k) => {
      const y = 1 - (2 * k + 1) / count,
        r = Math.sqrt(1 - y * y),
        a = k * 2.399963229728653;
      return [Math.cos(a) * r, y, Math.sin(a) * r];
    },
    places = Array.from({ length: count }, (_, k) => at(k));
  return {
    places,
    /** The numbers of the ones that are less than `angle` radians from `p`. They go from pole to pole: only a slice is asked. */
    near(p, angle) {
      const least = Math.cos(angle),
        tilt = Math.acos(Math.max(-1, Math.min(1, p[1]))),
        row = (t) => ((1 - Math.cos(Math.max(0, Math.min(Math.PI, t)))) / 2) * count,
        found = [];
      for (let k = Math.floor(row(tilt - angle)); k < Math.min(count, row(tilt + angle) + 1); k++)
        if (dot(places[k], p) > least) found.push(k);
      return found;
    },
  };
}

/** From -1 to 1, smooth and without a seam anywhere on the ball. */
export function noise([x, y, z], f) {
  const wave = (a, b, i) => Math.sin(a * f * 1.2 + 2.1 * Math.sin(b * f * 0.8 + i) + i * 3);
  return (wave(x, y, 1.3) + wave(y, z, 4.2) + wave(z, x, 2.2)) / 3;
}

/**
 * The ground, from the pushes of the hand: `{ p, r, high, sinks }`. A push takes the ground to `high` in its middle,
 * and less and less until `r` units from there. With `sinks` it takes it down. Heights are in the same numbers as
 * `levels`, where each kind of ground begins. The first one is where the water gets shallow, and land is from the second.
 *
 * An island is a grid with a place every `cell` units, and `most` of them on a side: a bigger island has them farther
 * apart, so that it does not cost more. `rough` is how far from a circle the shore is.
 */
export function createGround(
  ball,
  { levels = [0.07, 0.4, 0.6, 1.5, 2.5], cell = 12.5, most = 113, rough = 0.15 } = {},
) {
  const { far, mapAt } = ball;
  /** The shore is not a circle, and the noise takes it farther out than `r`. */
  const reach = 1 / (1 - rough),
    /** How much farther than it is each place feels from a push. */
    stretch = (p) => 1 + rough * (0.7 * noise(p, 34) + 0.3 * noise(p, 95));
  /** What a push makes of the height `h`, `t` of the way from its middle to where it ends. */
  function pushed(h, { high, sinks }, t) {
    const goal = sinks ? Math.min(h, high) : Math.max(h, high);
    return t < 1 ? h + (goal - h) * (1 - smooth(Math.max(0, (t - 0.45) / 0.55))) : h;
  }

  function build(pushes) {
    const center = unit(pushes.reduce((s, b) => add(s, b.p, b.sinks ? 0 : b.r * b.r), [0, 0, 0])),
      up = pushes.filter((b) => !b.sinks),
      radius = Math.max(...up.map((b) => far(center, b.p) + b.r * reach)),
      n = Math.min(most, Math.ceil((2 * radius) / cell) + 3),
      step = (2 * radius) / (n - 3),
      map = mapAt(center),
      place = (i, j) => map.at((i - (n - 1) / 2) * step, (j - (n - 1) / 2) * step),
      grid = { center, radius, map, n, step, heights: new Float32Array(n * n) },
      places = Array.from({ length: n * n }, (_, k) => place(k % n, Math.floor(k / n))),
      shore = new Float32Array(n * n).fill(NaN);
    for (const b of pushes) press(grid, places, shore, b);
    for (const u of levels) sweep(grid.heights, n, u);
    const lines = levels.map((u) =>
      contours(grid.heights, n, u).map((line) => line.map(([i, j]) => place(i, j))),
    );
    return { ...grid, lines };
  }
  /** One push, only over the part of the grid where it gets. `shore` keeps the noise of each place. */
  function press({ map, n, step, radius, heights }, places, shore, push) {
    const { p: c, r } = push;
    // Far from its middle a flat map is stretched.
    const away = Math.min(2.6, (radius + r) / ball.R),
      around = (r * reach * away) / Math.sin(away) / step + 1,
      [x, y] = map.of(c).map((v) => v / step + (n - 1) / 2),
      from = (v) => Math.max(1, Math.floor(v - around)),
      to = (v) => Math.min(n - 2, Math.ceil(v + around));
    for (let j = from(y); j <= to(y); j++)
      for (let i = from(x); i <= to(x); i++) {
        const k = j * n + i,
          d = far(places[k], c);
        if (d > r * reach) continue;
        if (Number.isNaN(shore[k])) shore[k] = stretch(places[k]);
        heights[k] = pushed(heights[k], push, (d / r) * shore[k]);
      }
  }

  /** The islands of a list of pushes. The ones that nobody touched are the same objects as the last time. */
  let made = new Map();
  function raise(pushes) {
    const before = made;
    made = new Map();
    for (const group of touching(pushes.filter((b) => !b.sinks))) {
      const own = pushes.filter(
          (b) =>
            group.includes(b) ||
            (b.sinks && group.some((g) => far(b.p, g.p) < (b.r + g.r) * reach)),
        ),
        key = own.map((b) => [...b.p, b.r, b.high, !!b.sinks].join()).join('|');
      made.set(key, before.get(key) ?? build(own));
    }
    return [...made.values()];
  }
  function touching(pushes) {
    const groups = [];
    for (const b of pushes) {
      const near = groups.filter((g) => g.some((o) => far(o.p, b.p) < (o.r + b.r) * 0.95));
      for (const g of near) groups.splice(groups.indexOf(g), 1);
      groups.push([...near.flat(), b]);
    }
    // In the order in which they were made: a push takes the ground from where the ones before left it.
    return groups.map((g) => pushes.filter((b) => g.includes(b)));
  }

  /** How high the ground is at `p`, from the same grid that gave the lines. Over the open sea, 0. */
  function heightAt(islands, p) {
    let h = 0;
    for (const { center, radius, map, n, step, heights } of islands) {
      if (far(center, p) > radius) continue;
      const [x, y] = map.of(p),
        u = x / step + (n - 1) / 2,
        v = y / step + (n - 1) / 2,
        i = Math.floor(u),
        j = Math.floor(v),
        k = j * n + i;
      if (i < 0 || j < 0 || i > n - 2 || j > n - 2) continue;
      const near = mix(heights[k], heights[k + 1], u - i),
        next = mix(heights[k + n], heights[k + n + 1], u - i);
      h = Math.max(h, mix(near, next, v - j));
    }
    return h;
  }
  const levelOf = (h) => levels.filter((u) => h >= u).length;
  /** 0 is the open sea, and from there one more for each of the levels. So 1 is shallow, and water is under 2. */
  const levelAt = (islands, p) => levelOf(heightAt(islands, p));
  /**
   * The level at `p` from the pushes and not from a grid, or 0 if there is another one less than a cell away. The grid
   * of an island moves a bit when it grows, also far from there, and this does not: it is to choose a place that stays.
   */
  function firmAt(pushes, p) {
    const level = (q) => {
        const s = stretch(q);
        return levelOf(pushes.reduce((h, b) => pushed(h, b, (far(q, b.p) / b.r) * s), 0));
      },
      { at } = mapAt(p),
      side = [0, 1, 2, 3, 4, 5].map((k) => (k * Math.PI) / 3),
      own = level(p);
    return side.every((a) => level(at(1.5 * cell * Math.cos(a), 1.5 * cell * Math.sin(a))) === own)
      ? own
      : 0;
  }
  return { levels, raise, heightAt, levelAt, firmAt };
}

/** A rock or a puddle of three cells or less gives no line that can be seen: it is taken out of the heights too. */
function sweep(heights, n, u) {
  const seen = new Uint8Array(heights.length);
  for (let k = n + 1; k < heights.length - n - 1; k++) {
    if (seen[k]) continue;
    const high = heights[k] >= u,
      // The lines never join two high places by their corners, so two low ones are joined there.
      sides = high ? [-1, 1, -n, n] : [-1, 1, -n, n, -n - 1, -n + 1, n - 1, n + 1],
      group = [k];
    seen[k] = 1;
    for (const c of group)
      for (const d of sides) {
        const o = c + d;
        if (o < 0 || o >= heights.length || seen[o] || heights[o] >= u !== high) continue;
        seen[o] = 1;
        group.push(o);
      }
    if (group.length < 4) for (const c of group) heights[c] = u + (high ? -0.01 : 0.01);
  }
}
/** For each cell, by which of its corners are high, the sides that its line joins: top, right, bottom, left. */
// prettier-ignore
const SIDES = [
  [], [[3, 2]], [[2, 1]], [[3, 1]], [[1, 0]], [[1, 0], [3, 2]], [[2, 0]], [[3, 0]],
  [[0, 3]], [[0, 2]], [[0, 3], [2, 1]], [[0, 1]], [[1, 3]], [[1, 2]], [[2, 3]], [],
];
/** The closed lines where the grid goes through `u`, smoothed. A lake gives one more line, inside the other. */
function contours(heights, n, u) {
  const next = new Map();
  for (let j = 0; j < n - 1; j++)
    for (let i = 0; i < n - 1; i++) {
      const k = j * n + i,
        corner = (o, bit) => (heights[o] >= u ? bit : 0),
        kind = corner(k, 8) | corner(k + 1, 4) | corner(k + n + 1, 2) | corner(k + n, 1),
        sides = [2 * k, 2 * (k + 1) + 1, 2 * (k + n), 2 * k + 1];
      for (const [from, to] of SIDES[kind]) next.set(sides[from], sides[to]);
    }
  const where = (e) => {
    const k = e >> 1,
      down = e & 1,
      t = (u - heights[k]) / (heights[down ? k + n : k + 1] - heights[k]);
    return [(k % n) + (down ? 0 : t), Math.floor(k / n) + (down ? t : 0)];
  };
  const lines = [];
  for (const first of [...next.keys()]) {
    const line = [];
    for (let e = first; next.has(e);) {
      line.push(where(e));
      const to = next.get(e);
      next.delete(e);
      e = to;
    }
    if (line.length < 6) continue;
    lines.push(
      line.map(([x, y], i) => {
        const a = line.at(i - 1),
          b = line[(i + 1) % line.length];
        return [x / 2 + (a[0] + b[0]) / 4, y / 2 + (a[1] + b[1]) / 4];
      }),
    );
  }
  return lines;
}
