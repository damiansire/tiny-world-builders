import { crearCamara } from './camara';
import { crearGiro } from './giro';
import type { Horno } from './horno';
import { crearMundo } from './mundo';
import { crearTallerDePapel } from './papel';
import { crearPiezas } from './piezas';
import { crearPintor } from './pintar-piezas';
import { crearRecortes } from './recortes';
import type { Lienzo } from './tipos';

const ANCHO = 1000,
  ALTO = 640;
/** The first book, open and still. */
async function open(dpr = 1) {
  const camara = crearCamara(() => true),
    papel = crearTallerDePapel(),
    recortes = crearRecortes(papel),
    giro = crearGiro(
      () => 0,
      () => true,
    ),
    pintor = crearPintor(camara, papel, giro, { bordeDe: () => 0 } as unknown as Horno),
    piezas = crearPiezas(
      () => 0,
      recortes,
      () => true,
      () => undefined,
    );
  await vi.waitFor(() => expect(recortes.cargadas()).toBe(4), { timeout: 9000 });
  camara.medir(ANCHO, ALTO, dpr);
  giro.empezar(true);
  giro.acabo();
  papel.aEscala(1);
  piezas.levantar(crearMundo().papel(), null, true);
  const lienzo = document.createElement('canvas');
  lienzo.width = ANCHO * dpr;
  lienzo.height = ALTO * dpr;
  const c = lienzo.getContext('2d', { willReadFrequently: true })!;
  return {
    camara,
    papel,
    pintor,
    piezas: piezas.orden(),
    /** The camera arrives there at once. */
    look(x: number, Z: number): void {
      camara.acercar(Z / camara.meta.Z, ANCHO / 2, ALTO / 2);
      camara.mover((x - camara.meta.x) * Z * 0.88, 0);
      camara.avanzar(1, false);
      camara.avanzar(1, false);
      papel.otroCuadro(999);
    },
    /** Which pixels something paints: how many, and the box around them. */
    ink(paint: (c: Lienzo) => void) {
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.clearRect(0, 0, lienzo.width, lienzo.height);
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      paint(c);
      const { data } = c.getImageData(0, 0, lienzo.width, lienzo.height);
      let [n, x0, y0, x1, y1] = [0, Infinity, Infinity, -Infinity, -Infinity];
      for (let k = 3; k < data.length; k += 4) {
        if (data[k] < 12) continue;
        const x = ((k - 3) / 4) % lienzo.width,
          y = Math.floor((k - 3) / 4 / lienzo.width);
        n++;
        x0 = Math.min(x0, x / dpr);
        y0 = Math.min(y0, y / dpr);
        x1 = Math.max(x1, (x + 1) / dpr);
        y1 = Math.max(y1, (y + 1) / dpr);
      }
      return { n, x0, y0, x1, y1 };
    },
  };
}

describe('a piece that stands', () => {
  it('stays where it unfolded when it is folded in the space of the page', async () => {
    const { camara, pintor, piezas, look, ink } = await open();
    let seen = 0;
    for (const x of [-800, 0, 800]) {
      look(x, 0.8);
      for (const d of piezas) {
        const { pliegue } = d;
        if (!pliegue) continue;
        const live = ink((c) => pliegue(c, camara.pr, camara.cam.Z * 0.9, 1)),
          still = ink((c) => pintor.pieza(c, d));
        if (!live.n) continue;
        seen++;
        for (const side of ['x0', 'y0', 'x1', 'y1'] as const)
          expect(Math.abs(live[side] - still[side]), `${d.p.id} ${side} ${x}`).toBeLessThan(3);
      }
    }
    expect(seen).toBeGreaterThan(8);
  }, 30000);

  it('is inside of its box, with its light', async () => {
    const { pintor, piezas, look, ink } = await open();
    look(0, 0.6);
    for (const d of piezas) {
      const { n, x0, y0, x1, y1 } = ink((c) => pintor.pieza(c, d)),
        [x, y, w, h] = pintor.caja(d);
      if (!n) continue;
      expect(Math.min(x0 - x, y0 - y, x + w - x1, y + h - y1), d.p.id).toBeGreaterThan(-1);
    }
  }, 30000);

  it('is seen behind a hill also when a pixel of the canvas is more than one of the page', async () => {
    const [one, half] = [await open(), await open(0.5)];
    let seen = 0;
    one.look(0, 0.5);
    half.look(0, 0.5);
    one.piezas.forEach((d, k) => {
      if (!d.delante.length) return;
      const { n } = one.ink((c) => one.pintor.pieza(c, d));
      if (n < 200) return;
      seen++;
      const less = half.ink((c) => half.pintor.pieza(c, half.piezas[k]));
      expect((less.n * 4) / n, d.p.id).toBeGreaterThan(0.85);
    });
    expect(seen).toBeGreaterThan(1);
  }, 30000);

  it('is not cut by the edge of its own picture', async () => {
    const { papel, piezas } = await open();
    for (const { p, recorte } of piezas) {
      if (!recorte) continue;
      const { frente } = papel.listo(recorte, true),
        { width: w, height: h } = frente,
        { data } = frente.getContext('2d')!.getImageData(0, 0, w, h);
      let edge = 0;
      for (let x = 0; x < w; x++)
        edge = Math.max(edge, data[x * 4 + 3], data[((h - 1) * w + x) * 4 + 3]);
      for (let y = 0; y < h; y++)
        edge = Math.max(edge, data[y * w * 4 + 3], data[(y * w + w - 1) * 4 + 3]);
      expect(edge, `${p.tipo} ${p.id}`).toBeLessThan(12);
    }
  }, 30000);
});
