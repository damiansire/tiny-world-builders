import { crearEstampas } from './estampas';
import { crearMundo } from './mundo';
import { crearTalleres } from './talleres';

describe('the lit pictures', () => {
  it('do not show the light of another hour when a frame has no time left', () => {
    const mundo = crearMundo(),
      talleres = crearTalleres(),
      estampas = crearEstampas(mundo, talleres),
      /** The same thing, at one side of the light or at the other. */
      de = (lado: number) =>
        estampas.de(
          'cosa',
          [0, 0, 20, 20],
          (g) => g.fillRect(0, 0, 20, 20),
          mundo.astro()[0] + lado * 1000,
        ),
      pasar = (cuadros: number, tiempo: number): void => {
        while (cuadros-- > 0) estampas.cuadro(tiempo);
      };
    mundo.hora.set(10);
    pasar(1, 1000);
    const izquierda = de(-1);
    mundo.hora.set(21);
    pasar(100, 1000);
    const derecha = de(1);
    expect(derecha).not.toBe(izquierda);
    pasar(1, 0);
    expect(de(-1)).toBe(derecha);
    // With time it gets its own again, and that one is good for some frames.
    pasar(1, 1000);
    expect(de(-1)).toBe(izquierda);
    mundo.hora.set(21.3);
    pasar(5, 1000);
    expect(de(1)).toBe(derecha);
    pasar(1, 0);
    expect(de(-1)).toBe(izquierda);
    talleres.vaciar();
  });
});
