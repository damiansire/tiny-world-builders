/* Path: it paves the squares where the hand goes. Over the water, the bridge comes out by itself. */
import { TEXTS } from '../../texts';
import { superficie } from '../guia';
import { U } from '../iso';
import { CELDAS, EN_OBRA, celda, xDe, yDe } from '../mapa';
import type { Mundo } from '../mundo';
import type { Lugar } from '../tipos';
import { NADA, type Dicho, type Herramienta, type Taller } from './herramienta';

const T = TEXTS.paths;
/**
 * From a square to another one, going by their sides: a path is not walked through a corner. Where there are two
 * ways around it, it takes the one that `va`.
 */
export function pasos(de: Lugar, a: Lugar, va: (c: number) => boolean): number[] {
  const celdas = [celda(de.x, de.y)];
  let { x, y } = de;
  while (x !== a.x || y !== a.y) {
    const [dx, dy] = [Math.sign(a.x - x), Math.sign(a.y - y)],
      primeroX = Math.abs(a.x - x) >= Math.abs(a.y - y),
      va1 = va(primeroX ? celda(x + dx, y) : celda(x, y + dy));
    if (dx && (!dy || primeroX === va1)) x += dx;
    else y += dy;
    celdas.push(celda(x, y));
  }
  return celdas;
}

/** Whether there can be a path in a square. Over the others the hand waits, and goes on from where it was. */
export const hayDonde =
  ({ ocupadas }: Mundo) =>
  (c: number): boolean =>
    CELDAS.has(c) && !EN_OBRA.has(c) && !ocupadas().has(c);

export function crearCamino({ mundo, vista }: Taller): Herramienta {
  const { caminos, ocupadas, agua } = mundo;
  let ultimo: Lugar | null = null;
  const va = hayDonde(mundo);
  return {
    pasa({ p }) {
      if (!p) {
        ultimo = null;
        return false;
      }
      if (!va(celda(p.x, p.y))) return false;
      const nuevas = pasos(ultimo ?? p, p, va).filter((c) => va(c) && !caminos().has(c));
      ultimo = p;
      if (!nuevas.length) return false;
      caminos.update((cs) => new Set([...cs, ...nuevas]));
      for (const c of nuevas) {
        const x = (xDe(c) + 0.5) * U,
          y = (yDe(c) + 0.5) * U;
        vista.motas.soplar(agua().has(c) ? 'gota' : 'polvo', x, y, superficie(mundo, c));
        vista.guia.brincar(c, vista.tiempos.ahora());
      }
      return true;
    },
    olvida() {
      ultimo = null;
    },
    muestra({ p }, _t, pulsada) {
      if (!p) return NADA;
      const c = celda(p.x, p.y),
        mal = !va(c);
      let dicho: Dicho | null = null;
      if (mal) dicho = [ocupadas().has(c) ? TEXTS.house : TEXTS.not, true];
      else if (!caminos().has(c)) dicho = [agua().has(c) ? T.bridge : T.path];
      return {
        dicho: pulsada ? null : dicho,
        marcas: [vista.guia.cuadro(p, { mal })],
      };
    },
  };
}
