import { angieLista } from '../../../drawings/gente';
import type { Alguien } from '../../floating-islands/engine/gente';
import { crearEstampas } from './estampas';
import { crearAspecto } from './gente';
import { crearMundo } from './mundo';
import { crearTalleres } from './talleres';

describe('Angie with the light of the hour', () => {
  it('moves in every frame when half of them are drawn, and in half of them when all are', async () => {
    await vi.waitUntil(() => angieLista(0), { timeout: 10_000 });
    const mundo = crearMundo(),
      talleres = crearTalleres(),
      aspecto = crearAspecto(mundo, talleres, crearEstampas(mundo, talleres)),
      c = document.createElement('canvas').getContext('2d')!,
      estampada = vi.spyOn(c, 'drawImage'),
      reloj = vi.spyOn(performance, 'now'),
      ella = { x: 0 } as Alguien;
    let ahora = 1000,
      antes = '';
    /** How many of these frames show another picture. */
    const cambian = (cada: number, cuadros: number): number => {
      let n = 0;
      for (let k = 0; k < cuadros; k++) {
        reloj.mockReturnValue((ahora += cada));
        aspecto.angie(c, ella, { yaw: 0, paso: ahora / 90 });
        const suya = (estampada.mock.lastCall![0] as HTMLCanvasElement).toDataURL();
        if (suya !== antes) n++;
        antes = suya;
      }
      return n;
    };
    expect(cambian(33.3, 10)).toBe(10);
    expect(cambian(16.7, 10)).toBe(5);
    reloj.mockRestore();
    talleres.vaciar();
  });
});
