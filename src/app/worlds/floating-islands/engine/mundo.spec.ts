import { CODIGO } from './avisos';
import { FIJAS, brote } from './derivar';
import { cortarAgua, cortarCamino } from './herramientas/borrar';
import { crearMundo } from './mundo';
import { ALTO, largoDe } from './suelo';
import type { Camino, Golpe } from './tipos';

const tierra = (x: number, y: number, r: number, mas: Partial<Golpe> = {}): Golpe => ({
  puntos: [[x, y, r]],
  signo: 1,
  nivel: 0,
  ...mas,
});
const VACIO = { tierra: [], agua: [], camino: [], casas: [], semillas: [] };

describe('the world', () => {
  it('starts with everything on the ground', () => {
    const m = crearMundo();
    expect(m.plantas().length).toBeGreaterThan(40);
    expect(m.vecinos().length).toBeGreaterThan(3);
    expect(m.cascadas().length).toBeGreaterThan(1);
    for (const f of FIJAS)
      expect(
        m.islas().some(({ caja: c }) => f.x > c.x0 && f.x < c.x1 && f.y > c.y0 && f.y < c.y1),
      ).toBe(true);
  });

  it('joins two islands that touch, and splits one that is bitten through', () => {
    const m = crearMundo({ ...VACIO, tierra: [tierra(-300, 0, 140), tierra(300, 0, 140)] });
    expect(m.islas().length).toBe(2);
    m.tierra.update((l) => [
      ...l,
      {
        puntos: [
          [-300, 0, 90],
          [300, 0, 90],
        ],
        signo: 1,
        nivel: 0,
      },
    ]);
    expect(m.islas().length).toBe(1);
    m.tierra.update((l) => [
      ...l,
      {
        puntos: [
          [0, -300, 60],
          [0, 300, 60],
        ],
        signo: -1,
        nivel: 0,
      },
    ]);
    expect(m.islas().length).toBe(2);
  });

  it('hangs a bridge where a path crosses the void, and leaves a pier where it ends there', () => {
    const m = crearMundo({ ...VACIO, tierra: [tierra(-300, 0, 160), tierra(300, 0, 160)] });
    m.camino.set([
      {
        puntos: [
          [-300, 0],
          [300, 0],
        ],
      },
    ]);
    expect(m.colgantes().map((p) => p.muelle)).toEqual([false]);
    m.camino.set([
      {
        puntos: [
          [-300, 0],
          [-60, 0],
        ],
      },
    ]);
    expect(m.colgantes().map((p) => p.muelle)).toEqual([true]);
  });

  it('lets the water fall when it reaches the edge', () => {
    const m = crearMundo({ ...VACIO, tierra: [tierra(0, 0, 260)] });
    m.agua.set([
      {
        puntos: [
          [0, 0, 34],
          [0, 60, 34],
        ],
      },
    ]);
    expect(m.cascadas()).toEqual([]);
    m.agua.set([
      {
        puntos: [
          [0, 0, 34],
          [0, 300, 34],
        ],
      },
    ]);
    expect(m.cascadas().length).toBe(1);
  });

  it('puts stairs where a path goes up, and lifts what is on a terrace', () => {
    const m = crearMundo({
      ...VACIO,
      tierra: [tierra(0, 0, 420), tierra(0, -120, 150, { nivel: 1 })],
      casas: [{ c: 1, x: 0, y: -140, ancho: 120, pisos: 1, estilo: 'gema' }],
    });
    m.camino.set([
      {
        puntos: [
          [0, 200],
          [0, -60],
        ],
      },
    ]);
    expect(m.escaleras().length).toBe(1);
    expect(m.casasDePie()[0].z).toBe(ALTO);
  });

  it('opens a square with lights where four paths meet', () => {
    const m = crearMundo({ ...VACIO, tierra: [tierra(0, 0, 420)] });
    m.camino.set([
      {
        puntos: [
          [-300, 0],
          [300, 0],
        ],
      },
      {
        puntos: [
          [0, -260],
          [0, 260],
        ],
      },
    ]);
    expect(m.plazas().map((p) => p.brazos)).toEqual([4]);
    expect(m.guirnaldas().length).toBe(1);
  });

  it('chooses the plant by the place where the seed falls', () => {
    const m = crearMundo({
      ...VACIO,
      tierra: [tierra(0, 0, 420)],
      agua: [{ puntos: [[0, 0, 90]] }],
    });
    const de = (x: number, y: number) => brote({ x, y, k: 3 }, m.entorno())?.tipo;
    expect(de(0, 0)).toBe('nenufar');
    expect(de(1900, 0)).toBeUndefined();
    expect(['sauce', 'junco']).toContain(de(118, 0));
  });

  it('goes back to what the hand had written', () => {
    const m = crearMundo(),
      antes = m.foto(),
      colgantes = m.colgantes().length;
    m.tierra.set([]);
    m.camino.set([]);
    m.casas.set([]);
    expect(m.colgantes().length).toBe(0);
    m.volver(antes);
    expect(m.foto()).toEqual(antes);
    expect(m.colgantes().length).toBe(colgantes);
  });
});

describe('the notices', () => {
  it('show what the world really has', () => {
    const m = crearMundo();
    for (const linea of Object.values(CODIGO)) expect(m).toHaveProperty(linea.split(' = ')[0]);
  });
});

describe('the eraser', () => {
  const aqui = { x: 0, y: 0, z: 0 };
  it('cuts a path in two and leaves the ones it does not touch', () => {
    const c: Camino = {
      puntos: [
        [-200, 0],
        [200, 0],
      ],
    };
    expect(cortarCamino(c, aqui, 30).length).toBe(2);
    expect(cortarCamino(c, { ...aqui, y: 90 }, 30)).toEqual([c]);
  });
  it('keeps the width of a river', () => {
    const rio = cortarAgua(
      {
        puntos: [
          [-300, 0, 20],
          [300, 0, 60],
        ],
      },
      aqui,
    );
    expect(rio.length).toBe(2);
    expect(rio[1].puntos.at(-1)![2]).toBeCloseTo(60);
    expect(largoDe(rio[0].puntos)).toBeLessThan(260);
  });
});
