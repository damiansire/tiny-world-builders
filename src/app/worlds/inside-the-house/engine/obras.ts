/* Making a house bigger, or smaller: a floor on top, and a column of windows, half of it at each side. */
import { TINTA } from '../../../drawings/pincel';
import { enLaCasa, pisoEn } from './alcance';
import { type No, bajaConElTecho, noAchica, noCrece, subeConElTecho } from './cabe';
import { COLS_MINIMO, G, H, MOD, PLINTO, altoDe, mitadDe } from './casa';
import type { Hogar, Mundo } from './mundo';
import type { Casa, Cosa, Lienzo } from './tipos';
import { elipse, linea, pintar } from './trazos';

export interface Obra {
  readonly que: 'pisos' | 'cols';
  readonly no: No | null;
}
/** How far to the side of the house it can still be asked. */
const AL_LADO = 130;

/** Over the walls, a floor. At a side of them, one more column. `null` inside, and too far from the house. */
export function obraEn(hogar: Hogar, x: number, y: number): Obra | null {
  const casa = hogar.casa(),
    lejos = Math.abs(x) - mitadDe(casa),
    arriba = y < 26 - altoDe(casa);
  if (lejos > AL_LADO || (!arriba && lejos < 0)) return null;
  const que = arriba ? 'pisos' : 'cols';
  return { que, no: noCrece(casa, que, hogar.cosas()) };
}
/** Where there is nothing to erase: the last floor and, at the two ends of the house, a column. */
export function derriboEn(hogar: Hogar, x: number, y: number): Obra | null {
  const casa = hogar.casa();
  if (!enLaCasa(casa, x, y)) return null;
  const hay: readonly (readonly [Obra['que'], boolean])[] = [
    ['pisos', casa.pisos > 1 && pisoEn(casa, y) === casa.pisos - 1],
    ['cols', casa.cols > COLS_MINIMO && Math.abs(x) > mitadDe(casa) - MOD / 2],
  ];
  const obras = hay
    .filter(([, esta]) => esta)
    .map(([que]): Obra => ({ que, no: noAchica(casa, que, hogar.cosas()) }));
  return obras.find((o) => !o.no) ?? obras.at(-1) ?? null;
}
export function construir(mundo: Mundo, casa: Casa, que: Obra['que']): void {
  if (que === 'pisos') alPiso(mundo, casa, 1, subeConElTecho);
  cambiar(mundo, casa, { [que]: casa[que] + 1 });
}
export function achicar(mundo: Mundo, casa: Casa, que: Obra['que']): void {
  if (que === 'pisos') alPiso(mundo, casa, -1, bajaConElTecho);
  cambiar(mundo, casa, { [que]: casa[que] - 1 });
}
/** What goes with the roof changes its floor, and stays as high in it as it was. */
function alPiso(mundo: Mundo, casa: Casa, cuanto: 1 | -1, va: typeof subeConElTecho): void {
  const mover = <T extends Cosa>(lista: readonly T[]): readonly T[] =>
    lista.map((m) => (m.casa === casa.id && va(casa, m) ? { ...m, piso: m.piso + cuanto } : m));
  mundo.muebles.update(mover);
  mundo.luces.update(mover);
  mundo.ventanas.update(mover);
}
const cambiar = (mundo: Mundo, casa: Casa, con: Partial<Casa>): void =>
  mundo.casas.update((l) => l.map((c) => (c.id === casa.id ? { ...c, ...con } : c)));

/** Where a house can grow, drawn around it. `senalada` is the one under the pointer. */
export function dibujarObras(ctx: Lienzo, casa: Casa, senalada: Obra | null, t: number): void {
  const m = mitadDe(casa) + G,
    techo = -altoDe(casa);
  const hueco = (que: Obra['que'], x: number, y: number, w: number, h: number): void => {
    const esta = senalada?.que === que,
      mal = esta && !!senalada.no,
      relleno = mal ? 'rgba(255,130,110,.34)' : `rgba(255,243,211,${esta ? 0.36 : 0.12})`,
      cx = x + w / 2,
      cy = y + h / 2;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 10);
    pintar(ctx, relleno);
    ctx.setLineDash([12, 9]);
    ctx.lineDashOffset = -t * 16;
    ctx.lineWidth = esta ? 4 : 3;
    ctx.strokeStyle = mal ? '#ff9a86' : '#fff3d3';
    ctx.stroke();
    ctx.setLineDash([]);
    elipse(ctx, cx, cy, 17, 17, mal ? '#ff9a86' : '#f2c27a', 2.6);
    linea(ctx, TINTA, 4, [cx - 7, cy], [cx + 7, cy]);
    linea(ctx, TINTA, 4, [cx, cy - 7], [cx, cy + 7]);
  };
  hueco('pisos', 40 - m, techo - 112, 2 * m - 80, 84);
  for (const x of [-m - 62, m + 6]) hueco('cols', x, techo + 34, 56, -techo - PLINTO - 40);
}
/** The strip that is new in a house that just grew up: what is over it comes down to its place. */
export const pisoNuevo = (casa: Casa): number => -PLINTO - (casa.pisos - 1) * H;
