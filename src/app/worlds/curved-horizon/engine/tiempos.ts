/* When each thing appeared, was pushed or began to put itself together. All in seconds of this world. */
import { limitar } from '../../../drawings/azar';
import { loQueTarda, type Porte } from '../../../drawings/casas';
import { salePasado } from '../../../drawings/pincel';

/** What grows is over by now. */
const BROTA = 1.2;
export type Tiempos = ReturnType<typeof crearTiempos>;

export function crearTiempos() {
  let ahora = 0;
  const nacio = new Map<string, number>(),
    golpes = new Map<string, number>(),
    armando = new Map<number, { readonly desde: number; readonly tarda: number }>();
  const edad = (clave: string): number => ahora - (nacio.get(clave) ?? -99);
  return {
    ahora: () => ahora,
    avanzar(dt: number): void {
      ahora += dt;
    },
    nace(clave: string, dentroDe = 0): void {
      nacio.set(clave, ahora + dentroDe);
    },
    /** What nobody saw appear was always there. */
    edad,
    /** From 0 to 1, a little too far on its way. */
    crece(clave: string, tarda = 0.55): number {
      const p = limitar(edad(clave) / tarda, 0, 1);
      return p < 1 ? salePasado(p) : 1;
    },
    golpear(clave: string, dentroDe = 0): void {
      golpes.set(clave, ahora + dentroDe);
    },
    /** A push that swings and calms down. */
    sacudon(clave: string, ritmo: number, fuerza: number, calma: number): number {
      const g = golpes.get(clave);
      if (g === undefined) return 0;
      const e = ahora - g;
      if (e > 1.6) golpes.delete(clave);
      return e < 0 || e > 1.6 ? 0 : Math.sin(e * ritmo) * fuerza * Math.exp(-e * calma);
    },
    /** A house puts itself together. `ya` is how much of that is already standing. */
    armar(id: number, casa: Porte, ya = 0): void {
      armando.set(id, { desde: ahora - ya, tarda: loQueTarda(casa) });
    },
    /** For how long it has been doing it, or null when it is done. */
    armado(id: number): number | null {
      const a = armando.get(id);
      if (!a) return null;
      if (ahora - a.desde < a.tarda) return ahora - a.desde;
      armando.delete(id);
      return null;
    },
    /** Something is still growing: its shadow grows with it. */
    brotando(): boolean {
      for (const [clave, t] of nacio) {
        if (ahora - t < BROTA) return true;
        nacio.delete(clave);
      }
      for (const [id, { desde, tarda }] of armando) {
        if (ahora - desde < tarda) return true;
        armando.delete(id);
      }
      return false;
    },
    olvidar(): void {
      nacio.clear();
      golpes.clear();
      armando.clear();
    },
  };
}
