import { en, nivel } from './campo';
import { enCaja } from './lineas';
import { FIJAS, N, planeta } from './pagina';
import { crearMundo } from './mundo';
import { novedades } from './novedades';
import type { Casa, Escrito, Linea, Semilla, Trazo } from './tipos';

/** A page with nothing written, and nothing of what was there in the middle of it. */
const EN_BLANCO: Escrito = { terreno: [], casas: [], camino: [], semillas: [] };
const sube = (r: number, ...puntos: Linea): Trazo => ({ sube: 1, r, puntos });
const baja = (r: number, ...puntos: Linea): Trazo => ({ sube: -1, r, puntos });
/** From side to side, with a point every 40 units. */
const recta = (x0: number, x1: number, z: number): { puntos: Linea } => ({
  puntos: Array.from({ length: Math.round((x1 - x0) / 40) + 1 }, (_, k) => [x0 + k * 40, z]),
});
const casa = (id: number, x: number, z: number, pisos = 1): Casa => ({
  id,
  x,
  z,
  ancho: 130,
  pisos,
  estilo: 'gema',
});
const semillas = (...donde: Linea): Semilla[] => donde.map(([x, z], k) => ({ id: k + 1, x, z }));
/** A river that goes down the page, and a hill two sheets high. */
const RIO = baja(74, [600, 60], [600, 640]),
  LOMA = [sube(150, [-800, 600], [-780, 600]), sube(80, [-800, 600], [-780, 600])];

describe('the world of the book', () => {
  it('starts with all that it can do in sight', () => {
    const m = crearMundo();
    expect(m.puentes().some((b) => !b.muelle)).toBe(true);
    expect(m.escaleras().length).toBeGreaterThan(0);
    expect(m.plazas().filter((p) => p.fuente).length).toBe(1);
    expect(m.cimas().length).toBe(1);
    expect(m.banderines().length).toBeGreaterThan(0);
    expect(m.agua().barcos.length).toBeGreaterThan(0);
    expect(m.plantas().length).toBeGreaterThan(40);
    // Two pieces never share a name: one of them would not be drawn.
    const nombres = m.papel().piezas.map((p) => p.id);
    expect(new Set(nombres).size).toBe(nombres.length);
  });

  it('goes back to exactly what it was', () => {
    const m = crearMundo(),
      antes = m.foto();
    m.terreno.update((l) => [...l, LOMA[0]]);
    m.casas.set([]);
    m.volver(antes);
    expect(m.foto()).toEqual(antes);
    expect(m.casas()).toBe(antes.casas);
  });

  it('reads nothing of the paper while it is flat, and then only what changed', () => {
    const m = crearMundo();
    expect(m.levantado()).not.toBeNull();
    const antes = m.valores();
    m.abierto.set(false);
    expect(m.levantado()).toBeNull();
    m.semillas.update((l) => [...l, { id: 999, x: 0, z: 700 }]);
    m.abierto.set(true);
    expect(m.levantado()).not.toBeNull();
    expect(m.valores().filter((v, k) => v !== antes[k])).toEqual([m.plantas()]);
  });
});

describe('the sheets', () => {
  it('pile up, are cut down to the water, and stop at the edge of the planet', () => {
    const m = crearMundo({ ...EN_BLANCO, terreno: LOMA });
    expect(nivel(m.altura(), -790, 600)).toBe(2);
    expect(nivel(m.altura(), 200, 500)).toBe(0);
    m.terreno.set([baja(74, [200, 500], [240, 500])]);
    expect(nivel(m.altura(), 220, 500)).toBe(-1);
    m.terreno.set(Array.from({ length: 9 }, () => sube(300, [1000, 600], [1300, 600])));
    for (const x of [1000, 1100, 1190, 1250])
      if (planeta(x, 600) < 0) expect(en(m.altura(), x, 600)).toBeLessThan(0);
  });
  it('do not go under a building', () => {
    const [o] = FIJAS,
      m = crearMundo({ ...EN_BLANCO, terreno: [baja(200, [o.x - 200, o.z], [o.x + 200, o.z])] });
    expect(nivel(m.altura(), o.x, o.z)).toBe(0);
  });
  it('take a stroke as long as the hand wants', () => {
    const largo = Array.from({ length: 200 }, (_, k) => [-900 + k * 9, 500] as const),
      m = crearMundo({ ...EN_BLANCO, terreno: [sube(92, ...largo)] });
    for (let k = 0; k < 200; k += 20) expect(nivel(m.altura(), -900 + k * 9, 500)).toBe(1);
    expect(m.altura().length).toBe(N);
  });
  it('make a peak where three are piled over the first one', () => {
    const alta = sube(150, [-300, 600], [-280, 600]),
      m = crearMundo({ ...EN_BLANCO, terreno: [alta, alta] });
    expect(m.cimas()).toEqual([]);
    m.terreno.set([alta, alta, alta]);
    expect(m.cimas().length).toBe(1);
  });
});

