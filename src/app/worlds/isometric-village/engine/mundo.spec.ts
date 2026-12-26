import { crearCosas } from './cosas';
import { U, ESCALON, P, mirar } from './iso';
import { CELDAS, EN_OBRA, bloque, celda, xDe, yDe } from './mapa';
import { crearMundo } from './mundo';
import { crearRemache } from './remache';
import { crearSiluetas } from './silueta';
import { crearTacto } from './tacto';
import type { Casa, Escrito } from './tipos';

const VACIO: Escrito = { terreno: new Map(), caminos: new Set(), casas: [], semillas: new Set() };
const casa = (x: number, y: number, id = 1): Casa => ({ id, x, y, estilo: 'gema', pisos: 1 });
/** A flat world with only what a test puts in it. */
function llano({
  alturas = [],
  caminos = [],
  casas = [],
  semillas = [],
}: {
  alturas?: readonly (readonly [c: number, nivel: number])[];
  caminos?: readonly number[];
  casas?: readonly Casa[];
  semillas?: readonly number[];
}) {
  return crearMundo({
    terreno: new Map(alturas),
    caminos: new Set(caminos),
    casas,
    semillas: new Set(semillas),
  });
}
const a = (nivel: number, celdas: readonly number[]) => celdas.map((c) => [c, nivel] as const);
/** A row of squares along x. */
const fila = (x: number, y: number, n: number) => bloque({ x, y }, n, 1);
/** Some free place, far from what came with the planet. */
const X = -9,
  Y = 3;

describe('the beginning', () => {
  it('has every seed where the hand could have sown it, if there were no houses', () => {
    const m = crearMundo();
    m.casas.set([]);
    const cosas = crearCosas(m, crearRemache().cosa),
      { alcanza } = crearTacto(m, cosas, crearSiluetas());
    expect([...m.semillas()].filter((c) => !alcanza(c)).map((c) => `${xDe(c)},${yDe(c)}`)).toEqual(
      [],
    );
  });
});

describe('the hand out of the planet', () => {
  it('points at nothing, however far it is', () => {
    const m = crearMundo(),
      { apuntar } = crearTacto(m, crearCosas(m, crearRemache().cosa), crearSiluetas()),
      vistas: string[] = [];
    for (let x = -100; x <= 100; x++)
      for (let y = -100; y <= 100; y++) {
        // What stands there can be seen some squares farther than its own.
        if (Math.max(Math.abs(x), Math.abs(y)) < 25) continue;
        const p = apuntar(...P((x + 0.5) * U, (y + 0.5) * U));
        if (p) vistas.push(`${x},${y} is ${p.x},${p.y}`);
      }
    expect(vistas).toEqual([]);
  });
});

describe('the ground', () => {
  it('has water where it goes under the level, and it falls where it reaches the edge', () => {
    const m = crearMundo(VACIO);
    expect(m.agua().size).toBe(0);
    m.terreno.set(new Map(a(-1, fila(X, Y, 3))));
    expect([...m.agua()]).toEqual(fila(X, Y, 3));
    expect(m.cascadas()).toEqual([]);
    const orilla = [...CELDAS].find((c) => !CELDAS.has(c + 1) && CELDAS.has(c - 1))!;
    m.terreno.set(new Map(a(-1, [orilla - 1, orilla])));
    expect(m.cascadas()).toEqual([{ x: xDe(orilla), y: yDe(orilla), a: 1, b: 0 }]);
  });
  it('becomes a peak on the highest ground, until something stands there', () => {
    const cima = bloque({ x: X, y: Y }, 2),
      m = llano({ alturas: a(4, cima) });
    expect(m.picos()).toEqual([{ x: X, y: Y }]);
    m.caminos.set(new Set([cima[0]]));
    expect(m.picos()).toEqual([]);
  });
});

