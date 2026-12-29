import { CODIGO } from './avisos';
import { FIJAS, brote } from './derivar';
import { cortarAgua, cortarCamino } from './herramientas/borrar';
import { crearMundo } from './mundo';
import { ALTO, dentro, enCampo, haciaTierra, hash, islaEn, largoDe } from './suelo';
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

  it('has no ground that nobody sees, however much an island is bitten', () => {
    for (let k = 0; k < 40; k++) {
      const donde = (n: number, r: number) => (hash(k, n, 5) - 0.5) * r;
      const bocado = (n: number): Golpe => ({
        puntos: [
          [donde(n, 500), donde(n + 1, 400), 58],
          [donde(n + 2, 500), donde(n + 3, 400), 58],
        ],
        signo: -1,
        nivel: 0,
      });
      const isla = [tierra(0, 0, 230), bocado(1), bocado(5), bocado(9)],
        loma = [tierra(0, 0, 420), tierra(0, 0, 200, { nivel: 1 })],
        m = crearMundo({ ...VACIO, tierra: isla });
      const alto = crearMundo({
        ...VACIO,
        tierra: [...loma, ...isla.slice(1).map((b) => ({ ...b, nivel: 1 as const }))],
      });
      for (let y = -290; y < 300; y += 20)
        for (let x = -290; x < 300; x += 20) {
          if (enCampo(m.suelo().tierra, x, y) > 6)
            expect(islaEn(m.islas(), x, y)).toBeGreaterThanOrEqual(0);
          if (enCampo(alto.suelo().loma, x, y) > 6)
            expect(alto.islas()[0].lomas.some((l) => dentro(l.puntos, x, y))).toBe(true);
        }
    }
  });

  it('has no hole that nobody sees', () => {
    for (let k = 0; k < 40; k++) {
      const hoyo: Golpe = {
        puntos: [[hash(k, 1, 8) * 300 - 150, hash(k, 2, 8) * 300 - 150, 20 + 40 * hash(k, 3, 8)]],
        signo: -1,
        nivel: 0,
      };
      const m = crearMundo({ ...VACIO, tierra: [tierra(0, 0, 300), hoyo] }),
        // The same bite, in a terrace.
        alto = crearMundo({
          ...VACIO,
          tierra: [tierra(0, 0, 420), tierra(0, 0, 300, { nivel: 1 }), { ...hoyo, nivel: 1 }],
        }),
        [isla] = alto.islas();
      for (let y = -200; y <= 200; y += 10)
        for (let x = -200; x <= 200; x += 10) {
          // Near the shore they may differ: the line that is drawn is softer.
          if (enCampo(m.suelo().tierra, x, y) < -9) expect(islaEn(m.islas(), x, y)).toBeLessThan(0);
          const l = enCampo(alto.suelo().loma, x, y);
          if (Math.abs(l) > 9) expect(isla.lomas[0].hoyos.some((h) => dentro(h, x, y))).toBe(l < 0);
        }
    }
  });

  it('has a terrace in the pit of another, and each pit belongs to its own', () => {
    const m = crearMundo({
        ...VACIO,
        tierra: [
          tierra(0, 0, 700),
          tierra(0, 0, 600, { nivel: 1 }),
          tierra(0, 0, 420, { nivel: 1, signo: -1 }),
          tierra(0, 0, 260, { nivel: 1 }),
          tierra(0, 0, 90, { nivel: 1, signo: -1 }),
        ],
      }),
      [isla] = m.islas(),
      [chica, grande] = [...isla.lomas].sort((a, b) => a.area - b.area);
    expect(isla.lomas.length).toBe(2);
    expect([chica.hoyos.length, grande.hoyos.length]).toEqual([1, 1]);
    expect(dentro(chica.hoyos[0], 0, 0)).toBe(true);
    expect(dentro(chica.hoyos[0], 180, 0)).toBe(false);
    expect(dentro(grande.hoyos[0], 340, 0)).toBe(true);
    expect(dentro(grande.hoyos[0], 500, 0)).toBe(false);
  });

  it('lets the water fall into a pit, and takes the stairs down to it', () => {
    const m = crearMundo({
      ...VACIO,
      tierra: [
        tierra(0, 0, 420),
        tierra(0, 0, 330, { nivel: 1 }),
        tierra(0, 0, 190, { nivel: 1, signo: -1 }),
      ],
      agua: [{ puntos: [[0, -270, 34], [0, 0, 34]] }], // prettier-ignore
      camino: [{ puntos: [[100, -270], [100, 0]] }], // prettier-ignore
    });
    const [{ hoyos }] = m.islas()[0].lomas;
    expect(m.cascadas().map((c) => c.z)).toEqual([ALTO]);
    for (const p of m.cascadas()[0].borde) expect(hoyos[0]).toContain(p);
    expect(m.escaleras().length).toBe(1);
  });

  it('hangs no bridge over a hole that nobody sees', () => {
    const camino: Camino[] = [{ puntos: [[-280, -100], [0, -100]] }]; // prettier-ignore
    for (let r = 10; r < 40; r += 2) {
      const m = crearMundo({
        ...VACIO,
        camino,
        tierra: [tierra(0, 0, 330), tierra(-150, -100, r, { signo: -1 })],
      });
      if (m.islas()[0].hoyos.length) continue;
      expect(m.colgantes()).toEqual([]);
      // Under 34 the hand would find an edge to pull there.
      expect(enCampo(m.suelo().tierra, -130, -100)).toBeGreaterThan(34);
    }
  });

  it('knows how far the shore is where a hole was filled', () => {
    const entera = crearMundo({ ...VACIO, tierra: [tierra(0, 0, 300)] });
    let rellenos = 0;
    for (let k = 0; k < 120; k++) {
      const giro = hash(k, 1, 31) * 6.28,
        lejos = 240 + 50 * hash(k, 2, 31),
        x = Math.cos(giro) * lejos,
        y = Math.sin(giro) * lejos,
        antes = enCampo(entera.suelo().tierra, x, y),
        mordida = tierra(x, y, 18, { signo: -1 }),
        campo = crearMundo({ ...VACIO, tierra: [tierra(0, 0, 300), mordida] }).suelo().tierra;
      // Only where the bite left a tiny hole and did not reach the shore.
      if (antes < 22 || antes > 34 || enCampo(campo, x, y) <= 0) continue;
      rellenos++;
      expect(enCampo(campo, x, y)).toBeLessThan(antes + 14);
    }
    expect(rellenos).toBeGreaterThan(4);
  });

  it('keeps the ground of an island that is inside the hole of another', () => {
    const m = crearMundo({
      ...VACIO,
      tierra: [
        tierra(0, 0, 420),
        tierra(0, 0, 260, { signo: -1 }),
        tierra(0, 0, 110),
        {
          puntos: [0, 1, 2, 3, 4, 5, 6, 7, 8].map((a) => [
            Math.cos(a * 0.785) * 340,
            Math.sin(a * 0.785) * 340,
            90,
          ]),
          signo: 1,
          nivel: 1,
        },
      ],
    });
    expect(m.islas().length).toBe(2);
    expect(enCampo(m.suelo().tierra, 0, 0)).toBeGreaterThan(0);
    expect(enCampo(m.suelo().loma, 0, 0)).toBeLessThan(0);
  });

  it('has an edge only where there is ground', () => {
    const isla = tierra(0, 0, 80),
      queda = crearMundo({ ...VACIO, tierra: [isla] }).suelo().tierra,
      nada = crearMundo({ ...VACIO, tierra: [isla, tierra(0, 0, 130, { signo: -1 })] });
    expect(nada.islas()).toEqual([]);
    expect(enCampo(nada.suelo().tierra, 0, 105)).toBeGreaterThan(-44);
    expect(haciaTierra(nada.suelo().tierra, 0, 105)).toBeNull();
    const [dx, dy] = haciaTierra(queda, 0, 105)!;
    expect(dy).toBeLessThan(-4 * Math.abs(dx));

    // The land that was at the left is gone, and the field still slopes up to it.
    const f = crearMundo({
      ...VACIO,
      tierra: [isla, tierra(250, 0, 120), tierra(0, 0, 110, { signo: -1 })],
    }).suelo().tierra;
    expect(enCampo(f, 75, 0)).toBeGreaterThan(enCampo(f, 99, 0));
    expect(haciaTierra(f, 87, 0)![0]).toBeGreaterThan(0);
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
  it('does not move what it leaves, however many times it goes by', () => {
    const waves = Array.from({ length: 40 }, (_, k): [number, number] => [
      k * 15,
      k % 4 < 2 ? 30 : -30,
    ]);
    let left: Camino[] = [{ puntos: waves }];
    for (let x = 0; x < 200; x += 4)
      left = left.flatMap((c) => cortarCamino(c, { ...aqui, x }, 34));
    expect(left.length).toBe(1);
    expect(left[0].puntos.slice(1)).toEqual(waves.slice(1 - left[0].puntos.length));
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
