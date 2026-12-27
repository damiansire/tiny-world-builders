/*
 * A house is a box of folded card. It turns one of its sides to us, and its roof has a depth. It can be drawn
 * at any moment of its folding.
 */
import { limitar } from '../../../drawings/azar';
import { ALTO_DE_PISO as PISO } from '../../../drawings/casas';
import { TAU, TINTA, bola, figura, salePasado } from '../../../drawings/pincel';
import { cara } from './dibujo-cosas';
import { TECHOS } from './dibujo-techos';
import { HOJA } from './pagina';
import type { Estilo, Fachada, Lienzo } from './tipos';

export type Porte = Pick<Fachada, 'ancho' | 'pisos' | 'estilo' | 'lado' | 'patas'>;
/** From a place of the box to the drawing: u along its front, v into its depth, w up. */
export type EnCaja = (u: number, v: number, w: number) => readonly [number, number];
/** How far each part has unfolded, from 0 to 1. */
export interface Apertura {
  readonly fondo: number;
  readonly pisos: readonly number[];
  readonly techo: number;
  readonly chimenea: number;
}

const GIRO = 0.4,
  COS = Math.cos(GIRO),
  SEN = Math.sin(GIRO),
  TUMBA = 0.56;
const PARED: Readonly<Record<Estilo, string>> = {
    gema: '#fbeede',
    hongo: '#f6e4c4',
    taller: '#dcefe9',
  },
  MADERA = '#a8704a';
/** The slab under it is this tall. */
const LOSA = 8;

const enCaja =
  (lado: number): EnCaja =>
  (u, v, w) => [lado * (u * COS + v * SEN), TUMBA * (u * SEN - v * COS) - w];
const fondoDe = (c: Porte): number => 58 + c.ancho * 0.16;
function altoDe(c: Porte, ab?: Apertura): number {
  let w = LOSA;
  for (let k = 0; k < c.pisos; k++) w += PISO * (ab?.pisos[k] ?? 1);
  return w;
}
/** The top corner of its front on one side: a string of flags is tied there. */
export const alero = (c: Porte, derecha: 1 | -1): readonly [number, number] =>
  enCaja(c.lado)(c.lado * derecha * (c.ancho / 2 + 4), 0, altoDe(c) + 2);

