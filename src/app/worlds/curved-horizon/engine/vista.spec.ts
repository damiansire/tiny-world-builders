import { NADIE } from './a-la-vista';
import { ALZA, C, N, celda } from './mapa';
import { crearMundo } from './mundo';
import type { Escrito } from './tipos';
import { crearVista } from './vista';

type Caja = readonly [i0: number, j0: number, i1: number, j1: number];
const caja = ([i0, j0, i1, j1]: Caja, x = 1): Uint8Array => {
  const m = new Uint8Array(N);
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) m[celda(i, j)] = x;
  return m;
};
const nada = caja([0, 0, -1, -1]);
const cuadro = () => new Promise((ok) => requestAnimationFrame(ok));

describe('the view of the horizon', () => {
  let stage: HTMLElement, vista: ReturnType<typeof crearVista>;
  /** The world with this, as it is seen from the first place. */
  async function ver(escrito: Partial<Escrito>): Promise<ReturnType<typeof crearMundo>> {
    const mundo = crearMundo({
      tierra: new Int8Array(N),
      fuentes: nada,
      camino: nada,
      casas: [],
      semillas: [],
      ...escrito,
    });
    vista = crearVista(stage, mundo);
    vista.giro.llegar();
    for (let k = 0; k < 4; k++) await cuadro();
    return mundo;
  }
  beforeEach(() => {
    stage = document.createElement('div');
    stage.style.cssText = 'position: fixed; inset: 0; width: 1000px; height: 640px';
    document.body.append(stage);
  });
  afterEach(() => {
    vista.destruir();
    stage.remove();
  });

  it('never hides a waterfall behind the terrace that it falls from', async () => {
    const mundo = await ver({
      tierra: Int8Array.from(caja([24, 10, 29, 18])),
      fuentes: caja([28, 12, 31, 14]),
    });
    expect(mundo.cascadas().map(({ d, n }) => [d, n])).toEqual([[0, 3]]);
    const suya = vista.aLaVista.lista.filter((o) => o.alto === ALZA + 44);
    expect(suya.map((o) => o.en.tapa)).toEqual([NADIE]);
  });

  it('hides a long pier behind the hill that is in front of it', async () => {
    const pilar = async (largo: number): Promise<number> => {
      const mundo = await ver({
        tierra: Int8Array.from(caja([27, 10, 33, 11], 3)),
        fuentes: caja([30, 12, 30, 11 + largo]),
        camino: caja([30, 12, 30, 12 + largo]),
      });
      expect(mundo.puentes().map((q) => q.tipo)).toEqual(['muelle']);
      const [suyo] = vista.aLaVista.lista.filter((o) => o.hondo === largo);
      return suyo.en.tapa;
    };
    expect(await pilar(1)).toBeLessThan(NADIE);
    vista.destruir();
    expect(await pilar(6)).toBeLessThan(NADIE);
  });

  it('goes on with a bridge while some of it is this side of the horizon', async () => {
    const mundo = await ver({ fuentes: caja([27, 14, 33, 19]), camino: caja([30, 12, 30, 21]) }),
      { cam, bordeEn } = vista.camara,
      suyo = () => vista.aLaVista.lista.find((o) => o.hondo === 6),
      [q] = mundo.puentes();
    expect(q.tipo).toBe('v');
    // Little by little, until all of it has gone.
    let asomo = 0;
    for (let k = 0; k < 400 && bordeEn(cam.u) > q.j0 * C - 30; k++) {
      vista.giro.mover(0, 12);
      await cuadro();
      const o = suyo();
      if (bordeEn(cam.u) < q.j0 * C + 20) continue;
      expect(o && (o.en.d <= 0 || o.en.asoma)).toBe(true);
      if (o?.en.asoma) asomo++;
    }
    expect(asomo).toBeGreaterThan(5);
  });

  it('leaves Angie on the ground at the side of a bridge, and lifts her on it', async () => {
    await ver({ fuentes: caja([27, 14, 33, 16]), camino: caja([24, 15, 36, 15]) });
    const [angie] = vista.gente.todos(),
      alto = (i: number, j: number): number => {
        angie.u = (i + 0.5) * C;
        angie.v = (j + 0.5) * C;
        vista.gente.andar(0, 0);
        return angie.h;
      };
    expect(alto(30, 15)).toBeGreaterThan(10);
    expect(alto(30, 14)).toBe(0);
    expect(alto(30, 16)).toBe(0);
  });

  it('keeps the bunting of a wide square while some of it is in sight', async () => {
    const mundo = await ver({ camino: caja([24, 14, 33, 18]) }),
      { cam } = vista.camara,
      [p] = mundo.plazas(),
      suyo = () => vista.aLaVista.lista.some((o) => o.v === (p.j1 + 1) * C - 5);
    expect(p.i1 - p.i0).toBeGreaterThan(6);
    for (let k = 0; k < 400 && cam.u - cam.uMedio < (p.i1 + 1) * C; k++) {
      expect(suyo()).toBe(true);
      vista.giro.mover(12, 0);
      await cuadro();
    }
    expect(cam.u - cam.uMedio).toBeGreaterThan(((p.i0 + p.i1) / 2) * C + 130);
  });

  it('brings Angie back when the path under her goes away', async () => {
    const mundo = await ver({ camino: caja([20, 12, 38, 12]) }),
      [angie] = vista.gente.todos(),
      pisa = () => mundo.camino()[celda(Math.floor(angie.u / C), Math.floor(angie.v / C))];
    angie.u = 29.5 * C;
    angie.v = 12.5 * C;
    vista.gente.andar(0.05, 0);
    mundo.camino.update((m) => m.map((x, c) => (c === celda(29, 12) ? 0 : x)));
    expect(pisa()).toBe(0);
    let t = 0;
    for (; t < 12 && !pisa(); t += 0.05) vista.gente.andar(0.05, t);
    expect(t).toBeLessThan(12);
  });

  it('paints the same when it keeps the ground that did not change', async () => {
    const calma = vi
      .spyOn(window, 'matchMedia')
      .mockReturnValue({ matches: true } as MediaQueryList);
    try {
      const alta = caja([24, 14, 28, 17]),
        mundo = await ver({
          tierra: Int8Array.from(alta),
          fuentes: caja([31, 12, 33, 13]),
          camino: caja([20, 11, 22, 11]),
          semillas: [{ id: 1, u: 34 * C, v: 16 * C }] as unknown as Escrito['semillas'],
        });
      /** The plain, and all that is over it. */
      const pixeles = (): Uint8ClampedArray[] =>
        [...stage.querySelectorAll('canvas')]
          .slice(2, 4)
          .map((c) => c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data);
      const esperar = async (n: number): Promise<void> => {
        for (let k = 0; k < n; k++) await cuadro();
      };
      await esperar(6);
      /** As it is now, and as somebody who has just arrived sees it. */
      const comprobar = async (): Promise<void> => {
        await esperar(6);
        const depoco = pixeles(),
          suya = vista,
          escena = stage;
        stage = escena.cloneNode() as HTMLElement;
        escena.after(stage);
        vista = crearVista(stage, mundo);
        vista.giro.llegar();
        await esperar(90);
        const deUna = pixeles();
        vista.destruir();
        stage.remove();
        [stage, vista] = [escena, suya];
        depoco.forEach((a, q) => {
          const otros = a.reduce((n, x, k) => n + (Math.abs(x - deUna[q][k]) > 24 ? 1 : 0), 0);
          expect(otros).toBeLessThan(150);
        });
      };
      const cambiar = (que: 'camino' | 'fuentes', i: number, j: number): void =>
        mundo[que].update((m) => m.map((x, c) => (c === celda(i, j) ? 1 : x)));
      await esperar(90);
      // On the plain, on the terrace, and water that falls from it.
      for (let i = 23; i < 31; i++) {
        cambiar('camino', i, 11);
        await esperar(1);
      }
      await comprobar();
      cambiar('camino', 26, 15);
      await comprobar();
      cambiar('fuentes', 25, 14);
      await comprobar();
    } finally {
      calma.mockRestore();
    }
  });
});
