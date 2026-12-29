import { ALTO, K } from './suelo';
import { crearMundo } from './mundo';
import type { Escrito, Punto } from './tipos';
import { crearVista } from './vista';

const frames = (n: number) =>
  new Promise<void>((ok) => {
    const f = (): void => void (n-- > 0 ? requestAnimationFrame(f) : ok());
    f();
  });
/** A terrace with a ditch: its front edge hides all the ground that is in it. */
const DITCH: Escrito = {
  ...{ agua: [], camino: [], casas: [], semillas: [] },
  tierra: [
    { puntos: [[0, 0, 620]], signo: 1, nivel: 0 },
    { puntos: [[0, 0, 500]], signo: 1, nivel: 1 },
    { puntos: [[-300, 0, 48], [300, 0, 48]], signo: -1, nivel: 1 }, // prettier-ignore
  ],
};

describe('the view of the islands', () => {
  let end: (() => void)[] = [];
  beforeEach(() => {
    // Nothing floats nor sways: two views are the same picture.
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
  });
  afterEach(() => {
    end.forEach((f) => f());
    end = [];
    vi.unstubAllGlobals();
  });
  /** What a view has in some places of the world, with somebody who walks standing in `quien`. */
  async function look(
    inicio: Escrito,
    quien: Punto,
    places: readonly Punto[],
  ): Promise<number[][]> {
    const stage = document.createElement('div');
    stage.style.cssText = 'position: fixed; inset: 0; width: 1000px; height: 640px';
    document.body.append(stage);
    const vista = crearVista(stage, crearMundo(inicio)),
      [quienAnda] = vista.gente;
    end.push(() => {
      vista.destruir();
      stage.remove();
    });
    [quienAnda.x, quienAnda.y] = quien;
    await frames(3);
    const { cam } = vista.camara,
      { lienzo } = vista,
      e = lienzo.width / 1000,
      g = lienzo.getContext('2d')!;
    return places.map(([x, sy]) => {
      const px = (500 + (x - cam.x) * cam.e) * e,
        py = (320 + (sy - cam.y) * cam.e) * e;
      return [...g.getImageData(Math.round(px), Math.round(py), 1, 1).data];
    });
  }
  /** Places all over a box of the world, as it is seen. */
  const around = (x: number, y0: number, y1: number, side = 46): Punto[] =>
    Array.from({ length: 240 }, (_, k) => [
      x - side + (k % 16) * ((2 * side) / 15),
      y0 + Math.floor(k / 16) * ((y1 - y0) / 14),
    ]);
  const different = (a: number[][], b: number[][]): number =>
    a.filter((p, k) => p.some((v, q) => Math.abs(v - b[k][q]) > 24)).length;
  const AWAY: Punto = [5000, 5000];

  const falls: Escrito = {
      ...DITCH,
      agua: [{ puntos: [[-150, -170, 34], [-150, 10, 34]] }], // prettier-ignore
    },
    tree: Escrito = { ...DITCH, semillas: [{ x: 150, y: 6, k: 3 }] };
  it.each<[que: string, inicio: Escrito, quien: Punto, x: number, seVe: Punto | null]>([
    // Only the shadow is sure to be there: the drawing of Angie is a file that arrives later.
    ['somebody who walks', DITCH, [0, 14], 0, null],
    ['a tree', tree, AWAY, 150, [-ALTO - 60, -ALTO]],
    ['the water that falls', falls, AWAY, -150, [-ALTO - 20, -ALTO + 10]],
  ])('hides behind a terrace the foot of %s', async (_, inicio, quien, x, seVe) => {
    const [isla] = crearMundo(DITCH).islas(),
      [hoyo] = isla.lomas[0].hoyos,
      borde = Math.max(...hoyo.filter(([a]) => Math.abs(a - x) < 60).map(([, y]) => y)) * K - ALTO,
      // The top that is before the ditch, without the grass of its edge, down to where the foot would be.
      top = around(x, borde + 5, borde + ALTO - 6),
      over = seVe ? around(x, ...seVe) : [],
      nobody = await look(DITCH, AWAY, [...top, ...over]),
      now = await look(inicio, quien, [...top, ...over]);
    expect(different(nobody.slice(0, top.length), now.slice(0, top.length))).toBe(0);
    // And the rest of it is there.
    if (seVe)
      expect(different(nobody.slice(top.length), now.slice(top.length))).toBeGreaterThan(20);
  });
});
