import type { Dibujo } from './cosa';
import { crearSellos } from './sellos';

describe('the pictures', () => {
  // A thousand by a thousand pixels, as a house that is seen from very near.
  const casa = (id: number): Dibujo => ({
    id: `casa${id}`,
    caja: [500, 900, 100],
    dibujar: (c) => c.fillRect(-10, -10, 20, 20),
  });
  /** A picture that was closed has no size. */
  const sigue = (img: ImageBitmap): boolean => img.width > 0;

  it('that were not seen for longest are the ones that go', () => {
    const sellos = crearSellos();
    sellos.escala(1);
    const hechas = Array.from({ length: 50 }, (_, k) => {
      sellos.empezar();
      sellos.sello(casa(0));
      return sellos.sello(casa(k + 1)).img;
    });
    sellos.empezar();
    expect(hechas.filter(sigue)).toEqual(hechas.slice(-hechas.filter(sigue).length));
    expect(hechas.filter(sigue).length).toBeLessThan(40);
    expect(hechas.filter(sigue).length).toBeGreaterThan(20);
    // The one that is seen in every frame is never drawn again.
    const { img } = sellos.sello(casa(0));
    expect(sigue(img)).toBe(true);
    sellos.vaciar();
    expect(hechas.some(sigue)).toBe(false);
  });
  it('that are being seen stay, however many they are', () => {
    const sellos = crearSellos();
    sellos.escala(1);
    const todas = Array.from({ length: 45 }, (_, k) => casa(k));
    sellos.empezar();
    const hechas = todas.map((d) => sellos.sello(d).img);
    sellos.empezar();
    expect(hechas.every(sigue)).toBe(true);
    sellos.vaciar();
  });
});
