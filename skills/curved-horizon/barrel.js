/**
 * A flat world rolled on a barrel, for a 2D canvas. No dependencies.
 *
 *   u goes to the right, v goes away from us, h goes up. All in units of the world.
 *   The world closes on itself: after `width` and after `depth` it begins again.
 *
 *   const barrel = createBarrel({ width: 3200, depth: 2200 });
 *   barrel.look({ u, v, zoom, W, H });   // once for each frame that moves
 *   const p = barrel.project(u, v, h);   // always the same object: read it before asking again
 */

const TAU = Math.PI * 2;
export const mod = (a, n) => ((a % n) + n) % n;
/** The same number for the same place, from 0 to 1. Every variation comes from here. */
export function hash(...numbers) {
  let h = 2166136261;
  for (const n of numbers) {
    h = Math.imul(h ^ Math.round(n * 64), 16777619);
    h ^= h >>> 15;
  }
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/**
 * radius    how round it is: smaller, and the horizon is nearer
 * lean      in degrees, where on the barrel the middle of the screen looks
 * horizon   at which part of the screen its line stays, from the top
 * distance  how far the eye is, in radii: smaller, and what is near is bigger
 * behind    how far below the last row of the screen the turn of the world begins
 */
export function createBarrel({
  width,
  depth,
  radius = 1050,
  lean = 50,
  horizon = 0.27,
  distance = 4.2,
  behind = 270,
}) {
  const middle = (lean * Math.PI) / 180,
    far = distance * radius,
    lift = radius * Math.sin(middle),
    span = Math.hypot(lift, far),
    rise = Math.atan2(lift, far);
  /**
   * What is looked at. In sight there is from `v + near`, that is negative, to the horizon, and `side` to each
   * side of `u`. The turn of the world begins at the depth `from`, below the screen. `turn` changes when anything
   * of this does.
   */
  const cam = {
    u: 0,
    v: 0,
    zoom: 1,
    W: 0,
    H: 0,
    scale: 1,
    near: 0,
    from: 0,
    side: 0,
    bend: 3000,
    turn: 0,
  };
  let eye = 1,
    top = 0,
    last = 0;
  /**
   * x, y    in pixels
   * s       how big a thing is drawn there
   * c, n    cosine and sine of how much it leans: what is at the sides leans outwards
   * k       how much of the ground is seen there: 1 from above, 0 from its side
   * d       how far past the horizon it is, in radians. More than 0: its foot is hidden
   * f       how much of its height it has lost: 0 at the horizon, 1 where it changes of turn. `h` loses it here.
   *         Who draws something that stands there moves it down by `f * tall * s`
   */
  const P = { x: 0, y: 0, s: 1, c: 1, n: 0, k: 1, d: 0, f: 0 };

  /** With `clamp`, what is past the horizon stays on its line. It is for outlines and for filled ground. */
  function project(u, v, h = 0, clamp = false) {
    const a = (u - cam.u) / cam.bend,
      sin = Math.sin(a),
      cos = Math.cos(a),
      tan = sin / cos,
      // The sides of the world go down too: there the barrel is thinner.
      r = radius - cam.bend * (1 - cos),
      q = (r + cam.bend * sin * tan) / span,
      edge = q < 1 ? rise + Math.acos(q) : rise;
    let f = middle + (v - cam.v) / radius;
    P.d = f - edge;
    P.f = 0;
    if (P.d > 0) {
      const gone = P.d * radius;
      if (clamp) f = edge;
      else h *= 1 - (P.f = Math.min(1, gone / Math.max(1, gone + last - v)) ** 2);
    }
    const s = eye / (far - r * Math.cos(f)),
      t = tan * Math.sin(f),
      w = 1 / Math.sqrt(1 + t * t);
    P.s = s;
    P.c = w;
    P.n = t * w;
    P.k = Math.max(0, Math.cos(f));
    P.x = cam.W / 2 + cam.bend * sin * s + P.n * h * s;
    P.y = top - (r * Math.sin(f) - lift) * s - w * h * s;
    return P;
  }
  /** The depth where the ground goes out of sight, at `u`. */
  function horizonAt(u) {
    const a = (u - cam.u) / cam.bend,
      cos = Math.cos(a),
      q = (radius - cam.bend * (1 - cos) + cam.bend * Math.sin(a) * Math.tan(a)) / span;
    return cam.v + ((q < 1 ? rise + Math.acos(q) : rise) - middle) * radius;
  }

  function look({ u, v, zoom = 1, W, H, unit = Math.min(1.46, Math.max(0.5, H / 830)) }) {
    if (u === cam.u && v === cam.v && zoom === cam.zoom && W === cam.W && H === cam.H) return;
    // Never so far that the same thing is seen at both ends.
    const scale = Math.max(unit * zoom, W / (0.8 * width));
    const bend = Math.min(1.5 * width, Math.max(0.53 * width, (2.02 * W) / scale));
    Object.assign(cam, { u, v, zoom, W, H, scale, bend, turn: cam.turn + 1 });
    eye = scale * (far - radius * Math.cos(middle));
    top = 0;
    top = H * horizon - project(u, v + 9 * radius, 0, true).y;
    // How near we still see: down to the last row of the screen.
    cam.near = -radius * middle;
    for (let b = -radius * middle; b < radius; b += 20) {
      if (project(u, v + b, 0, true).y < H) {
        cam.near = b - 20;
        break;
      }
    }
    const reach = (W / 2 + 60) / (scale * 0.83) / bend;
    // Whoever keeps a window of cells that jumps three at a time is that late: 150 units.
    cam.from = v + cam.near - behind;
    last = cam.from + depth - 150;
    cam.side = Math.min(width / 2, bend * Math.asin(Math.min(0.99, reach)) + 60);
  }

  /** The turn of a place that is in sight: the world closes, so each place is there many times. */
  function near(u, v) {
    return [
      cam.u + mod(u - cam.u + width / 2, width) - width / 2,
      cam.from + mod(v - cam.from, depth),
    ];
  }

  /** The place at height `h` that is seen at a pixel, or null when it is the sky. */
  function toGround(x, y, h = 0) {
    let u = cam.u + (x - cam.W / 2) / cam.scale,
      v = cam.v;
    const most = cam.side + 0.2 * width;
    for (let turn = 0; turn < 24; turn++) {
      // What is high is seen in the last row from nearer.
      let a = cam.v + cam.near - 200 - h,
        b = horizonAt(u);
      // Further away is always higher on the screen, up to the horizon.
      for (let k = 0; k < 26; k++) {
        v = (a + b) / 2;
        if (project(u, v, h).y > y) a = v;
        else b = v;
      }
      const miss = x - project(u, v, h).x;
      if (Math.abs(miss) < 0.05) break;
      u = Math.min(cam.u + most, Math.max(cam.u - most, u + miss / P.s));
    }
    project(u, v, h);
    return Math.abs(P.y - y) < 0.5 && Math.abs(P.x - x) < 0.5 ? [u, v] : null;
  }

  /** Where the ray of a pixel goes at the depth `v`, from a place `u` that is close to it. */
  function along(x, y, u, v) {
    for (let turn = 0; turn < 3; turn++) {
      const p = project(u, v);
      u += (x - p.x - ((p.y - y) * p.n) / p.c) / p.s;
    }
    return u;
  }

  /**
   * What is under a pixel of a world with steps: the ray comes down, and stops at the first ground that is at
   * least that high. From one level to the next it goes away from us, more the nearer it is to the horizon, so it
   * is walked: it meets the wall of a terrace, that is the terrace too. Below 0 there is only the plain.
   * `levelAt` receives the place as it is seen: if the ground is pushed with `wave`, ask `unwave` for its cell.
   */
  function pick(x, y, levelAt, { rise: step, most }) {
    let from = toGround(x, y, most * step);
    for (let level = most; level > 0 && from; level--) {
      const to = toGround(x, y, (level - 1) * step),
        // The sky is behind: it goes on to the horizon.
        end = to ? to[1] : horizonAt(from[0]),
        n = Math.max(1, Math.ceil((end - from[1]) / (step / 6)));
      let [u, v] = from;
      for (let k = 0; to ? k < n : k <= n; k++) {
        v = from[1] + ((end - from[1]) * k) / n;
        u = along(x, y, u, v);
        if (levelAt(u, v) >= level) return { u, v };
      }
      from = to;
    }
    return from && { u: from[0], v: from[1] };
  }

  /** Pushes a place a little, always the same: with it, a grid does not look like one. It closes too. */
  function wave(u, v, size = 1) {
    const a = (u * TAU) / width,
      b = (v * TAU) / depth;
    return [
      u + size * (11 * Math.sin(5 * b + 2 * a + 0.7) + 6 * Math.sin(9 * b - 4 * a + 2.1)),
      v + size * (10 * Math.sin(7 * a + 2 * b + 1.3) + 6 * Math.sin(13 * a - 3 * b + 0.4)),
    ];
  }

  /** The place that `wave` pushed to here. */
  function unwave(u, v, size = 1) {
    let a = u,
      b = v;
    for (let turn = 0; turn < 8; turn++) {
      const [x, y] = wave(a, b, size);
      a += u - x;
      b += v - y;
    }
    return [a, b];
  }

  return { width, depth, cam, project, horizonAt, look, near, toGround, pick, wave, unwave };
}
