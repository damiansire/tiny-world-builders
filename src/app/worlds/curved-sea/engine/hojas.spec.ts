import { crearCamara } from './camara';
import { crearHojas } from './hojas';

describe('a reflection', () => {
  it.each([0, 0.4, -0.3])('is the same thing over the line of its foot, that leans %s', (ang) => {
    const hojas = crearHojas(crearCamara()),
      c = document.createElement('canvas').getContext('2d')!,
      hoja = hojas.hoja('palo', [-10, -60, 10, 4], (l) => l.fillRect(-10, -60, 20, 60)),
      sitio = { x: 90, y: 50, ang, ex: 1.2, ey: 1.1 };
    hojas.pararse(c, sitio);
    const parado = c.getTransform();
    hojas.reflejar(c, hoja, sitio, 0);
    const alReves = c.getTransform();
    // Along the water both go the same way, and from there one goes up and the other one down.
    for (const [uno, otro] of [
      [alReves.a, parado.a],
      [alReves.b, parado.b],
      [alReves.c, -parado.c],
      [alReves.d, -parado.d],
    ])
      expect(uno).toBeCloseTo(otro, 5);
    hojas.vaciar();
  });
});
