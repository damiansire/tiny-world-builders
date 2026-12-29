import { dibujarCascada } from './cascada';
import { ALTO, K } from './suelo';

describe('the water that falls from a terrace', () => {
  it('arrives to the ground under each place of its edge', () => {
    const g = document.createElement('canvas').getContext('2d')!;
    g.translate(100, 100);
    // Its middle is nearer to us than its two ends, so it falls to a lower place of the screen.
    dibujarCascada(
      g,
      { clave: 'c', isla: 0, borde: [[100, 0], [50, 70], [0, 0]], z: ALTO, fondo: ALTO }, // prettier-ignore
      0,
    );
    const hay = (x: number, sy: number) => g.getImageData(100 + x, 100 + sy, 1, 1).data[3] > 0;
    expect(hay(50, 70 * K - ALTO + 7 + ALTO * 0.75)).toBe(true);
    expect(hay(8, 70 * K - ALTO + 7 + ALTO * 0.75)).toBe(false);
  });
});
