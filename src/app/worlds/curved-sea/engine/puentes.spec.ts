import { figura, poligono } from '../../../drawings/pincel';
import { crearCamara } from './camara';
import { R, cruz, hacia, ir, mapa, mas, mezcla, por, punto, unidad } from './esfera';
import { ANCHO } from './partir';
import { crearPuentes } from './puentes';
import { crearTiempos } from './tiempos';
import { crearTrazos } from './trazos';
import type { Escalera, Lienzo } from './tipos';

const AQUI = mapa(unidad([0.3, -0.8, 0.5]), [0, 1, 0]);

describe('some stairs', () => {
  const camara = crearCamara(),
    { cam, P, ver } = camara,
    puentes = crearPuentes(
      camara,
      crearTrazos(camara),
      crearTiempos(() => true),
    ),
    e: Escalera = {
      id: 'e',
      p: AQUI.p(0, 0),
      d: hacia(AQUI.p(0, 0), AQUI.p(0, 900)),
      h0: 15,
      h1: 60,
    };
  /** The steps one by one, the farthest first: each one covers what it has behind. */
  function unoPorUno(c: Lienzo): void {
    const l = cruz(e.d, e.p),
      w = ANCHO + 3,
      en = (k: number, a: number, h: number): [number, number] => {
        ver(mas(mas(e.p, e.d, k / R), l, a / R), h);
        return [P.x, P.y];
      },
      alto = (i: number) => mezcla(e.h0, e.h1, i / 6),
      deArriba = punto(e.d, cam.u) > 0;
    for (let v = 5; v >= 0; v--) {
      const i = deArriba ? 5 - v : v,
        a = -34 + i * 8.4,
        h = alto(i + 1),
        [q, z] = [en(a, w, h), en(a, -w, h)];
      if (!deArriba) {
        poligono(c, [en(a, w, alto(i)), en(a, -w, alto(i)), z, q]);
        figura(c, '#b8987a', 2 * P.k);
      }
      poligono(c, [q, z, en(a + 9.6, -w, h), en(a + 9.6, w, h)]);
      figura(c, '#f4e2bb', 1.6 * P.k);
    }
    // And the side that is nearer, over them.
    const lado = punto(ir(e.p, l, 20), cam.u) > punto(ir(e.p, por(l, -1), 20), cam.u) ? w : -w,
      canto = [en(-34, lado, e.h0)];
    for (let i = 0; i < 6; i++)
      canto.push(en(-34 + i * 8.4, lado, alto(i + 1)), en(-34 + (i + 1) * 8.4, lado, alto(i + 1)));
    canto.push(en(-34 + 6 * 8.4, lado, e.h0));
    poligono(c, canto);
    figura(c, '#a08069', 2 * P.k);
  }
  const lienzo = (): CanvasRenderingContext2D =>
    Object.assign(document.createElement('canvas'), { width: 500, height: 500 }).getContext('2d', {
      willReadFrequently: true,
    })!;

  it('have the line of each step from every side, also from the top of the hill', () => {
    const [unas, otras] = [lienzo(), lienzo()],
      malas: string[] = [];
    for (let k = 0; k < 16; k++)
      for (const [lejos, alto] of [
        [420, 260],
        [300, 500],
        // From here two steps are apart by less than the ink between them.
        [170, 500],
        [130, 500],
        [95, 500],
        [90, 700],
      ]) {
        const a = (k / 16) * 2 * Math.PI;
        cam.u = AQUI.p(Math.sin(a) * lejos, Math.cos(a) * lejos);
        cam.f = hacia(cam.u, AQUI.p(0, 0));
        Object.assign(cam, { W: 500, H: 500, cx: 250, cy: 250, foco: 1400, alto });
        cam.cab = Math.atan2(alto, lejos);
        camara.armar();
        for (const c of [unas, otras]) {
          c.setTransform(1, 0, 0, 1, 0, 0);
          c.clearRect(0, 0, 500, 500);
        }
        puentes.escalera(unas, e);
        unoPorUno(otras);
        const [p, q] = [unas, otras].map((c) => c.getImageData(0, 0, 500, 500).data);
        let distintos = 0,
          pintados = 0;
        for (let i = 0; i < q.length; i += 4) {
          if (q[i + 3] < 200) continue;
          pintados++;
          if (Math.abs(p[i] - q[i]) > 90) distintos++;
        }
        if (!pintados || distintos > pintados * 0.02)
          malas.push(`${k} ${lejos}: ${distintos} of ${pintados}`);
      }
    expect(malas).toEqual([]);
  });
});