export function dibujarCasa(ctx: Lienzo, c: Porte, ab?: Apertura): void {
  const { ancho, lado } = c,
    h = ancho / 2,
    q = enCaja(lado),
    d = Math.max(0.5, fondoDe(c) * (ab?.fondo ?? 1)),
    techo = ab?.techo ?? 1,
    W = altoDe(c, ab);
  patas(ctx, c, q);
  losa(ctx, q, h, d, lado);
  pared(ctx, c, ab, q(h, 0, 0), [lado * SEN, -TUMBA * COS], d, false);
  pared(ctx, c, ab, q(-h, 0, 0), [lado * COS, TUMBA * SEN], ancho, true);
  // The fold of the corner: the card is pale there.
  ctx.strokeStyle = 'rgba(255, 250, 235, .9)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(...q(h, 0, 9));
  ctx.lineTo(...q(h, 0, W - 2));
  ctx.stroke();
  if (techo > 0.02) TECHOS[c.estilo](ctx, q, { ancho, h, d, W, lado, abierto: techo });
  if (techo > 0.5) chimenea(ctx, q, c, d, W, ab?.chimenea ?? 1);
}
/** When part of it hangs over a lower sheet, or over the water. */
function patas(ctx: Lienzo, c: Porte, q: EnCaja): void {
  if (!c.patas) return;
  const h = c.ancho / 2,
    pies = [q(-h + 6, 0, 0), q(h - 2, 0, 0), q(h - 2, fondoDe(c), 0)];
  c.patas.forEach((n, k) => {
    if (n <= 0) return;
    // The front is long: it has one more in its middle.
    for (const m of k ? [0] : [0, 0.5]) {
      const x = pies[k][0] * (1 - m) + pies[1][0] * m,
        y = pies[k][1] * (1 - m) + pies[1][1] * m;
      ctx.beginPath();
      ctx.rect(x - 4, y - 2, 8, n * HOJA + 5);
      figura(ctx, '#8a5a3c', 2.2);
    }
  });
}
function losa(ctx: Lienzo, q: EnCaja, h: number, d: number, lado: number): void {
  const a = h + 7,
    b = d + 7;
  cara(ctx, '#d9c7a2', 2.4, q(-a, -7, LOSA), q(a, -7, LOSA), q(a, b, LOSA), q(-a, b, LOSA));
  cara(ctx, '#c9b48f', 2.4, q(-a, -7, LOSA), q(a, -7, LOSA), q(a, -7, 0), q(-a, -7, 0));
  const alLado = lado > 0 ? '#a08a69' : '#dccba8';
  cara(ctx, alLado, 2.4, q(a, -7, LOSA), q(a, b, LOSA), q(a, b, 0), q(a, -7, 0));
}
/** One wall, floor by floor. A floor that is still folded is lower, and its lower half is in the shadow. */
function pared(
  ctx: Lienzo,
  c: Porte,
  ab: Apertura | undefined,
  [ox, oy]: readonly [number, number],
  [ex, ey]: readonly [number, number],
  ancho: number,
  frontal: boolean,
): void {
  ctx.save();
  ctx.transform(ex, ey, 0, 1, ox, oy);
  let y = -LOSA;
  for (let k = 0; k < c.pisos; k++) {
    const o = ab?.pisos[k] ?? 1;
    if (PISO * o < 1) continue;
    ctx.save();
    ctx.translate(0, y);
    ctx.scale(1, o);
    ctx.beginPath();
    ctx.rect(0, -PISO, ancho, PISO);
    figura(ctx, PARED[c.estilo]);
    ctx.fillStyle = 'rgba(120, 70, 90, .1)';
    ctx.fillRect(1, -PISO, ancho - 2, 10);
    // The crease where the floor folds.
    ctx.fillStyle = 'rgba(120, 70, 90, .13)';
    ctx.fillRect(1, -PISO / 2, ancho - 2, 1.4);
    aberturas(ctx, c.estilo, ancho, frontal, k === 0);
    if (o < 0.98) {
      ctx.fillStyle = `rgba(52, 26, 92, ${0.3 * (1 - o)})`;
      ctx.fillRect(0, -PISO / 2, ancho, PISO / 2);
    }
    ctx.restore();
    if (k > 0) {
      ctx.beginPath();
      ctx.roundRect(-2, y - 3.5, ancho + 4, 7, 2);
      figura(ctx, MADERA, 2);
    }
    y -= PISO * o;
  }
  const luz = luzDe(frontal, c.lado > 0);
  if (luz) {
    ctx.fillStyle = luz;
    ctx.fillRect(0, y, ancho, -y - LOSA);
  }
  ctx.restore();
}
/** The light comes from the left. */
function luzDe(frontal: boolean, aLaDerecha: boolean): string | null {
  if (frontal) return aLaDerecha ? null : 'rgba(66, 30, 104, .07)';
  return aLaDerecha ? 'rgba(66, 30, 104, .2)' : 'rgba(255, 246, 214, .3)';
}
function aberturas(
  ctx: Lienzo,
  estilo: Estilo,
  ancho: number,
  frontal: boolean,
  abajo: boolean,
): void {
  const n = frontal ? Math.max(1, Math.round(ancho / 48)) : ancho > 46 ? 1 : 0;
  for (let i = 0; i < n; i++) {
    ctx.save();
    ctx.translate((ancho * (i + 0.5)) / n, -PISO / 2);
    if (!frontal) ctx.scale(1.25, 1);
    if (frontal && abajo && i === n >> 1) puerta(ctx, estilo);
    else ventana(ctx, estilo);
    ctx.restore();
  }
}
function puerta(ctx: Lienzo, estilo: Estilo): void {
  ctx.beginPath();
  ctx.moveTo(-12, 26);
  ctx.lineTo(-12, -4);
  ctx.arc(0, -4, 12, Math.PI, 0);
  ctx.lineTo(12, 26);
  ctx.closePath();
  figura(ctx, estilo === 'taller' ? '#e0803c' : '#55b7a3');
  ctx.fillStyle = 'rgba(40, 20, 70, .16)';
  ctx.fillRect(2, -12, 9, 37);
  bola(ctx, -4, -4, 3.6, '#ffe08a');
  bola(ctx, 7, 9, 1.8, TINTA);
}
function ventana(ctx: Lienzo, estilo: Estilo): void {
  const redonda = estilo === 'hongo',
    y = redonda ? 10 : 12;
  ctx.beginPath();
  if (redonda) ctx.arc(0, 0, 10, 0, TAU);
  else ctx.roundRect(-10, -12, 20, 24, estilo === 'gema' ? 10 : 2);
  figura(ctx, '#ffd96a');
  ctx.beginPath();
  ctx.moveTo(-10, 0);
  ctx.lineTo(10, 0);
  ctx.moveTo(0, -y);
  ctx.lineTo(0, y);
  ctx.lineWidth = 2;
  ctx.stroke();
  if (redonda) return;
  ctx.beginPath();
  ctx.rect(-13, 12, 26, 5);
  figura(ctx, MADERA, 2);
}

