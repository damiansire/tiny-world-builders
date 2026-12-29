import { estaSobre, lugarDe, salidaDe } from './contornos';
import { alRas, espiral, ir, lejos, medio, type V3 } from './esfera';
import { crearMundo } from './mundo';
import { platoDe } from './platos';
import { altoEnIsla, estaEn, nivelEn } from './suelo';
import type { Pieza } from './tipos';

describe('what each terrace has on it', () => {
  /** Out of its line by less than a place of the grid, it is still on its ground. */
  const AL_BORDE = 30;
  const hasta = (pieza: Pieza, p: V3): number =>
    estaSobre(pieza, p)
      ? 0
      : Math.min(
          ...pieza.flatMap((l) => Array.from({ length: l.n }, (_, k) => lejos(lugarDe(l, k), p))),
        );
  /** How far each thing is from the terrace that has it, for the ones that are on another hill. */
  function lejanas(mundo: ReturnType<typeof crearMundo>, cosas: readonly Cosa[]): string[] {
    return cosas.flatMap(({ id, p, nivel }) => {
      const plato = platoDe(p, nivel, mundo.islas());
      if (!plato) return [`${id}: on none`];
      const d = hasta(plato.isla.lomas[plato.n][plato.k], p);
      return d > AL_BORDE ? [`${id}: ${Math.round(d)}`] : [];
    });
  }
  interface Cosa {
    readonly id: number;
    readonly p: V3;
    readonly nivel: number;
  }

  it('is on its own hill, and not on another one of the island', () => {
    const mundo = crearMundo(),
      cosas = [...mundo.enPie(), ...mundo.plantas()].filter(({ nivel }) => nivel >= 3);
    expect(cosas.length).toBeGreaterThan(20);
    expect(lejanas(mundo, cosas)).toEqual([]);
  });

  it('is also there when it is a bit out of the line, on any side of any hill', () => {
    const mundo = crearMundo(),
      bordes = mundo.islas().flatMap(({ lomas }) =>
        lomas.flatMap((piezas, n) =>
          // Alone, there is no other one to choose.
          (piezas.length > 1 ? piezas.flat() : []).flatMap((l) =>
            Array.from({ length: l.n }, (_, k) => ({
              id: k,
              p: ir(lugarDe(l, k), salidaDe(l, k), 4),
              nivel: n + 3,
            })),
          ),
        ),
      );
    expect(bordes.length).toBeGreaterThan(60);
    expect(lejanas(mundo, bordes)).toEqual([]);
  });

  it('is on the highest island where two of them meet', () => {
    // Two tall ones, as near as they can be without being only one.
    const a = espiral(29, 60, 0.9),
      va = alRas([0, 1, 0], a),
      [p, q] = [a, ir(a, va, 464)],
      alta = { r: 243, alto: 4.5, baja: false },
      mundo = crearMundo({
        tierra: [
          { id: 1, p, ...alta },
          { id: 2, p: q, ...alta },
        ],
        casas: [],
        camino: [],
        semillas: [],
      }),
      islas = mundo.islas(),
      lado = alRas([va[1], va[2], va[0]], medio(p, q, 0.5));
    const lugares = Array.from({ length: 1681 }, (_, k) =>
        ir(ir(medio(p, q, 0.5), va, ((k % 41) - 20) * 4), lado, (Math.floor(k / 41) - 20) * 6),
      ),
      juntas = lugares.filter((o) => islas.every((i) => estaEn(o, i) && altoEnIsla(i, o) > 0.42));
    expect(islas.length).toBe(2);
    expect(juntas.length).toBeGreaterThan(8);
    for (const o of juntas) {
      const plato = platoDe(o, nivelEn(o, islas), islas);
      expect(altoEnIsla(plato!.isla, o)).toBe(Math.max(...islas.map((i) => altoEnIsla(i, o))));
    }
  });
});
