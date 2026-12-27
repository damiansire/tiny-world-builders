import { crearApuntar } from './apuntar';
import { crearCamara } from './camara';
import { crearContornos } from './contornos';
import { ALZA, C, N, NU, O, celda, ondular } from './mapa';
import { crearMundo } from './mundo';
import { crearRejilla } from './rejilla';
import { separar } from './relieve';

const NADA = new Uint8Array(N);

describe('what is under a pixel', () => {
  it('is the hill on each of its walls that is seen, also on the ones at its sides', () => {
    const camara = crearCamara(),
      { cam, P, en, encuadrar } = camara;
    let deLado = 0;
    for (const [W, H] of [
      [1663, 751],
      [3396, 1231],
    ])
      for (let i0 = 14; i0 < 48; i0 += 2) {
        encuadrar((NU / 2) * C, 20 * C, 1, W, H);
        const tierra = new Int8Array(N);
        for (let j = 18; j < 22; j++) for (let i = i0; i < i0 + 3; i++) tierra[celda(i, j)] = 3;
        const mundo = crearMundo({ tierra, fuentes: NADA, camino: NADA, casas: [], semillas: [] }),
          g = separar(
            { tierra, agua: NADA, camino: NADA, enPlaza: NADA },
            { i: 0, j: Math.floor(cam.desde / C) },
            crearContornos(),
          ),
          apuntar = crearApuntar(mundo, camara, crearRejilla(camara));
        /**
         * The level that is seen at a point of the wall between two corners, and how far out its foot is, in
         * pixels.
         */
        const pared = (
          [i, j]: readonly number[],
          [i1, j1]: readonly number[],
          x: number,
        ): readonly [number | undefined, number] => {
          ondular(i * C, j * C);
          let { u, v } = O;
          ondular(i1 * C, j1 * C);
          u = (u + O.u) / 2;
          v = (v + O.v) / 2;
          en(u, v, 0);
          const pie = P.x;
          en(u, v, 3 * ALZA);
          const arriba = P.x;
          en(u, v, x * 3 * ALZA);
          return [apuntar(P.x, P.y, g)?.nivel, pie - arriba];
        };
        for (const x of [0.2, 0.5, 0.8]) {
          expect(pared([i0 + 1, 18], [i0 + 2, 18], x)[0]).toBe(3);
          for (const j of [19, 20])
            for (const [i, afuera] of [
              [i0, -1],
              [i0 + 3, 1],
            ]) {
              const [nivel, corre] = pared([i, j], [i, j + 1], x);
              if (Math.abs(cam.u - i * C) > cam.uMedio * 0.8 || corre * afuera < 8 * cam.S)
                continue;
              expect(nivel).toBe(3);
              deLado++;
            }
        }
      }
    expect(deLado).toBeGreaterThan(40);
  });
});
