import { escalon } from '../../../drawings/pincel';
import { puntaEn } from './apuntar';
import { crearCamara } from './camara';
import { brotar } from './crecer';
import { ALCANCE, crearLagos } from './derivar';
import { crearMundo } from './mundo';
import { OBRAS } from './planeta';
import { casaNueva, ocupado } from './sitio';
import { CP, G, N, NIVEL, O, en, lejos, seVeEn, sueloBajo } from './suelo';
import type { Casa, Escrito, Punto, Trazo } from './tipos';

const VACIO: Escrito = { tierra: [], camino: [], casas: [], semillas: [] };
/** Flat and dry ground with nothing on it, and the same distance from the river as from the lakes. */
const LLANO: Punto = [-250, 130];
const casa = (id: number, [x, y]: Punto, mas: Partial<Casa> = {}): Casa => ({
  id,
  x,
  y,
  estilo: 'gema',
  ancho: 120,
  pisos: 1,
  giro: 0,
  ...mas,
});
/** A straight path, with a point each 23 units as the hand leaves them. */
function recto(id: number, [ax, ay]: Punto, [bx, by]: Punto): Trazo {
  const n = Math.max(2, Math.round(lejos(ax, ay, bx, by) / 23));
  return {
    id,
    puntos: Array.from({ length: n + 1 }, (_, k): Punto => [
      ax + ((bx - ax) * k) / n,
      ay + ((by - ay) * k) / n,
    ]),
  };
}

describe('the garden at the beginning', () => {
  it('has already some of everything', () => {
    const m = crearMundo();
    expect(m.plantas().length).toBeGreaterThan(100);
    expect(m.puentes().length).toBeGreaterThan(1);
    expect(m.vecinos().length).toBeGreaterThan(4);
    expect(m.faroles().length).toBeGreaterThan(8);
  });

  it('has nothing standing on something else', () => {
    const m = crearMundo();

    for (const { x, y } of [...m.plantas(), ...m.faroles()])
      expect(OBRAS.some((o) => lejos(o.x, o.y, x, y) < o.r * 0.7)).toBe(false);
  });
});

describe('the lakes', () => {
  it('are the same object while only dry ground is pulled', () => {
    const m = crearMundo(),
      agua = m.agua(),
      [x, y] = LLANO;
    for (const alto of [12, 60, 110]) {
      m.tierra.set([{ x, y, alto }]);
      expect(m.agua()).toBe(agua);
    }
  });

  it('change with any of the four samples around one that is wet', () => {
    const seco = new Float32Array(N * N).fill(20),
      k = 90 * N + 90;
    seco[k] = NIVEL - 30;
    for (const lado of [1, -1, N, -N]) {
      const lagos = crearLagos(),
        otro = seco.slice();
      otro[k + lado] = 60;
      expect(lagos(seco).orilla.length).toBe(1);
      expect(lagos(otro)).toEqual(crearLagos()(otro));
      expect(lagos(otro)).not.toEqual(lagos(seco));
    }
  });

  it('are the ones of a garden that was always like that', () => {
    const m = crearMundo();
    let s = 7,
      nuevos = 0;
    const azar = (): number => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let vez = 0; vez < 40; vez++) {
      const base = m.tierra(),
        orillas = m.agua().orilla.flat(),
        // Every other time beside some water.
        [ox, oy] = vez % 2 ? orillas[Math.floor(azar() * orillas.length)] : [0, 0],
        lejania = vez % 2 ? 200 : 1300,
        x = ox + (azar() - 0.5) * lejania,
        y = oy + (azar() - 0.5) * lejania,
        hasta = azar() * 190 - 78;
      for (const parte of [0.1, 0.5, 1]) {
        const antes = m.agua();
        m.tierra.set([...base, { x, y, alto: hasta * parte }]);
        expect(m.agua()).toEqual(crearMundo(m.foto()).agua());
        nuevos += Number(m.agua() !== antes);
      }
      if (vez % 3 === 0) m.tierra.set(base);
    }
    expect(nuevos).toBeGreaterThan(30);
    expect(nuevos).toBeLessThan(110);
  });
});

