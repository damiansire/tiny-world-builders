import { crearCosas } from '../../floating-islands/engine/cosas';
import { crearRetratos } from '../../floating-islands/engine/dibujar-cosa';
import type { Camara } from '../../floating-islands/engine/camara';
import { crearPintura, type Hoja, type Pintada } from '../../floating-islands/engine/pintura';
import { K } from '../../floating-islands/engine/suelo';
import type { Caja, Punto } from '../../floating-islands/engine/tipos';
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
function nueva(mundo: Mundo, mas: readonly Faro[] = []) {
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
    islas = crearEncendidas(mundo, talleres, estampas, (o) => retratos.de(o), camara);
  pintura.escala(0.5);
  estampas.escala(0.5);
  const avanzar = (pintadas: readonly Pintada[]): void => {
    const todos = faros().map((suyos, i) => [...suyos, ...mas.filter((f) => f.i === i)]);
    islas.avanzar(pintadas, cosas(), todos, true, true);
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
    /** All the ground, when nobody has lit yet the things that stand on it. */
    soloElSuelo(): void {
      estampas.cuadro(10);
      avanzar(pintura.pintadas());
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
