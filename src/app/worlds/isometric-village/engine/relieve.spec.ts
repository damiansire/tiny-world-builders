import { ESCALON, NIVEL_DEL_AGUA, P, U } from './iso';
import { bloque, celda, xDe, yDe } from './mapa';
import { crearMundo } from './mundo';
import { charcoDe } from './pisos';
import { crearRelieve } from './relieve';

const c = document.createElement('canvas').getContext('2d')!;

describe('the shapes of the ground', () => {
  it('have deep water only where the shore is far, and never in a narrow river', () => {
    const agua = [
        ...crearMundo().agua(),
        celda(-9, 3),
        ...bloque({ x: -11, y: 7 }, 5, 1),
        celda(-7, 8),
      ],
      hay = new Set(agua),
      { fondo } = charcoDe(hay, []),
      hondo = fondo.at(-1)![1];
    let puntos = 0;
    for (const q of agua)
      for (let k = 0; k < 100; k++) {
        const [x, y] = [xDe(q) + 0.05 + (k % 10) / 10, yDe(q) + 0.05 + Math.floor(k / 10) / 10];
        if (!c.isPointInPath(hondo, ...P(x * U, y * U, NIVEL_DEL_AGUA))) continue;
        puntos++;
        for (const [a, b] of [
          [-1, -1],
          [1, -1],
          [-1, 1],
          [1, 1],
        ])
          // prettier-ignore
          expect(hay, `${x},${y}`).toContain(celda(Math.floor(x + a / 2), Math.floor(y + b / 2)));
      }
    expect(puntos).toBeGreaterThan(100);
  });
  it('cover each step down to its foot', () => {
    const m = crearMundo();
    m.terreno.set(new Map(bloque({ x: -9, y: 3 }, 3).map((q) => [q, 2])));
    for (const { nivel, z, lazos, macizo } of crearRelieve(m).niveles().slice(1)) {
      const [lazo] = lazos;
      let frente = 0;
      lazo.forEach(([x, y], k) => {
        const [x1, y1] = lazo[(k + 1) % lazo.length];
        // Only the walls that are seen. Half of a unit over the foot there still has to be something.
        if (y1 - y - (x1 - x) < 4) return;
        frente++;
        const [sx, sy] = P((x + x1) / 2, (y + y1) / 2, z);
        for (let baja = 1; baja < ESCALON; baja += 0.5)
          expect(c.isPointInPath(macizo, sx, sy + baja), `${nivel}: ${baja}`).toBe(true);
      });
      expect(frente).toBeGreaterThan(10);
    }
  });
});
