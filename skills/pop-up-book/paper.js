/**
 * The numbers of a pop-up book: how the page is seen, how a cut-out folds, how the book opens, and the sheets of
 * card as a field that is cut with scissors. Plain functions, no dependencies and no drawing. It is a module: a
 * page that is opened from a file cannot import it, so give the page a server.
 *
 * The world is x to the right, z away from the reader and h up. (0, 0) is the middle of the front edge.
 */

export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
/** From 0, where v is a, to 1, where it is b, and soft at both ends. */
export const smooth = (a, b, v) => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
/** The same number from 0 to 1 for the same number, always. Use it instead of Math.random(). */
export const hash = (n) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};

/**
 * How it is seen. `far` is how soon things get smaller, and `eye` how high the eye is: with a higher eye the page
 * looks deeper and the things on it do not get taller. `view` is { zoom, x, middle, base }: the x that is looked
 * at, the pixel in the middle of the screen, and the pixel of the front edge.
 */
export function createStage({ far = 4400, eye = 3060 } = {}) {
  const size = (z) => far / (far + z);
  /** Without a view: in these units the big pictures are painted, once. */
  const project = (x, z, h = 0) => [x * size(z), (eye - h) * size(z) - eye];
  return {
    size,
    project,
    /** How much one unit of depth goes up on the screen, when one unit of height is 1. */
    lean: (z) => (eye / far) * size(z),
    toPixel(view, x, z, h = 0) {
      const [u, v] = project(x - view.x, z, h);
      return [view.middle + view.zoom * u, view.base + view.zoom * v];
    },
    /** The place of a pixel on the plane that is `h` high. */
    toPlane(view, X, Y, h = 0) {
      const s = ((Y - view.base) / view.zoom + eye) / (eye - h);
      return [view.x + (X - view.middle) / view.zoom / s, far / s - far];
    },
    /**
     * For `setTransform`: puts a picture painted with `project` at the height `painted` where it goes in this
     * view, when it is `h` high now. Moving sideways only leans it, so it is never painted again for that. It is one
     * height for the whole picture: a sheet that rises is one stamp in each frame.
     */
    planeMatrix(view, h = 0, painted = h) {
      const lean = (-view.x / (eye - painted)) * view.zoom,
        tall = (eye - h) / (eye - painted);
      return [
        view.zoom,
        0,
        lean,
        view.zoom * tall,
        view.middle + lean * eye,
        view.base + view.zoom * eye * (tall - 1),
      ];
    },
  };
}

/**
 * A cut-out that turns on the fold at its feet. `up` goes from 0, inside the page, to 1, standing; a bit more than 1
 * is a paper that swings too far. Scale it by `tall` upwards: below 0 it is its white back, lying towards the
 * reader. Its shadow is the same shape with the matrix [1, 0, shadowX, shadowY, 0, 0].
 */
export function fold(up, lean) {
  const a = (up * Math.PI) / 2,
    s = Math.sin(a),
    // Near the page it slips into its slot, or the backs would cover the page.
    falls = lean * Math.cos(a) * smooth(0, 0.34, up);
  return { tall: s - falls, shadowX: -0.6 * s, shadowY: lean * 0.5 * s - falls };
}

/** From 0 to 1, but it goes a bit past 1 and comes back: card is springy. */
export const overshoot = (p) => 1 + 2.2 * (p - 1) ** 3 + 1.2 * (p - 1) ** 2;
/**
 * The book opens as a wave. The ground is a roll that comes from the fold (z = depth) to the reader, and each thing
 * stands up when the roll has passed by its feet. Closing is the same wave from the reader to the fold.
 * Times are in seconds, from when it begins.
 */
export function createOpening({ depth, rolls = 0.95, rises = 0.5, falls = 0.28, waits = 0.3 }) {
  return {
    opens: {
      lasts: rolls + rises + 0.1,
      roll: (t) => depth * (1 - clamp(t / rolls, 0, 1)),
      up(t, z) {
        const p = clamp((t - (1 - z / depth) * rolls - 0.03) / rises, 0, 1);
        return p ? overshoot(p) : 0;
      },
    },
    /** First what stands falls, and then the roll takes it. */
    closes: {
      lasts: waits + rolls,
      roll: (t) => depth * clamp((t - waits) / rolls, 0, 1),
      up: (t, z) => 1 - clamp((t - (waits - falls) - (z / depth) * rolls) / falls, 0, 1) ** 2,
    },
  };
}

