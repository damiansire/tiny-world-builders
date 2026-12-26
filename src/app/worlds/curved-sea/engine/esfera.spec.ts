import { alcance, punto, rebanada, unidad, type V3 } from './esfera';
import { CUANTOS, deLaRed } from './red';

describe('the slice of the net around a place', () => {
  it('has every place that is near, also around the poles and for a land as big as a continent', () => {
    const centros: V3[] = [
      [0, 1, 0],
      [0, -1, 0],
      ...[0.95, 0.6, 0.1, -0.4, -0.99].map((y) => unidad([Math.sqrt(1 - y * y), y, 0.01])),
    ];
    let lost = 0;
    for (const p of centros)
      for (const d of [40, 400, 1200, 1800, 3000, 6000]) {
        const [from, to] = rebanada(p, d, CUANTOS),
          near = alcance(d);
        for (let k = 0; k < CUANTOS; k++)
          if ((k < from || k >= to) && punto(deLaRed(k), p) > near) lost++;
      }
    expect(lost).toBe(0);
    // It is a slice, and not everything.
    const [from, to] = rebanada(centros[4], 400, CUANTOS);
    expect(to - from).toBeLessThan(CUANTOS * 0.2);
  });
});
