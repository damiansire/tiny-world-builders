import { INICIO } from './inicio';
import {
  cabeEnElMundo,
  capas,
  dentro,
  enCampo,
  hastaElBorde,
  hash,
  separar,
  type Pincelada,
} from './suelo';
import type { Linea } from './tipos';

const mancha = (k: number): Pincelada => ({
  puntos: [
    [hash(k, 1, 900) * 2400 - 1200, hash(k, 2, 900) * 1600 - 800, 50 + hash(k, 3, 900) * 90],
    [hash(k, 4, 900) * 2400 - 1200, hash(k, 5, 900) * 1600 - 800, 50 + hash(k, 6, 900) * 90],
  ],
  signo: hash(k, 7, 900) < 0.25 ? -1 : 1,
});

describe('the pile of strokes', () => {
  it('gives the same whatever was piled before', () => {
    const pilar = capas(1, 46);
    const trazos = Array.from({ length: 60 }, (_, k) => mancha(k));
    const otra = [...trazos.slice(0, 31), mancha(900), ...trazos.slice(31)];
    // Growing, going back, changing one in the middle and starting again.
    const listas = [
      trazos.slice(0, 5),
      trazos,
      trazos.slice(0, 58),
      trazos.slice(0, 20),
      otra,
      [],
      trazos,
    ];
    for (const l of listas) expect(pilar(l)).toEqual(capas(1, 46)(l));
  });
});

describe('the inside of a line', () => {
  it('is the same as looking at every side', () => {
    const l: Linea = Array.from({ length: 90 }, (_, k) => {
      const r = 200 + 90 * hash(k, 1, 901),
        a = (k / 90) * 2 * Math.PI;
      return [Math.cos(a) * r, Math.sin(a) * r - 70];
    });
    const deVerdad = (x: number, y: number): boolean => {
      let d = false;
      l.forEach((a, k) => {
        const b = l.at(k - 1)!;
        if (a[1] > y !== b[1] > y && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0])
          d = !d;
      });
      return d;
    };
    for (let k = 0; k < 4000; k++) {
      const x = hash(k, 2, 901) * 700 - 350,
        y = hash(k, 3, 901) * 700 - 420;
      expect(dentro(l, x, y)).toBe(deVerdad(x, y));
    }
  });
});

describe('the end of the world', () => {
  it('gives a shore to the land that gets there', () => {
    const todo = hastaElBorde(capas(1, 46)([{ puntos: [[0, 0, 9000]] }]));
    const islas = separar({ tierra: todo, loma: new Float32Array(todo.length).fill(-60) });
    expect(islas.length).toBe(1);
    for (const [x, y] of islas[0].puntos) expect(Math.abs(enCampo(todo, x, y))).toBeLessThan(20);
  });
  it('is far from what there is at the start', () => {
    for (const { puntos } of INICIO.tierra)
      for (const [x, y] of puntos) expect(cabeEnElMundo(x, y)).toBe(true);
  });
});
