/* The roof of the gem houses: a cut stone, each face with its own light. */
import { azar } from '../../../drawings/azar';
import { centro, type Parte } from './huella';
import type { Celda } from './tablero';
import { abiertos, alero, brillo, deFrente, enLoAbierto, malla, type Nudo } from './techo';
import type { Dibujo } from './tipos';
import { cara, cinta, tintar } from './trazos';

/** From the shade to the light: up to how much light each pink goes. */
export const ROSAS: readonly (readonly [hasta: number, color: string])[] = [
  [0.3, '#a00557'],
  [0.45, '#b8015f'],
  [0.58, '#d4026a'],
  [0.7, '#e90464'],
  [0.8, '#f0167f'],
  [0.92, '#f637a8'],
  [9, '#ff6dbd'],
];
interface Faceta {
  readonly t: readonly [Nudo, Nudo, Nudo];
  readonly plano: boolean;
  readonly k: number;
}

/** Each patch, cut in two through one of its diagonals. */
function facetas(c: Celda, m: readonly (readonly Nudo[])[]): Faceta[] {
  const out: Faceta[] = [];
  for (let j = 0; j < 3; j++)
    for (let i = 0; i < 3; i++) {
      const [a, b, e, f] = [m[j][i], m[j][i + 1], m[j + 1][i + 1], m[j + 1][i]],
        esquina = i !== 1 && j !== 1,
        rasga = esquina ? (i === 0) === (j === 0) : azar(c.id * 3 + i * 5 + j * 7) < 0.5,
        plano = i === 1 && j === 1,
        k = c.id * 9 + j * 3 + i;
      out.push({ t: rasga ? [a, b, e] : [a, b, f], plano, k });
      out.push({ t: rasga ? [a, e, f] : [b, e, f], plano, k: k + 0.37 });
    }
  return out.filter(({ t }) => deFrente(...t));
}

/** The lines that only one face has: the outline of all of them together. */
function silueta(caras: readonly Faceta[]): (readonly [Nudo, Nudo])[] {
  const lineas = new Map<string, readonly [Nudo, Nudo] | null>(),
    sitio = ({ p }: Nudo) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`;
  for (const { t } of caras)
    t.forEach((p, k) => {
      const q = t[(k + 1) % 3],
        llave = [sitio(p), sitio(q)].sort().join('|');
      lineas.set(llave, lineas.has(llave) ? null : [p, q]);
    });
  return [...lineas.values()].filter((l) => l !== null);
}

export function techoGema(c: Celda, d: Dibujo, h0: number): Parte[] {
  const m = malla(c, d, 0.29, 40, h0),
    caras = facetas(c, m),
    abierto = enLoAbierto(c, abiertos(d)),
    base: Parte = {
      ...centro(c, h0),
      quieta: true,
      dibujar(ctx) {
        alero(ctx, c, d, h0, '#8f0a52');
        // Where the roof goes on in the next piece there is no line.
        const lineas = silueta(caras).filter(([p, q]) => !(abierto(p) & abierto(q)));
        tintar(
          ctx,
          lineas.map(([p, q]) => [p.p, q.p, !!(abierto(p) | abierto(q))]),
          5,
        );
      },
    };
  const talladas = caras.map(({ t, k, plano }): Parte => {
    const luz = brillo(...t) + (azar(k) - 0.5) * 0.16 + (plano ? 0.1 : 0),
      color = ROSAS.find(([hasta]) => luz < hasta)![1];
    return {
      x: (t[0].p[0] + t[1].p[0] + t[2].p[0]) / 3,
      y: (t[0].p[1] + t[1].p[1] + t[2].p[1]) / 3,
      dibujar: (ctx) =>
        cara(
          ctx,
          t.map((o) => o.p),
          color,
          color,
          1.1,
        ),
    };
  });
  /** The light on the edges of the cut. */
  const filo: Parte = {
    ...centro(c, h0),
    quieta: true,
    dibujar(ctx) {
      const l = [m[2][1], m[2][2], m[1][2], m[1][1]];
      l.forEach((p, k) => cinta(ctx, [p.p, l[(k + 1) % 4].p], 1.5, 'rgba(255, 205, 232, 0.6)'));
    },
  };
  return [base, ...talladas, filo];
}
