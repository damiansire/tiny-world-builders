import { dibujarAngie } from './gente';

describe('dibujarAngie', () => {
  // Other tests may have asked for some of her sides before.
  it('never draws her without her body, whatever the angle', async () => {
    const ctx = document.createElement('canvas').getContext('2d')!,
      cuerpo = vi.spyOn(ctx, 'drawImage'),
      brazos = vi.spyOn(ctx, 'lineTo');
    const dibujar = (yaw: number): boolean => {
      cuerpo.mockClear();
      brazos.mockClear();
      dibujarAngie(ctx, { yaw, paso: 0 });
      expect(brazos.mock.calls.length > 0).toBe(cuerpo.mock.calls.length > 0);
      return cuerpo.mock.calls.length > 0;
    };
    await vi.waitUntil(() => dibujar(10));
    for (let yaw = -180; yaw <= 180; yaw += 5) expect(dibujar(yaw)).toBe(true);
  });
});