describe('a line in a box', () => {
  it('keeps what is inside, and is cut straight at the sides', () => {
    const cuadrado: Linea = [[0, 0], [100, 0], [100, 100], [0, 100]]; // prettier-ignore
    expect(enCaja(cuadrado, [-10, -10, 110, 110])).toEqual(cuadrado);
    expect(enCaja(cuadrado, [200, 0, 300, 100])).toEqual([]);
    const l = enCaja(cuadrado, [50, -10, 200, 40]);
    expect(l.length).toBe(4);
    for (const p of [[50, 0], [100, 0], [100, 40], [50, 40]]) expect(l).toContainEqual(p); // prettier-ignore
  });
});

describe('a path', () => {
  it('is a bridge where it crosses the water, and a pier where it ends in it', () => {
    const m = crearMundo({ ...EN_BLANCO, terreno: [RIO], camino: [recta(400, 800, 500)] });
    expect(m.puentes().map((b) => b.muelle)).toEqual([false]);
    m.camino.set([recta(400, 600, 500)]);
    expect(m.puentes().map((b) => b.muelle)).toEqual([true]);
    m.terreno.set([]);
    expect(m.puentes()).toEqual([]);
  });
  it('shares a bridge only when it has all of its water on it', () => {
    const cruzan = (z: number): number =>
      crearMundo({
        ...EN_BLANCO,
        terreno: [RIO],
        camino: [recta(400, 800, 400), recta(400, 800, z)],
      }).puentes().length;
    expect(cruzan(415)).toBe(1);
    // Nobody walks on the water beside a bridge.
    expect(cruzan(455)).toBe(2);
  });
  it('has a stair in each sheet that it goes up', () => {
    const m = crearMundo({ ...EN_BLANCO, terreno: LOMA, camino: [recta(-790, -390, 600)] }),
      s = m.escaleras();
    expect(s.map((e) => [e.bajo, e.alto])).toEqual([
      [1, 2],
      [0, 1],
    ]);
    // They go up towards the hill.
    for (const e of s) expect(e.dx).toBeLessThan(-0.9);
  });
  it('makes a square where three ways meet, and only one has the fountain', () => {
    const cruce = [
        recta(-500, -100, 600),
        { puntos: [[-300, 600] as const, [-300, 300] as const] },
      ],
      otro = [recta(300, 700, 500), { puntos: [[500, 500] as const, [500, 200] as const] }],
      m = crearMundo({ ...EN_BLANCO, camino: [cruce[0]] });
    expect(m.plazas()).toEqual([]);
    m.camino.set([...cruce, ...otro]);
    expect(m.plazas().map((p) => p.fuente)).toEqual([true, false]);
    // Around each one, its lamps.
    expect(m.faroles().length).toBeGreaterThan(6);
  });

  it('keeps its lamps and its bridges when its other end is erased', () => {
    const largo = recta(-900, 900, 500),
      m = crearMundo({ ...EN_BLANCO, terreno: [RIO], camino: [largo] }),
      lejos = (l: readonly { readonly x: number; readonly z: number }[]) =>
        l.filter((q) => q.x > -500).map(({ x, z }) => [x, z]),
      faroles = lejos(m.faroles()),
      puentes = m.puentes().map((b) => b.puntos);
    expect(faroles.length).toBeGreaterThan(2);
    expect(puentes.length).toBe(1);
    for (const sin of [1, 2, 3]) {
      m.camino.set([{ puntos: largo.puntos.slice(sin) }]);
      expect(lejos(m.faroles())).toEqual(faroles);
      expect(m.puentes().map((b) => b.puntos)).toEqual(puentes);
    }
  });
});

