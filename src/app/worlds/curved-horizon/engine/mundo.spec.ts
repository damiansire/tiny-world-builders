import { DE_OBRA, FIJAS } from './derivar';
import { C, N, NU, NV, celda, vecina } from './mapa';
import { crearMundo } from './mundo';
import type { Casa, Escrito, Semilla } from './tipos';

type Par = readonly [i: number, j: number];
/** Flat, dry and empty. */
const LLANO: Escrito = {
  tierra: new Int8Array(N),
  fuentes: new Uint8Array(N),
  camino: new Uint8Array(N),
  casas: [],
  semillas: [],
};
/** A mask with a rectangle of cells, both ends included. */
const caja = ([i0, j0]: Par, [i1, j1]: Par = [i0, j0]): Uint8Array => {
  const m = new Uint8Array(N);
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) m[celda(i, j)] = 1;
  return m;
};
const junta = (...ms: readonly Uint8Array[]): Uint8Array =>
  ms[0].map((_, c) => +ms.some((m) => m[c]));
const alta = (m: Uint8Array, nivel = 1): Int8Array => Int8Array.from(m, (x) => x * nivel);
const casa = (i: number, j: number): Casa => ({
  id: 7,
  i,
  j,
  an: 3,
  ancho: 130,
  pisos: 1,
  estilo: 'gema',
  c: 7,
});
const semillas = (...donde: readonly Par[]): Semilla[] =>
  donde.map(([i, j], id) => ({ id, u: (i + 0.5) * C, v: (j + 0.5) * C }));

describe('the world', () => {
  it('starts with all that it can do in sight', () => {
    const m = crearMundo();
    expect(m.plantas().length).toBeGreaterThan(80);
    expect(m.vecinos().length).toBeGreaterThan(3);
    expect(m.plazas().length).toBe(1);
    expect(m.cascadas().length).toBeGreaterThan(1);
    expect(m.puentes().some((q) => q.tipo !== 'muelle')).toBe(true);
    // Nothing of what is given stands on something else.
    for (let c = 0; c < N; c++)
      if (DE_OBRA[c]) expect(m.agua()[c] + m.camino()[c] + m.ocupadas()[c]).toBe(0);
    for (const { i, j, an } of FIJAS)
      for (let k = 0; k < an; k++)
        expect(m.tierra()[celda(i + k, j)]).toBe(m.tierra()[celda(i, j)]);
  });

  it('closes on itself: what is at one end touches the other', () => {
    const m = crearMundo({ ...LLANO, camino: junta(caja([0, 5]), caja([NU - 1, 5])) });
    expect(vecina(celda(NU - 1, 5), 0)).toBe(celda(0, 5));
    expect(vecina(celda(3, NV - 1), 1)).toBe(celda(3, 0));
    m.fuentes.set(junta(caja([0, 5]), caja([NU - 1, 5])));
    expect(m.puentes().length).toBe(1);
  });

  it('goes back to exactly what it was', () => {
    const m = crearMundo(),
      antes = m.foto();
    m.casas.update((l) => [...l, casa(50, 20)]);
    m.camino.set(caja([1, 1], [9, 1]));
    m.volver(antes);
    expect(m.foto()).toEqual(antes);
  });
});

describe('water', () => {
  it('falls from a ledge and makes a pool below', () => {
    const m = crearMundo({
      ...LLANO,
      tierra: alta(caja([10, 10], [14, 14])),
      fuentes: caja([12, 10]),
    });
    expect(m.agua()[celda(12, 9)]).toBe(1);
    expect(m.cascadas()).toEqual([{ i: 12, j: 10, c: celda(12, 10), n: 1, d: 3, de: 1, a: 0 }]);
  });
  it('goes around what is built', () => {
    const m = crearMundo({
      ...LLANO,
      tierra: alta(caja([10, 10], [10, 10])),
      fuentes: caja([10, 10]),
      casas: [casa(9, 8)],
    });
    expect(m.agua()[celda(10, 9)]).toBe(0);
    expect(m.cascadas().map((q) => q.d)).toEqual([0]);
  });
  it('stays where it is on flat ground', () => {
    const m = crearMundo({ ...LLANO, fuentes: caja([10, 10], [12, 11]) });
    expect(m.agua().reduce((a, b) => a + b)).toBe(6);
  });
});