describe('a path that is cut', () => {
  it('keeps the lamps and the squares that are far from the cut', () => {
    const antes = crearMundo();
    for (const { id, puntos } of antes.lineas())
      for (let corte = 12; corte < puntos.length - 12; corte += 9) {
        const m = crearMundo(),
          [cx, cy] = puntos[corte],
          lejano = ({ x, y }: { x: number; y: number }) => lejos(x, y, cx, cy) > 230,
          trozos = [0, corte + 4].map((desde, k) => ({
            id: k ? 90 : id,
            puntos: puntos.slice(desde, k ? undefined : corte - 3),
            resto: { de: id, desde },
          }));
        m.camino.update((l) => l.flatMap((t) => (t.id === id ? trozos : [t])));
        expect(m.faroles().filter(lejano)).toEqual(antes.faroles().filter(lejano));
        expect(m.plazas().filter(lejano)).toEqual(antes.plazas().filter(lejano));
      }
  });
});

describe('the ground', () => {
  it('goes up, and lets the water in when it goes down', () => {
    const m = crearMundo(VACIO),
      [x, y] = LLANO,
      lagos = m.agua().orilla.length,
      antes = en(m.terreno(), x, y);
    m.tierra.set([{ x, y, alto: 90 }]);
    expect(en(m.terreno(), x, y)).toBeGreaterThan(antes + 60);
    expect(m.agua().orilla.length).toBe(lagos);
    m.tierra.set([{ x, y, alto: -78 }]);
    expect(en(m.terreno(), x, y)).toBeLessThan(NIVEL);
    expect(m.agua().orilla.length).toBe(lagos + 1);
  });

  it('does not end in a step: a pull is never stronger than its circle', () => {
    const m = crearMundo(VACIO),
      [x, y] = LLANO,
      antes = m.terreno().slice();
    m.tierra.set([{ x, y, alto: 120 }]);
    m.terreno().forEach((z, k) => {
      const d = lejos(x, y, O + (k % N) * G, O + Math.floor(k / N) * G);
      expect(z - antes[k]).toBeLessThanOrEqual(
        120 * (1 - escalon(ALCANCE * 0.36, ALCANCE, d)) + 1e-3,
      );
    });
  });

  it('does not move under a building', () => {
    const m = crearMundo(VACIO),
      { x, y } = OBRAS[0],
      antes = en(m.terreno(), x, y);
    m.tierra.set([{ x, y, alto: 120 }]);
    expect(en(m.terreno(), x, y)).toBeCloseTo(antes, 1);
  });

  it('is found where it is seen, also over a hill and on the water', () => {
    const m = crearMundo(VACIO),
      z = m.terreno();
    for (const [x, y] of [LLANO, [566, -712], [590, -165], [-880, 180], [325, 500]] as Punto[]) {
      const sy = seVeEn(z, x, y),
        hallado = sueloBajo(z, x, sy);
      expect(seVeEn(z, x, hallado)).toBeCloseTo(sy, 0);
      // What hides it is closer to us.
      expect(hallado).toBeGreaterThan(y - 3);
    }
  });

  it('is asked with a pixel, wherever the camera is', () => {
    const camara = crearCamara(),
      m = crearMundo(VACIO);
    camara.medir(900, 600, 1);
    camara.acercar(1.6, 300, 200, true);
    const { x, sy, y } = puntaEn(camara, m.terreno, 300, 200);
    expect(seVeEn(m.terreno(), x, y)).toBeCloseTo(sy, 0);
  });
});

