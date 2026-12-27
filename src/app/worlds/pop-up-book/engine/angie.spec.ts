import { crearAngie } from './angie';
import { crearCamara } from './camara';
import { crearGiro } from './giro';
import { crearMundo } from './mundo';
import { HOJA, PAGINA_H } from './pagina';
import type { Recorte, TallerDePapel } from './papel';
import type { Recortes } from './recortes';

describe('Angie', () => {
  it('stands on the page also when there is no path, and does not fall there', () => {
    let now = 0;
    const mundo = crearMundo({
        terreno: [{ sube: 1, r: 300, puntos: [[130, 620]] }],
        camino: [],
        casas: [],
        semillas: [],
      }),
      camara = crearCamara(() => true),
      giro = crearGiro(
        () => now,
        () => false,
      ),
      card = { caja: [-42, -76, 84, 84] } as unknown as Recorte,
      angie = crearAngie(
        mundo,
        camara,
        giro,
        { angie: () => card } as unknown as Recortes,
        { listo: () => card } as unknown as TallerDePapel,
        () => true,
      ),
      top = () => {
        angie.mover(0.1);
        return angie.actor()!.caja[1];
      };
    camara.medir(1000, 640, 1);
    giro.empezar(true);
    now = 2;
    giro.acabo();
    const onTheHill = top();
    mundo.abierto.set(false);
    giro.empezar(false);
    expect(top()).toBeCloseTo(onTheHill, 1);
    now = 4;
    giro.acabo();
    const fell = camara.pr(130, 620, PAGINA_H)[1] - camara.pr(130, 620, HOJA)[1];
    expect(top() - onTheHill).toBeCloseTo(fell, 1);
    // It is open, but its sheets are still not painted.
    mundo.abierto.set(true);
    expect(top() - onTheHill).toBeCloseTo(fell, 1);
  });
});
