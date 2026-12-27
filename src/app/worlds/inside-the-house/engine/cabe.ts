/* Whether something fits where the hand wants it, and the closest place where it does. */
import { limitar } from '../../../drawings/azar';
import { COLS_TOPE, D, H, PISOS_TOPE, cielorraso, mitadDe } from './casa';
import { TAMANOS, deSuelo, piesDe, seTocan } from './catalogo';
import { escalerasDe } from './derivar';
import { enElSuelo, enLaPared, esc } from './proyeccion';
import type { Casa, Cosa } from './tipos';

/** Why not: each one is a text in `texts.ts`. */
export type No =
  | 'fuera'
  | 'noEntra'
  | 'ocupado'
  | 'juntas'
  | 'otraAlfombra'
  | 'yaHay'
  | 'tapaEscalera'
  | 'alta'
  | 'ancha'
  | 'sinEscalera'
  | 'pisoLleno'
  | 'ladosLlenos';

/** What hangs on a wall goes over the lower part of it, which is of wood. */
const PARED_BAJA = 34;

/** `null` if it fits. Among the `otras`, the piece itself does not count. */
export function noCabe(casa: Casa, q: Cosa, otras: readonly Cosa[]): No | null {
  const { w, d, va } = TAMANOS[q.tipo];
  if (q.piso < 0 || q.piso >= casa.pisos) return 'fuera';
  if (Math.abs(q.x) + w / 2 > mitadDe(casa) - 2) return 'noEntra';
  const demas = otras.filter((o) => o.id !== q.id),
    cerca = demas.filter((o) => o.piso === q.piso),
    comoElla = cerca.filter((o) => TAMANOS[o.tipo].va === va);
  switch (va) {
    case 'pared':
      if (!entraEnLaPared(casa, q)) return 'noEntra';
      return comoElla.some((o) => seTapan(o, q)) ? 'yaHay' : null;
    case 'techo':
      return comoElla.some((o) => Math.abs(o.x - q.x) < 44) ? 'juntas' : null;
    default:
      if (q.z < 0 || q.z + d > D + 0.5) return 'noEntra';
      if (va === 'plana')
        return comoElla.some((o) => seTocan(piesDe(q), piesDe(o))) ? 'otraAlfombra' : null;
      if (comoElla.some((o) => seTocan(piesDe(q), piesDe(o), 1))) return 'ocupado';
      return hayEscaleras(casa, [...demas, q]) ? null : 'tapaEscalera';
  }
}
/** The ceiling over a piece of the wall, at its lowest. */
const techoSobre = (casa: Casa, { piso, tipo, x }: Cosa): number =>
  Math.min(...[-0.5, 0.5].map((l) => cielorraso(casa, piso, x + l * TAMANOS[tipo].w)));
const entraEnLaPared = (casa: Casa, q: Cosa): boolean => {
  const { h } = TAMANOS[q.tipo];
  return q.y - h / 2 >= PARED_BAJA && q.y + h / 2 <= techoSobre(casa, q) - 4;
};
function seTapan(a: Cosa, b: Cosa): boolean {
  const t = TAMANOS[a.tipo],
    u = TAMANOS[b.tipo];
  return Math.abs(a.x - b.x) < (t.w + u.w) / 2 + 2 && Math.abs(a.y - b.y) < (t.h + u.h) / 2 + 2;
}
/** Every floor but the last one needs its stairs. */
const hayEscaleras = (casa: Casa, cosas: readonly Cosa[]): boolean =>
  escalerasDe(casa, cosas.filter(deSuelo)).length === casa.pisos - 1;

