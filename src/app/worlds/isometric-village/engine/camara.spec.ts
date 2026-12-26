import { crearCamara } from './camara';
import type { Punto } from './iso';

describe('the camera', () => {
  const crear = () => {
    const c = crearCamara(() => false);
    c.medir(1400, 800, 1);
    return c;
  };
  type Camara = ReturnType<typeof crear>;
  const pasar = (c: Camara, cuadros: number): void => {
    for (let k = 0; k < cuadros; k++) c.avanzar(1 / 60);
  };
  const lejos = (a: Punto, b: Punto): number => Math.hypot(a[0] - b[0], a[1] - b[1]);

  it.each([0, 1, 5, 60])('goes with the hand that drags %i frames after the wheel', (cuadros) => {
    const [c, sola] = [crear(), crear()];
    for (const q of [c, sola]) q.paso(1, 500, 300);
    pasar(c, cuadros);
    for (let k = 0; k < 10; k++) {
      c.arrastrar(15, 6);
      pasar(c, 1);
    }
    for (const q of [c, sola]) pasar(q, 90);
    expect((sola.cam.x - c.cam.x) * c.cam.z).toBeCloseTo(150);
    expect((sola.cam.y - c.cam.y) * c.cam.z).toBeCloseTo(60);
  });
  it.each([0, 3, 60])('goes where the arrows say %i frames after the wheel', (cuadros) => {
    const [c, sola] = [crear(), crear()];
    for (const q of [c, sola]) q.paso(1, 500, 300);
    pasar(c, cuadros);
    c.empujar(100, 40);
    for (const q of [c, sola]) pasar(q, 90);
    expect((c.cam.x - sola.cam.x) * c.cam.z).toBeCloseTo(100);
    expect((c.cam.y - sola.cam.y) * c.cam.z).toBeCloseTo(40);
  });
  it('does not jump when it goes away from an edge of the world', () => {
    const c = crear();
    c.paso(3, 700, 400);
    pasar(c, 90);
    c.arrastrar(-9000, 0);
    const medio = c.aDibujo(700, 400);
    c.paso(-1, 700, 400);
    let antes = c.aPantalla(medio),
      salto = 0;
    for (let k = 0; k < 90; k++) {
      pasar(c, 1);
      const ahora = c.aPantalla(medio);
      salto = Math.max(salto, lejos(ahora, antes));
      antes = ahora;
    }
    expect(salto).toBeLessThan(50);
  });
  it('asks for new pictures once, when the fingers no longer pinch', () => {
    const c = crear();
    let veces = 0;
    const pasa = (n: number, pellizca: boolean): void => {
      for (let k = 0; k < n; k++) {
        if (pellizca) c.pellizcar(1.005, 700, 400);
        pasar(c, 1);
        if (c.asentar()) veces++;
      }
    };
    pasa(60, true);
    expect(veces).toBe(0);
    pasa(60, false);
    expect(veces).toBe(1);
    expect(c.escala()).toBe(c.cam.z);
  });
  it('asks for new pictures once, when the window is no longer being pulled', () => {
    const c = crear(),
      antes = c.escala();
    for (let k = 0; k < 40; k++) {
      c.medir(1400 + k * 12, 800 + k * 9, 1);
      pasar(c, 1);
      expect(c.asentar()).toBe(false);
    }
    expect(c.escala()).toBe(antes);
    let veces = 0;
    for (let k = 0; k < 60; k++) {
      pasar(c, 1);
      if (c.asentar()) veces++;
    }
    expect(veces).toBe(1);
    expect(c.escala()).toBe(c.cam.z);
  });
});