describe('a path', () => {
  const rio = caja([20, 0], [21, 20]);
  it('is a bridge where it crosses, and a pier where it does not arrive', () => {
    const m = crearMundo({ ...LLANO, fuentes: rio, camino: caja([17, 8], [24, 8]) });
    expect(m.puentes().map((q) => q.tipo)).toEqual(['h']);
    m.camino.set(caja([17, 8], [20, 8]));
    expect(m.puentes().map((q) => q.tipo)).toEqual(['muelle']);
    m.fuentes.set(LLANO.fuentes);
    expect(m.puentes()).toEqual([]);
  });
  it('has stairs where the ground goes up, as wide as the path', () => {
    const m = crearMundo({
      ...LLANO,
      tierra: alta(caja([10, 10], [20, 20])),
      camino: caja([12, 6], [13, 14]),
    });
    expect(m.escaleras().map(({ d, n, de, a }) => ({ d, n, de, a }))).toEqual([
      { d: 3, n: 2, de: 1, a: 0 },
    ]);
  });
  it('makes a square of nine cells, with a lamp in each corner', () => {
    const m = crearMundo({ ...LLANO, camino: caja([10, 10], [12, 11]) });
    expect(m.plazas()).toEqual([]);
    m.camino.set(caja([10, 10], [12, 12]));
    expect(m.plazas().map((p) => p.lado)).toEqual([3]);
    expect(m.faroles().length).toBe(4);
    m.tierra.set(alta(caja([12, 12])));
    expect(m.plazas()).toEqual([]);
  });
  it('gives a crooked square what fits in it', () => {
    const ele = junta(caja([30, 22], [36, 24]), caja([30, 25], [32, 30])),
      anillo = junta(caja([30, 22], [38, 24]), caja([30, 28], [38, 30]), caja([30, 25], [32, 27])),
      cuadrada = junta(caja([30, 22], [34, 26]), caja([35, 22], [44, 24]));
    for (const camino of [ele, anillo, cuadrada]) {
      const m = crearMundo({ ...LLANO, camino }),
        [p] = m.plazas(),
        esSuya = (u: number, v: number) => camino[celda(Math.floor(u / C), Math.floor(v / C))];
      expect(m.plazas().length).toBe(1);
      expect(esSuya(p.u, p.v)).toBe(1);
      const esquinas = m.faroles().slice(0, 4);
      for (const { u, v } of esquinas) expect(esSuya(u, v)).toBe(1);
      for (const { i, j } of p.celdas)
        expect(Math.hypot((i + 0.5) * C - p.u, (j + 0.5) * C - p.v)).toBeLessThan(p.radio + 1);
      // The rest of it has lamps like any path.
      expect(m.faroles().length).toBeGreaterThan(4);
    }
    expect(crearMundo({ ...LLANO, camino: cuadrada }).plazas()[0].lado).toBe(5);
  });
  it('has the same squares and bridges when it goes all around the world', () => {
    const vuelta = caja([0, 10], [NU - 1, 12]),
      m = crearMundo({ ...LLANO, camino: vuelta }),
      [plaza] = m.plazas();
    expect(plaza.lado).toBe(3);
    expect(plaza.radio).toBeLessThan((NU / 2 + 3) * C);
    expect(crearMundo({ ...LLANO, camino: caja([0, 0], [NU - 1, NV - 1]) }).plazas()[0].lado).toBe(
      NV,
    );
    // Two rows of boards over a channel that has no end.
    m.fuentes.set(caja([0, 10], [NU - 1, 11]));
    m.camino.set(caja([0, 10], [NU - 1, 11]));
    for (const { celdas } of m.puentes()) {
      const filas = new Set(celdas.map(({ j }) => j)),
        columnas = new Set(celdas.map(({ i }) => i));
      expect(filas.size * columnas.size).toBe(celdas.length);
    }
  });
  it('brings somebody to the house that it reaches', () => {
    const m = crearMundo({ ...LLANO, casas: [casa(30, 20)] });
    expect(m.vecinos()).toEqual([]);
    m.camino.set(caja([28, 18], [36, 18]));
    expect(m.vecinos().map((h) => h.id)).toEqual([7]);
    // Up there the path does not reach its door.
    m.tierra.set(alta(caja([28, 18], [36, 18])));
    expect(m.vecinos()).toEqual([]);
  });
  it('never has two lamps together, nor one in front of a door', () => {
    const m = crearMundo({
      ...LLANO,
      camino: caja([0, 18], [NU - 1, 18]),
      casas: [casa(30, 20)],
    });
    const luces = m.faroles();
    expect(luces.length).toBeGreaterThan(4);
    for (const a of luces) {
      expect(a.u > 30 * C && a.u < 33 * C).toBe(false);
      for (const b of luces)
        if (a !== b) expect(Math.hypot(a.u - b.u, a.v - b.v)).toBeGreaterThan(3 * C);
    }
  });
});

describe('a seed', () => {
  const crece = (mas: Partial<Escrito>, donde: Par = [30, 30]) =>
    crearMundo({ ...LLANO, ...mas, semillas: semillas(donde) })
      .plantas()
      .map((p) => p.tipo);

  it('grows as the place where it fell', () => {
    expect(['roble', 'manzano', 'arbusto']).toContain(crece({})[0]);
    expect(crece({ fuentes: caja([30, 30]) })).toEqual(['nenufar']);
    expect(['sauce', 'junco']).toContain(crece({ fuentes: caja([31, 30]) })[0]);
    expect(crece({ tierra: alta(caja([28, 28], [32, 32])) })).toEqual(['pino']);
    expect(crece({ tierra: alta(caja([28, 28], [32, 32]), 3) })).toEqual(['pinoNevado']);
    expect(crece({ camino: caja([31, 30]) })).toEqual(['flor']);
    expect(crece({ camino: caja([32, 28], [34, 30]) })).toEqual(['cerezo']);
    expect(crece({ casas: [casa(31, 30)] })).toEqual(['rosal']);
  });
  it('waits under what is built, and comes back', () => {
    const m = crearMundo({ ...LLANO, semillas: semillas([31, 30]), casas: [casa(30, 30)] });
    expect(m.plantas()).toEqual([]);
    m.casas.set([]);
    expect(m.plantas().length).toBe(1);
  });
});
