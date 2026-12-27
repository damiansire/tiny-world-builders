import { crearCamara } from './camara';
import { crearContornos } from './contornos';
import { ALZA, C, N, NU, celda } from './mapa';
import { separar } from './relieve';
import { frentes } from './terrazas';

const NADA = new Uint8Array(N);

describe('the walls of a terrace', () => {
  it('are the ones that look at us, also at the sides of the planet', () => {
    const tierra = new Int8Array(N);
    for (const i0 of [10, 16, 22, 29, 36, 42, 48])
      for (let j = 12; j < 18; j++) for (let i = i0; i < i0 + 4; i++) tierra[celda(i, j)] = 1;
    const { cam, encuadrar, proyectado, seVe } = crearCamara(),
      prueba = document.createElement('canvas').getContext('2d')!;
    for (const [W, H] of [
      [1663, 751],
      [3396, 1231],
      [390, 720],
    ]) {
      encuadrar((NU / 2) * C, 13 * C, 0.72, W, H);
      const { terrazas } = separar(
        { tierra, agua: NADA, camino: NADA, enPlaza: NADA },
        { i: 0, j: Math.floor(cam.desde / C) },
        crearContornos(),
      );
      let vistas = 0,
        deLado = 0;
      for (const l of terrazas.flatMap((z) => z.borde)) {
        if (!seVe(l)) continue;
        const a = proyectado(l, ALZA),
          b = proyectado(l, 0),
          techo = new Path2D();
        for (let k = 0; k < l.n; k++) techo.lineTo(a.x[k], a.y[k]);
        techo.closePath();
        prueba.lineWidth = 6 * cam.S;
        const tramos = frentes(a, b, l.n, 2.5 * cam.S);
        for (const tramo of tramos)
          for (const [w, k] of tramo.slice(1).entries()) {
            const antes = tramo[w],
              x = (a.x[k] + a.x[antes] + b.x[k] + b.x[antes]) / 4,
              y = (a.y[k] + a.y[antes] + b.y[k] + b.y[antes]) / 4;
            if (a.d[k] > -0.05) continue;
            // What is under the grass is behind it. Its outline covers the ones that are seen almost from the side.
            expect(prueba.isPointInPath(techo, x, y) && !prueba.isPointInStroke(techo, x, y)).toBe(
              false,
            );
            if (Math.abs(l.u[k] - l.u[antes]) < 1) deLado++;
          }
        vistas += tramos.length;
      }
      expect(vistas).toBeGreaterThan(2);
      if (W > 700) expect(deLado).toBeGreaterThan(5);
    }
  });
  it('go no further than the horizon', () => {
    const tierra = new Int8Array(N);
    for (let j = 12; j < 30; j++) for (let i = 24; i < 40; i++) tierra[celda(i, j)] = 2;
    const { cam, encuadrar, proyectado, bordeEn } = crearCamara();
    let cruzan = 0;
    for (let j = -8; j < 12; j++) {
      encuadrar((NU / 2) * C, j * C, 1, 1663, 751);
      const { terrazas } = separar(
        { tierra, agua: NADA, camino: NADA, enPlaza: NADA },
        { i: 0, j: Math.floor(cam.desde / C) },
        crearContornos(),
      );
      for (const l of terrazas.flatMap((z) => z.borde)) {
        const borde = bordeEn(cam.u);
        if (l.v0 > borde || l.v1 < borde) continue;
        cruzan++;
        const a = proyectado(l, ALZA);
        for (const tramo of frentes(a, proyectado(l, 0), l.n, 0, true))
          for (const [w, k] of tramo.slice(1).entries())
            expect(Math.min(a.d[k], a.d[tramo[w]])).toBeLessThanOrEqual(0);
      }
    }
    expect(cruzan).toBeGreaterThan(3);
  });
});
