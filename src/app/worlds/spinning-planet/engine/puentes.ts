/*
 * The bridges: planks along the way over the water, higher in the middle. A pier is flat. A long one goes in several
 * stretches: it can have one end in front and the other one past the rim, and each part has its place in the order.
 */
import type { Lienzo } from '../../../drawings/pincel';
import type { Camara } from './camara';
import { LUZ, nocheEn } from './luz';
import { R, celda } from './malla';
import type { Sitio } from './recorte';
import { HUNDE, alturaDe } from './relieve';
import type { Cruce } from './tipos';
import type { Nodos } from './vias';
import { cruz, dot, ejesEn, norma, por, resta, suma, type V3 } from './vector';
import type { Volumen } from './volumen';

interface Fila {
  /** The middle of the plank, its two ends, its height, and the one of the water or the ground under it. */
  readonly p: V3;
  readonly izq: V3;
  readonly der: V3;
  readonly h: number;
  readonly abajo: number;
}
export interface Puente {
  readonly clave: string;
  readonly celdas: readonly number[];
  readonly muelle: boolean;
  readonly filas: readonly Fila[];
}
/** What is drawn at once of a bridge: from one plank to another. */
export interface Tramo {
  readonly puente: Puente;
  readonly desde: number;
  readonly hasta: number;
  /** Its middle. */
  readonly n: V3;
  readonly h: number;
}
/** How many planks there are from one cell to the next. */
export const POR_CELDA = 5;
const MEDIO_ANCHO = 18,
  /**
   * How many planks a stretch can have. All of it is painted either behind the planet or in front of it: with its
   * middle on the rim, both ends still have to be seen outside of the ball.
   */
  LARGO = 10;

export function tablones(cruce: Cruce, tierra: Int8Array, nodos: Nodos): Puente {
  const { celdas, muelle } = cruce,
    linea = curva(celdas.map((c) => nodos.get(c) ?? celda[c])),
    fin = celdas[celdas.length - 1],
    n = linea.length - 1,
    h0 = alturaDe(tierra, celdas[0]),
    h1 = muelle ? h0 : alturaDe(tierra, fin),
    arco = muelle ? 0 : Math.min(34, 7 + n * 2);
  const filas = linea.map((p, i): Fila => {
    const u = i / n,
      c = celdas[Math.min(celdas.length - 1, Math.round(i / POR_CELDA))],
      lado = norma(cruz(p, resta(linea[Math.min(n, i + 1)], linea[Math.max(0, i - 1)])));
    return {
      p,
      izq: norma(suma(p, por(lado, MEDIO_ANCHO / R))),
      der: norma(suma(p, por(lado, -MEDIO_ANCHO / R))),
      h: h0 + (h1 - h0) * u + 3 + Math.sin(Math.PI * u) * arco,
      // The sea is lower than its shore, but a river that comes down a hill is not.
      abajo: tierra[c] < 0 ? -HUNDE : alturaDe(tierra, c),
    };
  });
  return { clave: `${muelle ? 'muelle' : 'puente'}${celdas[0]}-${fin}`, celdas, muelle, filas };
}
export function tramosDe(puente: Puente): Tramo[] {
  const { filas } = puente,
    n = filas.length - 1,
    cuantos = Math.ceil(n / LARGO),
    // Always an even plank: the posts of the rail are on them.
    corte = (k: number): number => (k === cuantos ? n : 2 * Math.round((k * n) / cuantos / 2));
  return Array.from({ length: cuantos }, (_, k) => {
    const desde = corte(k),
      hasta = corte(k + 1),
      { p, h } = filas[(desde + hasta + 1) >> 1];
    return { puente, desde, hasta, n: p, h };
  });
}
/** The cell of the path that is under a plank. */
export const celdaDeFila = ({ celdas }: Puente, i: number): number =>
  celdas[Math.min(celdas.length - 1, Math.round((i + 0.5) / POR_CELDA))];
/** Its two ends and its middle: a hill can hide only one of them. */
export const puntasDe = ({ desde, hasta }: Tramo): number[] => [desde, (desde + hasta) >> 1, hasta];
/** For the hills that hide it. The land on both sides of the bridge is not one of them. */
export function sitioDe({ cam, en, cerca }: Camara, tramo: Tramo): Sitio {
  const { filas } = tramo.puente,
    m = 8 * cam.E,
    pixeles = filas
      .slice(tramo.desde, tramo.hasta + 1)
      .flatMap(({ izq, der, h, abajo }) =>
        [izq, der].flatMap((p) => [en(p, abajo - 4), en(p, h + BARANDA)]),
      ),
    xs = pixeles.map(([x]) => x),
    ys = pixeles.map(([, y]) => y);
  return {
    caja: [Math.min(...xs) - m, Math.min(...ys) - m, Math.max(...xs) + m, Math.max(...ys) + m],
    h: Math.max(filas[0].h, filas[filas.length - 1].h),
    hondo: Math.max(...puntasDe(tramo).map((i) => cerca(filas[i].p) * (R + filas[i].h))),
  };
}
/** From cell to cell in a curve that goes through all of them. */
function curva(pts: readonly V3[]): V3[] {
  if (pts.length < 2) return [pts[0], norma(suma(pts[0], por(ejesEn(pts[0])[1], 0.01)))];
  const linea: V3[] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[Math.max(0, i - 1)],
      b = pts[i],
      c = pts[i + 1],
      d = pts[Math.min(pts.length - 1, i + 2)];
    for (let k = 0; k < POR_CELDA; k++) {
      const u = k / POR_CELDA,
        de = (j: 0 | 1 | 2): number =>
          2 * b[j] +
          (c[j] - a[j]) * u +
          (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * u * u +
          (3 * b[j] - a[j] - 3 * c[j] + d[j]) * u ** 3;
      linea.push(norma([de(0), de(1), de(2)]));
    }
  }
  return [...linea, pts[pts.length - 1]];
}

