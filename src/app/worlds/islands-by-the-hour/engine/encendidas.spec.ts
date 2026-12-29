import { crearCosas } from '../../floating-islands/engine/cosas';
import { crearRetratos } from '../../floating-islands/engine/dibujar-cosa';
import type { Camara } from '../../floating-islands/engine/camara';
import { crearPintura, type Hoja, type Pintada } from '../../floating-islands/engine/pintura';
import { K } from '../../floating-islands/engine/suelo';
import type { Caja, Golpe, Punto } from '../../floating-islands/engine/tipos';
import { crearEncendidas } from './encendidas';
import { crearEstampas } from './estampas';
import { crearFaros, type Faro } from './faros';
import { crearMundo, type Mundo } from './mundo';
import { crearTalleres } from './talleres';

/** From here, a line of points to the other place. */
const recta = ([ax, ay]: Punto, [bx, by]: Punto, n: number): Punto[] =>
  Array.from({ length: n + 1 }, (_, k) => [ax + ((bx - ax) * k) / n, ay + ((by - ay) * k) / n]);
/** The same for all: one of the drawings is a file, and it has to be there from the beginning. */
const retratos = crearRetratos();
/** From so far, all the islands are seen. */
const camara = {
  cam: { x: 0, y: 0, e: 0.1 },
  tamano: () => ({ w: 1000, h: 1000 }),
} as unknown as Camara;

/** All that lights the islands, as in the page. The lamps of `mas` are there besides the ones of the world. */
function nueva(mundo: Mundo, mas: readonly Faro[] = [], desde = camara) {
  const cosas = crearCosas(mundo),
    pintura = crearPintura(
      mundo,
      cosas,
      () => 0,
      () => false,
      () => undefined,
      false,
    ),
    talleres = crearTalleres(),
    estampas = crearEstampas(mundo, talleres),
    faros = crearFaros(mundo, cosas),
    islas = crearEncendidas(mundo, talleres, estampas, (o) => retratos.de(o), desde);
  pintura.escala(0.5);
  estampas.escala(0.5);
  const avanzar = (
    pintadas: readonly Pintada[],
    cuantas: Parameters<typeof islas.avanzar>[4] = 'todas',
  ): void => {
    const todos = faros().map((suyos, i) => [...suyos, ...mas.filter((f) => f.i === i)]);
    islas.avanzar(pintadas, cosas(), todos, true, cuantas);
  };
  let veces = 1e6;
  return {
    async alDia(): Promise<void> {
      await new Promise((ok) => setTimeout(ok));
      // Without a rest, that counts by the clock: all that is left is painted now.
      pintura.avanzar(Infinity, 0, 0);
      estampas.cuadro(1000);
      avanzar(pintura.pintadas());
    },
    escala(e: number): void {
      pintura.escala(e);
      estampas.escala(e);
    },
    /** All the ground, when nobody has lit yet the things that stand on it. */
    soloElSuelo(): void {
      estampas.cuadro(10);
      avanzar(pintura.pintadas());
    },
    /** One frame in which the ground has its turn, or not: the places of the islands that were lit in it. */
    turno(suyo = true): number[] {
      const antes = this.hojas();
      pintura.avanzar(Infinity, 0, 0);
      estampas.cuadro(10);
      estampas.alDia(suyo ? 'ninguna' : 'algunas');
      avanzar(pintura.pintadas(), suyo ? 'algunas' : 'ninguna');
      return this.hojas().flatMap((h, i) => (h === antes[i] ? [] : [i]));
    },
    /** Lights again a box of each island, as if something had been painted there. */
    alumbrar(cajaDe: (de: Hoja) => Caja): void {
      const de = veces++;
      avanzar(
        pintura.pintadas().map((p) => ({
          ...p,
          hoja: { ...p.hoja!, vez: veces, parche: { de, zona: cajaDe(p.hoja!) } },
        })),
      );
    },
    hojas: (): Hoja[] => pintura.pintadas().map((p) => islas.hojaDe(p)!),
    destruir(): void {
      islas.destruir();
      pintura.destruir();
      estampas.vaciar();
      talleres.vaciar();
    },
  };
}
type Todo = ReturnType<typeof nueva>;
/** The side of the little squares that are compared: on the edge of a shape one pixel alone can be different. */
const LADO = 4;
/** How many little squares are of another color. */
function distintos(a: Todo, b: Todo): number {
  let n = 0;
  const otras = b.hojas();
  a.hojas().forEach((p, i) => {
    const q = otras[i];
    if (p.cw !== q.cw || p.ch !== q.ch) throw new Error('another size');
    const w = Math.floor(p.cw / LADO),
      h = Math.floor(p.ch / LADO),
      [u, v] = [p, q].map(({ c, cw, ch }) => {
        const g = new OffscreenCanvas(w, h).getContext('2d')!;
        g.imageSmoothingQuality = 'high';
        g.fillRect(0, 0, w, h);
        g.drawImage(c, 0, 0, cw, ch, 0, 0, w, h);
        return g.getImageData(0, 0, w, h).data;
      });
    for (let k = 0; k < u.length; k++) if (Math.abs(u[k] - v[k]) > 14) n++;
  });
  return n;
}

