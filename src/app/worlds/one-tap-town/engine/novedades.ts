/* What appeared by itself since the last time that somebody looked. */
import type { Mundo } from './mundo';
import { celdas } from './tablero';
import type { Dibujo } from './tipos';

/** How much of it a piece has. More than before is news. */
const HAY = {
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
  puerta: (d, i, todos) => todos[celdas[i].lados[d.puerta]]?.que === 'camino',
  bosque: (d) => d.brota === 'bosque',
  // The garden of a courtyard comes up without a seed.
  brota: (d) => !!d.brota && !d.patio,
  farol: (d) => d.farol,
} satisfies Readonly<
  Record<string, (d: Dibujo, i: number, todos: readonly Dibujo[]) => number | boolean>
>;
type DeUnaPieza = keyof typeof HAY;
export type Suceso = DeUnaPieza | 'guirnalda';
const SUCESOS = Object.keys(HAY) as DeUnaPieza[];

export function crearNovedades(mundo: Mundo, contar: (que: Suceso) => void) {
  let habia = mundo.dibujos(),
    ataban = mundo.guirnaldas();
  /** The piece where each thing was seen the last time that it was news. */
  const donde = new Map<Suceso, number>();
  function esNuevo(que: DeUnaPieza, i: number, hoy: readonly Dibujo[]): boolean {
    const [a, b] = [habia[i], hoy[i]];
    // A door is news when it moves: not if it comes with its house, nor if the path came to it.
    if (que === 'puerta' && (!a.volumen || a.puerta === b.puerta)) return false;
    return Number(HAY[que](b, i, hoy)) > Number(HAY[que](a, i, habia));
  }
  return {
    /** With `callado`, nobody hears about it: going back is not a discovery. */
    comparar(callado = false): void {
      const hoy = mundo.dibujos(),
        atan = mundo.guirnaldas();
      if (hoy === habia) return;
      const hay = (que: Suceso, i: number): void => {
        donde.set(que, i);
        contar(que);
      };
      if (!callado) {
        if (atan.length > ataban.length)
          hay(
            'guirnalda',
            atan.find((p) => !ataban.some((o) => o[0] === p[0] && o[1] === p[1]))![0],
          );
        hoy.forEach((b, i) => {
          if (habia[i] !== b) for (const que of SUCESOS) if (esNuevo(que, i, hoy)) hay(que, i);
        });
      }
      habia = hoy;
      ataban = atan;
    },
    /** It is still there: what waited to be told may have been erased. */
    sigue(que: Suceso): boolean {
      const i = donde.get(que);
      if (i === undefined) return false;
      if (que === 'guirnalda') return mundo.guirnaldas().some((p) => p.includes(i));
      const hoy = mundo.dibujos();
      return !!HAY[que](hoy[i], i, hoy);
    },
  };
}
