/* A slope with its tiles. */
import { azar } from '../../../../drawings/azar';
import { poligono } from '../../../../drawings/pincel';
import type { Punto } from '../iso';
import { escalaDe, luz, pintar, recortar, sombra, trazo, type Lienzo } from './trazos';

/** Draws on the plane that goes from O to A and from O to B, in units along each one. */
function enPlanoDe(
  c: Lienzo,
  O: Punto,
  [A, largoA]: readonly [Punto, number],
  [B, largoB]: readonly [Punto, number],
  dibujar: () => void,
): void {
  c.save();
  c.transform(
    (A[0] - O[0]) / largoA,
    (A[1] - O[1]) / largoA,
    (B[0] - O[0]) / largoB,
    (B[1] - O[1]) / largoB,
    O[0],
    O[1],
  );
  dibujar();
  c.restore();
}

/** Rows of tiles over a slope: O is its corner at the eaves, A along the eaves and B up the slope. */
export function tejas(
  c: Lienzo,
  borde: readonly Punto[],
  O: Punto,
  A: readonly [Punto, number],
  B: readonly [Punto, number],
  color: string,
  { an, al, semilla }: { readonly an: number; readonly al: number; readonly semilla: number },
): void {
  // A slope is the only plane where what goes up does not keep its size.
  const escala = escalaDe(c),
    filas = Math.ceil(B[1] / al) + 1;
  const teja = (x: number, y: number, q: number): void => {
    c.beginPath();
    c.moveTo(x, y + al * 1.5);
    c.lineTo(x, y + al * 0.34);
    c.quadraticCurveTo(x, y - al * 0.12, x + an / 2, y - al * 0.12);
    c.quadraticCurveTo(x + an, y - al * 0.12, x + an, y + al * 0.34);
    c.lineTo(x + an, y + al * 1.5);
    c.closePath();
    pintar(
      c,
      q > 0.82
        ? luz(color, 0.24)
        : q > 0.6
          ? luz(color, 0.1)
          : q < 0.16
            ? sombra(color, 0.16)
            : color,
    );
    trazo(c, 1.05, sombra(color, 0.42), escala);
    c.beginPath();
    c.moveTo(x + 2, y + al * 0.42);
    c.quadraticCurveTo(x + 2.4, y + al * 0.1, x + an * 0.46, y + al * 0.08);
    trazo(c, 1, luz(color, 0.5), escala);
  };
  recortar(
    c,
    () => poligono(c, borde),
    () => {
      pintar(c, color);
      enPlanoDe(c, O, A, B, () => {
        for (let f = -1; f < filas; f++)
          for (let k = -2; k < A[1] / an + 2; k++)
            teja(k * an + (f % 2 ? an / 2 : 0), f * al, azar(semilla * 31 + f * 17.3 + k * 5.1));
      });
    },
  );
}
