import { crearCamara } from './camara';
import { C } from './mapa';
import { crearPlano } from './plano';
import { altoDelPuente, crearPuentes } from './puentes';
import { crearTiempos } from './tiempos';
import type { Puente } from './tipos';

describe('puentes', () => {
  it('has no hole in a bridge that goes away from us, however near the horizon it is', () => {
    const camara = crearCamara(),
      { cam, P, en, sitio, anclar, encuadrar, bordeEn } = camara,
      plano = crearPlano(camara),
      puentes = crearPuentes(camara, plano, crearTiempos(), () => true),
      ctx = Object.assign(document.createElement('canvas'), { width: 390, height: 720 }).getContext(
        '2d',
        { willReadFrequently: true },
      )!;
    let miradas = 0;
    for (let lejos = 0; lejos <= 260; lejos += 20) {
      encuadrar(1480, 690, 1.6, 390, 720);
      const i = Math.floor(cam.u / C),
        j1 = Math.floor((bordeEn(cam.u) - lejos) / C),
        q: Puente = { tipo: 'v', nivel: 0, clave: 'q', celdas: [], i0: i, i1: i, j0: j1 - 2, j1 };
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, 390, 720);
      anclar((i + 0.5) * C, q.j0 * C);
      puentes.puente(ctx, q, false);
      // Along the middle of the deck, all that is not past the horizon nor behind its own arch.
      let arriba = Infinity;
      for (let v = q.j0 * C; v < (q.j1 + 1) * C; v += 4) {
        const [u, w, h] = sitio((i + 0.5) * C, v, altoDelPuente(q, 0, v));
        en(u, w, h);
        if (P.d > 0 || P.y >= arriba || P.y < 4 || P.y > 716) continue;
        arriba = P.y;
        miradas++;
        expect(ctx.getImageData(Math.round(P.x), Math.round(P.y), 1, 1).data[3]).toBeGreaterThan(
          200,
        );
      }
    }
    expect(miradas).toBeGreaterThan(100);
  });
});
