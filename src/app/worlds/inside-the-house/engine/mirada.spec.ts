import { type Camara, encuadre, topes } from './camara';
import { crearMirada } from './mirada';
import { crearMundo } from './mundo';
import { construir } from './obras';

describe('the camera', () => {
  const PANTALLA = [900, 600] as const,
    CUADRO = 1 / 60;
  /** The biggest step that it takes in one frame, for the screen, while a house opens and closes. */
  function pasoMayor(alPasar?: (cuadro: number, deshacer: () => void) => void): number {
    const mundo = crearMundo(),
      antes = mundo.foto();
    construir(mundo, mundo.hogar('gema').casa(), 'pisos');
    const mirada = crearMirada(mundo, { golpe: () => undefined, cerro: () => undefined });
    mirada.medir(...PANTALLA);
    mirada.avanzar(CUADRO, false);
    let mayor = 0,
      a: Camara = mirada.cam();
    for (let k = 0; k < 400; k++) {
      if (k === 5) mirada.abrir('gema');
      if (k === 200) mirada.cerrar();
      alPasar?.(k, () => mundo.volver(antes));
      mirada.avanzar(CUADRO, false);
      const b = mirada.cam();
      mayor = Math.max(mayor, Math.abs(b.z / a.z - 1), Math.hypot(b.x - a.x, b.y - a.y) * a.z / PANTALLA[1]); // prettier-ignore
      a = b;
    }
    return mayor;
  }

  it('can take any house out from behind the drawer', () => {
    // The screen without its bars, and what the drawer takes at its right.
    for (const [w, h, cajon] of [
      [1024, 648, 280],
      [1280, 600, 280],
      [1663, 631, 280],
      [1300, 780, 207],
    ])
      // prettier-ignore
      for (const { id, estilo, vive } of crearMundo().casas())
        for (const pisos of [1, 2, 3])
          for (const cols of [4, 5, 6, 7]) {
            const casa = { id, estilo, vive, pisos, cols },
              { z, W } = encuadre(casa, { w, h }),
              [x] = topes(casa, 1, { w, h });
            expect(w / 2 + (W / 2 - x) * z, `${id} ${cols} x ${pisos} in ${w}`).toBeLessThanOrEqual(w - cajon); // prettier-ignore
          }
  });

  it('is always somewhere, and comes back from a window with no height', () => {
    const mirada = crearMirada(crearMundo(), { golpe: () => undefined, cerro: () => undefined });
    const en = (h: number): Camara => {
      mirada.medir(PANTALLA[0], h);
      mirada.avanzar(CUADRO, true);
      return mirada.cam();
    };
    mirada.abrir('gema');
    const antes = en(600);
    for (const h of [78, 40]) expect(en(h)).toMatchObject({ x: 0, z: 0.05 });
    expect(en(600)).toEqual(antes);
  });

  it('does not jump when a floor is undone, wherever it is', () => {
    const deSiempre = pasoMayor();
    // Outside, opening, inside, closing.
    for (const cuando of [2, 20, 45, 60, 150, 210, 230])
      expect(pasoMayor((k, deshacer) => { if (k === cuando) deshacer(); })).toBeLessThan(deSiempre * 3); // prettier-ignore
  });
});
