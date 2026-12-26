/* When each thing appeared, was touched or began to put itself together. In seconds of this world. */
import { limitar } from '../../../drawings/azar';
import { salePasado } from '../../../drawings/pincel';

const NACE = 0.5,
  SACUDON = 0.55;
/** A house arrives in pieces: how long between two of them, and how long each one flies. */
const ENTRE_PIEZAS = 0.05,
  VUELA = 0.44;
/** While it grows, a thing is `talla` times its size and `ancho` times as wide. */
export interface Postura {
  readonly talla: number;
  readonly ancho: number;
}
const QUIETA: Postura = { talla: 1, ancho: 1 };
export type Tiempos = ReturnType<typeof crearTiempos>;

export function crearTiempos(quieto: () => boolean) {
  let ahora = 0;
  const nacio = new Map<string, number>(),
    golpes = new Map<string, number>(),
    armando = new Map<number, { readonly desde: number; readonly pisoYa: number }>();
  return {
    ahora: () => ahora,
    avanzar(dt: number): void {
      ahora += dt;
      for (const [clave, t] of nacio) if (ahora - t > NACE) nacio.delete(clave);
      for (const [clave, t] of golpes) if (ahora - t > SACUDON) golpes.delete(clave);
    },
    nacer(clave: string): void {
      if (!quieto()) nacio.set(clave, ahora);
    },
    golpear(clave: string): void {
      if (!quieto()) golpes.set(clave, ahora);
    },
    /** It arrives a little too big and swings, and when it is touched it swings again. */
    postura(clave: string): Postura {
      const t = nacio.get(clave),
        g = golpes.get(clave);
      if (t === undefined && g === undefined) return QUIETA;
      const p = t === undefined ? 1 : (ahora - t) / NACE,
        q = g === undefined ? 1 : (ahora - g) / SACUDON;
      return {
        talla: Math.max(0.05, salePasado(limitar(p * 1.25, 0, 1))),
        ancho: 1 + 0.16 * Math.sin(p * 9) * Math.max(0, 1 - p) + 0.09 * Math.sin(q * 13) * (1 - q),
      };
    },
    /** A house begins to put itself together. The floors that it already had stay where they are. */
    armar(id: number, pisoYa: number): void {
      if (!quieto()) armando.set(id, { desde: ahora, pisoYa });
    },
    armando: (id: number) => armando.get(id),
    /** From 0 to 1, how much of its flight the piece number `k` has done. */
    vuelo: (desde: number, k: number): number =>
      limitar((ahora - desde - k * ENTRE_PIEZAS) / VUELA, 0, 1),
    armada(id: number): void {
      armando.delete(id);
    },
    /** A house that was taken away halfway will never be finished. */
    quedan(ids: ReadonlySet<number>): void {
      for (const id of armando.keys()) if (!ids.has(id)) armando.delete(id);
    },
    hayAlgo: () => nacio.size + golpes.size + armando.size > 0,
    /** Everything is where it goes. */
    olvidar(): void {
      nacio.clear();
      golpes.clear();
      armando.clear();
    },
  };
}