describe('a house', () => {
  it('stands on the highest sheet it touches, and puts legs where there is less', () => {
    const m = crearMundo({ ...EN_BLANCO, terreno: LOMA, casas: [casa(1, 300, 500)] });
    expect(m.fachadas()[0]).toMatchObject({ base: 0, patas: null });
    m.casas.set([casa(1, -640, 600)]);
    const [c] = m.fachadas();
    expect(c.base).toBeGreaterThan(0);
    expect(Math.max(...(c.patas ?? []))).toBeGreaterThan(0);
  });
  it('shares one string of flags to each side, with the nearest', () => {
    const m = crearMundo({
      ...EN_BLANCO,
      casas: [casa(1, -300, 600), casa(2, -100, 600), casa(3, -80, 720), casa(4, 120, 600)],
    });
    const cuerdas = m.banderines().map((g) => [g.de.id, g.a.id]);
    for (const lado of [0, 1]) {
      const usadas = cuerdas.map((c) => c[lado]);
      expect(new Set(usadas).size).toBe(usadas.length);
    }
    expect(cuerdas.length).toBeGreaterThan(1);
  });
  it('keeps its neighbour when another house goes', () => {
    const casas = [casa(1, -500, 600), casa(2, 0, 600), casa(3, 300, 500)],
      m = crearMundo({ ...EN_BLANCO, casas }),
      antes = m.vecinos().map((v) => v.id);
    expect(antes.length).toBe(2);
    m.casas.set([casas[0], casas[2]]);
    expect(m.vecinos().map((v) => v.id)).toEqual(antes);
  });
});

describe('a seed', () => {
  const crece = (mas: Partial<Escrito>, x = 300, z = 500) =>
    crearMundo({ ...EN_BLANCO, ...mas, semillas: semillas([x, z]) })
      .plantas()
      .map((p) => p.planta);

  it('stands up as the place where it fell', () => {
    expect(['arbusto', 'manzano', 'arbol']).toContain(crece({})[0]);
    expect(crece({ terreno: [RIO] }, 600, 400)).toEqual(['nenufar']);
    expect(['sauce', 'junco']).toContain(crece({ terreno: [RIO] }, 700, 400)[0]);
    expect(crece({ terreno: LOMA }, -790, 600)).toEqual(['pino']);
    expect(crece({ camino: [recta(100, 500, 440)] })).toEqual(['cerezo']);
    expect(crece({ casas: [casa(1, 180, 500)] })).toEqual(['flores']);
  });
  it('waits under a path, and comes back', () => {
    const m = crearMundo({
      ...EN_BLANCO,
      semillas: semillas([300, 500]),
      camino: [recta(100, 500, 500)],
    });
    expect(m.plantas()).toEqual([]);
    m.camino.set([]);
    expect(m.plantas().length).toBe(1);
  });
});

describe('the news', () => {
  it('are what there is more of, and not what only moved', () => {
    const m = crearMundo(),
      antes = m.papel(),
      otros = {
        ...antes,
        piezas: antes.piezas.map((p) => ({ ...p, id: p.id + '*', x: p.x + 60 })),
      };
    for (const que of ['tierra', 'camino', 'casa', 'plantar'])
      expect([...novedades(antes, otros, que)]).toEqual([]);
    // Lowering a bit of ground beside a peak makes it another one, and it was already there.
    const { x, z } = antes.piezas.find((p) => p.tipo === 'cima')!;
    m.terreno.update((l) => [...l, baja(74, [x + 150, z], [x + 160, z])]);
    expect([...novedades(antes, m.papel(), 'tierra')]).not.toContain('cima');
  });

  it('are told only after the tool that can have caused them', () => {
    const m = crearMundo({ ...EN_BLANCO, terreno: [RIO] }),
      antes = m.papel();
    m.camino.set([recta(400, 800, 400)]);
    expect([...novedades(antes, m.papel(), 'camino')]).toContain('puente');
    expect([...novedades(antes, m.papel(), 'casa')]).toEqual([]);
  });
});
