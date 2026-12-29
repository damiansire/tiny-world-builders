/*
 * The camera: a flat world (u: left to right, v: depth) rolled on a barrel that turns under whoever looks at
 * it. What goes past the top of the barrel sinks behind the horizon.
 */
import { C, MU, MV, O, mod, ondular } from './mapa';
import type { Lazo } from './contornos';
import type { Lienzo, Punto, Punto3 } from './tipos';

/** The barrel, how much it is leaned, and how far it is looked at from. */
export const R = 1050;
const FI0 = (50 * Math.PI) / 180,
  LEJOS = 4.2 * R,
  YC = R * Math.sin(FI0),
  AMPLITUD = Math.hypot(YC, LEJOS),
  FIC = Math.atan2(YC, LEJOS);
/** The horizon stays at this part of the screen, whatever the zoom. */
const HORIZONTE = 0.27;

/**
 * How much of its way from the middle to a side is left to the line that goes from a place to the eye, `d` nearer to
 * us than that place, where the ground is seen as flat as `k`.
 */
export function haciaElMedio(k: number, d: number): number {
  const lejos = Math.acos(Math.min(1, k));
  return (LEJOS - R * Math.cos(lejos - d / R)) / (LEJOS - R * Math.cos(lejos));
}
/** How high something has to be to cover a place that is `d` behind it, where the ground is seen as flat as `k`. */
export function paraTapar(k: number, d: number): number {
  const lejos = Math.acos(Math.min(1, k));
  return (R * Math.sin(lejos) - YC) * haciaElMedio(k, d) + YC - R * Math.sin(lejos - d / R);
}
/** From how far something `alto` high covers a place where the ground is seen as flat as `k`. */
export function tapaDesde(k: number, alto: number): number {
  const lejos = Math.acos(Math.min(1, k)),
    // The line from the eye to that place, and where it is `alto` over the ground.
    baja = (R * Math.sin(lejos) - YC) / (LEJOS - R * Math.cos(lejos)),
    seno = (baja * LEJOS + YC - alto) / (R * Math.hypot(1, baja));
  return R * (lejos + Math.atan(baja) - Math.asin(Math.max(-1, Math.min(1, seno))));
}

/** How flat the ground is seen `d` behind a place where it is seen as flat as `k`. */
export const planoDetras = (k: number, d: number): number =>
  Math.cos(Math.acos(Math.min(1, k)) + d / R);

export type Camara = ReturnType<typeof crearCamara>;

/** How much nearer than the last row of the screen the closed world begins. What is left goes past the horizon. */
const ANTES = 270;
/** From how much nearer the roof of a tall house on the highest hill can still be seen. */
export const LO_MAS_ALTO = 700;

