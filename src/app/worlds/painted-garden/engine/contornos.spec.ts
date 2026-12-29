import { escalon } from '../../../drawings/pincel';
import { contornos } from './contornos';
import { crearMundo } from './mundo';
import { MANCHAS, ORILLAS } from './planeta';
import { G, N, NIVEL, O, en } from './suelo';
import type { Campo } from './tipos';

describe('the lines around what is low', () => {
  /** A dry grid with some samples of other heights, `i` to the right and `j` down. */
  function grilla(...otras: readonly (readonly [i: number, j: number, alto: number])[]): Campo {
    const campo = new Float32Array(N * N).fill(10);
    for (const [i, j, alto] of otras) campo[j * N + i] = alto;
    return campo;
  }
  /** The lines of a height, in places of the grid. */
  const lineas = (campo: Campo, nivel = 0): string[][] =>
    contornos(campo, [nivel])[0].map((vuelta) =>
      vuelta.map((punto) => punto.map((v) => ((v - O) / G).toFixed(2)).join()),
    );

  it('go through the place where each side has that height, always the same way around', () => {
    // At its left there is a wall, at its right a hill, and over it a sample that is right at the height.
    const campo = grilla([100, 100, -10], [99, 100, 90], [101, 100, 30], [100, 99, 0]);
    expect(lineas(campo)).toEqual([
      ['100.00,99.00', '99.90,100.00', '100.00,100.50', '100.25,100.00'],
    ]);
  });

  it('get as far as the samples around, when all of them are right at that height', () => {
    const ocho = [-1, 0, 1].flatMap((b) => [-1, 0, 1].map((a) => [100 + a, 100 + b, 0] as const));
    expect(lineas(grilla(...ocho, [100, 100, -10]))).toEqual([
      ['100.00,99.00', '99.00,100.00', '100.00,101.00', '101.00,100.00'],
    ]);
  });

  it('do not join two low places that only touch by a corner', () => {
    const una = lineas(grilla([60, 60, -10], [61, 61, -10])),
      otra = lineas(grilla([61, 60, -10], [60, 61, -10]));
    for (const vueltas of [una, otra]) expect(vueltas.map((v) => v.length)).toEqual([4, 4]);
    expect(una[0]).toEqual(['60.00,59.50', '59.50,60.00', '60.00,60.50', '60.50,60.00']);
  });

  it('come out for many heights at once as one by one, in the same order', () => {
    const { terreno } = crearMundo(),
      alturas = [-12, -21, -32],
      juntas = contornos(terreno(), alturas);
    expect(juntas).toEqual(alturas.map((h) => contornos(terreno(), [h])[0]));
    expect(juntas.every((vueltas) => vueltas.length > 0)).toBe(true);
  });

  it('are the shore, and then the two that are deeper', () => {
    const { terreno, agua } = crearMundo(),
      { orilla, media, honda } = agua();
    for (const [vueltas, alto] of [
      [orilla, NIVEL],
      [media, NIVEL - 9],
      [honda, NIVEL - 20],
    ] as const)
      for (const [x, y] of vueltas.flat()) expect(en(terreno(), x, y)).toBeCloseTo(alto, 3);
  });
});

describe('the grass', () => {
  it('gets longer little by little as it goes away from a path', () => {
    const { d, l } = crearMundo().pasto(),
      medidas = Array.from(d, (lejania, k) => {
        const larga = Math.fround(Math.min(MANCHAS[k], escalon(6, 74, lejania + ORILLAS[k])));
        return Math.sign(l[k] - larga);
      });
    // Houses, squares and stones make it shorter, and nothing makes it longer.
    expect(medidas.includes(1)).toBe(false);
    expect(medidas.filter((v) => v === 0).length).toBeGreaterThan(medidas.length / 2);
  });
});
