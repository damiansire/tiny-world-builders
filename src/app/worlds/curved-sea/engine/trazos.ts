/*
 * Shapes that lie on the ball. What is past the horizon is cut from each one right at the horizon, so it stays
 * closed: that is what makes the far land come out of the sea from its top down.
 */
import { TAU } from '../../../drawings/pincel';
import { CERCA, type Camara } from './camara';
import { R, mezcla, punto } from './esfera';
import type { Lazo, Lienzo, Paso } from './tipos';

/** The most places that a line can have, once it is cut. */
const TOPE = 6000;
export interface Proyeccion {
  n: number;
  readonly X: Float32Array;
  readonly Y: Float32Array;
  /** Pixels per unit at each place. */
  readonly K: Float32Array;
}
const vacia = (): Proyeccion => ({
  n: 0,
  X: new Float32Array(TOPE),
  Y: new Float32Array(TOPE),
  K: new Float32Array(TOPE),
});
export type Tonos = readonly [claro: string, medio: string, oscuro: string];
export type Trazos = ReturnType<typeof crearTrazos>;

export function crearTrazos({ cam, P, ver }: Camara) {
  // Two copies: each cut goes from one to the other.
  const [ida, vuelta] = [0, 1].map(() => [0, 1, 2, 3].map(() => new Float32Array(TOPE))),
    abajo = vacia(),
    arriba = vacia();

  /** Leaves in `ida` each place of a line as the eye has it, and says how many of them are not to be seen. */
  function mirar(
    { P: L, N }: Lazo,
    m: number,
    h: number,
    corre: number,
    hor: number,
    onda?: Float32Array,
  ): number {
    const { u, f, r, cp, sp } = cam,
      s = R + h,
      E = R + cam.alto,
      [X, Y, Z, C] = ida;
    let fuera = 0;
    for (let i = 0, j = 0; i < m; i++, j += 3) {
      const o = (onda ? corre + onda[i] : corre) / R,
        x = L[j] + N[j] * o,
        y = L[j + 1] + N[j + 1] * o,
        z = L[j + 2] + N[j + 2] * o,
        c = x * u[0] + y * u[1] + z * u[2],
        a = (x * f[0] + y * f[1] + z * f[2]) * s,
        b = c * s - E;
      X[i] = (x * r[0] + y * r[1] + z * r[2]) * s;
      Y[i] = a * sp + b * cp;
      Z[i] = a * cp - b * sp;
      C[i] = c;
      if (c < hor || Z[i] < CERCA) fuera++;
    }
    return fuera;
  }
  function pasar(q: Proyeccion, m: number): Proyeccion {
    const { foco, cx, cy } = cam,
      [X, Y, Z] = ida;
    for (let i = 0; i < m; i++) {
      const e = Z[i] < CERCA ? 0 : foco / Z[i];
      q.K[i] = e;
      q.X[i] = cx + X[i] * e;
      q.Y[i] = cy - Y[i] * e;
    }
    q.n = m;
    return q;
  }
  /**
   * A closed line `h` over the sea, moved `corre` units out. `corta` takes away what the horizon hides; without
   * it the shape is whole, and the sea has to be painted over it. `onda` moves each place of the line.
   */
  function proyectar(
    q: Proyeccion,
    l: Lazo,
    h: number,
    corre = 0,
    corta = true,
    onda?: Float32Array,
  ): Proyeccion {
    const hor = corta ? cam.hor : -2;
    let m = Math.min(l.n, TOPE - 8);
    const fuera = mirar(l, m, h, corre, hor, onda);
    if (fuera === m) m = 0;
    else if (fuera) m = cortar(vuelta, ida, cortar(ida, vuelta, m, 3, hor), 2, CERCA);
    return pasar(q, m);
  }
  /**
   * The same line at two heights, place by place, for what goes from one to the other. The places that are behind
   * the eye have a K of 0: a long island may have some, and what is in front is still seen.
   */
  function deAlto(l: Lazo, h0: number, h1: number, sale: number): void {
    const m = Math.min(l.n, TOPE - 8);
    mirar(l, m, h0, sale, -2);
    pasar(abajo, m);
    mirar(l, m, h1, 0, -2);
    pasar(arriba, m);
  }

  /** Adds a line to the open path, with its corners rounded. */
  function trazar(c: Lienzo, { n, X, Y }: Proyeccion): void {
    if (n < 3) return;
    c.moveTo((X[n - 1] + X[0]) / 2, (Y[n - 1] + Y[0]) / 2);
    for (let i = 0; i < n; i++) {
      const j = i + 1 < n ? i + 1 : 0;
      c.quadraticCurveTo(X[i], Y[i], (X[i] + X[j]) / 2, (Y[i] + Y[j]) / 2);
    }
    c.closePath();
  }
  function lazo(c: Lienzo, l: Lazo, h = 0, corre = 0, corta = true, onda?: Float32Array): void {
    trazar(c, proyectar(abajo, l, h, corre, corta, onda));
  }
  /** Fills the lines of one height all at once: a lake inside an island stays a lake. */
  function llenar(
    c: Lienzo,
    lazos: readonly Lazo[],
    h: number,
    corre: number,
    color: string,
    corta = true,
    onda?: (l: Lazo) => Float32Array,
  ): void {
    if (!lazos.length) return;
    c.beginPath();
    for (const l of lazos) lazo(c, l, h, corre, corta, onda?.(l));
    c.fillStyle = color;
    c.fill('evenodd');
  }

  /** The slopes between two heights, only the ones that face the eye. The light comes from the left. */
  function paredes(
    c: Lienzo,
    lazos: readonly Lazo[],
    [h0, h1]: readonly [de: number, a: number],
    tonos: Tonos,
    corta = true,
    sale = 0,
  ): void {
    // By tone, and those that touch each other in one strip: a slope has hundreds of faces.
    const tiras: Tira[][] = [[], [], []],
      { u } = cam,
      hor = cam.hor - 0.002;
    for (const l of lazos) {
      deAlto(l, h0, h1, sale);
      const { X: x0, Y: y0, K: k0 } = abajo,
        { X: x1, Y: y1, K: k1, n } = arriba;
      let ultima: Tira | null = null,
        cual = -1,
        previa = -1;
      for (let i = 0, k = 0; i < n; i++, k += 3) {
        const j = i + 1 < n ? i + 1 : 0;
        if (!k0[i] || !k0[j] || !k1[i] || !k1[j]) continue;
        const dx = x1[j] - x1[i],
          dy = y1[j] - y1[i];
        if (dx * (y0[i] - y1[i]) - dy * (x0[i] - x1[i]) <= 0) continue;
        if (corta && l.P[k] * u[0] + l.P[k + 1] * u[1] + l.P[k + 2] * u[2] < hor) continue;
        const lado = -dy / (Math.hypot(dx, dy) || 1),
          tono = lado < -0.34 ? 0 : lado > 0.4 ? 2 : 1,
          gira = (x0[j] - x0[i]) * (y1[j] - y0[i]) - (x1[j] - x0[i]) * (y0[j] - y0[i]) > 0;
        if (!ultima || previa !== i - 1 || cual !== tono || ultima.gira !== gira) {
          ultima = { gira, pie: [x0[i], y0[i]], cima: [x1[i], y1[i]] };
          tiras[(cual = tono)].push(ultima);
        }
        ultima.pie.push(x0[j], y0[j]);
        ultima.cima.push(x1[j], y1[j]);
        previa = i;
      }
    }
    tiras.forEach((suyas, k) => {
      if (!suyas.length) return;
      c.beginPath();
      for (const q of suyas) {
        // Each tone goes a bit under the next one: a line around all of them would do it too, and cost as much again.
        for (const l of [q.pie, q.cima]) estirar(l);
        extender(c, q);
      }
      c.fillStyle = tonos[k];
      c.fill();
    });
  }

  /** The line of all the directions that fall `caida` radians under the level of the eye. */
  function aroDe(c: Lienzo, caida: number): void {
    const { cp, sp, foco, cx, cy } = cam,
      cc = Math.cos(caida),
      sd = -Math.sin(caida),
      q: number[] = [];
    let todos = true;
    for (let i = 0; i <= 200; i++) {
      const a = -Math.PI + (i / 200) * TAU,
        z = cc * Math.cos(a) * cp - sd * sp,
        y = cc * Math.cos(a) * sp + sd * cp;
      if (z < 0.04) todos = false;
      else q.push(cx + (cc * Math.sin(a) * foco) / z, cy - (y * foco) / z);
    }
    if (q.length < 6) return;
    c.moveTo(q[0], q[1]);
    for (let i = 2; i < q.length; i += 2) c.lineTo(q[i], q[i + 1]);
    if (!todos) {
      // It goes behind the eye: it is closed very far under the screen.
      c.lineTo(q[q.length - 2] + 4000, 9e4);
      c.lineTo(q[0] - 4000, 9e4);
    }
    c.closePath();
  }
  /** A circle of the ball, `angulo` radians around the place under the eye. */
  function aro(c: Lienzo, angulo: number): void {
    aroDe(c, Math.atan2(R + cam.alto - R * Math.cos(angulo), R * Math.sin(angulo)));
  }

  /** Adds to the open path a band `w` units to each side of a walk, with round ends. */
  function franja(c: Lienzo, pasos: readonly Paso[], w: number, h: number): void {
    const izq: number[] = [],
      der: number[] = [],
      hor = cam.hor - 0.001;
    /** Looks at the side `a` of a step, `k` units ahead. */
    function lado({ p, d, l }: Paso, k: number, a: number): boolean {
      const o = (a * w) / R,
        m = k / R;
      ver([p[0] + d[0] * m + l[0] * o, p[1] + d[1] * m + l[1] * o, p[2] + d[2] * m + l[2] * o], h);
      return P.z > CERCA;
    }
    /** Both sides, or none: one that is behind the eye would go across the whole screen. */
    function par(b: Paso, k: number, a: number): boolean {
      if (!lado(b, k, a)) return false;
      const { x, y } = P;
      if (!lado(b, k, -a)) return false;
      izq.push(x, y);
      der.push(P.x, P.y);
      return true;
    }
    function sale(): void {
      if (izq.length > 2) {
        c.moveTo(izq[0], izq[1]);
        for (let i = 2; i < izq.length; i += 2) c.lineTo(izq[i], izq[i + 1]);
        for (let i = der.length - 2; i >= 0; i -= 2) c.lineTo(der[i], der[i + 1]);
        c.closePath();
      }
      izq.length = der.length = 0;
    }
    pasos.forEach((b, i) => {
      if (punto(b.p, cam.u) < hor) return sale();
      if (i === 0) {
        par(b, -w * 0.92, 0.38);
        par(b, -w * 0.6, 0.8);
      }
      if (!par(b, 0, 1)) return sale();
      if (i === pasos.length - 1) {
        par(b, w * 0.6, 0.8);
        par(b, w * 0.92, 0.38);
      }
    });
    sale();
  }
  /** Where `lazo` paints a line. It is there until the next one. */
  const contorno = (l: Lazo, h: number, corta: boolean): Proyeccion =>
    proyectar(abajo, l, h, 0, corta);

  return { deAlto, abajo, arriba, trazar, lazo, contorno, llenar, paredes, aro, aroDe, franja };
}

