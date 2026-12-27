/* The pile of card as a field: one number for each node of a grid, which says how many sheets there are. */
import { limitar } from '../../../drawings/azar';
import { alTramo } from './lineas';
import { BORDE, CELDA, MASCARA, N, NX, NZ, TOPE, X0, Z0, planeta, recorrer } from './pagina';
import type { Campo, Hojas, Linea, Punto, Trazo } from './tipos';

const aportes = new WeakMap<Trazo, Campo>();
/** How much of a sheet each node takes from a stroke: 1 in its middle, 0.5 where the scissors go. */
export function aporte(t: Trazo): Campo {
  let f = aportes.get(t);
  if (f) return f;
  f = new Float32Array(N);
  const llega = t.r * 1.3,
    blando = t.r * 0.6;
  for (let k = 0; k < t.puntos.length; k++) {
    const a = t.puntos[Math.max(0, k - 1)],
      b = t.puntos[k],
      i0 = Math.max(0, Math.floor((Math.min(a[0], b[0]) - llega - X0) / CELDA)),
      i1 = Math.min(NX - 1, Math.ceil((Math.max(a[0], b[0]) + llega - X0) / CELDA)),
      j0 = Math.max(0, Math.floor((Math.min(a[1], b[1]) - llega - Z0) / CELDA)),
      j1 = Math.min(NZ - 1, Math.ceil((Math.max(a[1], b[1]) + llega - Z0) / CELDA));
    for (let j = j0; j <= j1; j++)
      for (let i = i0; i <= i1; i++) {
        const d = alTramo(X0 + i * CELDA, Z0 + j * CELDA, a, b),
          u = limitar((llega - d) / blando, 0, 1),
          n = j * NX + i;
        f[n] = Math.max(f[n], u * u * (3 - 2 * u));
      }
  }
  aportes.set(t, f);
  return f;
}

const siluetas = new WeakMap<Trazo, readonly Linea[]>();
/** The sheet that a stroke would cut by itself. */
export function silueta(t: Trazo): readonly Linea[] {
  let l = siluetas.get(t);
  if (!l) siluetas.set(t, (l = contorno(aporte(t), 0.5)));
  return l;
}

/** Every stroke, one over the other. Less than -0.5 is water, and k - 0.5 is where the sheet k is cut. */
export function apilar(trazos: readonly Trazo[]): Campo {
  const f = new Float32Array(N);
  for (const t of trazos) {
    const a = aporte(t);
    for (let n = 0; n < N; n++)
      if (a[n]) f[n] = limitar(f[n] + t.sube * a[n] * MASCARA[n], -1, TOPE);
  }
  for (let n = 0; n < N; n++) f[n] = Math.min(f[n], BORDE[n]);
  return f;
}

/** The field at any place, between its four nodes. */
export function en(f: Campo, x: number, z: number): number {
  const u = limitar((x - X0) / CELDA, 0, NX - 1.001),
    v = limitar((z - Z0) / CELDA, 0, NZ - 1.001),
    i = Math.floor(u),
    j = Math.floor(v),
    a = u - i,
    b = v - j,
    n = j * NX + i;
  return (f[n] * (1 - a) + f[n + 1] * a) * (1 - b) + (f[n + NX] * (1 - a) + f[n + NX + 1] * a) * b;
}
/** There is water, and not the outside of the planet. */
export const moja = (f: Campo, x: number, z: number): boolean =>
  en(f, x, z) < -0.5 && planeta(x, z) > 0.01;
/** -1 is water, and from 0 to 4, how many sheets there are over the first one. */
export function nivel(f: Campo, x: number, z: number): number {
  const h = en(f, x, z);
  return h < -0.5 ? -1 : limitar(Math.floor(h + 0.5), 0, TOPE);
}

export function cortar(f: Campo): Hojas {
  return {
    hondo: contorno(f, -0.88),
    pisos: Array.from({ length: TOPE + 1 }, (_, k) => contorno(f, k - 0.5)),
  };
}

/** The closed lines where the field goes through a value, without corners. */
export function contorno(f: Campo, valor: number): Punto[][] {
  // A crossing is known by the side of the grid it is on: two cells share it.
  const punto = new Map<number, Punto>(),
    une = new Map<number, number[]>();
  function cruza(lado: number, n: number, m: number, x: number, z: number, alLado: boolean) {
    if (!punto.has(lado)) {
      const t = CELDA * limitar((valor - f[n]) / (f[m] - f[n] || 1e-6), 0.02, 0.98);
      punto.set(lado, alLado ? [x + t, z] : [x, z + t]);
      une.set(lado, []);
    }
    return lado;
  }
  recorrer((n, x, z, i, j) => {
    if (i === NX - 1 || j === NZ - 1) return;
    const a = f[n] >= valor,
      b = f[n + 1] >= valor,
      c = f[n + NX + 1] >= valor,
      d = f[n + NX] >= valor;
    if (a === b && b === c && c === d) return;
    const l: number[] = [];
    if (a !== b) l.push(cruza(n * 2, n, n + 1, x, z, true));
    if (b !== c) l.push(cruza((n + 1) * 2 + 1, n + 1, n + NX + 1, x + CELDA, z, false));
    if (c !== d) l.push(cruza((n + NX) * 2, n + NX, n + NX + 1, x, z + CELDA, true));
    if (d !== a) l.push(cruza(n * 2 + 1, n, n + NX, x, z, false));
    const pares = l.length === 4 && a ? [l[0], l[3], l[2], l[1]] : l;
    for (let k = 0; k + 1 < pares.length; k += 2) {
      une.get(pares[k])!.push(pares[k + 1]);
      une.get(pares[k + 1])!.push(pares[k]);
    }
  });
  const lineas: Punto[][] = [];
  for (const desde of une.keys()) {
    const l: Punto[] = [];
    let k = desde,
      sigue = une.get(k)!.pop();
    while (sigue !== undefined) {
      l.push(punto.get(k)!);
      const vuelta = une.get(sigue)!;
      vuelta.splice(vuelta.indexOf(k), 1);
      k = sigue;
      sigue = une.get(k)!.pop();
    }
    if (l.length > 3) lineas.push(sinEsquinas(sinEsquinas(l)));
  }
  return lineas;
}
function sinEsquinas(l: Linea): Punto[] {
  return l.flatMap((a, k): Punto[] => {
    const b = l[(k + 1) % l.length];
    return [
      [a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25],
      [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75],
    ];
  });
}