describe('paths', () => {
  /** From one side of the river to the other one. */
  const SUR: Punto = [90, -80],
    NORTE: Punto = [90, -330];

  it('get a bridge over the water, with both ends on the ground', () => {
    const m = crearMundo({ ...VACIO, camino: [recto(1, SUR, NORTE)] }),
      [p] = m.puentes();
    expect(m.puentes().length).toBe(1);
    expect(p.muelle).toBe(false);
    expect(en(m.terreno(), p.ax, p.ay)).toBeGreaterThan(NIVEL);
    expect(en(m.terreno(), p.bx, p.by)).toBeGreaterThan(NIVEL);
  });

  it('get a pier when they end in the water, whichever way they were drawn', () => {
    const lago: Punto = [325, 500],
      tierra: Punto = [325, 680];
    for (const trazo of [recto(1, tierra, lago), recto(1, lago, tierra)]) {
      const m = crearMundo({ ...VACIO, camino: [trazo] }),
        [p] = m.puentes();
      expect(m.puentes().length).toBe(1);
      expect(p.muelle).toBe(true);
      expect(en(m.terreno(), p.ax, p.ay)).toBeGreaterThan(NIVEL);
      expect(en(m.terreno(), p.bx, p.by)).toBeLessThan(NIVEL);
    }
  });

  it('share a bridge when they go together, and not when they only cross on the water', () => {
    const uno = recto(1, SUR, NORTE),
      alLado = recto(2, [100, -80], [100, -330]),
      cruzado = recto(3, [20, -80], [170, -350]);
    expect(crearMundo({ ...VACIO, camino: [uno, alLado] }).puentes().length).toBe(1);
    expect(crearMundo({ ...VACIO, camino: [uno, cruzado] }).puentes().length).toBe(2);
  });

  it('open a square where three of them meet, but not on the water', () => {
    const [x, y] = LLANO,
      camino = [recto(1, [x - 160, y], [x + 160, y]), recto(2, [x, y], [x, y + 150])],
      m = crearMundo({ ...VACIO, camino });
    expect(m.plazas().length).toBe(1);
    expect(m.plazas()[0].brazos).toBe(3);
    m.tierra.set([{ x, y, alto: -78 }]);
    expect(m.plazas().length).toBe(0);
  });

  it('open a square also where two of them cross as far as they can from their points', () => {
    const [x, y] = LLANO,
      // Each point is 8 from the next one, and one of each two is looked at: here all of them are 8 away.
      camino = [
        recto(1, [x - 160, y], [x + 160, y]),
        recto(2, [x + 8, y - 21 * 8 * CP], [x + 8, y + 19 * 8 * CP]),
      ];
    expect(crearMundo({ ...VACIO, camino }).plazas()).toMatchObject([{ brazos: 4 }]);
  });

  it('do not measure the grass again while a sunken square goes further down', () => {
    const m = crearMundo(VACIO),
      [x, y] = LLANO;
    m.camino.set([recto(1, [x - 200, y], [x + 200, y]), recto(2, [x, y], [x, y - 180])]);
    expect(m.plazas().length).toBe(1);
    m.tierra.set([{ x, y, alto: -60 }]);
    expect(m.plazas().length).toBe(0);
    const pasto = m.pasto();
    m.tierra.set([{ x, y, alto: -70 }]);
    expect(m.pasto()).toBe(pasto);
  });

  it('get steps where they climb', () => {
    const [x, y] = LLANO,
      m = crearMundo({ ...VACIO, camino: [recto(1, [x - 200, y], [x + 200, y])] }),
      antes = m.escalones().length;
    m.tierra.set([{ x, y, alto: 120 }]);
    expect(m.escalones().length).toBeGreaterThan(antes + 4);
  });
});

