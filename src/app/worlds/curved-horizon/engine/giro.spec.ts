import { crearCamara } from './camara';
import { crearGiro } from './giro';

describe('giro', () => {
  const pasan = (giro: ReturnType<typeof crearGiro>, s: number): void => {
    for (let t = 0; t < s; t += 0.016) giro.avanzar(0.016, 0.016, 1663, 751);
  };
  it('leaves the ground under the hand that stops the entrance', () => {
    const camara = crearCamara(),
      { cam } = camara,
      giro = crearGiro(camara, () => false);
    pasan(giro, 0.4);
    const antes = cam.v;
    giro.llegar();
    pasan(giro, 0.5);
    expect(Math.abs(cam.v - antes)).toBeLessThan(1);
    giro.mover(0, -100);
    pasan(giro, 0.5);
    expect(cam.v).toBeGreaterThan(antes);
  });
  it('arrives at the same place with or without an entrance', () => {
    const [una, otra] = [false, true].map((quieto) => {
      const camara = crearCamara();
      pasan(
        crearGiro(camara, () => quieto),
        3,
      );
      return camara.cam.v;
    });
    expect(una).toBeCloseTo(otra, 0);
  });
});
