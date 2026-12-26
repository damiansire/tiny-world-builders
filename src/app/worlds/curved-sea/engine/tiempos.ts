/* When each thing appeared, and what was shaken. All in seconds of this world. */
import { limitar } from '../../../drawings/azar';

/** From here on, nobody remembers that something was new. */
export const VIEJO = 12;
const SALTA = 0.7,
  ESTIRA = 0.5;
export type Tiempos = ReturnType<typeof crearTiempos>;

export function crearTiempos(quieto: () => boolean) {
  let ahora = 0,
    t = 0;
  const nacio = new Map<string, number>(),
    saltos = new Map<string, { readonly t: number; readonly f: number }>(),
    estirones = new Map<string, number>();
  return {
    ahora: () => ahora,
    /** The time of the sea and the wind: with reduced motion it does not go on. */
    t: () => t,
    avanzar(dt: number): void {
      ahora += dt;
      if (!quieto()) t += dt;
      // Here and not when they are painted: something that jumps may be out of the screen.
      for (const [c, s] of saltos) if (ahora - s.t > SALTA) saltos.delete(c);
      for (const [c, d] of estirones) if (ahora - d > ESTIRA) estirones.delete(c);
    },
    nace(clave: string): void {
      nacio.set(clave, ahora);
    },
    /** What nobody saw appear was always there. */
    edad(clave: string): number {
      const d = nacio.get(clave);
      if (d === undefined || quieto()) return 99;
      if (ahora - d > VIEJO) nacio.delete(clave);
      return ahora - d;
    },
    /** It jumps with the shaking of the ground, `dentroDe` seconds from now. */
    saltar(clave: string, fuerza: number, dentroDe: number): void {
      if (!quieto()) saltos.set(clave, { t: ahora + dentroDe, f: fuerza });
    },
    /** How high it is now, in units. */
    salto(clave: string): number {
      const s = saltos.get(clave);
      if (!s) return 0;
      const e = ahora - s.t;
      return e < 0 || e > SALTA ? 0 : Math.abs(Math.sin(e * 9)) * 15 * s.f * (1 - e / SALTA);
    },
    /** Something that was there got taller. */
    estirar(clave: string): void {
      estirones.set(clave, ahora);
    },
    /** How much taller than it is it looks now. */
    estirado(clave: string): number {
      const d = estirones.get(clave);
      if (d === undefined || quieto()) return 1;
      const p = limitar((ahora - d) / ESTIRA, 0, 1);
      return 1 + 0.12 * Math.sin(p * 9) * (1 - p);
    },
    /** Something is still jumping. */
    seMueve: (): boolean => saltos.size > 0 || estirones.size > 0,
    /** Going back is not a birth. */
    olvidar(): void {
      nacio.clear();
      saltos.clear();
      estirones.clear();
    },
  };
}
