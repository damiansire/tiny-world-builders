import { dibujarCasco } from '../../../drawings/gente';
import { seVe, type Dibujo } from './cosa';
import { crearCosas } from './cosas';
import { P } from './iso';
import { CELDAS, bloque } from './mapa';
import { crearMundo } from './mundo';
import { crearRemache } from './remache';

describe('what is out of the view', () => {
  it('is out with all of its picture, and not only with its foot', () => {
    const m = crearMundo();
    // A house that ends on long stilts: they go down more than any other thing.
    m.casas.set([{ id: 1, x: -9, y: 3, estilo: 'gema', pisos: 3 }]);
    m.terreno.set(new Map(bloque({ x: -9, y: 3 }, 1).map((c) => [c, 4])));
    const cosas = crearCosas(m, crearRemache().cosa).todas();
    expect(Math.max(...cosas.map((o) => o.dibujo.caja[2]))).toBeGreaterThan(150);
    for (const o of cosas) {
      const [x, y] = P(o.x, o.y, o.z),
        [lado, arriba, abajo] = o.dibujo.caja;
      // One unit of each end is still in a view of 800 by 600.
      const vistas = [
        [x + lado - 1, y - 300],
        [x - lado + 1 - 800, y - 300],
        [x - 400, y + abajo - 1],
        [x - 400, y - arriba + 1 - 600],
      ];
      for (const [x0, y0] of vistas)
        expect(seVe(o, { x0, y0, x1: x0 + 800, y1: y0 + 600 })).toBe(true);
      expect(seVe(o, { x0: x + 400, y0: y - 300, x1: x + 1200, y1: y + 300 })).toBe(false);
    }
  });
});

/** How much room is left between a picture and each side of its box. */
function holgura({ caja: [lado, arriba, abajo], dibujar }: Dibujo): readonly number[] {
  const M = 40,
    lienzo = document.createElement('canvas'),
    w = (lienzo.width = Math.ceil(lado + M) * 2),
    h = (lienzo.height = Math.ceil(arriba + abajo + M * 2)),
    c = lienzo.getContext('2d', { willReadFrequently: true })!;
  c.translate(w / 2, arriba + M);
  dibujar(c);
  const { data } = c.getImageData(0, 0, w, h);
  let [x0, y0, x1, y1] = [w, h, 0, 0];
  for (let k = 0; k < w * h; k++) {
    if (data[k * 4 + 3] < 9) continue;
    const x = k % w,
      y = Math.floor(k / w);
    [x0, y0, x1, y1] = [Math.min(x0, x), Math.min(y0, y), Math.max(x1, x + 1), Math.max(y1, y + 1)];
  }
  return [x0 - (w / 2 - lado), y0 - M, w / 2 + lado - x1, arriba + M + abajo - y1];
}
describe('a picture', () => {
  it('is not cut by its box', () => {
    const m = crearMundo(),
      vistos = new Map<string, Dibujo>();
    const mirar = (): void => {
      for (const { dibujo } of crearCosas(m, crearRemache().cosa).todas())
        vistos.set(dibujo.id, dibujo);
    };
    mirar();
    m.semillas.set(new Set(CELDAS));
    mirar();
    m.semillas.set(new Set());
    let id = 1;
    for (const estilo of ['gema', 'hongo', 'taller'] as const)
      for (const pisos of [1, 2, 3])
        for (const alto of [0, 4]) {
          m.casas.set([{ id: id++, x: -9, y: 3, estilo, pisos }]);
          m.terreno.set(new Map(bloque({ x: -9, y: 3 }, 1).map((c) => [c, alto])));
          mirar();
        }
    for (const k of [0, 1, 2, 3, 4])
      vistos.set(`casco${k}`, { id: '', caja: [28, 32, 22], dibujar: (c) => dibujarCasco(c, k) });
    expect(vistos.size).toBeGreaterThan(60);
    const cortados = [...vistos].flatMap(([cual, d]) => {
      const queda = holgura(d);
      // One unit more: in the picture its foot goes to a whole pixel.
      return Math.min(...queda) < 1 ? [`${cual}: ${queda.join(' ')}`] : [];
    });
    expect(cortados).toEqual([]);
  });
});
