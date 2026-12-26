/* Leaves: what a tree, a bush and a window box have in common. */
import { azar } from '../../../../drawings/azar';
import { TAU, TINTA, mezcla, pintar, recortar, trazo, type Lienzo } from './trazos';

/** From the darkest to the lightest. */
export type Verdes = readonly [hondo: string, medio: string, claro: string, brillo: string];
export type Lobulo = readonly [x: number, y: number, r: number];
/** Leaves in a heap: one outline for all, the dark below on the right and the light above on the left. */
export function copa(
  c: Lienzo,
  lobulos: readonly Lobulo[],
  [hondo, medio, claro, brillo]: Verdes,
  semilla: number,
  { tinta = 2.2, bultos = 7 }: { readonly tinta?: number; readonly bultos?: number } = {},
): void {
  /** A circle with bumps around. */
  const bulto = (x: number, y: number, r: number, k: number): void => {
    for (let j = 0; j < bultos; j++) {
      const a = (j / bultos) * TAU + azar(semilla + k * 3.3) * 2,
        rr = r * (0.3 + 0.07 * azar(semilla + k * 7 + j)),
        px = x + Math.cos(a) * r * 0.8,
        py = y + Math.sin(a) * r * 0.8;
      c.moveTo(px + rr, py);
      c.arc(px, py, rr, 0, TAU);
    }
    c.moveTo(x + r * 0.86, y);
    c.arc(x, y, r * 0.86, 0, TAU);
  };
  const mancha = ([x, y, r]: Lobulo, [dx, dy, e]: Lobulo, k: number, color: string): void => {
    c.beginPath();
    bulto(x - r * dx, y - r * dy, r * e, k);
    pintar(c, color);
  };
  const todos = (): void => {
    c.beginPath();
    lobulos.forEach(([x, y, r], k) => bulto(x, y, r, k));
  };
  todos();
  trazo(c, tinta * 2);
  pintar(c, hondo);
  recortar(c, todos, () => {
    lobulos.forEach((l, k) => {
      mancha(
        l,
        [0.13, 0.17, 0.88],
        k + 11,
        mezcla(hondo, medio, 0.55 + (0.45 * k) / lobulos.length),
      );
      mancha(l, [0.24, 0.3, 0.64], k + 23, medio);
    });
    lobulos.forEach((l, k) => {
      const [x, y, r] = l;
      mancha(l, [0.32, 0.42, 0.4], k + 37, claro);
      mancha(l, [0.42, 0.55, 0.17], k + 51, brillo);
      for (let j = 0; j < 5; j++) {
        const a = azar(semilla + k * 13 + j) * TAU,
          q = r * (0.25 + 0.55 * azar(semilla + k * 5 + j * 9)),
          ly = y + Math.sin(a) * q;
        c.beginPath();
        c.arc(x + Math.cos(a) * q, ly, 2.6, Math.PI * 1.1, Math.PI * 1.95);
        trazo(c, 1.1, ly > y ? mezcla(hondo, TINTA, 0.25) : mezcla(medio, brillo, 0.6));
      }
    });
  });
}