/**
 * Card glued on card. The hand draws strokes { sign: 1 | -1, r, points: [[x, z], …] }, and each one adds or takes
 * away one sheet. The field says how many sheets there are at each node: where it goes through k - 0.5 is the cut
 * of the sheet k, and below -0.5 there is a hole, with water or whatever is under it.
 *
 * `shape(x, z)` is more than 0 inside the ground, about 1 in its middle and below 0 outside, such as
 * `1 - (x / a) ** 2 - (z / b) ** 2`. Each 1 / 18 of it admits one more sheet, so near the edge the piles are lower:
 * a distance to the edge has to be divided by some 700. The ground always ends inside the grid. `keep(x, z)` goes
 * from 0, nobody touches it, to 1.
 *
 * With no strokes all of it is ground. For islands, begin with a stroke of sign -1 that covers everything.
 */
export function createSheets({ x0, z0, x1, z1, cell = 32, top = 4, shape, keep = () => 1 }) {
  const nx = Math.ceil((x1 - x0) / cell) + 1,
    nz = Math.ceil((z1 - z0) / cell) + 1,
    count = nx * nz;
  const edge = new Float32Array(count),
    mask = new Float32Array(count);
  for (let n = 0; n < count; n++) {
    const x = x0 + (n % nx) * cell,
      z = z0 + Math.floor(n / nx) * cell,
      last = n % nx === 0 || n % nx === nx - 1 || n < nx || n >= count - nx;
    // The piles get lower near the edge: one step for each sheet. A line that reached the end would not close.
    edge[n] = last ? -1 : shape(x, z) * 18 - 0.5;
    mask[n] = keep(x, z);
  }

  const shares = new WeakMap();
  /** How much each node takes from a stroke: 1 in its middle, and 0.5 where it is cut. Its ink is `cut(share(stroke), 0.5)`. */
  function share(stroke) {
    if (shares.has(stroke)) return shares.get(stroke);
    const f = new Float32Array(count),
      { r, points } = stroke,
      far = r * 1.3;
    points.forEach((b, k) => {
      const a = points[Math.max(0, k - 1)],
        // Nothing at the edge of the grid, or its cut would not close.
        node = (v, from, max) => clamp(Math.round((v - from) / cell), 1, max);
      const i0 = node(Math.min(a[0], b[0]) - far, x0, nx - 2),
        i1 = node(Math.max(a[0], b[0]) + far, x0, nx - 2),
        j0 = node(Math.min(a[1], b[1]) - far, z0, nz - 2),
        j1 = node(Math.max(a[1], b[1]) + far, z0, nz - 2);
      for (let j = j0; j <= j1; j++)
        for (let i = i0; i <= i1; i++) {
          const d = toSegment(x0 + i * cell, z0 + j * cell, a, b),
            n = j * nx + i;
          f[n] = Math.max(f[n], 1 - smooth(r * 0.7, far, d));
        }
    });
    shares.set(stroke, f);
    return f;
  }
  return {
    share,
    /** All the strokes, in order. */
    pile(strokes) {
      const f = new Float32Array(count);
      for (const stroke of strokes) {
        const s = share(stroke);
        for (let n = 0; n < count; n++)
          if (s[n]) f[n] = clamp(f[n] + stroke.sign * s[n] * mask[n], -1, top);
      }
      for (let n = 0; n < count; n++) f[n] = Math.min(f[n], edge[n]);
      return f;
    },
    at,
    /** -1 is a hole, 0 the first sheet, and so on up to `top`. */
    level: (f, x, z) => clamp(Math.floor(at(f, x, z) + 0.5), -1, top),
    /** The closed lines where a field goes through a value: k - 0.5 for the sheet k. */
    cut: (f, value) => cut(f, value),
    /**
     * What a pixel shows: the highest sheet that is there. `toPlane(h)` gives the place of the pixel on that height,
     * and `thick` is the thickness of a sheet. Ask from above, because a pile covers what is behind it.
     */
    pick(f, toPlane, thick) {
      for (let k = top; k >= 0; k--) {
        const [x, z] = toPlane(k * thick);
        if (at(f, x, z) >= k - 0.5) return { x, z, level: k };
      }
      const [x, z] = toPlane(-thick * 0.8);
      return { x, z, level: -1 };
    },
  };

  function at(f, x, z) {
    const u = clamp((x - x0) / cell, 0, nx - 1.001),
      v = clamp((z - z0) / cell, 0, nz - 1.001),
      i = Math.floor(u),
      j = Math.floor(v),
      n = j * nx + i,
      a = u - i,
      b = v - j;
    return (
      (f[n] * (1 - a) + f[n + 1] * a) * (1 - b) + (f[n + nx] * (1 - a) + f[n + nx + 1] * a) * b
    );
  }
  function cut(f, value) {
    const points = new Map(),
      joins = new Map();
    // Two squares share each side of the grid, and the line goes through it at one point.
    const cross = (side, n, m, x, z, across) => {
      if (!points.has(side)) {
        const t = cell * clamp((value - f[n]) / (f[m] - f[n] || 1e-6), 0.02, 0.98);
        points.set(side, across ? [x + t, z] : [x, z + t]);
        joins.set(side, []);
      }
      return side;
    };
    for (let j = 0; j < nz - 1; j++)
      for (let i = 0; i < nx - 1; i++) {
        const n = j * nx + i,
          x = x0 + i * cell,
          z = z0 + j * cell;
        const [a, b, c, d] = [n, n + 1, n + nx + 1, n + nx].map((m) => f[m] >= value);
        if (a === b && b === c && c === d) continue;
        const s = [];
        if (a !== b) s.push(cross(n * 2, n, n + 1, x, z, true));
        if (b !== c) s.push(cross((n + 1) * 2 + 1, n + 1, n + nx + 1, x + cell, z, false));
        if (c !== d) s.push(cross((n + nx) * 2, n + nx, n + nx + 1, x, z + cell, true));
        if (d !== a) s.push(cross(n * 2 + 1, n, n + nx, x, z, false));
        // Two corners that only touch by the diagonal: they are two pieces.
        const pairs = s.length === 4 && a ? [s[0], s[3], s[2], s[1]] : s;
        for (let k = 0; k + 1 < pairs.length; k += 2) {
          joins.get(pairs[k]).push(pairs[k + 1]);
          joins.get(pairs[k + 1]).push(pairs[k]);
        }
      }
    const lines = [];
    for (const start of joins.keys()) {
      const line = [];
      let here = start,
        next = joins.get(here).pop();
      while (next !== undefined) {
        line.push(points.get(here));
        const back = joins.get(next);
        back.splice(back.indexOf(here), 1);
        here = next;
        next = joins.get(here).pop();
      }
      if (line.length > 3) lines.push(round(round(line)));
    }
    return lines;
  }
}
/** Cuts each corner of a closed line. */
const round = (line) =>
  line.flatMap((a, k) => {
    const b = line[(k + 1) % line.length],
      mix = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    return [mix(0.25), mix(0.75)];
  });
/**
 * The part of a closed line that is nearer to the reader than `z`. When a pile is in front of the feet of a cut-out,
 * clip this part of its sheets out of the cut-out: it is what hides it.
 */
export function nearer(line, z) {
  return line.flatMap((b, k) => {
    const a = line[(k + line.length - 1) % line.length],
      crosses = a[1] < z !== b[1] < z,
      t = (z - a[1]) / (b[1] - a[1]);
    return [...(crosses ? [[a[0] + (b[0] - a[0]) * t, z]] : []), ...(b[1] < z ? [b] : [])];
  });
}
/** How far a place is from the line between two points. */
export function toSegment(x, z, [ax, az], [bx, bz]) {
  const dx = bx - ax,
    dz = bz - az,
    l = dx * dx + dz * dz,
    t = l ? clamp(((x - ax) * dx + (z - az) * dz) / l, 0, 1) : 0;
  return Math.hypot(x - ax - dx * t, z - az - dz * t);
}
