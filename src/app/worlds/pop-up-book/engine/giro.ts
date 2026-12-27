/*
 * The book opens and closes. The ground is one sheet that rolls: it comes out of the fold, and what is on it
 * stands up when the roll has passed there.
 */
import { limitar } from '../../../drawings/azar';
import { escalon, salePasado } from '../../../drawings/pincel';
import { PAGINA, PAGINA_H } from './pagina';

const D = PAGINA.fondo;
/** In seconds: the way of the roll when it opens; when it begins to come back, and its way then. */
const ABRE = 0.95,
  ESPERA = 0.3,
  CIERRA = 0.8;
/** How long one piece takes to stand up, and to fall. */
const SUBE = 0.5,
  CAE = 0.28;

export type Giro = ReturnType<typeof crearGiro>;

export function crearGiro(ahora: () => number, quieto: () => boolean) {
  let abierto = false,
    ahi: { readonly abre: boolean; readonly t0: number; readonly dura: number } | null = null;
  const t = (): number => (ahi ? ahora() - ahi.t0 : 0);
  return {
    /** It is moving. */
    corre: () => ahi !== null,
    /** It is opening. */
    abre: () => !!ahi?.abre,
    /** Nothing stands: only the ink is seen. */
    plano: () => !ahi && !abierto,
    /** What is alive waits until the paper around it stands. */
    listo: () => (ahi ? ahi.abre && t() > 1.35 : abierto),
    empezar(abre: boolean): void {
      abierto = abre;
      ahi = { abre, t0: ahora(), dura: quieto() ? 0 : abre ? 1.55 : 1.2 };
    },
    /** True when it has just ended. */
    acabo(): boolean {
      if (!ahi || t() < ahi.dura) return false;
      ahi = null;
      return true;
    },
    /** How much of it stands, at that depth: from 0 to 1, and a little too far on its way up. */
    ola(z: number): number {
      if (!ahi) return abierto ? 1 : 0;
      if (!ahi.abre) return 1 - limitar((t() - (ESPERA - CAE) - (z / D) * CIERRA) / CAE, 0, 1) ** 2;
      const p = limitar((t() - ((D - z) / D) * ABRE - 0.03) / SUBE, 0, 1);
      return p > 0 ? salePasado(p) : 0;
    },
    /** The depth where the roll is. Without ground it is in the fold, and `null` is all of it. */
    rollo(): number | null {
      if (!ahi) return abierto ? null : D;
      if (ahi.abre) return D * (1 - limitar(t() / ABRE, 0, 1));
      return D * limitar((t() - ESPERA) / CIERRA, 0, 1);
    },
    /** What is h high lies on the page before the roll, and rises behind it. */
    alto(h: number, z: number): number {
      if (!ahi) return h;
      const bajo = PAGINA_H + 2 + (h - PAGINA_H) * 0.06,
        pasa = Math.max(0, (D - z) / D) * ABRE + 0.02,
        u = ahi.abre ? escalon(pasa, pasa + 0.34, t()) : 1 - escalon(0, 0.34, t());
      return bajo + (h - bajo) * u;
    },
  };
}
