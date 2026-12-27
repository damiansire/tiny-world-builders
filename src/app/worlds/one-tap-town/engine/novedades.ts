/* What appeared by itself since the last time that somebody looked. */
import type { Mundo } from './mundo';
import { celdas } from './tablero';
import type { Dibujo } from './tipos';

/** The town as it was drawn at some moment. */
interface Pueblo {
  readonly son: readonly Dibujo[];
  readonly atan: ReturnType<Mundo['guirnaldas']>;
}
/** How much of it a piece has. More than before is news. */
const HAY = {
  guirnalda: (_, i, { atan }) => atan.filter((p) => p.includes(i)).length,
  arco: (d) => !!d.volumen?.base,
  patio: (d) => d.patio,
  torre: (d) => d.torre,
  cascada: (d) => d.cascada.length,
  vacio: (d) => d.alVacio.length,
  escalera: (d) => d.escaleras.length,
  muelle: (d) => d.muelle,
  puente: (d) => d.puente && !d.muelle,
  palafito: (d) => d.palafito,
  plaza: (d) => d.plaza.length,
  techo: (d) => d.techo.includes(1),
  balcon: (d) => d.balcones.length,
  puerta: (d, i, { son }) => son[celdas[i].lados[d.puerta]]?.que === 'camino',
  bosque: (d) => d.brota === 'bosque',
  // The garden of a courtyard comes up without a seed.
  brota: (d) => !!d.brota && !d.patio,
  farol: (d) => d.farol,
} satisfies Readonly<Record<string, (d: Dibujo, i: number, pueblo: Pueblo) => number | boolean>>;
export type Suceso = keyof typeof HAY;
const SUCESOS = Object.keys(HAY) as Suceso[];
const cuanto = (que: Suceso, i: number, pueblo: Pueblo): number =>
  Number(HAY[que](pueblo.son[i], i, pueblo));

/** `contar` says whether the notice begins to wait with this. */
export function crearNovedades(mundo: Mundo, contar: (que: Suceso) => boolean) {
  const mirar = (): Pueblo => ({ son: mundo.dibujos(), atan: mundo.guirnaldas() });
  let habia = mirar();
  /** How much each piece had, of those that were news since the notice began to wait. */
  const antes = new Map<Suceso, Map<number, number>>();
  function esNuevo(que: Suceso, i: number, hay: Pueblo): boolean {
    const [a, b] = [habia.son[i], hay.son[i]];
    // A door is news when it moves: not if it comes with its house, nor if the path came to it.
    if (que === 'puerta' && (!a.volumen || a.puerta === b.puerta)) return false;
    return cuanto(que, i, hay) > cuanto(que, i, habia);
  }
  function anotar(que: Suceso, i: number): void {
    if (contar(que)) antes.set(que, new Map());
    const tenia = antes.get(que),
      tuvo = cuanto(que, i, habia);
    tenia?.set(i, Math.min(tuvo, tenia.get(i) ?? tuvo));
  }
  return {
    /** With `callado`, nobody hears about it: going back is not a discovery. */
    comparar(callado = false): void {
      const hay = mirar();
      if (hay.son === habia.son) return;
      if (!callado)
        hay.son.forEach((b, i) => {
          if (habia.son[i] !== b)
            for (const que of SUCESOS) if (esNuevo(que, i, hay)) anotar(que, i);
        });
      habia = hay;
    },
    /** Some piece still has more than before: what waited to be told may have been erased. */
    sigue(que: Suceso): boolean {
      const hay = mirar();
      return [...(antes.get(que) ?? [])].some(([i, tuvo]) => cuanto(que, i, hay) > tuvo);
    },
  };
}
