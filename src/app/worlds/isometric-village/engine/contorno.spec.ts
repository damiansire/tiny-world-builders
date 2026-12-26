import { contorno, type Lazo } from './contorno';
import { U } from './iso';
import { bloque, celda } from './mapa';

/** In squares. The holes take away. */
const area = (lazo: Lazo): number =>
  lazo.reduce((suma, [x, y], k) => {
    const [x1, y1] = lazo[(k + 1) % lazo.length];
    return suma + (x * y1 - x1 * y) / 2;
  }, 0) /
  U ** 2;
/** The same squares, that come one after the other in other ways. */
const ordenes = (celdas: readonly number[]): (readonly number[])[] =>
  Array.from({ length: 60 }, (_, k) =>
    k ? [...celdas].sort((a, b) => Math.sin(a * k * 7.3) - Math.sin(b * k * 7.3)) : celdas,
  ).flatMap((cs) => [cs, [...cs].reverse()]);

describe('the outline of some squares', () => {
  const sin = (celdas: readonly number[], ...fuera: readonly number[]) =>
    celdas.filter((c) => !fuera.includes(c));
  const [medio, esquina] = [celda(1, 1), celda(2, 2)];
  it.each([
    ['two that touch at a corner', [celda(0, 0), celda(1, 1)], 2],
    ['two that touch at the other corner', [celda(1, 0), celda(0, 1)], 2],
    ['four in a diagonal', [0, 1, 2, 3].map((k) => celda(k, k)), 4],
    ['a ring', sin(bloque({ x: 0, y: 0 }, 3), medio), 2],
    ['a ring that touches itself at a corner', sin(bloque({ x: 0, y: 0 }, 3), medio, esquina), 1],
    ['two holes that touch at a corner', sin(bloque({ x: 0, y: 0 }, 4), medio, esquina), 2],
  ] as const)('is the same for %s, whichever comes first', (_, celdas, lazos) => {
    for (const cs of ordenes(celdas)) {
      const forma = contorno(new Set(cs), { radio: 0 });
      expect(forma, cs.join()).toHaveLength(lazos);
      expect(forma.reduce((suma, lazo) => suma + area(lazo), 0)).toBeCloseTo(celdas.length, 0);
    }
  });
});