describe('the light of the islands', () => {
  const creadas: Todo[] = [];
  beforeAll(() => vi.waitUntil(() => retratos.completos(), { timeout: 30_000 }), 40_000);
  afterEach(() => creadas.splice(0).forEach((t) => t.destruir()));

  it.each([10, 18, 22])(
    'at %i stays as it was when any box of it is lit again',
    { timeout: 60_000 },
    async (hora) => {
      const mundo = crearMundo();
      mundo.hora.set(hora);
      const todo = nueva(mundo);
      creadas.push(todo);
      await todo.alDia();
      const pixeles = () =>
        todo.hojas().map(({ c, cw, ch }) => c.getContext('2d')!.getImageData(0, 0, cw, ch).data);
      // The first one of these is lit whole: it does not come from the one that there was.
      todo.alumbrar(({ x, y, w, h }) => ({ x0: x, y0: y, x1: x + w, y1: y + h }));
      const antes = pixeles();
      let s = 7;
      const azar = (): number => (s = (s * 16807) % 2147483647) / 2147483647;
      for (let k = 0; k < 400; k++)
        todo.alumbrar(({ x, y, w, h }) => {
          const [x0, y0] = [x + azar() * w * 0.9, y + azar() * h * 0.9];
          return { x0, y0, x1: x0 + 20 + azar() * 150, y1: y0 + 20 + azar() * 110 };
        });
      let otros = 0;
      pixeles().forEach((d, i) => {
        for (let q = 0; q < d.length; q++) if (Math.abs(d[q] - antes[i][q]) > 4) otros++;
      });
      // A handful of them is how an edge is rounded. What is left out of a box is seen at its border, and it is more.
      expect(otros).toBeLessThan(20);
    },
  );

  /** In the morning, when the sun goes down and with the lamps on. */
  it.each([10, 18, 22])('at %i is the same in parts and all at once', async (hora) => {
    const mundo = crearMundo();
    mundo.hora.set(hora);
    const todo = nueva(mundo);
    creadas.push(todo);
    const comprobar = async (): Promise<void> => {
      const deCero = nueva(mundo);
      creadas.push(deCero);
      await deCero.alDia();
      expect(distintos(todo, deCero)).toBe(0);
    };
    await todo.alDia();
    const [x, y] = [...mundo.islas()].sort((a, b) => b.area - a.area)[0].centro.map(Math.round),
      antes = mundo.foto();
    const rio = recta([x - 40, y], [x + 420, y + 260], 12);
    for (let k = 2; k <= rio.length; k += 2) {
      mundo.agua.update((l) => [
        ...l.slice(0, antes.agua.length),
        { puntos: rio.slice(0, k).map(([a, b]) => [a, b, 32] as [number, number, number]) },
      ]);
      await todo.alDia();
    }
    await comprobar();
    // What stands beside the water leaves a shadow, and it is seen in it.
    mundo.casas.update((l) => [
      ...l,
      { c: 901, x: x + 60, y: y - 40, ancho: 90, pisos: 2, estilo: 'taller' },
    ]);
    await todo.alDia();
    await comprobar();
    mundo.semillas.update((l) => [...l, { x: x - 120, y: y + 120, k: 77 }]);
    await todo.alDia();
    const senda = recta([x - 200, y + 70], [x + 220, y - 90], 20);
    for (let k = 3; k <= senda.length; k += 6) {
      mundo.camino.update((l) => [
        ...l.slice(0, antes.camino.length),
        { puntos: senda.slice(0, k) },
      ]);
      await todo.alDia();
    }
    await comprobar();
    mundo.volver(antes);
    await todo.alDia();
    await comprobar();
  });

  it.each([10, 18, 22])('at %i is the same in parts when there is a pit', async (hora) => {
    const golpe = (y: number, r: number, nivel: 0 | 1, signo: 1 | -1 = 1): Golpe => ({
        puntos: [[0, y, r]],
        nivel,
        signo,
      }),
      mundo = crearMundo({
        ...{ agua: [], camino: [], casas: [], semillas: [] },
        tierra: [golpe(0, 520, 0), golpe(0, 420, 1), golpe(0, 260, 1, -1), golpe(90, 110, 1)],
      });
    mundo.hora.set(hora);
    const todo = nueva(mundo),
      deCero = nueva(mundo);
    creadas.push(todo, deCero);
    await todo.alDia();
    const senda = recta([-140, -390], [-150, 380], 24);
    for (let k = 4; k <= senda.length; k += 5) {
      mundo.camino.set([{ puntos: senda.slice(0, k) }]);
      await todo.alDia();
    }
    // On the ground of the pit, on the terrace that is in it, and on the one around.
    for (const [x, y] of [
      [150, -60],
      [0, 90],
      [-340, 40],
    ]) {
      mundo.semillas.update((l) => [...l, { x, y, k: x + y }]);
      await todo.alDia();
    }
    expect(mundo.plantas().map((p) => p.z)).toEqual([0, 60, 60]);
    await deCero.alDia();
    expect(distintos(todo, deCero)).toBe(0);
  });

  it('has the light of the rock on the wall of a pit, and its shadow on the ground', async () => {
    const golpe = (r: number, nivel: 0 | 1, signo: 1 | -1 = 1): Golpe => ({
        puntos: [[0, 0, r]],
        nivel,
        signo,
      }),
      mundo = crearMundo({
        ...{ agua: [], camino: [], casas: [], semillas: [] },
        tierra: [golpe(520, 0), golpe(420, 1), golpe(280, 1, -1)],
      }),
      todo = nueva(mundo),
      [{ hoyos, puntos }] = mundo.islas()[0].lomas;
    mundo.hora.set(18);
    creadas.push(todo);
    await todo.alDia();
    const { c, x, y, cw, w } = todo.hojas()[0],
      /** How much red, green and blue there is in a place, and how much of it is red. */
      color = (py: number, z: number) => {
        const e = cw / w,
          g = new OffscreenCanvas(1, 1).getContext('2d')!;
        g.drawImage(c, (0 - x) * e - 14, (py * K - z - y) * e - 2, 28, 4, 0, 0, 1, 1);
        const [r, v, a] = g.getImageData(0, 0, 1, 1).data;
        return { claro: r + v + a, rojo: r / (r + v + a) };
      },
      enMedio = ([px]: Punto) => Math.abs(px) < 20,
      atras = Math.min(...hoyos[0].filter(enMedio).map((p) => p[1])),
      delante = Math.max(...puntos.filter(enMedio).map((p) => p[1]));
    // As the wall of the same terrace that looks at us from outside.
    const [dentro, fuera] = [atras, delante].map((py) => color(py, 20));
    expect(Math.abs(dentro.claro - fuera.claro)).toBeLessThan(90);
    expect(Math.abs(dentro.rojo - fuera.rojo)).toBeLessThan(0.03);
    // At its foot the sun, that is behind, does not arrive.
    expect(color(atras + 30, 0).claro).toBeLessThan(color(atras + 170, 0).claro * 0.85);
  });

  it('has the light of the grass on a top, also with the wall of another terrace behind it', async () => {
    const golpe = (y: number, r: number, nivel: 0 | 1, signo: 1 | -1 = 1): Golpe => ({
        puntos: [[0, y, r]],
        nivel,
        signo,
      }),
      sin = [golpe(0, 560, 0), golpe(0, 420, 1), golpe(150, 250, 1, -1)],
      delante = (l: readonly Punto[]) =>
        Math.max(...l.filter(([x]) => Math.abs(x) < 30).map((p) => p[1])),
      [{ hoyos, puntos }] = crearMundo({
        ...{ tierra: sin, agua: [], camino: [], casas: [], semillas: [] },
      }).islas()[0].lomas,
      // In the middle of the narrow top that is before the pit.
      y = (delante(hoyos[0]) + delante(puntos)) / 2,
      [a, b] = await Promise.all(
        // As far towards us as it fits, one stands in the pit.
        [sin, [...sin, golpe(280, 90, 1)]].map(async (tierra) => {
          const mundo = crearMundo({ tierra, agua: [], camino: [], casas: [], semillas: [] }),
            todo = nueva(mundo);
          mundo.hora.set(18);
          creadas.push(todo);
          await todo.alDia();
          const { c, x: hx, y: hy, cw, w } = todo.hojas()[0],
            g = new OffscreenCanvas(1, 1).getContext('2d')!,
            e = cw / w;
          g.drawImage(c, (0 - hx) * e - 10, (y * K - 60 - hy) * e - 1, 20, 2, 0, 0, 1, 1);
          return [...g.getImageData(0, 0, 1, 1).data];
        }),
      );
    a.forEach((v, k) => expect(Math.abs(v - b[k])).toBeLessThan(10));
  });

  it.each([10, 18, 22])('at %i the bottom of a pit has the light of the ground', async (hora) => {
    const golpe = (r: number, nivel: 0 | 1, signo: 1 | -1 = 1): Golpe => ({
        puntos: [[0, 0, r]],
        nivel,
        signo,
      }),
      llano = [golpe(520, 0)],
      [conPozo, sin] = await Promise.all(
        [[...llano, golpe(420, 1), golpe(280, 1, -1)], llano].map(async (tierra) => {
          const mundo = crearMundo({ tierra, agua: [], camino: [], casas: [], semillas: [] }),
            todo = nueva(mundo);
          mundo.hora.set(hora);
          creadas.push(todo);
          await todo.alDia();
          return todo.hojas()[0];
        }),
      ),
      color = ({ c, x, y, cw, w }: Hoja, px: number, py: number): number[] => {
        const e = cw / w,
          g = new OffscreenCanvas(1, 1).getContext('2d')!;
        g.drawImage(c, (px - x) * e - 5, (py * K - y) * e - 3, 10, 6, 0, 0, 1, 1);
        return [...g.getImageData(0, 0, 1, 1).data];
      };
    // Far from the shadow of the wall.
    for (const [x, y] of [
      [-90, 20],
      [90, 20],
      [0, 80],
    ])
      // prettier-ignore
      color(conPozo, x, y).forEach((v, k) =>
        expect(Math.abs(v - color(sin, x, y)[k])).toBeLessThan(12),
      );
  });

  it('gives the first turns to the islands that are seen', async () => {
    const mundo = crearMundo(),
      lejos = nueva(mundo);
    creadas.push(lejos);
    await lejos.alDia();
    const LADO_DE_LA_VISTA = 300,
      sitios = lejos.hojas().map(({ x, y, w, h }) => ({ x: x + w / 2, y: y + h / 2, w, h })),
      /** The ones that are at less than this from a view with its middle there. */
      cercaDe = (cam: { x: number; y: number }, ladea: number, sube: number): boolean[] =>
        sitios.map(
          (s) =>
            Math.abs(s.x - cam.x) < (s.w + LADO_DE_LA_VISTA) / 2 + ladea &&
            Math.abs(s.y - cam.y) < (s.h + LADO_DE_LA_VISTA) / 2 + sube,
        );
    // A place from where some are seen, and another one is just out of the view, but it is lit too.
    const cam = Array.from({ length: 900 }, (_, k) => ({
      x: ((k % 30) - 15) * 100,
      y: (Math.floor(k / 30) - 15) * 100,
      e: 1,
    })).find((c) => {
      const vistas = cercaDe(c, 9, 319),
        alLado = cercaDe(c, 158, 418);
      return vistas.includes(true) && alLado.some((si, i) => si && !cercaDe(c, 12, 322)[i]);
    })!;
    const todo = nueva(mundo, [], {
        cam,
        tamano: () => ({ w: LADO_DE_LA_VISTA, h: LADO_DE_LA_VISTA }),
      } as unknown as Camara),
      vistas = cercaDe(cam, 10, 320);
    creadas.push(todo);
    // The one at the side was seen a moment ago.
    await todo.alDia();
    for (let k = 1; k <= 12; k++) {
      mundo.hora.set(17 + k / 20);
      const ahora = todo.turno();
      expect(ahora.length).toBeGreaterThan(0);
      expect(ahora.filter((i) => !vistas[i])).toEqual([]);
    }
  });

  it('has on its terraces the shadow of what stands on them', async () => {
    const mundo = crearMundo();
    mundo.hora.set(17);
    const i = mundo.islas().findIndex((s) => s.lomas.length),
      { x0, y0, x1, y1 } = mundo.islas()[i].lomas[0].caja,
      sin = nueva(mundo);
    creadas.push(sin);
    await sin.alDia();
    const vacia = sin.hojas()[i].c,
      copia = new OffscreenCanvas(vacia.width, vacia.height);
    copia.getContext('2d')!.drawImage(vacia, 0, 0);
    mundo.casas.update((l) => [
      ...l,
      { c: 902, x: (x0 + x1) / 2, y: (y0 + y1) / 2, ancho: 90, pisos: 2, estilo: 'taller' },
    ]);
    await sin.alDia();
    const { c, cw, ch } = sin.hojas()[i],
      [a, b] = [copia, c].map((q) => {
        const g = new OffscreenCanvas(cw, ch).getContext('2d')!;
        g.drawImage(q, 0, 0);
        return g.getImageData(0, 0, cw, ch).data;
      });
    // Darker, and not of another color only: the ground around a new house can change too.
    const oscuros = a.filter((v, k) => k % 4 === 0 && v - b[k] > 25).length;
    expect(oscuros).toBeGreaterThan(300);
  });

  it('has in its water the light of now, also when the things are late', async () => {
    const mundo = crearMundo(),
      todo = nueva(mundo),
      deCero = nueva(mundo);
    creadas.push(todo, deCero);
    mundo.hora.set(12);
    await todo.alDia();
    mundo.hora.set(20.5);
    todo.soloElSuelo();
    await deCero.alDia();
    expect(distintos(todo, deCero)).toBe(0);
  });

  it('leaves nothing of a bigger island beside a smaller one', async () => {
    const todo = nueva(crearMundo());
    creadas.push(todo);
    await todo.alDia();
    const antes = todo.hojas().map(({ c }) => c);
    // Seen from a bit further away: it is lit on the same canvas.
    todo.escala(0.45);
    await todo.alDia();
    const hojas = todo.hojas();
    expect(hojas.some(({ c }, i) => c === antes[i])).toBe(true);
    let restos = 0;
    for (const { c, cw, ch } of hojas) {
      const g = c.getContext('2d')!;
      // When it is stamped moved or bigger, the pixels beside its edge are looked at too.
      for (const d of [g.getImageData(cw, 0, 1, ch + 1).data, g.getImageData(0, ch, cw, 1).data])
        restos += d.filter((v, k) => k % 4 === 3 && v > 0).length;
    }
    expect(restos).toBe(0);
  });

  it('gives each island its turn while the hour does not stop', async () => {
    const mundo = crearMundo(),
      todo = nueva(mundo);
    creadas.push(todo);
    mundo.hora.set(17);
    await todo.alDia();
    const mide = todo.hojas().map(({ cw, ch }) => cw * ch),
      espera = mide.map(() => 0);
    expect(mide.length).toBeGreaterThan(3);
    for (let k = 1; k <= 24; k++) {
      mundo.hora.set(17 + k / 20);
      expect(todo.turno(false)).toEqual([]);
      const ahora = todo.turno();
      expect(ahora.length).toBeGreaterThan(0);
      expect(ahora.reduce((s, i) => s + mide[i], 0)).toBeLessThanOrEqual(Math.max(...mide));
      espera.forEach((n, i) => (espera[i] = ahora.includes(i) ? 0 : n + 1));
      expect(Math.max(...espera)).toBeLessThan(mide.length);
    }
    // What the hand does, waits for nobody.
    const grande = mide.indexOf(Math.max(...mide)),
      [x, y] = mundo.islas()[grande].centro;
    mundo.camino.update((l) => [...l, { puntos: recta([x - 200, y + 70], [x + 220, y - 90], 20) }]);
    await new Promise((ok) => setTimeout(ok));
    expect(todo.turno(false)).toContain(grande);
    // It stops, and soon all of them have the light of now.
    await vi.waitUntil(() => !todo.turno().length);
    expect(todo.turno()).toEqual([]);
    const deCero = nueva(mundo);
    creadas.push(deCero);
    await deCero.alDia();
    expect(distintos(todo, deCero)).toBe(0);
  });

  it.each([
    ['on the grass', [-150, -60], [-60, 200]],
    ['beside the river', [200, 25], [140, 0]],
  ] as const)('has the light of a lamp %s that was not there', async (_, [dx, dy], [sx, sy]) => {
    const mundo = crearMundo();
    mundo.hora.set(22);
    const isla = [...mundo.islas()].sort((a, b) => b.area - a.area)[0],
      [x, y] = isla.centro.map(Math.round);
    mundo.agua.update((l) => [
      ...l,
      {
        puntos: recta([x - 40, y], [x + 420, y + 260], 12).map(
          ([a, b]) => [a, b, 32] as [number, number, number],
        ),
      },
    ]);
    const lamparas: Faro[] = [],
      todo = nueva(mundo, lamparas),
      deCero = nueva(mundo, lamparas);
    creadas.push(todo, deCero);
    await todo.alDia();
    lamparas.push({
      ...{ i: mundo.islas().indexOf(isla), x: x + dx, y: y + dy, sy: (y + dy) * K, z: 0 },
      ...{ r: 40, a: 1, color: [255, 196, 110], tono: '#ffca6e' },
      ...{ alto: 76, halo: 62, suave: 0.85, fase: 0 },
    });
    // What makes the island be lit again is not in front of the lamp that is beside the river.
    mundo.semillas.update((l) => [...l, { x: x + sx, y: y + sy, k: 77 }]);
    await todo.alDia();
    await deCero.alDia();
    expect(distintos(todo, deCero)).toBe(0);
  });
});
