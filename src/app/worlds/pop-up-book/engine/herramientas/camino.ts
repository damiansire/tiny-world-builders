/* Path: a line of ink. What it goes over decides the rest. */
import { TEXTS } from '../../texts';
import type { Proyeccion } from '../camara';
import { moja } from '../campo';
import { hayCasa } from '../derivar';
import { alCamino, fino } from '../lineas';
import { enFija } from '../pagina';
import { tintaDeCamino } from '../tinta';
import type { Lienzo, Linea, Punto } from '../tipos';
import { enLaPagina, temblor, type Herramienta, type Punta, type Taller } from './herramienta';

const T = TEXTS.path;
/** One point every so many units, and how near another path it joins it. */
const PASO = 40,
  SE_UNE = 46;

export function crearCamino({ mundo, vista }: Taller): Herramienta {
  const { camino, casas, abierto } = mundo;
  /** A stroke that goes through something is two pieces. */
  let tramos: Punto[][] = [],
    cortado = true,
    mano: Punto | null = null,
    /** Where it came down, until the hand goes somewhere: a tap that trembles is not a path. */
    toco: Punta | null = null,
    quieta = true;

  const pasa = (x: number, z: number): boolean =>
    enLaPagina(x, z) && !enFija(x, z, -34) && !hayCasa(casas(), x, z, 2);
  const pintar = (c: Lienzo, P: Proyeccion, lineas: readonly Linea[]): void => {
    for (const l of lineas) {
      if (l.length < 2) continue;
      const p = fino(l);
      tintaDeCamino(c, P, p, vista.alto, {
        color: 'rgba(255, 246, 214, .85)',
        ancho: 15,
        seguida: true,
      });
      tintaDeCamino(c, P, p, vista.alto, { ancho: 7, seguida: true });
    }
  };
  return {
    porEncima: true,
    sigue(q) {
      const { x, z, X, Y } = q;
      toco ??= q;
      quieta &&= Math.hypot(X - toco.X, Y - toco.Y) <= temblor(q);
      if (!pasa(x, z)) {
        cortado = true;
        mano = null;
        return [T.blocked, true];
      }
      let p: Punto = [x, z];
      if (cortado) {
        const c = alCamino(camino(), x, z, SE_UNE);
        if (!tramos.length && c.d < SE_UNE) p = [c.x, c.z];
        tramos.push([p]);
        cortado = false;
      }
      mano = p;
      const t = tramos[tramos.length - 1];
      while (!quieta) {
        const [ux, uz] = t[t.length - 1],
          d = Math.hypot(x - ux, z - uz);
        if (d < PASO) break;
        t.push([ux + ((x - ux) * PASO) / d, uz + ((z - uz) * PASO) / d]);
      }
      return abierto() && moja(mundo.altura(), x, z) ? [T.bridge] : null;
    },
    suelta() {
      const buenos = tramos.filter((t) => t.length > 1);
      if (!buenos.length) return cortado ? [T.blocked, true] : false;
      const ultimo = buenos[buenos.length - 1],
        fin = ultimo[ultimo.length - 1],
        otros = [...camino(), ...buenos.slice(0, -1).map((puntos) => ({ puntos }))],
        c = alCamino(otros, ...fin, SE_UNE);
      // Another line, and not one point more in the same: `fino` already knows that one by heart.
      if (c.d < SE_UNE && c.d > 1) buenos[buenos.length - 1] = [...ultimo, [c.x, c.z]];
      camino.update((l) => [...l, ...buenos.map((puntos) => ({ puntos }))]);
      vista.secar((lienzo) => mojar(lienzo, buenos));
      return true;
    },
    olvida() {
      tramos = [];
      cortado = quieta = true;
      mano = toco = null;
    },
    tinta(c, P) {
      // Up to the hand, also when the next point is still not there.
      const ultimo = tramos.length - 1;
      pintar(
        c,
        P,
        tramos.map((t, k) => (mano && k === ultimo ? [...t, mano] : t)),
      );
    },
  };
  function mojar(c: Lienzo, lineas: readonly Linea[]): void {
    vista.conTinta(c, (P) => pintar(c, P, lineas));
  }
}