export function crearCamara() {
  const cam = {
    u: 0,
    v: 0,
    zoom: 1,
    W: 0,
    H: 0,
    /** Pixels for each unit, near the middle of the screen. */
    S: 1,
    K: 1,
    cx: 0,
    cy: 0,
    /** How wide the barrel is seen: the sides of the world go down too. */
    Ru: 3000,
    /** The nearest depth that is still seen, from `v`; and the farthest side, from `u`. */
    bAbajo: -600,
    /** The depth where the closed world begins, below the screen, and where it is seen from its other end. */
    desde: 0,
    vFin: 0,
    uMedio: 1200,
    /** It changes each time that anything of this does. */
    ver: 0,
  };
  /**
   * Where the last point went: x, y in pixels; s, its scale; c and n, cosine and sine of its lean; k, how flat
   * the ground is seen there; d, how far past the horizon it is, in radians. A frame projects thousands of
   * points: this one object holds them, one after the other.
   *
   * `f` is how much of its height it has lost: nothing at the horizon, and all of it where its turn changes. That
   * is how a tall house goes away behind the line, instead of being there in one frame and not in the next.
   */
  const P = { x: 0, y: 0, s: 1, c: 1, n: 0, k: 1, d: 0, f: 0 };

  /** Projects a point of the ground, `h` high. With `doblar`, what is past the horizon stays on its line. */
  function en(u: number, v: number, h: number, doblar = false): void {
    const al = (u - cam.u) / cam.Ru,
      sa = Math.sin(al),
      ca = Math.cos(al),
      ta = sa / ca;
    const X = cam.Ru * sa,
      ro = R - cam.Ru * (1 - ca),
      q = (ro + X * ta) / AMPLITUD;
    const fh = q < 1 ? FIC + Math.acos(q) : FIC;
    let fi = FI0 + (v - cam.v) / R;
    P.d = fi - fh;
    P.f = 0;
    if (P.d > 0) {
      if (doblar) fi = fh;
      else {
        P.f = Math.min(1, (P.d * R) / Math.max(1, P.d * R + cam.vFin - v)) ** 2;
        h *= 1 - P.f;
      }
    }
    const sf = Math.sin(fi),
      cf = Math.cos(fi),
      s = cam.K / (LEJOS - ro * cf);
    const t = ta * sf,
      r = 1 / Math.sqrt(1 + t * t);
    P.s = s;
    P.c = r;
    P.n = t * r;
    P.k = Math.max(0, cf);
    P.x = cam.cx + X * s + P.n * h * s;
    P.y = cam.cy - (ro * sf - YC) * s - r * h * s;
  }
  /** The depth of the horizon at `u`. */
  function bordeEn(u: number): number {
    const al = (u - cam.u) / cam.Ru,
      ca = Math.cos(al),
      q = (R - cam.Ru * (1 - ca) + cam.Ru * Math.sin(al) * Math.tan(al)) / AMPLITUD;
    return cam.v + ((q < 1 ? FIC + Math.acos(q) : FIC) - FI0) * R;
  }

  /** Fits the camera to the size of the scene. */
  function encuadrar(u: number, v: number, zoom: number, W: number, H: number): void {
    if (u === cam.u && v === cam.v && zoom === cam.zoom && W === cam.W && H === cam.H) return;
    Object.assign(cam, { u, v, zoom, W, H, ver: cam.ver + 1 });
    // Never so far that the same house is seen twice, at both ends.
    cam.S = Math.max(escala(W, H) * zoom, W / (0.8 * MU));
    cam.K = cam.S * (LEJOS - R * Math.cos(FI0));
    cam.Ru = Math.min(4700, Math.max(1700, (2.02 * W) / cam.S));
    cam.cx = W / 2;
    cam.cy = 0;
    en(u, v + 5000, 0, true);
    cam.cy = H * HORIZONTE - P.y;
    let b = -R * FI0;
    for (let k = 0; k < 60; k++) {
      const y = b + k * 20;
      en(u, v + y, 0, true);
      if (P.y < H) {
        b = y - 20;
        break;
      }
    }
    cam.bAbajo = b;
    // The window of cells jumps three at a time, so it can be that late.
    cam.desde = v + b - ANTES;
    cam.vFin = cam.desde + MV - 3 * C;
    const lado = (W / 2 + 60) / (cam.S * 0.83) / cam.Ru;
    cam.uMedio = Math.min(MU / 2, cam.Ru * Math.asin(Math.min(0.99, lado)) + 60);
  }

  /** The same place of the closed world, in the turn that is in sight. It answers in `O`. */
  function cercaDe(u: number, v: number): void {
    O.u = cam.u + mod(u - cam.u + MU / 2, MU) - MU / 2;
    O.v = cam.desde + mod(v - cam.desde, MV);
  }
  /** Projects a place of the world, wherever its turn is. */
  function enMundo(u: number, v: number, h: number, doblar = false): void {
    ondular(u, v);
    cercaDe(O.u, O.v);
    en(O.u, O.v, h, doblar);
  }
  /** A place of the grid, pushed like the rest of the ground and in the turn that is in sight. */
  function sitio(u: number, v: number, h: number): Punto3 {
    ondular(u, v);
    cercaDe(O.u, O.v);
    return [O.u, O.v, h];
  }
  /** Where the middle of something round is, in each turn where a part of it can be seen. */
  function vueltas(u: number, v: number, radio: number): Punto[] {
    const [u0, v0] = sitio(u, v, 0);
    return [0, -MV, MV].flatMap((dv) =>
      [0, -MU, MU]
        .map((du): Punto => [u0 + du, v0 + dv])
        .filter(
          ([a, b]) =>
            Math.abs(a - cam.u) < cam.uMedio + radio &&
            b + radio > cam.desde &&
            b - radio < cam.vFin,
        ),
    );
  }
  /** The turn of the thing that is being painted, and whether what is past the horizon is left out of it. */
  const ancla = { u: 0, v: 0, corta: false };
  /**
   * All of a thing is in the turn of the place where it stands, however long it is. `du` and `dv` are for the ones
   * that are also seen in another turn: how far it is from that one.
   */
  function anclar(u: number, v: number, corta = false, du = 0, dv = 0): void {
    const [a, b] = sitio(u, v, 0);
    Object.assign(ancla, { u: a - u + du, v: b - v + dv, corta });
  }
  /**
   * The points of a piece of the thing that is anchored. What went out below stays there: further around it would
   * be seen again. A line that is not closed ends at the horizon, instead of going up and down on it.
   */
  function sitios(lista: readonly Punto3[], linea = false): Punto3[] {
    const r = lista.map(([u, v, h]): Punto3 => {
      ondular(u, v);
      return [
        O.u - MU * Math.round((O.u - u - ancla.u) / MU),
        Math.max(cam.desde, O.v - MV * Math.round((O.v - v - ancla.v) / MV)),
        h,
      ];
    });
    if (!ancla.corta) return r;
    const pasa = r.map(([u, v]) => v > bordeEn(u));
    if (!pasa.includes(false)) return [];
    return r
      .filter((_, k) => !linea || [k - 1, k, k + 1].some((q) => pasa[q] === false))
      .map(([u, v, h]) => [u, Math.min(v, bordeEn(u)), h]);
  }

  // --- Loops on the screen --------------------------------------------------------------------------
  /** The top of a tall terrace is still there when its foot has already gone out below. */
  const seVe = (l: Lazo): boolean =>
    l.v0 - cam.v < R * 0.66 + 60 &&
    l.v1 > cam.desde &&
    l.u1 > cam.u - cam.uMedio - 60 &&
    l.u0 < cam.u + cam.uMedio + 60;

  /**
   * The same outline is stroked and filled many times in a frame: it is projected once for each height. Two are
   * kept, the foot of a wall and its top.
   */
  const proyectados = new WeakMap<Lazo, Proyectado[]>();
  function proyectado(l: Lazo, h: number): Proyectado {
    let dos = proyectados.get(l);
    if (!dos) proyectados.set(l, (dos = []));
    const ya = dos.find((s) => s.ver === cam.ver && s.h === h);
    if (ya) return ya;
    const n = l.n,
      s: Proyectado = (dos.length > 1 ? dos.pop() : undefined) ?? {
        ver: 0,
        h: 0,
        nada: true,
        x: new Float32Array(n),
        y: new Float32Array(n),
        s: new Float32Array(n),
        d: new Float32Array(n),
      };
    dos.unshift(s);
    s.ver = cam.ver;
    s.h = h;
    s.nada = true;
    for (let k = 0; k < n; k++) {
      en(l.u[k], l.v[k], h, true);
      s.x[k] = P.x;
      s.y[k] = P.y;
      s.s[k] = P.s;
      s.d[k] = P.d;
      if (P.d <= 0) s.nada = false;
    }
    return s;
  }
  /**
   * Adds the loops to the path that is open, `h` high and `baja` units further down the screen. With `abierto`,
   * the part that is past the horizon is left out: it is for outlines.
   */
  function trazar(ctx: Lienzo, lazos: readonly Lazo[], h: number, baja = 0, abierto = false): void {
    for (const l of lazos) {
      if (!seVe(l)) continue;
      const { x: X, y: Y, s: Z, d: D, nada } = proyectado(l, h),
        n = l.n;
      if (nada) continue;
      if (abierto) {
        let pluma = false;
        for (let q = 0; q <= n; q++) {
          const k = q % n,
            a = k ? k - 1 : n - 1,
            s = k + 1 < n ? k + 1 : 0;
          if (D[k] > 0 || D[a] > 0) {
            pluma = false;
            if (D[k] > 0) continue;
          }
          const y = Y[k] + baja * Z[k];
          if (!pluma) {
            ctx.moveTo((X[a] + X[k]) / 2, (Y[a] + Y[k]) / 2 + baja * Z[k]);
            pluma = true;
          }
          if (q < n)
            ctx.quadraticCurveTo(X[k], y, (X[k] + X[s]) / 2, (Y[k] + Y[s]) / 2 + baja * Z[k]);
        }
        continue;
      }
      let bx = X[0],
        by = Y[0] + baja * Z[0];
      ctx.moveTo((X[n - 1] + bx) / 2, (Y[n - 1] + baja * Z[n - 1] + by) / 2);
      for (let k = 0; k < n; k++) {
        const s = k + 1 < n ? k + 1 : 0,
          ax = X[s],
          ay = Y[s] + baja * Z[s];
        ctx.quadraticCurveTo(bx, by, (bx + ax) / 2, (by + ay) / 2);
        bx = ax;
        by = ay;
      }
      ctx.closePath();
    }
  }
  /** Adds any polygon to a path, already in the turn that is in sight. */
  function sumar(a: CanvasPath, puntos: readonly Punto3[], doblar = true): void {
    puntos.forEach(([u, v, h], k) => {
      en(u, v, h, doblar);
      if (k) a.lineTo(P.x, P.y);
      else a.moveTo(P.x, P.y);
    });
    if (puntos.length) a.closePath();
  }
  function poligono(ctx: Lienzo, puntos: readonly Punto3[], doblar = true): void {
    ctx.beginPath();
    sumar(ctx, puntos, doblar);
  }

  return {
    cam,
    P,
    en,
    bordeEn,
    encuadrar,
    cercaDe,
    enMundo,
    sitio,
    vueltas,
    anclar,
    sitios,
    seVe,
    proyectado,
    trazar,
    sumar,
    poligono,
  };
}

interface Proyectado {
  ver: number;
  h: number;
  /** All of it is past the horizon. */
  nada: boolean;
  readonly x: Float32Array;
  readonly y: Float32Array;
  readonly s: Float32Array;
  readonly d: Float32Array;
}

/** Pixels for each unit at zoom 1. */
export const escala = (W: number, H: number): number =>
  Math.min(1.46, Math.max(0.5, Math.min(H / 830, W / 515)));