describe('the paths', () => {
  it('cross the water with one bridge for each stretch', () => {
    const calle = fila(X, Y, 6),
      m = llano({ alturas: a(-1, calle.slice(1, 4)), caminos: calle });
    expect([...m.puentes().values()]).toEqual([0, 1, 2].map((j) => ({ eje: 'x', n: 3, j })));
  });
  it('go up with a stair, on the side of the low square', () => {
    const calle = fila(X, Y, 4),
      m = llano({ alturas: a(1, calle.slice(2)), caminos: calle });
    expect(m.escaleras()).toEqual([{ x: X + 1, y: Y, a: 1, b: 0, sube: 1 }]);
    // From a bridge there is no stair: who walks does not jump to the high shore.
    m.terreno.update((t) => new Map([...t, [calle[1], -1]]));
    expect(m.escaleras()).toEqual([]);
  });
  it('open into a square when they are three by three on the level', () => {
    const nueve = bloque({ x: X, y: Y }, 3),
      m = llano({ caminos: nueve });
    expect(m.plazas()).toEqual([{ x: X + 1, y: Y + 1 }]);
    m.terreno.set(new Map([[nueve[8], 1]]));
    expect(m.plazas()).toEqual([]);
  });
  it('light a lamp every few squares, beside them', () => {
    const calle = fila(X, Y, 10),
      m = llano({ caminos: calle });
    expect(m.farolas()).toHaveLength(2);
    for (const { x, y, a: dx, b: dy } of m.farolas()) {
      expect(calle).toContain(celda(x, y));
      expect(calle).not.toContain(celda(x + dx, y + dy));
    }
  });
});

describe('the houses', () => {
  it('open their door to the nearest path, and pave the way', () => {
    const m = llano({ casas: [casa(X, Y)], caminos: fila(X - 2, Y + 4, 6) }),
      puerta = m.puertas().get(1)!;
    expect(puerta.lado).toBe('i');
    expect([...puerta.tramo].sort()).toEqual([celda(X, Y + 2), celda(X, Y + 3)].sort());
    expect(m.calles().size).toBe(8);
  });
  it('look for another way when it is cut, and do without it when there is none', () => {
    const m = llano({ casas: [casa(X, Y)], caminos: fila(X, Y + 4, 1) });
    m.terreno.set(new Map(a(3, [celda(X, Y + 3)])));
    expect(m.puertas().get(1)!.tramo.size).toBeGreaterThan(2);
    m.terreno.set(new Map(a(3, [...vuelta(X, Y)])));
    expect(m.puertas().get(1)!.tramo.size).toBe(0);
  });
  it('get stilts over water and over a drop', () => {
    const m = llano({ casas: [casa(X, Y)], alturas: a(-1, [celda(X, Y)]) });
    expect(m.pilotes().get(1)).toBe(10);
    m.terreno.set(new Map(a(2, [celda(X, Y)])));
    expect(m.pilotes().get(1)).toBe(2 * ESCALON);
    m.terreno.set(new Map());
    expect(m.pilotes().size).toBe(0);
  });
});
/** The squares around a house. */
function vuelta(x: number, y: number): number[] {
  const dentro = new Set(bloque({ x, y }, 2));
  return bloque({ x: x - 1, y: y - 1 }, 4).filter((c) => !dentro.has(c));
}

