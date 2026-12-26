/* Finds what is near a place without asking everything: the space is cut into cubes. */
import { alcance, punto, R, type V3 } from './esfera';

const LADO = 100 / R;

export function crearIndice<T>(cosas: Iterable<T>, donde: (t: T) => V3) {
  const cubos = new Map<number, T[]>(),
    corte = (x: number) => Math.floor((x + 1) / LADO);
  function sumar(t: T): void {
    const [x, y, z] = donde(t),
      k = (corte(x) * 64 + corte(y)) * 64 + corte(z),
      cubo = cubos.get(k);
    if (cubo) cubo.push(t);
    else cubos.set(k, [t]);
  }
  for (const t of cosas) sumar(t);
  /** The first one that is less than `d` units from `p` and is what is looked for. */
  function hay(p: V3, d: number, sirve?: (t: T) => boolean): T | undefined {
    const r = d / R,
      cos = alcance(d),
      [x0, y0, z0] = p.map((v) => corte(v - r)),
      [x1, y1, z1] = p.map((v) => corte(v + r));
    for (let x = x0; x <= x1; x++)
      for (let y = y0; y <= y1; y++)
        for (let z = z0; z <= z1; z++)
          for (const t of cubos.get((x * 64 + y) * 64 + z) ?? [])
            if (punto(donde(t), p) > cos && (!sirve || sirve(t))) return t;
    return undefined;
  }
  return {
    sumar,
    hay,
    todos(p: V3, d: number): T[] {
      const q: T[] = [];
      hay(p, d, (t) => (q.push(t), false));
      return q;
    },
  };
}
export type Indice<T> = ReturnType<typeof crearIndice<T>>;
