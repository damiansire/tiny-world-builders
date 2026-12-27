/*
 * Solid things drawn with flat shapes. Each one stands on the ball, away from its middle, and turns with it.
 * A drawing talks in the frame of its thing: x to its right, y up, z to where it looks.
 */
import { limitar } from '../../../drawings/azar';
import { TAU, TINTA, type Lienzo } from '../../../drawings/pincel';
import type { Camara } from './camara';
import { LUZ, crearTonos, nocheEn } from './luz';
import { R } from './malla';
import { bloque, type Solido } from './solido';
import { cruz, dot, type V3 } from './vector';

/** How much each face has flown away. `null`: it has not left yet. */
type Vuela = (cara: number) => number | null;

export type Volumen = ReturnType<typeof crearVolumen>;
export function crearVolumen(camara: Camara) {
  const { cam, ver } = camara,
    tono = crearTonos(),
    guardados = new Map<string, Solido>();

  /** Where the thing that is being drawn stands. One set of numbers, filled again for each: no garbage. */
  const f = {
    ctx: null as unknown as Lienzo,
    /** Its foot, in pixels, and how many of them each unit takes. */
    ox: 0,
    oy: 0,
    s: 1,
    /** Its three axes on the screen. The z of each one is how much it comes towards who looks. */
    ax: 0,
    ay: 0,
    az: 0,
    ux: 0,
    uy: 0,
    uz: 0,
    fx: 0,
    fy: 0,
    fz: 0,
    /** How much light each axis takes. */
    la: 0,
    lu: 0,
    lf: 0,
    noche: 0,
    /** Which way is up on the screen, how long an upright unit is seen, and how round a circle on the ground. */
    ang: 0,
    len: 1,
    k: 0,
    /** The light, for who draws along the thing. */
    lx: 0,
    ly: 0,
    ancho: 2,
    alfa: 1,
  };
  /** Where the corner of the canvas is: a picture of one thing is smaller than the scene. */
  let corre: readonly [number, number] = [0, 0];

  function pararse(ctx: Lienzo, n: V3, frente: V3, h: number, e = 1, deDia = false): void {
    const U = ver(n),
      F = ver(frente),
      A = cruz(U, F),
      s = cam.E * e,
      r = (R + h) * cam.E;
    f.ctx = ctx;
    f.s = s;
    f.ox = cam.cx + U[0] * r - corre[0];
    f.oy = cam.cy - U[1] * r - corre[1];
    f.ax = A[0] * s;
    f.ay = -A[1] * s;
    f.az = A[2];
    f.ux = U[0] * s;
    f.uy = -U[1] * s;
    f.uz = U[2];
    f.fx = F[0] * s;
    f.fy = -F[1] * s;
    f.fz = F[2];
    f.la = dot(A, LUZ);
    f.lu = dot(U, LUZ);
    f.lf = dot(F, LUZ);
    f.noche = deDia ? 0 : nocheEn(f.lu);
    f.len = Math.hypot(U[0], U[1]);
    f.k = Math.abs(U[2]);
    f.ang = f.len < 1e-4 ? 0 : Math.atan2(U[0], U[1]);
    f.lx = LUZ[0] * Math.cos(f.ang) - LUZ[1] * Math.sin(f.ang);
    f.ly = LUZ[0] * Math.sin(f.ang) + LUZ[1] * Math.cos(f.ang);
    f.ancho = Math.max(1.1 * cam.dpr, 2.5 * s);
    ctx.lineJoin = ctx.lineCap = 'round';
    recto();
  }
  const X = (x: number, y: number, z: number): number => f.ox + f.ax * x + f.ux * y + f.fx * z;
  const Y = (x: number, y: number, z: number): number => f.oy + f.ay * x + f.uy * y + f.fy * z;
  /** How much nearer to who looks. As a direction: above 0, that face is in sight. */
  const hondo = (x: number, y: number, z: number): number => f.az * x + f.uz * y + f.fz * z;
  /** The tone of a face that looks to (x, y, z). */
  const cara = (color: string, x: number, y: number, z: number): string =>
    tono(color, f.noche + limitar((0.5 - (f.la * x + f.lu * y + f.lf * z)) * 0.3, -0.12, 0.34));
  const deNoche = (color: string, mas = 0): string => tono(color, f.noche + mas);

  function tinta(ancho = f.ancho, color = TINTA): void {
    f.ctx.lineWidth = ancho;
    f.ctx.strokeStyle = color;
    f.ctx.stroke();
  }
  function rellenar(color: string): void {
    f.ctx.fillStyle = color;
    f.ctx.fill();
  }
  function recto(): void {
    f.ctx.setTransform(1, 0, 0, 1, 0, 0);
  }
  function poligono(pts: readonly V3[]): void {
    f.ctx.beginPath();
    for (const [x, y, z] of pts) f.ctx.lineTo(X(x, y, z), Y(x, y, z));
    f.ctx.closePath();
  }
  /** A line of ink with color inside: a stick, a pipe. */
  function vara(pts: readonly V3[], ancho: number, color: string, borde = f.ancho * 1.6): void {
    const { ctx } = f;
    ctx.beginPath();
    for (const [x, y, z] of pts) ctx.lineTo(X(x, y, z), Y(x, y, z));
    if (borde) tinta(ancho * f.s + borde);
    tinta(ancho * f.s, deNoche(color));
  }
  /** The canvas laid on a wall: x along `dx`, y along `dy`, in the units of the drawings. */
  function enPared(o: V3, dx: V3, dy: V3): void {
    f.ctx.setTransform(
      f.ax * dx[0] + f.ux * dx[1] + f.fx * dx[2],
      f.ay * dx[0] + f.uy * dx[1] + f.fy * dx[2],
      f.ax * dy[0] + f.ux * dy[1] + f.fx * dy[2],
      f.ay * dy[0] + f.uy * dy[1] + f.fy * dy[2],
      X(...o),
      Y(...o),
    );
  }
  /** The canvas upright like the thing, seen from where we are: for what is round around its axis. */
  function deCanto(y = 0): void {
    const c = Math.cos(f.ang) * f.s,
      s = Math.sin(f.ang) * f.s;
    f.ctx.setTransform(c, s, -s, c, f.ox + f.ux * y, f.oy + f.uy * y);
  }

  // --- Bodies with flat faces -------------------------------------------------------------------------
  const xs = new Float64Array(64),
    ys = new Float64Array(64),
    seVe = new Uint8Array(64);
  interface Lineas {
    /** Between two faces in sight. */
    readonly dentro?: number;
    readonly fuera?: number;
    readonly vuela?: Vuela | null;
  }
  function pintar(
    so: Solido,
    color: string | ((cara: number) => string),
    { dentro = 0, fuera = f.ancho, vuela = null }: Lineas = {},
  ): void {
    const { ctx } = f,
      { vs, caras, aristas } = so;
    vs.forEach((p, i) => {
      xs[i] = X(...p);
      ys[i] = Y(...p);
    });
    let volando = false;
    caras.forEach(({ v, n }, i) => {
      const lejos = vuela ? vuela(i) : 0;
      volando ||= lejos !== 0;
      seVe[i] = hondo(...n) > 0.001 ? 1 : 0;
      if (!seVe[i] || lejos === null) return;
      const dx = lejos && (f.ax * n[0] + f.ux * (n[1] + 0.6) + f.fx * n[2]) * lejos,
        dy = lejos && (f.ay * n[0] + f.uy * (n[1] + 0.6) + f.fy * n[2]) * lejos;
      ctx.beginPath();
      for (const j of v) ctx.lineTo(xs[j] + dx, ys[j] + dy);
      ctx.closePath();
      // Its own color closes the hairline between two faces.
      const suyo = cara(typeof color === 'string' ? color : color(i), ...n);
      tinta(1, suyo);
      rellenar(suyo);
      if (lejos) tinta(f.ancho * 0.6);
    });
    if (volando) return;
    if (dentro) contorno((p, q) => !!seVe[p] && !!seVe[q], dentro);
    contorno((p, q) => seVe[p] !== seVe[q], fuera);

    function contorno(cuales: (p: number, q: number) => boolean, ancho: number): void {
      ctx.beginPath();
      for (const [a, b, p, q] of aristas)
        if (cuales(p, q)) {
          ctx.moveTo(xs[a], ys[a]);
          ctx.lineTo(xs[b], ys[b]);
        }
      tinta(ancho);
    }
  }
  /** Working out the faces of a body takes longer than drawing it: it is done once. */
  function guardar(llave: string, hacer: () => Solido): Solido {
    let so = guardados.get(llave);
    if (!so) guardados.set(llave, (so = hacer()));
    return so;
  }
  const caja = (donde: V3, mide: V3, color: string, W?: number, D?: number): void =>
    pintar(
      guardar(`${donde}|${mide}|${W}|${D}`, () => bloque(donde, mide, W, D)),
      color,
      { dentro: f.ancho * 0.7 },
    );

  return {
    f,
    cam,
    tono,
    pararse,
    X,
    Y,
    hondo,
    cara,
    deNoche,
    tinta,
    rellenar,
    recto,
    poligono,
    vara,
    enPared,
    deCanto,
    pintar,
    guardar,
    caja,
    /** The pixel of a place, for what does not stand anywhere: a bridge. */
    en(n: V3, h: number): readonly [x: number, y: number, z: number] {
      const [x, y, z] = camara.en(n, h);
      return [x - corre[0], y - corre[1], z];
    },
    /** What is drawn inside goes to a canvas whose corner is at that pixel of the scene. */
    desde(x: number, y: number, dibujar: () => void): void {
      corre = [x, y];
      dibujar();
      corre = [0, 0];
    },
  };
}

/** A shape with ink around, on a canvas that is already laid or upright. */
export function enTinta(ctx: Lienzo, relleno: string, ancho = 2.6): void {
  ctx.lineWidth = ancho;
  ctx.strokeStyle = TINTA;
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.fillStyle = relleno;
  ctx.fill();
}
export function disco(ctx: Lienzo, x: number, y: number, r: number): void {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
}