// --- The chimney --------------------------------------------------------------------------------------
/** Where it is, the height of its foot and its length. */
function dondeSaleElHumo(
  c: Porte,
  d: number,
  W: number,
): readonly [number, number, number, number] {
  if (c.estilo === 'gema') return [-c.ancho * 0.24, d * 0.5, W + 16, 46];
  if (c.estilo === 'hongo') return [-c.ancho * 0.2, d * 0.7, W + 24, 46];
  return [-c.ancho * 0.26, d * 0.6, W + 9, 34];
}
function chimenea(ctx: Lienzo, q: EnCaja, c: Porte, d: number, W: number, abierta: number): void {
  if (abierta < 0.05) return;
  const [u, v, pie, largo] = dondeSaleElHumo(c, d, W),
    alto = pie + largo * abierta,
    alLado = c.lado > 0 ? '#8f6550' : '#d3a88a',
    [a, b] = [u - 8, u + 8],
    [i, j] = [v - 2, v + 15];
  cara(ctx, alLado, 2.2, q(b, v, pie), q(b, v + 13, pie), q(b, v + 13, alto), q(b, v, alto));
  cara(ctx, '#b98a6a', 2.2, q(a, v, pie), q(b, v, pie), q(b, v, alto), q(a, v, alto));
  const tapa = [q(a - 2, i, alto), q(b + 2, i, alto), q(b + 2, j, alto), q(a - 2, j, alto)];
  cara(ctx, '#e3bf9f', 2.2, ...tapa);
}
/** Where the smoke begins, on the drawing. */
export function bocaDeHumo(c: Porte): readonly [number, number] {
  const [u, v, pie, largo] = dondeSaleElHumo(c, fondoDe(c), altoDe(c));
  return enCaja(c.lado)(u, v + 6, pie + largo + 3);
}

/** The box that a finished house fills on the drawing. All the air that it has costs memory. */
export function cajaDeCasa(c: Porte): readonly [number, number, number, number] {
  const fondo = fondoDe(c),
    media = c.ancho * 0.5 * COS + fondo * SEN * 0.5 + 36,
    alto = altoDe(c) + 88 + fondo * 0.5,
    medio = c.lado * fondo * SEN * 0.5,
    bajo = c.patas ? Math.max(...c.patas) * HOJA : 0;
  return [medio - media, -alto, media * 2, alto + 28 + bajo];
}

// --- How it unfolds -----------------------------------------------------------------------------------
/** How long a new house takes, and how long the floors over the first `desde`. */
export const loQueTarda = (pisos: number, desde?: number): number =>
  desde === undefined ? 0.8 + pisos * 0.16 : 0.45 + (pisos - desde) * 0.1;

/** `t` seconds after it began: first the floors of its front, then its side, its roof and its chimney. */
export function armando(t: number, pisos: number, desde?: number): Apertura {
  const sale = (a: number, dura: number): number => {
      const p = limitar((t - a) / dura, 0, 1);
      return p > 0 && p < 1 ? salePasado(p) : p;
    },
    casiNada = (n: number): number => Math.max(0.02, n),
    cadaPiso = (fn: (k: number) => number): number[] =>
      Array.from({ length: pisos }, (_, k) => fn(k));
  if (desde !== undefined) {
    const nuevo = (k: number): number => casiNada(sale(0.05 + (k - desde) * 0.12, 0.4));
    return { fondo: 1, pisos: cadaPiso((k) => (k < desde ? 1 : nuevo(k))), techo: 1, chimenea: 1 };
  }
  const f = 0.1 + pisos * 0.16;
  return {
    fondo: casiNada(sale(f, 0.3)),
    pisos: cadaPiso((k) => casiNada(sale(0.06 + k * 0.16, 0.34))),
    techo: sale(f + 0.2, 0.34),
    chimenea: sale(f + 0.42, 0.24),
  };
}