describe('the seeds', () => {
  it('become what the place says', () => {
    const c = celda(X, Y),
      m = llano({ semillas: [c] }),
      que = () => m.plantas().get(c)!;
    m.caminos.set(new Set([c + 1]));
    expect(['flores', 'girasol', 'arbusto']).toContain(que());
    m.terreno.set(new Map([[c + 1, -1]]));
    expect(['sauce', 'junco']).toContain(que());
    m.terreno.set(new Map([[c, -1]]));
    expect(que()).toBe('nenufar');
    m.terreno.set(new Map([[c, 3]]));
    expect(['pino', 'piedra']).toContain(que());
    m.terreno.set(new Map([[c, 4]]));
    expect(que()).toBe('cristal');
  });
  it('are a garden in blocks of two by two, with a fence that has one way in', () => {
    const cuatro = bloque({ x: X, y: Y }, 2),
      m = llano({ semillas: cuatro.slice(0, 3) });
    expect(m.huertos().size).toBe(0);
    m.semillas.set(new Set(cuatro));
    expect(m.huertos().size).toBe(4);
    expect(m.cercas()).toHaveLength(7);
    // The way in is on the side of the path.
    m.caminos.set(new Set([celda(X + 2, Y)]));
    expect(m.cercas()).not.toContainEqual({ x: X + 1, y: Y, a: 1, b: 0 });
  });
  it('wait under a path, a house, a peak and the way of a door', () => {
    const m = llano({ casas: [casa(X, Y)], semillas: [celda(X, Y + 2), celda(X + 5, Y)] });
    expect(m.plantas().size).toBe(2);
    m.caminos.set(new Set(fila(X, Y + 3, 1)));
    expect(m.puertas().get(1)!.tramo).toContain(celda(X, Y + 2));
    expect([...m.plantas().keys()]).toEqual([celda(X + 5, Y)]);
    m.terreno.set(new Map(a(4, bloque({ x: X + 5, y: Y }, 2))));
    expect(m.picos()).toHaveLength(1);
    expect(m.plantas().size).toBe(0);
    m.volver({ ...m.foto(), caminos: new Set(), terreno: new Map() });
    expect(m.plantas().size).toBe(2);
  });
});

describe('the whole world', () => {
  it('goes back to what it was', () => {
    const m = crearMundo(),
      antes = m.foto(),
      plantas = [...m.plantas()];
    m.terreno.set(new Map());
    m.semillas.set(new Set());
    m.volver(antes);
    expect(m.foto()).toEqual(antes);
    expect([...m.plantas()]).toEqual(plantas);
  });
  it('begins with nothing over something else', () => {
    const m = crearMundo();
    for (const c of m.plantas().keys()) {
      expect(m.calles().has(c) || m.ocupadas().has(c) || EN_OBRA.has(c)).toBe(false);
    }
    for (const c of m.calles()) expect(m.ocupadas().has(c)).toBe(false);
  });
  it('begins with every house where the hand could put it again', () => {
    const m = crearMundo(),
      suelos = m.casas().flatMap((h) => bloque(h, 2));
    expect(suelos.filter((c) => !CELDAS.has(c) || EN_OBRA.has(c) || m.caminos().has(c))).toEqual(
      [],
    );
    expect(new Set(suelos).size).toBe(suelos.length);
  });
});

describe('from a point of the screen to a square', () => {
  const alturaDe = (alturas: ReadonlyMap<string, number>) => (x: number, y: number) =>
    alturas.get(`${x},${y}`) ?? 0;
  it('finds the square that is seen there', () => {
    const plano = alturaDe(new Map());
    for (const [x, y] of [
      [0.5, 0.5],
      [3.2, -4.7],
      [-6.9, 2.1],
    ]) {
      const v = mirar(...P(x * U, y * U), plano)!;
      expect([v.x, v.y]).toEqual([Math.floor(x), Math.floor(y)]);
      expect(v.fx).toBeCloseTo(x);
      expect(v.fy).toBeCloseTo(y);
    }
  });
  it('gives the hill, and not the square that it hides', () => {
    const cerro = alturaDe(new Map([['2,2', 4 * ESCALON]]));
    // The top of the hill.
    expect(mirar(...P(2.5 * U, 2.5 * U, 4 * ESCALON), cerro)).toMatchObject({ x: 2, y: 2 });
    // The ground of the square behind it: its middle is covered by the hill.
    expect(mirar(...P(1.5 * U, 1.5 * U), cerro)).toMatchObject({ x: 2, y: 2 });
  });
});
