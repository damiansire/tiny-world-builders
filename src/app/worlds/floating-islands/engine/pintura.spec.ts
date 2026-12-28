import { crearCosas } from './cosas';
import { crearMundo, type Mundo } from './mundo';
import { loQueCambia } from './parche';
import { pintarIsla, type Capa, type Nivel } from './pintar';
import { crearPintura } from './pintura';
import { K } from './suelo';
import type { Camino, Punto } from './tipos';

/** From here, a line of points to the other place. */
const recta = ([ax, ay]: Punto, [bx, by]: Punto, n: number): Punto[] =>
  Array.from({ length: n + 1 }, (_, k) => [ax + ((bx - ax) * k) / n, ay + ((by - ay) * k) / n]);
function nueva(mundo: Mundo) {
  const pintura = crearPintura(
    mundo,
    crearCosas(mundo),
    () => 0,
    () => false,
    () => undefined,
  );
  pintura.escala(0.5);
  return pintura;
}
type Pintura = ReturnType<typeof nueva>;
/** What the hand did is known a moment later. */
async function alDia(p: Pintura): Promise<void> {
  await new Promise((ok) => setTimeout(ok));
  // In one go, however slow the machine is: with less time it rests before it goes on.
  if (p.avanzar(Infinity, 0, 0)) throw new Error('something is left to paint');
}
/** The side of the little squares that are compared: on the edge of a shape one pixel alone can be different. */
const LADO = 4;
/** How many little squares are of another color. */
function distintos(a: Pintura, b: Pintura): number {
  let n = 0;
  a.pintadas().forEach(({ hoja: p }, i) => {
    const { hoja: q } = b.pintadas()[i];
    if (!p || !q || p.cw !== q.cw || p.ch !== q.ch) throw new Error('another size');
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

describe('the pictures of the islands', () => {
  let mundo: Mundo, pintura: Pintura;
  const creadas: Pintura[] = [];
  beforeEach(async () => {
    mundo = crearMundo();
    pintura = nueva(mundo);
    creadas.push(pintura);
    await alDia(pintura);
  });
  afterEach(() => creadas.splice(0).forEach((p) => p.destruir()));
  /** With what the hand did in many steps, each one painted, and all of it at once. */
  async function comprobar(): Promise<void> {
    const deCero = nueva(mundo);
    creadas.push(deCero);
    await alDia(deCero);
    expect(distintos(pintura, deCero)).toBe(0);
  }
  /** Where the middle of the biggest island is. */
  const medio = (): Punto =>
    [...mundo.islas()].sort((a, b) => b.area - a.area)[0].centro.map(Math.round) as Punto;

  it('are the same when a path was painted while it was drawn', async () => {
    const [x, y] = medio(),
      puntos = recta([x - 200, y + 40], [x + 260, y - 60], 24),
      antes = mundo.camino();
    for (let k = 3; k <= puntos.length; k += 3) {
      const suyo: Camino = { puntos: puntos.slice(0, k) };
      mundo.camino.set([...antes, suyo]);
      await alDia(pintura);
    }
    await comprobar();
    mundo.camino.set(antes);
    await alDia(pintura);
    await comprobar();
  });
  it('are the same when a river reached the edge little by little', async () => {
    const [x, y] = medio(),
      antes = mundo.agua();
    for (let k = 1; k <= 16; k++) {
      const puntos = recta([x, y], [x + 420, y + 260], 16)
        .slice(0, k)
        .map(([a, b]) => [a, b, 32] as [number, number, number]);
      mundo.agua.set([...antes, { puntos }]);
      await alDia(pintura);
    }
    await comprobar();
  });
  it('have the same flowers in a patch, where no vine is painted before them', async () => {
    // The end of a line is of whoever paints last: a patch does not paint them all.
    const g = document.createElement('canvas').getContext('2d')!,
      puntas: string[] = [];
    vi.spyOn(g, 'stroke').mockImplementation(() => void puntas.push(g.lineCap));
    const { isla, capa } = [...pintura.pintadas()].sort((a, b) => b.isla.area - a.isla.area)[0],
      [x, y] = [isla.centro[0], isla.centro[1] * K];
    pintarIsla(g, isla, capa, 1, undefined, { x0: x - 200, y0: y - 120, x1: x + 200, y1: y + 120 });
    expect(puntas.length).toBeGreaterThan(0);
    expect(new Set(puntas)).toEqual(new Set(['round']));
  });
  it('are the same when houses and plants came and went', async () => {
    const [x, y] = medio(),
      antes = mundo.foto();
    mundo.casas.update((l) => [
      ...l,
      { c: 901, x: x + 90, y: y + 80, ancho: 90, pisos: 2, estilo: 'taller' },
    ]);
    await alDia(pintura);
    mundo.semillas.update((l) => [...l, { x: x - 120, y: y + 120, k: 77 }]);
    await alDia(pintura);
    await comprobar();
    mundo.volver(antes);
    await alDia(pintura);
    await comprobar();
  });
  it('are painted again when only the deep water is another one', async () => {
    const [x, y] = medio(),
      toque = (r: number, a: number, b: number) => ({
        puntos: [[x + a, y + b, r] as [number, number, number]],
      }),
      // In the middle of the three there is water that is not deep.
      lago = [toque(60, 0, 0), toque(60, 95, 0), toque(60, 47, 82)],
      veces = () => pintura.pintadas().map(({ hoja }) => hoja!.vez);
    mundo.agua.set(lago);
    await alDia(pintura);
    const antes = mundo.orillas(),
      pintadas = veces();
    mundo.agua.set([...lago, toque(32, 47, 27)]);
    await alDia(pintura);
    const { agua, honda } = mundo.orillas();
    expect(agua).toEqual(antes.agua);
    expect(honda).not.toEqual(antes.honda);
    expect(veces()).not.toEqual(pintadas);
    await comprobar();
  });
  it('do not paint again what is far from the hand', async () => {
    const [x, y] = medio(),
      grande = (): number => {
        const [i] = mundo
          .islas()
          .map((s, k) => [s.area, k])
          .sort((a, b) => b[0] - a[0])[0]
          .slice(1);
        return i;
      },
      { hoja } = pintura.pintadas()[grande()],
      g = hoja!.c.getContext('2d')!;
    // A mark in a corner that only somebody who paints all of it would take away.
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = '#ff0000';
    g.fillRect(2, 2, 3, 3);
    mundo.camino.update((l) => [...l, { puntos: recta([x, y], [x + 90, y], 6) }]);
    await alDia(pintura);
    // It is asked to the picture that there is now: another one would not have the mark.
    const ahora = pintura.pintadas()[grande()].hoja!.c.getContext('2d')!;
    expect([...ahora.getImageData(3, 3, 1, 1).data]).toEqual([255, 0, 0, 255]);
  });

  it('leave room for all the width of what changed, and no more than that', () => {
    const nada: Nivel = {
        agua: [],
        honda: [],
        caminos: [],
        plazas: [],
        sombras: [],
        silvestre: [],
      },
      con = (bajo: Partial<Nivel>): Capa => ({
        bajo: { ...nada, ...bajo },
        alto: nada,
        escaleras: [],
      }),
      camino = (n: number): Camino => ({ puntos: recta([0, 0], [20 * n, 0], n) });
    expect(loQueCambia(con({ caminos: [camino(9)] }), con({ caminos: [camino(9)] }), true)).toBe(
      null,
    );
    const crece = loQueCambia(
      con({ caminos: [camino(30)] }),
      con({ caminos: [camino(32)] }),
      true,
    )!;
    // A path is 53 wide, with a round end.
    expect(crece.x1).toBeGreaterThan(640 + 27);
    expect(crece.y1).toBeGreaterThan(27);
    expect(crece.x0).toBeGreaterThan(480);
    const lago = (de: number): Punto[] => [
        [0, 0],
        [100, 0],
        [200, 0],
        [200, de],
        [100, 200],
        [0, 200],
      ],
      orilla = loQueCambia(con({ agua: [lago(200)] }), con({ agua: [lago(260)] }), true)!;
    // The sand of a shore is 25 wide, and the water is painted a little lower.
    expect(orilla.x1).toBeGreaterThan(200 + 13);
    expect(orilla.y1).toBeGreaterThan(260 * K + 13 + 8);
    expect(orilla.x0).toBeGreaterThan(50);
  });
});
