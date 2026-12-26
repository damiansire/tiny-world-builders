import { crearCosas } from './cosas';
import { CAJA } from './losa';
import { bloque } from './mapa';
import { crearMundo } from './mundo';
import { crearRelieve } from './relieve';
import { crearRemache } from './remache';
import { crearSuelo } from './suelo';
import { crearTrozos } from './trozos';

/** Chromium does not smooth the clip of an `OffscreenCanvas`, and other browsers may: here it is always smooth. */
function lienzoSuave(width: number, height: number): object {
  const l = Object.assign(document.createElement('canvas'), { width, height });
  return Object.assign(l, { close: () => undefined, transferToImageBitmap: () => l });
}

describe('the pieces of a hill', () => {
  afterEach(() => vi.unstubAllGlobals());

  it.each([0.8, 1.31])('are not seen over the ground that they come from, at %d', (e) => {
    vi.stubGlobal('OffscreenCanvas', function (w: number, h: number) {
      return lienzoSuave(w, h);
    });
    const m = crearMundo();
    m.terreno.update((t) => new Map([...t, ...bloque({ x: -9, y: 5 }, 3).map((c) => [c, 3] as const)])); // prettier-ignore
    const cosas = crearCosas(m, crearRemache().cosa),
      relieve = crearRelieve(m),
      suelo = crearSuelo(m, relieve, cosas.sombras),
      trozos = crearTrozos(suelo, relieve);
    suelo.entero(e);
    expect(cosas.tapas().length).toBeGreaterThan(10);
    let peor = 0;
    for (const tapa of cosas.tapas()) {
      const { img, x, y } = trozos.trozo(tapa),
        { width, height } = img,
        l = Object.assign(document.createElement('canvas'), { width, height }),
        c = l.getContext('2d', { willReadFrequently: true })!,
        pixeles = () => c.getImageData(0, 0, width, height).data;
      c.drawImage(suelo.dibujo, Math.round((CAJA.x0 - x) * e), Math.round((CAJA.y0 - y) * e));
      const antes = pixeles();
      c.drawImage(img, 0, 0);
      const ahora = pixeles();
      for (let k = 0; k < antes.length; k++)
        // What is half transparent over itself is not the same.
        if (antes[k | 3] === 255) peor = Math.max(peor, Math.abs(ahora[k] - antes[k]));
    }
    expect(peor).toBeLessThan(5);
    trozos.vaciar();
    suelo.destruir();
  });
});