describe('houses', () => {
  it('make their own ground flat, and have somebody when a path passes by', () => {
    const [x, y] = LLANO,
      m = crearMundo({ ...VACIO, casas: [casa(1, LLANO)] });
    for (const dx of [-40, 0, 40])
      expect(en(m.terreno(), x + dx, y)).toBeCloseTo(en(m.terreno(), x, y), 1);
    expect(m.vecinos()).toEqual([]);
    m.camino.set([recto(1, [x - 200, y + 170], [x + 200, y + 170])]);
    expect(m.vecinos().map((c) => c.id)).toEqual([1]);
  });

  it('stand over the water when there is water', () => {
    const m = crearMundo({ ...VACIO, casas: [casa(1, [325, 500]), casa(2, LLANO)] });
    expect(m.pilotes().map((c) => c.id)).toEqual([1]);
    expect(en(m.terreno(), 325, 500)).toBeLessThan(NIVEL);
  });

  it('slide to the nearest place where they fit, or say why they do not', () => {
    const m = crearMundo({ ...VACIO, casas: [casa(1, LLANO)] }),
      [x, y] = LLANO,
      cerca = casaNueva(m, x + 90, y, 'hongo');
    expect(cerca.no).toBeNull();
    expect(lejos(cerca.casa.x, cerca.casa.y, x, y)).toBeGreaterThan(140);
    expect(casaNueva(m, x, y, 'hongo').casa.id).toBe(2);
    expect(casaNueva(m, 0, 1300, 'hongo').no).toBe('edge');
  });

  it('hang flags to the ones that are close, two strings each', () => {
    const [x, y] = LLANO,
      casas = [0, 1, 2, 3].map((k) => casa(k + 1, [x + k * 160, y])),
      m = crearMundo({ ...VACIO, casas });
    expect(m.guirnaldas().map((g) => g.clave)).toEqual(['g1:2', 'g2:3', 'g3:4']);
  });
});

describe('seeds', () => {
  const que = (m: ReturnType<typeof crearMundo>) => m.plantas().map((p) => p.que);

  it('become what their place says', () => {
    const [x, y] = LLANO,
      m = crearMundo({ ...VACIO, semillas: [{ id: 1, x, y }] }),
      deLlano = que(m)[0];
    expect(['roble', 'manzano', 'dorado']).toContain(deLlano);
    m.tierra.set([{ x, y, alto: 120 }]);
    expect(que(m)).toEqual(['pino']);
    m.tierra.set([{ x, y, alto: -78 }]);
    expect(que(m)).toEqual(['nenufar']);
    m.tierra.set([]);
    m.camino.set([recto(1, [x - 160, y + 50], [x + 160, y + 50])]);
    expect(que(m)).toEqual(['cerezo']);
    // Under the path it waits: when the path goes away, there it is.
    m.camino.set([recto(1, [x - 160, y], [x + 160, y])]);
    expect(que(m)).toEqual([]);
    m.camino.set([]);
    expect(que(m)).toEqual([deLlano]);
  });

  it('are shown in the hand as what they become', () => {
    const m = crearMundo();
    let sembradas = 0;
    for (let x = -900; x <= 900; x += 150)
      for (let y = -900; y <= 900; y += 150) {
        if (ocupado(m, x, y, 0)) continue;
        const semilla = { id: 900, x, y },
          vista = brotar(semilla, m.terreno(), m.pasto(), m.casas(), m.plantas()),
          antes = m.semillas();
        m.semillas.set([...antes, semilla]);
        expect(m.plantas().find((p) => p.id === 900) ?? null).toEqual(vista);
        m.semillas.set(antes);
        sembradas++;
      }
    expect(sembradas).toBeGreaterThan(60);
  });
});

it('goes back to exactly what it was', () => {
  const m = crearMundo(),
    antes = m.foto(),
    z = m.terreno().slice(),
    plantas = m.plantas();
  m.tierra.set([{ x: LLANO[0], y: LLANO[1], alto: 80 }]);
  m.casas.update((l) => [...l, casa(99, LLANO)]);
  m.camino.set([]);
  m.semillas.set([]);
  expect(m.plantas()).toEqual([]);
  m.volver(antes);
  expect(m.terreno()).toEqual(z);
  expect(m.plantas()).toEqual(plantas);
});
