/*
 * The light of an hour over a world that is already drawn, for a 2D canvas. No dependencies.
 *
 *   const day = createDay(keys, { sets: 400, faded: { discA: 0, shadowA: 0, beamA: 0 } });
 *   const light = day(18.4);                      // all the light of that hour
 *   relight(out, { c: picture }, light, towardSide(sideOf(light.from, x), light.from), work);
 */

// --- Colors, as three numbers from 0 to 255 -----------------------------------------------------------

/** '#fe8', '#ffee88', 'rgb(…)' or 'rgba(…)', and how much of it is seen. Null if it is a name, like 'red', or hsl(). */
export function readColor(text) {
  if (typeof text !== 'string') return null;
  if (text === 'transparent') return { color: [0, 0, 0], a: 0 };
  if (text[0] === '#') {
    const s = text.length < 6 ? [...text.slice(1)].map((x) => x + x).join('') : text.slice(1);
    const part = (k) => parseInt(s.slice(k, k + 2), 16);
    return { color: [part(0), part(2), part(4)], a: s.length > 6 ? part(6) / 255 : 1 };
  }
  const n = text.startsWith('rgb') ? text.match(/[\d.]+%?/g) : null;
  if (!n) return null;
  const part = (v, all) => (v.endsWith('%') ? (parseFloat(v) / 100) * all : Number(v));
  return { color: n.slice(0, 3).map((v) => part(v, 255)), a: part(n[3] ?? '1', 1) };
}
export const css = (color, a = 1) => `rgba(${color.map(Math.round).join()},${a})`;
export const mix = (a, b, u) => a.map((v, k) => v + (b[k] - v) * u);
/** What a light of color `m` leaves of a color. */
export const times = (color, m) => color.map((v, k) => (v * m[k]) / 255);

// --- The day ------------------------------------------------------------------------------------------

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const read = (v) => (Array.isArray(v) ? v.map(read) : (readColor(v)?.color ?? v));
function blend(a, b, u) {
  if (typeof a === 'number') return a + (b - a) * u;
  if (Array.isArray(a)) return a.map((v, k) => blend(v, b[k], u));
  return a;
}
/** Half way between a straight mix and one that rests at each key. */
const ease = (u) => u * u * (1.5 - u) + u * 0.5;

/**
 * From some hours chosen by eye, the light of any hour, in a circle of 24.
 *
 * A key is `{ h, lamp, from: [x, y], … }`: who gives the light ('sun', 'moon') and where it is on the screen of the
 * world. All the rest is yours: numbers, '#rrggbb' colors and lists of them, the same ones in all the keys.
 *
 * Between two keys with different lamps, one takes the place of the other. In the middle, each name of `faded` has
 * its value of there (no shadows, no beams, no sun): then `from` can jump, and nobody sees it. `middle`, that is also
 * in the light, never jumps: it goes from one to the other, and is for what is soft and always there.
 *
 * `sets`: how far down the one that goes sinks until then, and the one that comes rises from.
 */
export function createDay(keys, { faded = {}, sets = 0 } = {}) {
  const all = keys
    .map((key) => Object.fromEntries(Object.entries(key).map(([n, v]) => [n, read(v)])))
    .map((key) => ({ ...key, h: ((key.h % 24) + 24) % 24 }))
    .sort((a, b) => a.h - b.h);
  return (hour) => {
    const h = ((hour % 24) + 24) % 24,
      k = all.findLastIndex((key) => key.h <= h),
      a = all.at(k),
      b = all[(k + 1) % all.length],
      gap = (b.h - a.h + 24) % 24 || 24,
      u = ((h - a.h + 24) % 24) / gap,
      light = Object.fromEntries(Object.keys(a).map((n) => [n, blend(a[n], b[n], ease(u))]));
    light.h = h;
    light.middle = light.from;
    if (a.lamp !== b.lamp) {
      const near = u < 0.5 ? a : b,
        sunk = 1 - Math.abs(2 * u - 1);
      light.lamp = near.lamp;
      light.from = [near.from[0], near.from[1] + sets * sunk * sunk * (3 - 2 * sunk)];
      for (const [n, v] of Object.entries(faded))
        light[n] = blend(read(v), near[n], ease(Math.abs(2 * u - 1)));
    }
    return light;
  };
}

// --- Where the light comes from -----------------------------------------------------------------------

/** From the middle of something to the light, one unit long. A light that is lower still comes from above. */
export function toLight([lx, ly], x, y) {
  const dx = lx - x,
    dy = Math.min(ly, y - 90) - y,
    d = Math.hypot(dx, dy) || 1;
  return [dx / d, dy / d];
}
/** At which side of the light something is: -1, 0 (under it) or 1. One picture for each side is enough. */
export const sideOf = ([lx], x, under = 330) => (Math.abs(x - lx) < under ? 0 : Math.sign(x - lx));
/**
 * The `toward` of that picture, the same one for all the things of a side: as if they were at `away` from the light.
 * With the place of one of them, the others would have a light that is not theirs.
 */
export const towardSide = (side, [, ly], away = 620) => toLight([0, ly], side * away, -40);

/**
 * Where the shadow of one unit of height falls. `lean`: how much it goes to one side for each unit that its thing is
 * away from the light, some 0.001. `long`: how much it comes to the front.
 */
export const fall =
  ([lx], lean, long) =>
  (x) => [(x - lx) * lean, long];
/**
 * Lays the next picture on the ground: after it, what was drawn standing on 0,0 (its height is a negative `y`) is
 * its own shadow, with its foot at `x, y`.
 */
