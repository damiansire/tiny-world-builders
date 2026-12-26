/* The hour in the hand: it is dragged, it goes alone to where somebody points, or it goes by. */
import { computed, signal } from '@angular/core';
import { limitar } from '../../../drawings/azar';
import type { Dial } from '../../../kit/world';
import { TEXTS } from '../texts';
import { aLaMarca, horaDe } from './arco';
import { pintarEsfera } from './esfera';
import type { Mundo } from './mundo';

/** The arc goes from dawn to midnight. The rest of the night only goes by, or is for the keys. */
const DESDE = 6,
  HASTA = 24,
  AMANECE = 30;
const comoHora = (hora: number): string => {
  const h = hora % 24,
    // In steps of ten minutes: a clock that never stops cannot be read.
    m = Math.floor((h % 1) * 6) * 10;
  return `${Math.floor(h)}:${String(m).padStart(2, '0')}`;
};
/** Hours in a second: slower where the light changes most, and the end of the night goes by soon. */
const ritmo = (h: number): number => (h > HASTA ? 1.3 : h > 17 && h < 21.5 ? 0.14 : 0.22);

export function crearReloj(mundo: Mundo) {
  const { hora } = mundo,
    calma = matchMedia('(prefers-reduced-motion: reduce)'),
    corre = signal(false);
  let va: number | null = null,
    tocado = false;
  /** The hand has it. */
  function toma(): void {
    corre.set(false);
    va = null;
    tocado = true;
  }

  const dial: Dial = {
    names: TEXTS.clock,
    min: DESDE,
    max: AMANECE,
    step: 0.5,
    value: hora.asReadonly(),
    text: computed(() => [TEXTS.moments[mundo.momento()], comoHora(hora())] as const),
    toValue: horaDe,
    set(h) {
      toma();
      hora.set(h);
    },
    go(h) {
      toma();
      // From the end of the night there is less way through the dawn.
      if (hora() > HASTA) hora.set(hora() > 27 ? DESDE : HASTA);
      if (calma.matches) hora.set(aLaMarca(h));
      else va = aLaMarca(h);
    },
    running: corre.asReadonly(),
    run(si) {
      toma();
      corre.set(si);
    },
    paint: (g) => pintarEsfera(g, mundo),
  };
  return {
    dial,
    /** Whether somebody has already moved it. */
    tocado: () => tocado,
    /** Once in each frame. Says whether it is moving. */
    avanzar(dt: number): boolean {
      const h = hora();
      if (va !== null) {
        const falta = va - h;
        if (Math.abs(falta) < 0.02) {
          hora.set(va);
          va = null;
        } else {
          const paso = limitar(Math.abs(falta) * 2.6, 0.5, 7) * dt;
          hora.set(h + Math.sign(falta) * Math.min(Math.abs(falta), paso));
        }
      } else if (corre()) {
        const n = h + ritmo(h) * dt;
        hora.set(n >= AMANECE ? n - 24 : n);
      } else return false;
      return true;
    },
  };
}