/** The place where a piece goes when the pointer is at (x, y), and why not if it does not fit near there. */
export function acomodar(
  casa: Casa,
  m: Cosa,
  piso: number,
  x: number,
  y: number,
  otras: readonly Cosa[],
): { readonly q: Cosa; readonly no: No | null } {
  const q = { ...m, piso, ...dondeApunta(casa, m, piso, x, y) },
    no = noCabe(casa, q, otras);
  if (!no) return { q, no };
  const { d, va } = TAMANOS[m.tipo];
  for (let r = 4; r <= 44; r += 4)
    for (const [a, b] of va === 'pared' ? EN_CRUZ : ALREDEDOR) {
      const c = {
        ...q,
        x: q.x + a * r,
        y: va === 'pared' ? q.y + b * r : q.y,
        z: va === 'suelo' || va === 'plana' ? limitar(q.z + b * r, 0, D - d) : q.z,
      };
      if (!noCabe(casa, c, otras)) return { q: c, no: null };
    }
  return { q, no };
}
const EN_CRUZ = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const; // prettier-ignore
const ALREDEDOR = [[1, 0], [-1, 0], [0, -1], [0, 1], [1, -1], [-1, -1]] as const; // prettier-ignore

function dondeApunta(
  casa: Casa,
  m: Cosa,
  piso: number,
  x: number,
  y: number,
): Pick<Cosa, 'x' | 'y' | 'z'> {
  const { w, d, h, va } = TAMANOS[m.tipo],
    medio = mitadDe(casa) - w / 2 - 3,
    aLoAncho = (X: number): number => limitar(Math.round(X), -medio, medio);
  if (va === 'techo') return { x: aLoAncho(x / esc(60)), y: 0, z: 46 };
  if (va === 'pared') {
    const p = enLaPared(piso, x, y),
      q = { ...m, piso, x: aLoAncho(p.X) },
      viga = piso < casa.pisos - 1 ? 12 : 0;
    const alto = techoSobre(casa, q) - 5 - h / 2 - viga;
    return { x: q.x, y: limitar(Math.round(p.Y), PARED_BAJA + 2 + h / 2, alto), z: 0 };
  }
  const p = enElSuelo(piso, x, y),
    z = limitar(Math.round(p.Z - (va === 'plana' ? d / 2 : 0)), 0, D - d);
  // Close to the wall, it goes against the wall.
  return { x: aLoAncho(p.X), y: 0, z: va === 'suelo' && D - d - z < 14 ? D - d : z };
}

// --- The house itself -------------------------------------------------------------------------------
/** One more floor or one more column: `null` if it can be done. */
export function noCrece(casa: Casa, que: 'pisos' | 'cols', cosas: readonly Cosa[]): No | null {
  if (que === 'cols' && casa.cols >= COLS_TOPE) return 'ancha';
  if (que === 'pisos' && casa.pisos >= PISOS_TOPE) return 'alta';
  // The places for the stairs are counted from the walls: a wider house can have none of them free.
  return hayEscaleras({ ...casa, [que]: casa[que] + 1 }, cosas) ? null : 'sinEscalera';
}
/** With one more floor, what hangs from the gable goes up with it. */
export const subeConElTecho = (casa: Casa, m: Cosa): boolean =>
  m.piso === casa.pisos - 1 &&
  TAMANOS[m.tipo].va === 'pared' &&
  m.y + TAMANOS[m.tipo].h / 2 > H - 26;
/** And without its last floor, what hangs on the walls there comes down with the roof. */
export const bajaConElTecho = (casa: Casa, m: Cosa): boolean =>
  m.piso === casa.pisos - 1 && TAMANOS[m.tipo].va === 'pared';
/** One floor or one column less: `null` if everything that there is still fits. */
export function noAchica(casa: Casa, que: 'pisos' | 'cols', cosas: readonly Cosa[]): No | null {
  const menor = { ...casa, [que]: casa[que] - 1 },
    quedan = que === 'cols' ? cosas : cosas.map((m) => (bajaConElTecho(casa, m) ? { ...m, piso: m.piso - 1 } : m)); // prettier-ignore
  if (quedan.every((q) => !noCabe(menor, q, quedan))) return null;
  return que === 'pisos' ? 'pisoLleno' : 'ladosLlenos';
}
