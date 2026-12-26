import { lejos } from '../suelo';
import { COLUMNAS, H_CELDA, W_CELDA } from './prado';
import { crearPisadas, empuje, llegaA } from './viento';

it('the foot at one border of the garden is not at the other one', () => {
  for (const lado of [-1, 1]) {
    const pisadas = crearPisadas();
    pisadas.pisar(lado * 1190, 0, 40, 0.9);
    pisadas.levantar(0.01);
    pisadas.celdas.forEach((pisada, k) => {
      if (pisada) expect((k % COLUMNAS) * 2 > COLUMNAS).toBe(lado > 0);
    });
  }
});

it('a ring gets to every cell where it pushes something', () => {
  const onda = { x: 0, y: 0, r: 200, hasta: 400, fuerza: 1 };
  for (let x = -300; x < 300; x += 6)
    for (let y = -240; y < 240; y += 4)
      if (empuje(onda, lejos(x, y, 0, 0)) > 0)
        // The tuft is in a corner of its cell.
        expect(llegaA(onda, x + W_CELDA / 2, y + H_CELDA / 2)).toBe(true);
});
