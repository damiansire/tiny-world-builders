import { crearCamara, P0 } from './camara';
import type { Lienzo } from './tipos';

describe('the camera of the book', () => {
  it('says that it moved also when it arrives at once', () => {
    const camara = crearCamara(() => true);
    camara.medir(1000, 640, 1);
    camara.acercar(1.1, 500, 320, true);
    expect([camara.avanzar(0.02, false), camara.avanzar(0.02, false)]).toEqual([true, false]);
  });

  it('stamps a picture exactly where its plane is, also while it rises', () => {
    const camara = crearCamara(() => true),
      m: number[] = [],
      c = { setTransform: (...n: number[]) => void m.splice(0, 6, ...n) } as unknown as Lienzo;
    camara.medir(1000, 640, 2);
    camara.mover(-160, 40);
    camara.avanzar(1, false);
    for (const [x, z, h, now] of [
      [0, 0, 116, 20],
      [-900, 300, 87, -87],
      [700, 1200, 58, 58],
    ]) {
      camara.enPlano(c, now, h);
      const [u, v] = P0(x, z, h),
        [X, Y] = camara.pr(x, z, now);
      expect((m[0] * u + m[2] * v + m[4]) / 2).toBeCloseTo(X, 6);
      expect((m[1] * u + m[3] * v + m[5]) / 2).toBeCloseTo(Y, 6);
    }
  });
});
