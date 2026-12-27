import { crearCamara } from './camara';
import { crearCielo } from './cielo';
import { MU } from './mapa';
import type { Plano } from './plano';
import type { Terrazas } from './terrazas';

describe('cielo', () => {
  it('takes the planet and the moon out of sight before they come from the other side', () => {
    const ctx = document.createElement('canvas').getContext('2d')!,
      camara = crearCamara(),
      plano = { suelto: () => undefined, dpr: () => 1 } as unknown as Plano,
      terrazas = { anillo: () => ({ x: 0, y: 900, r: 600 }) } as unknown as Terrazas,
      cielo = crearCielo(camara, plano, terrazas),
      donde = vi.spyOn(ctx, 'translate');
    for (const [W, H] of [
      [1663, 751],
      [3396, 1231],
      [390, 720],
    ])
      for (const zoom of [0.72, 1]) {
        let antes: number[] = [];
        for (let u = 0; u < 12 * MU; u += 150) {
          camara.encuadrar(u, 690, zoom, W, H);
          donde.mockClear();
          cielo.pintar(ctx);
          const x = donde.mock.calls.map((c) => c[0]),
            fuera = 140 * camara.cam.S;
          expect(x.length).toBe(2);
          for (const [k, a] of antes.entries())
            if (Math.abs(a - x[k]) > 60 * camara.cam.S)
              for (const q of [a, x[k]]) expect(q < -fuera || q > W + fuera).toBe(true);
          antes = x;
        }
      }
    cielo.destruir();
  });
});
