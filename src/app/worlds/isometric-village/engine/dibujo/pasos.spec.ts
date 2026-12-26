import { P, U } from '../iso';
import { LARGO_DE_ESCALERA, dibujarEscalera } from './pasos';
import { luz, sombra } from './trazos';

const PIEDRA = '#efe0bd',
  ZOOM = 6,
  MEDIO = 60,
  ANCHO = 17;
const rgb = (color: string): readonly number[] => {
  const c = document.createElement('canvas').getContext('2d')!;
  c.fillStyle = color;
  c.fillRect(0, 0, 1, 1);
  return [...c.getImageData(0, 0, 1, 1).data];
};

describe('the stairs', () => {
  const CARAS = { arriba: rgb(luz(PIEDRA, 0.36)), x: rgb(sombra(PIEDRA, 0.26)), y: rgb(PIEDRA) };
  type Cara = keyof typeof CARAS;
  /** Which face of the steps is seen at a point of the drawing: the look comes down until it is inside of one. */
  function seVe([sx, sy]: readonly [number, number], dx: number, dy: number, alto: number) {
    const n = Math.round(alto / 7),
      paso = LARGO_DE_ESCALERA / n;
    /** How high the stairs are over a point of the ground, or -1 out of them. */
    const altura = (x: number, y: number): number => {
      const u = x * dx + y * dy - (U / 2 - LARGO_DE_ESCALERA),
        k = Math.floor(u / paso);
      return k < 0 || k >= n || Math.abs(dx ? y : x) > ANCHO ? -1 : (alto * (k + 1)) / n - 0.6;
    };
    for (let z = alto; z >= 0; z -= 0.1) {
      const [x, y] = [sy + z + sx / 2, sy + z - sx / 2];
      if (altura(x, y) < z) continue;
      if (altura(x, y) - z < 0.1 && altura(x + 0.1, y + 0.1) >= 0) return 'arriba';
      return altura(x + 0.2, y) < z ? 'x' : 'y';
    }
    return null;
  }
  it.each(
    [20, 40].flatMap((alto) =>
      (
        [
          [1, 0],
          [0, 1],
          [-1, 0],
          [0, -1],
        ] as const
      ).map(([dx, dy]) => [alto, dx, dy] as const),
    ),
  )('of %i units towards (%i, %i) hide what is behind each step', (alto, dx, dy) => {
    const lienzo = document.createElement('canvas');
    lienzo.width = lienzo.height = MEDIO * 2 * ZOOM;
    const c = lienzo.getContext('2d', { willReadFrequently: true })!;
    c.setTransform(ZOOM, 0, 0, ZOOM, MEDIO * ZOOM, MEDIO * ZOOM);
    dibujarEscalera(c, dx, dy, alto);
    const { data } = c.getImageData(0, 0, lienzo.width, lienzo.height),
      bien: Record<Cara, number> = { arriba: 0, x: 0, y: 0 };
    let mal = 0;
    for (let sx = -44.5; sx < 45; sx++)
      for (let sy = -54.5; sy < 40; sy++) {
        const k = (Math.round((sy + MEDIO) * ZOOM) * lienzo.width + Math.round((sx + MEDIO) * ZOOM)) * 4, // prettier-ignore
          pintada = (Object.keys(CARAS) as Cara[]).find((cara) =>
            CARAS[cara].every((v, q) => Math.abs(v - data[k + q]) < 4),
          ),
          cara = seVe([sx, sy], dx, dy, alto);
        // The ink of the edges is of no face.
        if (!pintada || !cara) continue;
        if (pintada === cara) bien[cara]++;
        else mal++;
      }
    expect(Math.min(bien.arriba, bien.x, bien.y)).toBeGreaterThan(20);
    expect(mal / (bien.arriba + bien.x + bien.y)).toBeLessThan(0.04);
    // The middle of the highest step, that nothing hides.
    expect(seVe(P(dx * (U / 2 - 1), dy * (U / 2 - 1), alto - 0.6), dx, dy, alto)).toBe('arriba');
  });
});
