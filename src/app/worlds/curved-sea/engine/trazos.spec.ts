import { crearCamara } from './camara';
import { ir, mas, mapa, por, unidad, type V3 } from './esfera';
import { pasosDe } from './partir';
import type { Lienzo } from './tipos';
import { crearTrazos } from './trazos';

describe('a band on the ground', () => {
  it('does not cross the screen when it goes by right behind the eye', () => {
    const camara = crearCamara(),
      { cam } = camara,
      { franja } = crearTrazos(camara),
      u = unidad([0.2, 0.9, 0.3]),
      m = mapa(u, [0, 0, 1]),
      f = unidad(mas(m.p(0, 300), u, -1));
    Object.assign(cam, { W: 900, H: 600, cx: 450, cy: 300, foco: 780, alto: 524, cab: 0.72, u, f });
    camara.armar();
    const alturas: number[] = [],
      c = {
        moveTo: (_: number, y: number) => alturas.push(y),
        lineTo: (_: number, y: number) => alturas.push(y),
        closePath: () => undefined,
      } as unknown as Lienzo;
    // From side to side, and at an angle: one of its sides gets behind the eye before the other one.
    for (let atras = -340; atras < -200; atras += 0.7)
      for (const sesgo of [0, 0.2, -0.5]) {
        const pts: V3[] = [];
        for (let x = -300; x <= 300; x += 13)
          pts.push(
            ir(
              u,
              unidad(mas(por(f, atras + x * sesgo), cam.r, x)),
              Math.hypot(atras + x * sesgo, x),
            ),
          );
        // Walked one way and the other: each side of the band has its turn to be the one behind.
        franja(c, pasosDe(pts), 28, 15);
        franja(c, pasosDe([...pts].reverse()), 28, 15);
      }
    expect(alturas.length).toBeGreaterThan(1000);
    // All of it is under the screen.
    expect(Math.min(...alturas)).toBeGreaterThan(600);
  });
});
