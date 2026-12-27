/* The clock of the world: when each thing was born, and what was shaken. */
import { limitar } from '../../../drawings/azar';
import { salePasado } from '../../../drawings/pincel';
import type { Cosa } from './cosas';

/**
 * What a thing takes to grow, and how long after a birth something may still be moving: the last one is a face of the
 * roof of the tallest house.
 */
const CRECE_S = 0.45,
  RECIENTE_S = 2.1,
  TIEMBLA_S = 0.7;

export type Tiempos = ReturnType<typeof crearTiempos>;
/** With `quieto`, everything is already in its place. */
export function crearTiempos(quieto: () => boolean) {
  const nacio = new Map<string, number>(),
    golpe = new Map<string, number>();
  let ahora = 0,
    ultimo = -Infinity;
  return {
    ahora: () => ahora,
    avanzar(dt: number): void {
      ahora += dt;
      // Here and not where it is painted: what is erased or goes past the rim is not painted any more.
      for (const [k, desde] of golpe) if (ahora - desde > TIEMBLA_S) golpe.delete(k);
    },
    /** Who is new is born now. With `deSiempre`, they have always been there: nothing arrives flying. */
    mirar(cosas: readonly Cosa[], deSiempre = false): void {
      const hay = new Set<string>();
      for (const { clave } of cosas) {
        hay.add(clave);
        if (nacio.has(clave)) continue;
        nacio.set(clave, deSiempre || quieto() ? -Infinity : ahora);
        if (!deSiempre && !quieto()) ultimo = ahora;
      }
      for (const k of nacio.keys()) if (!hay.has(k)) nacio.delete(k);
    },
    edad: (clave: string): number => ahora - (nacio.get(clave) ?? -Infinity),
    /** From 0 to 1, and a little more on the way. */
    tamano({ clave, seArma }: Cosa): number {
      const edad = ahora - (nacio.get(clave) ?? -Infinity);
      return seArma || edad > CRECE_S ? 1 : salePasado(limitar(edad / CRECE_S, 0.02, 1));
    },
    /** Something that was already there puts together a part of it again. */
    renacer(clave: string, edad: number): void {
      if (quieto()) return;
      nacio.set(clave, ahora - edad);
      ultimo = ahora;
    },
    /** Something is still growing. */
    brotando: () => ahora - ultimo < RECIENTE_S,
    golpear(clave: string): void {
      if (!quieto()) golpe.set(clave, ahora);
    },
    /** How much longer it is because of the shake: 1 when it is still. */
    estira(clave: string): number {
      const desde = golpe.get(clave);
      if (desde === undefined) return 1;
      const q = ahora - desde;
      return 1 + Math.sin(q * 20) * 0.13 * Math.exp(-q * 6);
    },
    temblando: () => golpe.size > 0,
    /** It is as it is going to be from now on. */
    quieta: ({ clave }: Cosa): boolean =>
      !golpe.has(clave) && ahora - (nacio.get(clave) ?? -Infinity) > RECIENTE_S,
    /** Nothing is growing or shaking any more. */
    olvidar(): void {
      nacio.clear();
      golpe.clear();
      ultimo = -Infinity;
    },
  };
}
