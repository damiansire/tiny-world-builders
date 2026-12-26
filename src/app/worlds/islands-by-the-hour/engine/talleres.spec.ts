import { crearTalleres, modo } from './talleres';

describe('talleres', () => {
  it('gives each work a canvas with nothing of the one before, not even its color', () => {
    const talleres = crearTalleres(),
      pixel = (g: ReturnType<typeof talleres.de>): number[] => [...g.getImageData(4, 4, 1, 1).data];
    const g = talleres.de('sombras', 20, 20),
      suave = g.createLinearGradient(0, 0, 0, 20);
    suave.addColorStop(0, 'rgba(255, 206, 110, 0.1)');
    suave.addColorStop(1, 'rgba(255, 206, 110, 0)');
    g.fillStyle = g.strokeStyle = suave;
    g.translate(50, 50);
    modo(g, 'destination-in', 0.2);

    const otra = talleres.de('sombras', 10, 10);
    expect(otra).toBe(g);
    expect(pixel(otra)).toEqual([0, 0, 0, 0]);
    otra.fillRect(0, 0, 10, 10);
    expect(pixel(otra)).toEqual([0, 0, 0, 255]);
    talleres.vaciar();
  });
});