export const lay = (g, x, y, [sx, sy]) => g.transform(1, 0, -sx, -sy, x, y);

/**
 * How much bigger each copy is, to smear light away from the sun. Each pass takes the double of the one before, so
 * seven of them are worth 128 copies.
 */
export const smears = (passes = 7, first = 1.02) =>
  Array.from({ length: passes }, (_, k) => first ** (2 ** k));

// --- Colors on their way to a canvas ------------------------------------------------------------------

/** From now on, each color that is given to this canvas goes through `f` first. It can be a gradient too. */
export function tint(g, f) {
  for (const n of ['fillStyle', 'strokeStyle']) {
    let at = Object.getPrototypeOf(g);
    while (at && !Object.getOwnPropertyDescriptor(at, n)) at = Object.getPrototypeOf(at);
    const { get, set } = Object.getOwnPropertyDescriptor(at, n);
    Object.defineProperty(g, n, {
      configurable: true,
      get,
      set(v) {
        set.call(this, f(v));
      },
    });
  }
  return g;
}
/**
 * Leaves only what gives light: `{ '#ffe08a': '#ffcf6a' }`, a color of the drawing and the light it gives. The rest
 * is black: it still covers what is behind it, and to add black changes nothing. Write each color as the drawing does.
 */
export const onlyLight = (lamps) => (color) =>
  typeof color === 'string' ? (lamps[color] ?? css([0, 0, 0], readColor(color)?.a ?? 1)) : '#000';

// --- A picture with the light of an hour --------------------------------------------------------------

const mode = (g, how, a = 1) => {
  g.globalCompositeOperation = how;
  g.globalAlpha = a;
};
/** The edge that looks at the light: the shape, without the same shape a little further from the light. */
export function edge(work, picture, [hx, hy], thick, color) {
  const { width: w, height: h } = picture;
  work.setTransform(1, 0, 0, 1, 0, 0);
  mode(work, 'source-over');
  work.clearRect(0, 0, work.canvas.width, work.canvas.height);
  work.drawImage(picture, 0, 0);
  mode(work, 'destination-out');
  work.drawImage(picture, -hx * thick, -hy * thick);
  mode(work, 'source-in');
  work.fillStyle = color;
  work.fillRect(0, 0, w, h);
  return work.canvas;
}
/**
 * Puts on `out` the picture `c` with a light. `out` and `work` are contexts; `c` and `shines`, canvases of the same
 * size. The canvas of `out` is just as big, and the one of `work`, at least as big.
 *
 * - `light`: `{ tone: [lit, dark], edge, edgeA, lampsA }`. A tone multiplies: white leaves the color as it is.
 * - `toward`: from `towardSide`, or from `toLight` for a picture that only one thing has.
 * - `shines`: the same drawing through `onlyLight`, or nothing. `thick`: of the edge, in pixels.
 */
export function relight(out, { c, shines, thick = 4 }, light, toward, work) {
  const { width: w, height: h } = c,
    [hx, hy] = toward,
    r = (Math.abs(hx) * w + Math.abs(hy) * h) / 2,
    [x, y] = [w / 2, h / 2],
    tone = out.createLinearGradient(x + hx * r, y + hy * r, x - hx * r, y - hy * r);
  tone.addColorStop(0.12, css(light.tone[0]));
  tone.addColorStop(0.62, css(light.tone[1]));
  out.setTransform(1, 0, 0, 1, 0, 0);
  mode(out, 'copy');
  out.drawImage(c, 0, 0);
  mode(out, 'multiply');
  out.fillStyle = tone;
  out.fillRect(0, 0, w, h);
  if (light.edgeA > 0.02)
    for (const [wide, how, a] of [
      [thick * 3.6, 'screen', 0.3],
      [thick, 'lighter', 0.9],
    ]) {
      const lit = edge(work, c, toward, wide, css(light.edge));
      mode(out, how, light.edgeA * a);
      out.drawImage(lit, 0, 0, w, h, 0, 0, w, h);
    }
  if (shines && light.lampsA > 0.02) {
    mode(out, 'lighter', clamp(light.lampsA, 0, 1));
    out.drawImage(shines, 0, 0);
  }
  // To multiply and to add paint what is empty too: this takes it out.
  mode(out, 'destination-in');
  out.drawImage(c, 0, 0);
  mode(out, 'source-over');
}

// --- Turns --------------------------------------------------------------------------------------------

/**
 * When the hour changes everything is old at once. This says which ones are lit in this frame: the ones that have
 * waited longest, so that all of them move forward even if the hand never stops.
 */
export function createTurns() {
  const lit = new Map();
  let count = 0,
    frame = 0;
  return {
    /**
     * Once in a frame: of all the `keys` that there are now, up to `most` that do not have the light of `step`. The
     * ones that were lit less than `rest` frames ago wait.
     */
    next(keys, step, most, rest = 0) {
      frame++;
      const there = new Set(keys);
      for (const key of lit.keys()) if (!there.has(key)) lit.delete(key);
      const old = [...there].filter((key) => {
        const last = lit.get(key);
        return !last || (last.step !== step && frame - last.frame >= rest);
      });
      old.sort((a, b) => (lit.get(a)?.turn ?? -1) - (lit.get(b)?.turn ?? -1));
      const now = old.slice(0, most);
      for (const key of now) lit.set(key, { step, turn: count++, frame });
      return now;
    },
  };
}