// --- How it is drawn ------------------------------------------------------------------------------------
const MADERA = '#8a5a3c',
  BARANDA = 17;
/** `crece` from 0 to 1: the planks of the whole bridge arrive one after another. */
export function dibujarPuente(v: Volumen, { ver }: Camara, tramo: Tramo, crece: number): void {
  const { ctx } = v.f,
    { E } = v.cam,
    { desde } = tramo,
    { filas } = tramo.puente,
    n = filas.length - 1,
    noche = nocheEn(dot(ver(tramo.n), LUZ)),
    hasta = Math.min(tramo.hasta, Math.max(1, Math.round(n * crece))),
    izq: Pixel[] = [],
    der: Pixel[] = [];
  for (let i = desde; i <= tramo.hasta; i++) {
    izq[i] = v.en(filas[i].izq, filas[i].h);
    der[i] = v.en(filas[i].der, filas[i].h);
  }
  v.recto();
  ctx.lineJoin = ctx.lineCap = 'round';
  // Its shadow falls on the water.
  ctx.beginPath();
  for (let i = desde; i <= tramo.hasta; i++) alLienzo(ctx, v.en(filas[i].izq, filas[i].abajo));
  for (let i = tramo.hasta; i >= desde; i--) alLienzo(ctx, v.en(filas[i].der, filas[i].abajo));
  v.rellenar('rgba(34, 52, 104, 0.3)');

  ctx.beginPath();
  // Two posts for every four planks, counted from the beginning of the bridge.
  for (let i = desde + ((2 - desde) & 3); i < Math.min(tramo.hasta, n - 1); i += 4)
    for (const [p, arriba] of [
      [filas[i].izq, izq[i]],
      [filas[i].der, der[i]],
    ] as const) {
      const pie = v.en(p, filas[i].abajo - 4);
      ctx.moveTo(pie[0], pie[1]);
      ctx.lineTo(arriba[0], arriba[1]);
    }
  v.tinta(9 * E);
  v.tinta(5 * E, v.tono(MADERA, noche));

  if (hasta <= desde) return;
  ctx.beginPath();
  for (let i = desde; i <= hasta; i++) alLienzo(ctx, izq[i]);
  // Where the next stretch goes on, there is no edge.
  if (hasta === tramo.hasta && hasta < n) ctx.moveTo(der[hasta][0], der[hasta][1]);
  for (let i = hasta; i >= desde; i--) alLienzo(ctx, der[i]);
  if (!desde) alLienzo(ctx, izq[0]);
  ctx.lineCap = remate(tramo);
  v.tinta(8 * E);
  v.tinta(4 * E, v.tono(MADERA, noche));
  for (let i = desde; i < hasta; i++) {
    ctx.beginPath();
    ctx.moveTo(izq[i][0], izq[i][1]);
    ctx.lineTo(izq[i + 1][0], izq[i + 1][1]);
    ctx.lineTo(der[i + 1][0], der[i + 1][1]);
    ctx.lineTo(der[i][0], der[i][1]);
    ctx.closePath();
    v.rellenar(v.tono(i % 2 ? '#d99a5c' : '#c98548', noche));
  }
  ctx.beginPath();
  for (let i = Math.max(1, desde); i < hasta; i++) {
    ctx.moveTo(izq[i][0], izq[i][1]);
    ctx.lineTo(der[i][0], der[i][1]);
  }
  v.tinta(1.6 * E, 'rgba(80, 40, 30, 0.55)');
  ctx.lineCap = 'round';
  if (crece >= 1) dibujarBaranda(v, { ver }, tramo, true);
}
type Pixel = readonly [x: number, y: number, z: number];
const alLienzo = (ctx: Lienzo, [x, y]: Pixel): void => ctx.lineTo(x, y);
/** The line of a stretch ends exactly where the next one begins. */
const remate = ({ puente, desde, hasta }: Tramo): CanvasLineCap =>
  desde || hasta < puente.filas.length - 1 ? 'butt' : 'round';

/** With `lejos`, the one behind who walks over it. The other one goes in front of them. */
export function dibujarBaranda(
  v: Volumen,
  { ver }: Pick<Camara, 'ver'>,
  tramo: Tramo,
  lejos: boolean,
): void {
  const { puente, desde, hasta, n } = tramo;
  if (puente.muelle) return;
  const { ctx } = v.f,
    { E } = v.cam,
    filas = puente.filas.slice(desde, hasta + 1),
    medio = filas[filas.length >> 1],
    izqLejos = ver(medio.izq)[2] < ver(medio.der)[2],
    lado = izqLejos === lejos ? 'izq' : 'der',
    noche = nocheEn(dot(ver(n), LUZ)),
    arriba = filas.map((x) => v.en(x[lado], x.h + BARANDA));
  v.recto();
  ctx.lineJoin = ctx.lineCap = 'round';
  ctx.beginPath();
  for (let i = 0; i < filas.length; i += 2) {
    // Only up to the rail: over it, the ink would cut the one of the stretch before.
    const pie = v.en(filas[i][lado], filas[i].h - 1),
      tope = v.en(filas[i][lado], filas[i].h + BARANDA - 7);
    ctx.moveTo(pie[0], pie[1]);
    ctx.lineTo(tope[0], tope[1]);
  }
  v.tinta(6.6 * E);
  v.tinta(3 * E, v.tono('#a8704a', noche));
  ctx.beginPath();
  for (const p of arriba) alLienzo(ctx, p);
  ctx.lineCap = remate(tramo);
  v.tinta(8 * E);
  v.tinta(4 * E, v.tono('#e0ac6c', noche));
  ctx.lineCap = 'round';
}
