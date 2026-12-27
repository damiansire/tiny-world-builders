/* Land: a stroke glues one more sheet of card, or cuts one. */
import { TEXTS } from '../../texts';
import { apilar, nivel, silueta } from '../campo';
import { SUELO, trazar } from '../hoja';
import { HOJA, TOPE, enFija } from '../pagina';
import { CREMA } from '../papel';
import { tintaDeTierra } from '../tinta';
import type { Punto, Trazo } from '../tipos';
import { enLaPagina, type Herramienta, type Taller } from './herramienta';

const T = TEXTS.land;
/** Half of the width of a stroke, and how far one point is from the next. */
const SUBE = 92,
  BAJA = 74,
  PASO = 24;

export function crearTierra({ mundo, vista, frame }: Taller): Herramienta {
  const { terreno, abierto } = mundo;
  let puntos: Punto[] = [],
    sube = true,
    trazo: Trazo | null = null;

  /** The sheet comes from above and is glued, or it flies away. */
  function volar(t: Trazo, antes: Float32Array): void {
    const { aire } = vista,
      [x, z] = puntos[puntos.length >> 1],
      habia = nivel(antes, x, z),
      n = Math.max(0, habia);
    vista.desde([x, z]);
    if (!sube) return aire.volar(t, [x, z], n * HOJA, SUELO[n]);
    const llega = Math.min(TOPE, habia + 1);
    aire.volar(t, [x, z], llega * HOJA, SUELO[llega], () =>
      aire.soltar(x, z, n * HOJA + 24, [CREMA, SUELO[n][0], '#d0e5a0'], 14),
    );
  }
  return {
    porEncima: true,
    sigue({ x, z }) {
      if (!puntos.length) sube = frame.variant('tierra') !== 'baja';
      const u = puntos[puntos.length - 1];
      if (enLaPagina(x, z) && (!u || Math.hypot(x - u[0], z - u[1]) > PASO)) {
        puntos = [...puntos, [x, z]];
        // A tap is a stroke too: a very short one.
        const linea = puntos.length > 1 ? puntos : [puntos[0], [x + 1, z] as const];
        trazo = { sube: sube ? 1 : -1, r: sube ? SUBE : BAJA, puntos: linea };
      }
      if (!trazo) return [TEXTS.outside, true];
      if (sube) return [T.sheet];
      return [abierto() && nivel(mundo.altura(), x, z) > 0 ? T.cut : T.water];
    },
    suelta() {
      if (!trazo) return [TEXTS.outside, true];
      const nuevo = trazo,
        antes = apilar(terreno()),
        va = apilar([...terreno(), nuevo]);
      if (antes.every((h, n) => Math.abs(h - va[n]) < 0.3)) {
        if (puntos.every(([x, z]) => enFija(x, z))) return [T.built, true];
        return [sube ? T.top : T.bottom, true];
      }
      terreno.update((l) => [...l, nuevo]);
      if (abierto() && !vista.quieto()) volar(nuevo, antes);
      return true;
    },
    olvida() {
      puntos = [];
      trazo = null;
    },
    tinta(c, P) {
      if (!trazo) return;
      const [x, z] = puntos[puntos.length - 1],
        h = vista.alto(x, z);
      c.fillStyle = sube ? 'rgba(255, 246, 214, .5)' : 'rgba(60, 150, 180, .42)';
      trazar(c, P, silueta(trazo), h);
      c.fill();
      tintaDeTierra(c, P, trazo, h);
    },
  };
}
