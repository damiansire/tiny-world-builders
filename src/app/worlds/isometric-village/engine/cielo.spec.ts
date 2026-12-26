import { crearCamara } from './camara';
import { crearCielo } from './cielo';

describe('the sky', () => {
  it.each([
    [320, 560],
    [390, 740],
    [844, 300],
    [1150, 700],
    [1663, 743],
    [3396, 1223],
  ])('is behind all of a stage of %i by %i, wherever the view goes', (W, H) => {
    const camara = crearCamara(() => true),
      lienzo = document.createElement('canvas'),
      cielo = crearCielo(camara, lienzo);
    camara.medir(W, H, 1);
    cielo.pintar();
    const { style } = lienzo,
      n = (medida: string) => Number.parseFloat(medida),
      vistos = new Set<string>();
    for (const paso of [-9, 1, 1, 1, 1, 9])
      for (const [dx, dy] of [
        [9e4, 0],
        [0, 9e4],
        [-9e4, 0],
        [0, -9e4],
      ]) {
        camara.paso(paso, W / 2, H / 2);
        camara.avanzar(1);
        camara.arrastrar(dx, dy);
        cielo.mover();
        const [x, y] = style.transform.match(/-?[\d.]+(?=px)/g)!.map(Number),
          [izquierda, arriba] = [n(style.left) + x, n(style.top) + y];
        vistos.add(style.transform);
        // Not even its soft edge is seen.
        expect(izquierda).toBeLessThan(-0.8);
        expect(arriba).toBeLessThan(-0.8);
        expect(izquierda + n(style.width)).toBeGreaterThan(W + 0.8);
        expect(arriba + n(style.height)).toBeGreaterThan(H + 0.8);
      }
    expect(vistos.size).toBeGreaterThan(8);
  });
});
