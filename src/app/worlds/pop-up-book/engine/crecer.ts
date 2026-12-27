/* What grows and what floats: it depends on everything else, and nothing depends on it. */
import { azar, limitar } from '../../../drawings/azar';
import { en, moja, nivel } from './campo';
import { corrida, enCasa, enLoParejo, hayCasa, lejosDeTodos, nombrar } from './derivar';
import { alCamino, cerca, hayCerca } from './lineas';
import { BORDE, N, NX, NZ, enFija, planeta, recorrer } from './pagina';
import type {
  Agua,
  Campo,
  Casa,
  Mata,
  NombreDePlanta,
  Planta,
  Plaza,
  Semilla,
  Tramo,
} from './tipos';

/** What each seed becomes. Where nothing fits, it waits. */
export function crecer(
  semillas: readonly Semilla[],
  f: Campo,
  tramos: readonly Tramo[],
  casas: readonly Casa[],
  plazas: readonly Plaza[],
): Planta[] {
  return semillas.flatMap((s) => {
    const planta = queCrece(s, f, tramos, casas, plazas, semillas);
    return planta ? [{ ...s, planta, nivel: nivel(f, s.x, s.z) }] : [];
  });
}
/** A seed only knows where it fell. */
export function queCrece(
  s: Semilla,
  f: Campo,
  tramos: readonly Tramo[],
  casas: readonly Casa[],
  plazas: readonly Plaza[],
  todas: readonly Semilla[],
): NombreDePlanta | null {
  const { x, z } = s,
    suerte = azar(s.id * 7.3);
  if (planeta(x, z) < 0.02) return null;
  if (en(f, x, z) < -0.5) return 'nenufar';
  const senda = alCamino(tramos, x, z, 105).d;
  if (senda < 34 || hayCasa(casas, x, z, -14) || enFija(x, z, -34) || enPlaza(plazas, x, z, 0))
    return null;
  for (let k = 0; k < 10; k++)
    if (moja(f, x + Math.cos(k * 0.63) * 62, z + Math.sin(k * 0.63) * 62))
      return suerte < 0.42 ? 'sauce' : 'junco';
  const n = nivel(f, x, z);
  if (n >= 3) return suerte < 0.6 ? 'pino' : 'piedra';
  if (n >= 1) return 'pino';
  if (hayCerca(casas, x, z, 240, (c) => enCasa(c, x, z, 34))) return 'flores';
  if (senda < 105) return 'cerezo';
  // Many together are a wood, and trees that are alone give apples.
  if (cerca(todas, x, z, 135).length >= 4) return suerte < 0.45 ? 'pino' : 'arbol';
  return suerte < 0.24 ? 'arbusto' : suerte < 0.62 ? 'manzano' : 'arbol';
}
const enPlaza = (plazas: readonly Plaza[], x: number, z: number, m: number): boolean =>
  plazas.some((p) => Math.hypot(p.x - x, p.z - z) < p.radio + m);

/** Boats where there is a lot of water, and paper waves where there is some. */
export function navegar(f: Campo, tramos: readonly Tramo[]): Agua {
  const d = aLaOrilla(f),
    puestos: { x: number; z: number; d: number }[] = [],
    barcos: { id: string; x: number; z: number }[] = [],
    olas: { x: number; z: number; l: number }[] = [],
    nombre = nombrar('barco');
  recorrer((n, x, z, i, j) => {
    if (d[n] >= 2.8) puestos.push({ x, z, d: d[n] });
    if (d[n] < 1.4 || (i * 2 + (j % 2) * 3) % 5 > 1) return;
    if (lejosDeTodos(olas, x, z, 74) && alCamino(tramos, x, z, 83).d > 82)
      olas.push({ x: x + corrida(n), z, l: 24 + azar(n + 5) * 22 });
  });
  for (const { x, z } of puestos.sort((a, b) => b.d - a.d || a.x - b.x))
    if (lejosDeTodos(barcos, x, z, 420) && alCamino(tramos, x, z, 126).d > 125)
      barcos.push({ id: nombre(x, z), x, z });
  return { barcos, olas };
}
/** How many nodes there are from each place of the water to the nearest land. */
function aLaOrilla(f: Campo): Campo {
  const d = new Float32Array(N);
  for (let n = 0; n < N; n++) d[n] = f[n] < -0.6 && BORDE[n] > -0.3 ? 1e4 : 0;
  const pasa = (n: number, m: number, c: number): void => {
    if (d[m] + c < d[n]) d[n] = d[m] + c;
  };
  // Once from the front to the back, and once from the back to the front.
  for (let j = 1; j < NZ - 1; j++)
    for (let i = 1; i < NX - 1; i++) {
      const n = j * NX + i;
      pasa(n, n - 1, 1);
      pasa(n, n - NX, 1);
      pasa(n, n - NX - 1, 1.4);
      pasa(n, n - NX + 1, 1.4);
    }
  for (let j = NZ - 2; j > 0; j--)
    for (let i = NX - 2; i > 0; i--) {
      const n = j * NX + i;
      pasa(n, n + 1, 1);
      pasa(n, n + NX, 1);
      pasa(n, n + NX + 1, 1.4);
      pasa(n, n + NX - 1, 1.4);
    }
  return d;
}

/** Grass, little flowers and pebbles, wherever nothing else is. The farthest go first. */
export function cubrir(
  f: Campo,
  tramos: readonly Tramo[],
  casas: readonly Casa[],
  plazas: readonly Plaza[],
): Mata[] {
  const r: Mata[] = [];
  for (let k = 0; k < 1500; k++) {
    const x = (azar(k * 1.7) - 0.5) * 2400,
      z = 40 + azar(k * 2.9 + 4) * 1180,
      mancha =
        Math.sin(x * 0.011 + 2) + Math.sin(z * 0.017 + x * 0.004) + Math.sin((x + z) * 0.007),
      h = en(f, x, z);
    if (planeta(x, z) < 0.035 || mancha < -0.9 + azar(k + 9) * 1.6 || !enLoParejo(h)) continue;
    if (enFija(x, z, 6) || hayCasa(casas, x, z, -20) || enPlaza(plazas, x, z, 12)) continue;
    if (alCamino(tramos, x, z, 40).d < 40) continue;
    const n = limitar(Math.round(h), 0, 3),
      que =
        azar(k * 5.1) < 0.2 && n < 3
          ? 'flor'
          : azar(k * 3.3) < 0.09 || n === 3
            ? 'piedrita'
            : 'pasto';
    r.push({ x, z, nivel: n, que, k });
  }
  return r.sort((a, b) => b.z - a.z);
}
