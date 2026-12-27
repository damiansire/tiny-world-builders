/* A piece in the hand: it is taken, or it is new, it goes with the pointer, and it is let go where it fits. */
import type { WritableSignal } from '@angular/core';
import { enLaCasa, lugarDe, pisoEn } from './alcance';
import { acomodar } from './cabe';
import { TAMANOS, esLuz, esMueble, esVentana } from './catalogo';
import type { Llevada } from './en-mano';
import type { Hogar, Mundo } from './mundo';
import type { Cosa, Punto, Tipo } from './tipos';

/** A new piece is held by here: so much of its height is under the pointer. Out of the drawer, a bit more. */
const AGARRE = { toque: 0.34, cajon: 0.42 };

export interface EnMano {
  /** As it was when it was taken. */
  readonly m: Cosa;
  readonly nueva: boolean;
  /** It came out with the pointer, and it goes back there if it is not put. */
  readonly delCajon: boolean;
  /** From its foot, or from the middle of what hangs, to the pointer. */
  readonly dx: number;
  readonly dy: number;
  readonly va: Llevada;
}
const cuelga = (m: Cosa): boolean => ['pared', 'techo'].includes(TAMANOS[m.tipo].va);

export function tomarNueva(
  mundo: Mundo,
  hogar: Hogar,
  tipo: Tipo,
  [x, y]: Punto,
  desde: number,
  delCajon = false,
): EnMano {
  const { h, va } = TAMANOS[tipo],
    m: Cosa = { id: mundo.proximo, casa: hogar.id, piso: 0, tipo, x: 0, y: 0, z: 0 },
    dy = va === 'suelo' ? -h * (delCajon ? AGARRE.cajon : AGARRE.toque) : 0;
  return mover(
    { m, nueva: true, delCajon, dx: 0, dy, va: { q: m, no: null, en: null, desde } },
    hogar,
    [x, y],
  );
}
export function tomar(hogar: Hogar, m: Cosa, [x, y]: Punto, desde: number): EnMano {
  const r = lugarDe(m),
    { va } = TAMANOS[m.tipo],
    dx = x - (r.x + r.w / 2),
    dy = va === 'pared' ? y - (r.y + r.h / 2) : va === 'suelo' ? y - (r.y + r.h) : 0;
  return mover(
    { m, nueva: false, delCajon: false, dx, dy, va: { q: m, no: null, en: null, desde } },
    hogar,
    [x, y],
  );
}
/** The pointer is at (x, y), on the picture of the house. If it is `tapado`, nobody would see what is put there. */
export function mover(mano: EnMano, hogar: Hogar, [x, y]: Punto, tapado = false): EnMano {
  const { m, dx, dy, va } = mano,
    casa = hogar.casa(),
    px = x - dx,
    py = y - dy;
  if (tapado || !enLaCasa(casa, x, y)) {
    const pie = cuelga(m) ? py + lugarDe(va.q).h / 2 : py;
    return { ...mano, va: { ...va, no: 'fuera', en: [px, pie] } };
  }
  const donde = acomodar(casa, m, pisoEn(casa, py), px, py, hogar.cosas());
  return { ...mano, va: { ...va, ...donde, en: null } };
}
/** It was let go where it already was. */
export const sigueIgual = ({ nueva, m, va: { q } }: EnMano): boolean =>
  !nueva && m.piso === q.piso && m.x === q.x && m.y === q.y && m.z === q.z;

/** Writes a piece in its list: in its place if it was there, at the end if it is new. */
export function poner(mundo: Mundo, q: Cosa): void {
  const en = <T extends Tipo>(lista: WritableSignal<readonly Cosa<T>[]>, m: Cosa<T>): void =>
    lista.update((l) =>
      l.some((o) => o.id === m.id) ? l.map((o) => (o.id === m.id ? m : o)) : [...l, m],
    );
  if (esLuz(q)) en(mundo.luces, q);
  else if (esVentana(q)) en(mundo.ventanas, q);
  else if (esMueble(q)) en(mundo.muebles, q);
}
export function quitar(mundo: Mundo, { id }: Cosa): void {
  const sinElla = <T extends Cosa>(l: readonly T[]): readonly T[] =>
    l.some((o) => o.id === id) ? l.filter((o) => o.id !== id) : l;
  mundo.muebles.update(sinElla);
  mundo.luces.update(sinElla);
  mundo.ventanas.update(sinElla);
}
