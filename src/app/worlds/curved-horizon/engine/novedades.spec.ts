import { N, celda } from './mapa';
import { crearMundo } from './mundo';
import { crearNovedades, type Suceso } from './novedades';
import type { Tiempos } from './tiempos';

describe('what appears', () => {
  it('is told only when it can be seen', () => {
    const tierra = new Int8Array(N),
      nada = new Uint8Array(N);
    for (let j = 20; j < 26; j++) for (let i = 20; i < 26; i++) tierra[celda(i, j)] = 1;
    const mundo = crearMundo({ tierra, fuentes: nada, camino: nada, casas: [], semillas: [] }),
      cuenta: Suceso[] = [],
      mirar = crearNovedades(mundo, { nace: () => undefined } as unknown as Tiempos, (que) =>
        cuenta.push(que),
      );
    const camino = (j0: number, j1: number): void => {
      mundo.camino.update((m) => m.map((x, c) => +(x || (c % 64 === 22 && c >= celda(22, j0) && c <= celda(22, j1))))); // prettier-ignore
      mirar();
    };
    // Down the back of the hill, and then down its front.
    camino(24, 28);
    expect(mundo.escaleras().map(({ d }) => d)).toEqual([1]);
    expect(cuenta).not.toContain('escalera');
    camino(17, 24);
    expect(cuenta).toContain('escalera');
  });
});
