/* What is grown inside of a fence. Each square has its own: pumpkins, carrots, wheat or lettuces. */
import { VERDES } from './arboles';
import { copa } from './copa';
import { TAU, bola, linea, pintar, trazo, type Lienzo } from './trazos';

type Mata = (c: Lienzo, x: number, y: number, k: number, semilla: number) => void;

const calabaza: Mata = (c, x, y, k, s) => {
  copa(c, [[x - 4, y - 3, 5], [x + 4, y - 3, 5], [x, y - 5, 5.5]], VERDES[0], s + k, { tinta: 1.2, bultos: 5 }); // prettier-ignore
  if (k % 2) return;
  bola(c, x, y - 4, 6, '#f59a3c', 1.4);
  linea(c, [[x - 2.4, y - 8.6], [x - 3, y - 1]], 1, '#c8702a'); // prettier-ignore
  linea(c, [[x + 2.4, y - 8.6], [x + 3, y - 1]], 1, '#c8702a'); // prettier-ignore
  linea(c, [[x, y - 9], [x + 1.6, y - 13]], 2.2, '#4d8a50'); // prettier-ignore
};
const zanahoria: Mata = (c, x, y) => {
  for (const d of [-5, -1.5, 2, 5.5]) linea(c, [[x + d * 0.4, y], [x + d, y - 13]], 2.4, '#4d9c62'); // prettier-ignore
  bola(c, x, y - 1, 4, '#ff8a4a', 1);
};
const trigo: Mata = (c, x, y) => {
  for (const d of [-4, 0, 4]) {
    linea(c, [[x + d * 0.5, y], [x + d, y - 15]], 1.7, '#c79a3c'); // prettier-ignore
    c.beginPath();
    c.ellipse(x + d * 1.08, y - 18, 2.6, 5, d * 0.05, 0, TAU);
    trazo(c, 1.8);
    pintar(c, '#ffd25e');
  }
};
const lechuga: Mata = (c, x, y, k, s) =>
  copa(c, [[x, y - 5, 7.4]], ['#5f9f66', '#8fcd84', '#c6eaa0', '#ecfac2'], s + k, { tinta: 1.3 });

export const CULTIVOS: readonly Mata[] = [calabaza, zanahoria, trigo, lechuga];

/** Five of them in one square, the far ones first. */
export function cultivo(c: Lienzo, semilla: number): void {
  const mata = CULTIVOS[semilla % CULTIVOS.length];
  for (const [k, [x, y]] of [
    [0, -11],
    [-22, 0],
    [22, 0],
    [0, 0],
    [0, 11],
  ].entries())
    // prettier-ignore
    mata(c, x, y, k, semilla);
}
