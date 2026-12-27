// A doll's house on a 2D canvas: where each point of a room is seen, the way back from the pointer, and a front
// that opens. No dependencies. Copy it into the project, or rewrite it in its language.
//
// Inside a room: X to the right of the middle of the house, Y up from the floor of that storey, Z to the back,
// from the missing wall. On the picture: x to the right, y down, and (0, 0) is the ground in the middle.

const clamp = (n, min, max) => Math.max(min, Math.min(max, n));

/**
 * The rooms, seen from the front. Each storey is looked at from its own height: with one eye for the whole
 * house, the floors upstairs would not be seen.
 *
 * `step` is how high the first floor is over the ground (less than 0 if it is under it, as in a hull), `lens` how
 * far the eye is from the missing wall (less is more perspective), and `eye(storey)` how high it is over that
 * floor: under `height`, the ceiling is seen too, and somebody has to paint it.
 */
export function createHouse({
  height = 150,
  depth = 130,
  step = 18,
  lens = 303,
  eye = (storey) => height * Math.max(1, 1.16 - 0.08 * storey),
} = {}) {
  /** How much smaller things are at a depth. */
  const scale = (Z) => lens / (lens + Z);
  /** Where the front edge of a floor is. */
  const base = (storey) => -(step + storey * height);
  return {
    height,
    depth,
    scale,
    base,
    /** From a room to the picture. */
    project(storey, X, Y, Z) {
      const s = scale(Z),
        o = eye(storey);
      return [X * s, base(storey) - (o + (Y - o) * s)];
    },
    /** From the picture to the floor of that storey. Over the floor, it gives the foot of the back wall. */
    toFloor(storey, x, y) {
      const o = eye(storey),
        s = clamp(1 - (base(storey) - y) / o, scale(depth), 1);
      return { X: x / s, Z: lens / s - lens };
    },
    /** From the picture to its back wall, or to what hangs at another depth. */
    toWall(storey, x, y, Z = depth) {
      const o = eye(storey),
        s = scale(Z);
      return { X: x / s, Y: (base(storey) - y - o) / s + o };
    },
    /** The storey under the pointer, in a house that has so many. */
    storeyAt: (y, storeys) => clamp(Math.floor((-y - step) / height), 0, storeys - 1),
  };
}

/**
 * The front of the house turns on its left edge, like a door. `box` is where its picture goes when it is closed.
 * Gives the strips to draw, from the hinge out: `from` and `to` are parts of the picture, from 0 to 1.
 *
 * Past a quarter of a turn, `back` is true: draw the picture of its other side, that is painted mirrored.
 * With `hinge: 'right'` it turns on its right edge: a front of two leaves is one box for each half.
 */
export function swing(
  box,
  angle,
  { hinge = 'left', strips = 120, distance = 2500, eye = box.y + box.h * 0.6 } = {},
) {
  const right = hinge === 'right',
    edge = right ? box.x + box.w : box.x,
    c = Math.cos(angle) * (right ? -1 : 1),
    s = Math.sin(angle);
  /** A point of the wall, `u` away from its hinge, at the height `y` of the picture. */
  const at = (u, y) => {
    const near = distance / (distance - u * s);
    return [(edge + u * c) * near, eye + (y - eye) * near];
  };
  const back = at(box.w, eye)[0] < at(0, eye)[0] !== right;
  const list = Array.from({ length: strips }, (_, k) => {
    const u0 = (k / strips) * box.w,
      u1 = ((k + 1) / strips) * box.w,
      [x0] = at(u0, eye),
      [x1] = at(u1, eye),
      // Its height, in its middle.
      [, y0] = at((u0 + u1) / 2, box.y),
      [, y1] = at((u0 + u1) / 2, box.y + box.h),
      from = back !== right ? 1 - (k + 1) / strips : k / strips;
    return {
      from,
      to: from + 1 / strips,
      x: Math.min(x0, x1),
      y: y0,
      w: Math.abs(x1 - x0),
      h: y1 - y0,
    };
  });
  const corners = [at(0, box.y), at(box.w, box.y), at(box.w, box.y + box.h), at(0, box.y + box.h)];
  return { back, strips: list, corners };
}

/**
 * The closest place to `place` where `fits(candidate)` is true, or null. `moves` are the directions to try, and
 * the first ones win: along the floor before into the room, for something that stands.
 */
export function settle(
  place,
  fits,
  { moves = [[1, 0], [-1, 0], [0, -1], [0, 1], [1, -1], [-1, -1]], step = 4, reach = 44 } = {}, // prettier-ignore
) {
  if (fits(place)) return place;
  for (let r = step; r <= reach; r += step)
    for (const [a, b] of moves) {
      const candidate = [place[0] + a * r, place[1] + b * r];
      if (fits(candidate)) return candidate;
    }
  return null;
}

/** Where the light that comes in at (X, Y) of the back wall falls on the floor. `sun` is how far for each unit. */
export const fallsAt = (X, Y, depth, sun = { x: 0.62, z: 0.78 }) => ({
  X: X + sun.x * Y,
  Z: depth - sun.z * Y,
});
