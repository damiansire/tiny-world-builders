/* When each thing was born or pushed. All in seconds of this world: when it is not seen, it does not go on. */
import { salta } from './numeros';

/** How long what grows takes, and a push. */
const CRECE_S = 0.5,
  GOLPE_S = 1.6,
  /** The longest frame: a slow computer sees things grow in their time, and a page that comes back does not jump. */
  CUADRO_S = 0.25;

export type Tiempos = ReturnType<typeof crearTiempos>;
export function crearTiempos() {
  let ahora = 0;
  const nacidas = new Map<string, { readonly desde: number; readonly tarda: number }>(),
    golpes = new Map<string, { readonly desde: number; readonly fuerza: number }>();
  return {
    ahora: () => ahora,
    avanzar(s: number): void {
      ahora += Math.min(CUADRO_S, s);
      for (const [clave, { desde, tarda }] of nacidas)
        if (ahora - desde > tarda) nacidas.delete(clave);
      for (const [clave, { desde }] of golpes) if (ahora - desde > GOLPE_S) golpes.delete(clave);
    },
    nacer(clave: string, tarda = CRECE_S): void {
      nacidas.set(clave, { desde: ahora, tarda });
    },
    /** How long ago it was born. What is already whole was always there. */
    edad(clave: string): number {
      const n = nacidas.get(clave);
      return n ? ahora - n.desde : Infinity;
    },
    /** How big it is already: from 0 to 1, a bit too far on its way. */
    crece(clave: string): number {
      const n = nacidas.get(clave);
      return n ? salta((ahora - n.desde) / CRECE_S) : 1;
    },
    brotando: () => nacidas.size > 0,
    sacudir(clave: string, fuerza = 1): void {
      golpes.set(clave, { desde: ahora, fuerza });
    },
    /** How far to one side it is from its last push: it swings and calms down. */
    golpe(clave: string): number {
      const g = golpes.get(clave);
      if (!g) return 0;
      const t = ahora - g.desde;
      return Math.sin(t * 17) * Math.exp(-t * 4.2) * g.fuerza;
    },
    sacudiendo: () => golpes.size > 0,
    /** Only these stay, with another key. Before any is born, and all at once: a key may pass from one to another. */
    mudar(claves: readonly (readonly [de: string, a: string])[]): void {
      for (const suyos of [nacidas, golpes] as Map<string, unknown>[]) {
        const quedan = claves.map(([de, a]) => [a, suyos.get(de)] as const);
        suyos.clear();
        for (const [a, suyo] of quedan) if (suyo) suyos.set(a, suyo);
      }
    },
    olvidar(clave: string): void {
      nacidas.delete(clave);
      golpes.delete(clave);
    },
  };
}
