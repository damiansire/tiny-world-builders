import { crearAire } from './aire';
import { crearCamara } from './camara';
import type { Dibujos } from './dibujos';
import { R, hacia, unidad } from './esfera';
import type { Hojas } from './hojas';
import type { Tiempos } from './tiempos';

/** Straight over a place, from so high that the whole planet is on the screen, with some sky all around. */
function desdeArriba() {
  const camara = crearCamara(),
    { cam } = camara,
    u = unidad([0.2, 0.5, 1]);
  Object.assign(cam, { W: 1600, H: 900, foco: 800, cx: 800, cy: 450, alto: 5400 });
  Object.assign(cam, { cab: Math.PI / 2 - 0.02, u, f: hacia(u, [0, 1, 0]) });
  camara.armar();
  return camara;
}

describe('the eye over the whole planet', () => {
  it('takes the sky as the water that is nearest to the pointer, to any side', () => {
    const { cam, P, ver, tocar, tocarMar } = desdeArriba(),
      [cx, cy] = [cam.cx, cam.cy];
    for (const [x, y] of [
      [cx, 890],
      [cx, 8],
      [60, cy],
      [1540, cy],
      [200, 850],
      [1400, 60],
    ]) {
      expect(tocar(x, y), 'it is the sky').toBeNull();
      ver(tocarMar(x, y), 0);
      expect(P.c).toBeGreaterThan(cam.hor);
      // From the middle of the planet, both are the same way.
      const giro = Math.atan2(P.y - cy, P.x - cx) - Math.atan2(y - cy, x - cx);
      expect(Math.abs(Math.sin(giro / 2)), `the pointer at ${x}, ${y}`).toBeLessThan(0.05);
    }
  });

  it('sees each cloud until the horizon hides all of it', () => {
    const camara = desdeArriba(),
      { cam } = camara,
      dibujos = { astro: () => ({ caja: [-80, -60, 80, 20] }) } as unknown as Dibujos,
      { lejanas } = crearAire(
        camara,
        { poner: () => undefined } as unknown as Hojas,
        dibujos,
        { t: () => 0 } as Tiempos,
        () => 0,
      ),
      // A low one is still over the horizon this far past it.
      baja = Math.cos(cam.caida + Math.acos(R / (R + 300)));
    let asoman = 0;
    for (let k = 0; k < 40; k++) {
      const u = unidad([Math.sin(k * 2.4), Math.cos(k * 1.7), Math.sin(k + 1)]);
      Object.assign(cam, { u, f: hacia(u, [0.1, 1, 0.2]) });
      camara.armar();
      asoman += lejanas().filter(({ clave }) => clave < 0.2 && clave > baja).length;
    }
    expect(asoman).toBeGreaterThan(20);
  });
});
