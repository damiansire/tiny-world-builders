/* A net of points over the whole ball. The waves, the sparkles and the grass all stand on it. */
import { azar } from '../../../drawings/azar';
import { espiral, unidad, type V3 } from './esfera';

export const CUANTOS = 40_000;
const GIRO = 2.399963229728653,
  TIEMBLA = 0.011;

/** Three numbers for each point, one after the other. They never change. */
export const RED = new Float32Array(CUANTOS * 3);
for (let k = 0; k < CUANTOS; k++) {
  const [x, y, z] = espiral(k, CUANTOS, 0, GIRO),
    a = (azar(k + 0.3) - 0.5) * TIEMBLA,
    b = (azar(k + 0.7) - 0.5) * TIEMBLA;
  RED.set(unidad([x + a, y + b, z + a - b]), k * 3);
}
export const deLaRed = (k: number): V3 => [RED[k * 3], RED[k * 3 + 1], RED[k * 3 + 2]];
