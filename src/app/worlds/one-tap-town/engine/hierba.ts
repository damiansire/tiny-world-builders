/* The grass that is painted on the ground, and the shadows of what stands on it. */
import { TAU, bola } from '../../../drawings/pincel';
import type { Adorno } from './adornos';
import { distancia, tramos } from './camino';
import { huella } from './huella';
import { K, PISO, ver } from './mapa';
import { PORTES } from './plantas';
import { crearDado } from './reja';
import { celdas, dentro, punto, type Celda } from './tablero';
import type { Dibujo, Lienzo, Punto } from './tipos';
import { ARRIBA, NIEVE, cae } from './relieve';
import { alDerecho, mezcla } from './trazos';

const dado = crearDado(53);
/** Where a tuft can be, in the measures of its piece: `tipo` says what it is and `suya` how big. */
const MATAS = celdas.map(() =>
  Array.from({ length: 46 }, () => ({ u: dado(), v: dado(), tipo: dado(), suya: dado() })),
);
const FLORES = ['#ffffff', '#ffe08a', '#ffb0cf', '#cdb9f2'];
type Mata = readonly [x: number, y: number, alto: number];

export function hierba(ctx: Lienzo, c: Celda, d: Dibujo, h: number): void {
  if (d.que === 'obra') return;
  const camino = d.que === 'camino' ? tramos(c, d) : null,
    casa = d.volumen && !d.volumen.base ? huella(c, d).map((e) => e.p) : null,
    oscuras: Mata[] = [],
    claras: Mata[] = [];
  for (const { u, v, tipo, suya } of MATAS[c.id]) {
    const [x, y] = punto(c, u, v);
    if (camino && (d.plaza.length || distancia(camino, x, y) < 27)) continue;
    if (tipo < 0.78 && suya > espesura(x, y)) continue;
    if (casa && dentro(casa, x, y)) continue;
    const [sx, sy] = ver(x, y, h);
    if (tipo < 0.44) oscuras.push([sx, sy, 4 + suya * 5]);
    else if (tipo < 0.78) claras.push([sx, sy, 4 + suya * 4]);
    else if (d.nivel < 4 && florece(x, y) + suya * 1.3 > 0.75)
      florcita(ctx, sx, sy, FLORES[Math.floor((suya * 7.3 + c.id * 0.31) % 4)]);
  }
  const nieve = d.nivel === NIEVE,
    base = ARRIBA[d.nivel];
  matas(ctx, oscuras, nieve ? '#d5cfe4' : mezcla(base, '#3f8f6d', 0.5), 1.9);
  matas(ctx, claras, nieve ? '#ffffff' : mezcla(base, '#f3f7c0', 0.6), 1.7);
}
/** Thick here, thin there: grass that is the same everywhere looks printed. */
const espesura = (x: number, y: number): number =>
  0.35 + 0.65 * (0.5 + 0.5 * Math.sin(x * 0.013 + 1.7) * Math.cos(y * 0.021 + x * 0.004));
const florece = (x: number, y: number): number =>
  Math.sin(x * 0.019 + y * 0.011) + Math.cos(y * 0.031 - x * 0.007);

function matas(ctx: Lienzo, lista: readonly Mata[], color: string, ancho: number): void {
  ctx.beginPath();
  for (const [x, y, z] of lista) {
    ctx.moveTo(x - 3.5, y - z * 0.8);
    ctx.quadraticCurveTo(x - 2.5, y - 2, x - 1, y);
    ctx.moveTo(x, y);
    ctx.lineTo(x + 0.5, y - z * 1.2);
    ctx.moveTo(x + 4, y - z * 0.7);
    ctx.quadraticCurveTo(x + 2.5, y - 2, x + 1, y);
  }
  ctx.strokeStyle = color;
  ctx.lineWidth = ancho;
  ctx.lineCap = 'round';
  ctx.stroke();
}
function florcita(ctx: Lienzo, x: number, y: number, color: string): void {
  for (const [dx, dy] of [[-2, 0], [2, 0], [0, -1.7], [0, 1.7]]) bola(ctx, x + dx, y + dy, 1.75, color); // prettier-ignore
  bola(ctx, x, y, 1.2, '#f0a03c');
}

/** Patches of other greens, always in the same places. */
export interface Mancha {
  readonly x: number;
  readonly y: number;
  readonly rx: number;
  readonly ry: number;
  /** It is lighter than the grass, or darker. */
  readonly clara: boolean;
}
export function manchas(ctx: Lienzo, todas: readonly Mancha[], h: number, color: string): void {
  ctx.fillStyle = color;
  for (const { x, y, rx, ry } of todas) {
    const [sx, sy] = ver(x, y, h);
    ctx.beginPath();
    ctx.ellipse(sx, sy, rx, ry * K, 0, 0, TAU);
    ctx.ellipse(sx + rx * 0.6, sy + ry * 0.3, rx * 0.6, ry * 0.45, 0, 0, TAU);
    ctx.fill();
  }
}

/** Adds to the open path the shadow of the house and of the plants of a piece. */
export function sombrasDe(
  ctx: Lienzo,
  c: Celda,
  d: Dibujo,
  adornos: readonly Adorno[],
  h: number,
): void {
  const pon = (puntos: readonly Punto[]): void => {
    alDerecho(puntos).forEach((p, k) => {
      if (k) ctx.lineTo(...ver(...p, h));
      else ctx.moveTo(...ver(...p, h));
    });
    ctx.closePath();
  };
  if (d.volumen) {
    const q = huella(c, d).map((e) => e.p),
      [dx, dy] = cae((d.volumen.pisos + 0.55) * PISO),
      lejos = q.map(([x, y]): Punto => [x + dx, y + dy]);
    pon(q);
    pon(lejos);
    q.forEach((p, k) => {
      const j = (k + 1) % q.length;
      pon([p, q[j], lejos[j], lejos[k]]);
    });
  }
  for (const { planta, e, x: ax, y: ay } of adornos) {
    const r = PORTES[planta].sombra * e,
      [x, y] = ver(ax, ay, h);
    if (!r) continue;
    const corre = r > 14 ? 0.25 : 0.1;
    ctx.moveTo(x + r * (1 + corre), y);
    ctx.ellipse(x + r * corre, y, r, r * 0.46, 0, 0, TAU);
    if (r <= 14) continue;
    ctx.moveTo(x + r * 2, y - 4);
    ctx.ellipse(x + r * 0.95, y - 4, r * 1.05, r * 0.48, 0, 0, TAU);
  }
}