/** Keeps what has its number `cual` over `limite`, with new places right at the cut. */
function cortar(
  de: readonly Float32Array[],
  a: readonly Float32Array[],
  n: number,
  cual: number,
  limite: number,
): number {
  const W = de[cual];
  let s = 0;
  for (let i = 0; i < n && s < TOPE - 3; i++) {
    const j = i + 1 < n ? i + 1 : 0,
      di = W[i] - limite,
      dj = W[j] - limite;
    if (di >= 0) {
      for (let k = 0; k < 4; k++) a[k][s] = de[k][i];
      s++;
    }
    if (di >= 0 !== dj >= 0) {
      const t = di / (di - dj);
      for (let k = 0; k < 4; k++) a[k][s] = mezcla(de[k][i], de[k][j], t);
      s++;
    }
  }
  return s;
}
/** Faces of a slope, one beside the other: the places of its foot, the ones of its top, and which way they turn. */
interface Tira {
  readonly gira: boolean;
  readonly pie: number[];
  readonly cima: number[];
}
/** All of them turn the same way: two that overlap do not make a hole. */
function extender(c: Lienzo, { gira, pie, cima }: Tira): void {
  const [a, b] = gira ? [pie, cima] : [cima, pie];
  c.moveTo(a[0], a[1]);
  for (let i = 2; i < a.length; i += 2) c.lineTo(a[i], a[i + 1]);
  for (let i = b.length - 2; i >= 0; i -= 2) c.lineTo(b[i], b[i + 1]);
  c.closePath();
}
/** Moves the two ends of a line out, less than a pixel. */
function estirar(l: number[]): void {
  const n = l.length;
  for (const [i, j] of [
    [0, 2],
    [n - 2, n - 4],
  ]) {
    const x = l[i] - l[j],
      y = l[i + 1] - l[j + 1],
      e = 0.7 / (Math.hypot(x, y) || 1);
    l[i] += x * e;
    l[i + 1] += y * e;
  }
}
