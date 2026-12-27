/* What a stroke made appear. It is only told after the tool that caused it: going back is not a discovery. */
import type { Papel, Pieza } from './tipos';

export type Suceso =
  | 'puente'
  | 'muelle'
  | 'escalera'
  | 'plaza'
  | 'cima'
  | 'banderines'
  | 'patas'
  | 'barco'
  | 'planta'
  | 'farol';
const CON: Readonly<Record<Suceso, readonly string[]>> = {
  puente: ['camino', 'tierra'],
  muelle: ['camino', 'tierra'],
  escalera: ['camino', 'tierra'],
  plaza: ['camino'],
  cima: ['tierra'],
  banderines: ['casa'],
  patas: ['casa', 'tierra'],
  barco: ['tierra'],
  planta: ['plantar'],
  farol: ['camino'],
};

/** How many there are of each. A pier is not a bridge. */
export function cuantos({
  piezas,
  puentes,
  plazas,
  fachadas,
  agua,
}: Papel): Record<Suceso, number> {
  const de = (tipo: Pieza['tipo']): number => piezas.filter((p) => p.tipo === tipo).length,
    muelle = puentes.filter((b) => b.muelle).length;
  return {
    puente: puentes.length - muelle,
    muelle,
    escalera: de('escalera'),
    plaza: plazas.length,
    cima: de('cima'),
    banderines: de('banderines'),
    patas: fachadas.filter((c) => c.patas).length,
    barco: agua.barcos.length,
    planta: de('planta'),
    farol: de('farol'),
  };
}
/**
 * What there is more of than before, that `herramienta` can have caused. They are counted and not looked for by
 * name: what only moves takes the name of its new place, and is not news.
 */
export function novedades(antes: Papel, ahora: Papel, herramienta: string): Set<Suceso> {
  const habia = cuantos(antes),
    hay = cuantos(ahora);
  return new Set(
    (Object.keys(CON) as Suceso[]).filter(
      (que) => hay[que] > habia[que] && CON[que].includes(herramienta),
    ),
  );
}
