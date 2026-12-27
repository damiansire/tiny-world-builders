import { INICIO } from './inicio';
import { crearMundo } from './mundo';
import { crearNovedades, type Suceso } from './novedades';
import { crearOleada } from './oleada';
import { celdas } from './tablero';
import type { Mano } from './tipos';
import { crearVecinos } from './vecinos';

const PRADO: Mano = { nivel: 1, que: '', estilo: 'gema', pisos: 0, semilla: false },
  CASA: Mano = { ...PRADO, que: 'casa', pisos: 1 };
const vacio = () => crearMundo(INICIO.map(() => PRADO));
/** Pieces of the middle that do not touch each other. */
const sueltas = (cuantas: number): number[] => {
  const out: number[] = [];
  for (const c of celdas)
    if (out.length < cuantas && !c.enElBorde.some(Boolean) && !tocan(c.id, out)) out.push(c.id);
  return out;
};
const tocan = (i: number, otras: readonly number[]): boolean =>
  otras.some((j) => celdas[i].v.some((v) => celdas[j].v.includes(v)));

describe('what is told of the town', () => {
  it('is not told any more when it was erased before its turn', () => {
    const mundo = vacio(),
      oido: Suceso[] = [],
      { comparar, sigue } = crearNovedades(mundo, (que) => !!oido.push(que)),
      [i] = sueltas(1);
    mundo.manos[i].set({ ...CASA, pisos: 3 });
    comparar();
    expect(oido).toContain('torre');
    expect(sigue('torre')).toBe(true);
    mundo.manos[i].set({ ...CASA, pisos: 2 });
    comparar();
    expect(sigue('torre')).toBe(false);
  });

  /** Something is built only in some of those pieces: is it told still? */
  function contarEn(que: Suceso, donde: readonly number[], obra: Mano) {
    const mundo = vacio(),
      cola = new Set<Suceso>(),
      { comparar, sigue } = crearNovedades(mundo, (q) => !cola.has(q) && !!cola.add(q));
    return {
      mundo,
      cola,
      hay: (...son: readonly number[]): boolean => {
        for (const k of donde) mundo.manos[k].set(son.includes(k) ? obra : PRADO);
        comparar();
        return sigue(que);
      },
    };
  }

  it('is told still when only the last one of two was erased', () => {
    const [i, j] = sueltas(2),
      { hay } = contarEn('torre', [i, j], { ...CASA, pisos: 3 });
    expect([hay(i), hay(i, j), hay(i), hay()]).toEqual([true, true, true, false]);
  });

  it('speaks of a garland while one of the new ones is there', () => {
    const [i, j, k] = sueltas(3),
      { mundo, cola, hay } = contarEn('guirnalda', [i, j, k], { ...CASA, pisos: 3 });
    expect([hay(i, j, k), hay(j, k), hay(k)]).toEqual([true, true, false]);
    hay(i, j);
    cola.clear();
    expect([hay(i, j, k), hay(i, j)]).toEqual([true, false]);
    expect(mundo.guirnaldas()).toEqual([[i, j]]);
  });

  it('does not speak of a stair for the one that was there before', () => {
    const [i] = sueltas(1),
      [a, b] = celdas[i].lados,
      { mundo, cola, hay } = contarEn('escalera', [a, b], { ...PRADO, nivel: 2, que: 'camino' });
    mundo.manos[i].set({ ...PRADO, que: 'camino' });
    hay(a);
    cola.clear();
    expect([hay(a, b), hay(a), hay(a, b)]).toEqual([true, false, true]);
  });

  it('speaks of the seed only if there was one: a courtyard has its garden without it', () => {
    const mundo = vacio(),
      oido: Suceso[] = [],
      { comparar } = crearNovedades(mundo, (que) => !!oido.push(que)),
      [i, j] = sueltas(2);
    for (const k of celdas[i].lados) mundo.manos[k].set(CASA);
    comparar();
    expect(mundo.piezas[i].dibujo().brota).toBe('jardin');
    expect(oido).toContain('patio');
    expect(oido).not.toContain('brota');
    mundo.manos[j].set({ ...PRADO, semilla: true });
    comparar();
    expect(oido).toContain('brota');
  });

  it('says that a door moved only when it did, and it looks now at a path', () => {
    const mundo = vacio(),
      oido: Suceso[] = [],
      { comparar } = crearNovedades(mundo, (que) => !!oido.push(que)),
      [i] = sueltas(1);
    mundo.manos[i].set(CASA);
    comparar();
    const { puerta } = mundo.piezas[i].dibujo(),
      otra = celdas[i].frentes.find((k) => k !== puerta) ?? (puerta + 2) % 4;
    oido.length = 0;
    mundo.manos[celdas[i].lados[puerta]].set({ ...PRADO, que: 'camino' });
    comparar();
    expect(oido).not.toContain('puerta');
    mundo.manos[celdas[i].lados[puerta]].set(PRADO);
    comparar();
    mundo.manos[celdas[i].lados[otra]].set({ ...PRADO, que: 'camino' });
    comparar();
    expect(oido.includes('puerta')).toBe(mundo.piezas[i].dibujo().puerta !== puerta);
  });
});

describe('the ships that live in the town', () => {
  const mirar = (mundo: ReturnType<typeof vacio>) => {
    const { vistas, avanzar } = crearOleada(mundo, () => true),
      vecinos = crearVecinos(mundo, vistas, () => false);
    let t = 0;
    const pasa = (): number[] => {
      avanzar(++t);
      for (let k = 0; k < 60; k++) vecinos.mover(0.05, (t += 0.05));
      return vecinos.todos().map((n) => n.quien);
    };
    pasa();
    return { vecinos, pasa };
  };

  it('does not go away because of a house that is built somewhere else', () => {
    const mundo = vacio(),
      { pasa } = mirar(mundo),
      [primera, ...otras] = sueltas(11);
    for (const i of otras) mundo.manos[i].set(CASA);
    const antes = pasa();
    expect(antes.length).toBeGreaterThan(5);
    mundo.manos[primera].set(CASA);
    expect(pasa().slice(0, antes.length)).toEqual(antes);
  });

  it('stays when its roof loses the piece of the chimney', () => {
    const mundo = vacio(),
      { pasa } = mirar(mundo),
      [i] = sueltas(1),
      hilera = [i, celdas[i].lados[1], celdas[celdas[i].lados[1]].lados[1]].filter((j) => j >= 0);
    for (const j of hilera) mundo.manos[j].set(CASA);
    const antes = pasa(),
      [hogar] = mundo.hogares();
    expect(antes.length).toBe(1);
    mundo.manos[hogar].set(PRADO);
    expect(pasa()).toEqual(antes);
  });
});
