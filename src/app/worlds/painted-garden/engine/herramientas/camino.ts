/* A path in one stroke. It begins on another one, or ends on it, when it is close. */
import { TEXTS } from '../../texts';
import { seAlcanza, type Punta } from '../apuntar';
import { BRIZNAS } from '../pasto/tintas';
import { ocupado, pegado, siguiente } from '../sitio';
import { NIVEL, en, lejos } from '../suelo';
import type { Punto, Trazo } from '../tipos';
import { BORRA, DE_CAMINO, anillo, type Dicho, type Herramienta, type Taller } from './herramienta';

/** Between one point and the next, and how close another path has to be to begin on it or to end on it. */
const PASO = 23,
  EMPIEZA = 38,
  TERMINA = 44;
/** With fewer points it was a tap. */
const MINIMO = 3;

export function crearCamino({ mundo, vista }: Taller): Herramienta {
  const { camino, lineas, terreno } = mundo;
  let trazo: {
    readonly id: number;
    readonly antes: readonly Trazo[];
    puntos: readonly Punto[];
    /** A house or a building is in the way. */
    choca: boolean;
  } | null = null;

  /** Where a stroke that begins there would have its first point. */
  function desde({ x, y }: Punta): Punto | null {
    return pegado(lineas(), x, y, EMPIEZA) ?? (ocupado(mundo, x, y, 6) ? null : [x, y]);
  }
  /** Goes towards the hand until something is in the way. Says whether it got longer. */
  function alargar({ x, y }: Punta): boolean {
    if (!trazo) return false;
    const puntos = [...trazo.puntos];
    trazo.choca = false;
    for (;;) {
      const [ux, uy] = puntos[puntos.length - 1],
        d = lejos(ux, uy, x, y);
      if (d < PASO) break;
      const nx = ux + ((x - ux) / d) * PASO,
        ny = uy + ((y - uy) / d) * PASO;
      if (ocupado(mundo, nx, ny, 4)) {
        trazo.choca = true;
        break;
      }
      puntos.push([nx, ny]);
    }
    const crecio = puntos.length > trazo.puntos.length;
    trazo.puntos = puntos;
    return crecio;
  }
  const escribir = ({ id, antes, puntos }: NonNullable<typeof trazo>): void =>
    camino.set([...antes, { id, puntos }]);
  /** All of it is behind a building or a hill: nobody would see it, and nobody could take it away. */
  function tapado({ id }: NonNullable<typeof trazo>): boolean {
    const obras = vista.cosas().filter((c) => c.tipo === 'obra');
    return !lineas().some(
      (l) => l.id === id && l.puntos.some((p) => seAlcanza(obras, terreno(), p, BORRA)),
    );
  }
  function salpicar([x, y]: Punto): void {
    const sy = vista.seVe(x, y);
    if (en(terreno(), x, y) < NIVEL) {
      vista.motas.gotas(x, sy, 3);
      return;
    }
    vista.motas.polvo(x, sy, 2, DE_CAMINO);
    vista.motas.hojas(x, sy, 2, BRIZNAS, 0.6);
  }

  return {
    pasa(q) {
      if (!trazo) {
        const primero = desde(q);
        if (primero)
          trazo = { id: siguiente(camino()), antes: camino(), puntos: [primero], choca: false };
        return;
      }
      if (!alargar(q)) return;
      escribir(trazo);
      salpicar(trazo.puntos[trazo.puntos.length - 1]);
    },
    suelta() {
      if (!trazo) return;
      const { id, antes, puntos } = trazo;
      if (puntos.length < MINIMO) {
        camino.set(antes);
        return;
      }
      const ultimo = puntos[puntos.length - 1],
        otro = pegado(lineas(), ...ultimo, TERMINA, id);
      if (otro && lejos(...ultimo, ...otro) > 5) {
        trazo.puntos = [...puntos.slice(0, -1), otro];
        escribir(trazo);
      }
      if (tapado(trazo)) {
        camino.set(antes);
        return;
      }
      // She comes to try the new path.
      const [x, y] = trazo.puntos[trazo.puntos.length - 1];
      vista.angie.ir({ x, y });
    },
    olvida() {
      trazo = null;
    },
    marca(ctx, q, pulsada) {
      if (pulsada) return;
      const primero = desde(q),
        [x, y] = primero ?? [q.x, q.y],
        seUne = !!primero && (x !== q.x || y !== q.y);
      anillo(ctx, x, vista.seVe(x, y), seUne ? 27 : 22, !!primero, true);
    },
    muestra(_ctx, q, _t, pulsada): Dicho | null {
      if (trazo?.choca || (!trazo && !desde(q))) return [TEXTS.path.no, true];
      if (!pulsada || !trazo || trazo.puntos.length < MINIMO) return [TEXTS.path.how];
      return tapado(trazo) ? [TEXTS.path.no, true] : null;
    },
  };
}
