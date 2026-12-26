/* The view in the hand: one point of it, or two fingers. When it is let go while it moves, it was thrown. */
import type { Camara } from './camara';

/** Where it is held, and how far apart the fingers are. With only one point, 1. */
export interface Agarre {
  readonly x: number;
  readonly y: number;
  readonly d: number;
}
/** The last moments of a drag say how fast it was thrown. */
const RASTRO_MS = 90,
  /** Two events can come together: nothing was thrown in less than a frame. */
  CUADRO_MS = 16;

export function crearArrastre(camara: Camara) {
  let ahora: Agarre | null = null,
    primero: Agarre | null = null,
    /** Until it goes this far, in pixels, it may be only a tap. */
    holgura = 0,
    rastro: { readonly x: number; readonly y: number; readonly ms: number }[] = [];
  return {
    hay: () => ahora !== null,
    conDos: () => ahora !== null && ahora.d !== 1,
    agarrar(a: Agarre, sueltaEn = 0): void {
      ahora = primero = a;
      holgura = sueltaEn;
      rastro = [];
      camara.parar();
    },
    llevar(a: Agarre, ms: number): void {
      if (!ahora || !primero || Math.hypot(a.x - primero.x, a.y - primero.y) < holgura) return;
      holgura = 0;
      camara.arrastrar(a.x - ahora.x, a.y - ahora.y);
      if (a.d !== ahora.d) camara.acercar(a.d / ahora.d, a.x, a.y, true);
      ahora = a;
      rastro = [...rastro.filter((r) => ms - r.ms < RASTRO_MS), { x: a.x, y: a.y, ms }];
    },
    /** Says whether it was only a tap. */
    soltar(ms: number): boolean {
      const fue = holgura > 0,
        ultimos = rastro.filter((r) => ms - r.ms < RASTRO_MS),
        de = ultimos[0],
        a = ultimos[ultimos.length - 1];
      ahora = primero = null;
      if (de && a.ms > de.ms) {
        const s = Math.max(a.ms - de.ms, CUADRO_MS) / 1000;
        camara.soltar((a.x - de.x) / s, (a.y - de.y) / s);
      }
      return fue;
    },
  };
}
