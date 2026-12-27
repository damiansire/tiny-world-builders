/* Bands over the ball: the pieces that paths and streams are made of. */
import { R } from './malla';
import { plano } from './trazo';
import { cruz, norma, por, resta, suma, type V3 } from './vector';

/**
 * Along a curve that starts at `a`, bends towards `n` and ends at `b`: down one side and back by the other. `w`
 * and `W` are half of its width at each end.
 */
export function banda(a: V3, n: V3, b: V3, w: number, W = w, pasos = 5): Float32Array {
  const der: V3[] = [],
    izq: V3[] = [],
    ida = resta(n, a),
    vuelta = resta(b, n);
  for (let i = 0; i <= pasos; i++) {
    const t = i / pasos,
      p = norma(suma(suma(por(a, (1 - t) ** 2), por(n, 2 * t * (1 - t))), por(b, t * t))),
      lado = norma(cruz(p, suma(por(ida, 1 - t), por(vuelta, t)))),
      g = (w + (W - w) * t) / R;
    der.push(suma(p, por(lado, -g)));
    izq.push(suma(p, por(lado, g)));
  }
  return plano([...der, ...izq.reverse()]);
}
export const medio = (a: V3, b: V3): V3 => norma(suma(a, b));
