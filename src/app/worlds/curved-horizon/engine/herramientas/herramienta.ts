/* What every tool has in common, and what it can use. */
import type { Frame } from '../../../../kit/frame';
import { TINTA } from '../../../../drawings/pincel';
import type { Lugar } from '../apuntar';
import { DE_OBRA } from '../derivar';
import { ALZA } from '../mapa';
import type { Mundo } from '../mundo';
import { contornoDe } from '../relieve';
import type { Lienzo } from '../tipos';
import type { Vista } from '../vista';

/** Where the hand is: a pixel of the scene, and the ground under it. In the sky there is none. */
export interface Punta {
  readonly x: number;
  readonly y: number;
  readonly p: Lugar | null;
}
/** What the label says, and whether it is a no. */
export type Dicho = readonly [texto: string, mal?: boolean];

/** Each tool keeps its own stroke. It writes in the signals while it drags: what comes out is seen at once. */
export interface Herramienta {
  /** The finger is down over a place. True when something was made. */
  pasa(q: Punta): boolean;
  /** The finger goes up. True when something was made. */
  suelta?(q: Punta): boolean;
  /** The stroke is over, or it was left halfway. */
  olvida(): void;
  /** Paints what it would do there, and says it. */
  muestra(ctx: Lienzo, q: Punta, t: number, pulsada: boolean): Dicho | null;
}
export interface Taller {
  readonly mundo: Mundo;
  readonly vista: Vista;
  readonly frame: Frame;
  /** The number that the next thing will have. */
  siguiente(): number;
  numero(): number;
}

export const CREMA = '#fff6e6',
  ROJO = '#d62846',
  AGUA = '#4bb0c0',
  ARENA = '#ecd8ab';
export const GOTAS = ['#8fdde0', '#ffffff', AGUA],
  POLVO = [ARENA, '#d3b582', '#fff1d0'],
  HOJAS = ['#74bd8c', '#4a9a72', '#a6dba6'],
  TIERRA = ['#dbb08a', '#f0d2a8', '#a6cf9a'];

/** Nobody digs, paves or floods under what is built. */
export const bloqueada = (mundo: Mundo, c: number): boolean =>
  !!(DE_OBRA[c] || mundo.ocupadas()[c]);

/** Marks some cells, `alza` over the ground of that level. */
export function marcar(
  ctx: Lienzo,
  { camara, contornos, plano, relieve }: Vista,
  celdas: readonly number[],
  nivel: number,
  color: string,
  alza = 0,
): void {
  if (!celdas.length) return;
  const lazos = contornoDe(celdas, relieve(), contornos, { margen: 3, vueltas: 3 }),
    { S } = camara.cam;
  plano.suelto(ctx);
  ctx.beginPath();
  camara.trazar(ctx, lazos, nivel * ALZA + alza);
  ctx.globalAlpha = 0.42;
  ctx.fillStyle = color;
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.lineWidth = 5 * S;
  ctx.strokeStyle = TINTA;
  ctx.stroke();
  ctx.lineWidth = 2.4 * S;
  ctx.strokeStyle = CREMA;
  ctx.stroke();
}
