/* What each tool writes on a piece. The hand never decides more than this. */
import { TEXTS } from '../texts';
import { MAX_NIVEL, MAX_PISOS } from './mapa';
import type { Estilo, Mano } from './tipos';

export type Herramienta = 'tierra' | 'casa' | 'camino' | 'plantar' | 'borrar';
export const HERRAMIENTAS: readonly Herramienta[] = [
  'tierra',
  'casa',
  'camino',
  'plantar',
  'borrar',
];
export const ESTILOS: readonly Estilo[] = ['gema', 'hongo', 'taller'];

/** What it would write, why it cannot, or null when it is already like that. */
export type Escritura = { readonly mano: Mano } | { readonly no: string } | null;
const T = TEXTS.no;

export function escribir(m: Mano, que: Herramienta, variante: string): Escritura {
  return m.que === 'obra' ? { no: T.owner } : ESCRIBE[que](m, variante);
}
const ESCRIBE: Readonly<Record<Herramienta, (m: Mano, variante: string) => Escritura>> = {
  tierra(m, variante) {
    const nivel = m.nivel + (variante === 'baja' ? -1 : 1);
    if (nivel < 0) return { no: T.deep };
    return nivel > MAX_NIVEL ? { no: T.high } : { mano: { ...m, nivel } };
  },
  casa(m, variante) {
    if (m.que === 'camino') return { no: T.path };
    if (m.que === 'casa')
      return m.pisos < MAX_PISOS ? { mano: { ...m, pisos: m.pisos + 1 } } : { no: T.tall };
    const estilo = ESTILOS.find((e) => e === variante) ?? ESTILOS[0];
    return { mano: { ...m, que: 'casa', estilo, pisos: 1, semilla: false } };
  },
  camino(m) {
    if (m.que === 'casa') return { no: T.house };
    return m.que === 'camino' ? null : { mano: { ...m, que: 'camino', semilla: false } };
  },
  plantar: (m) => (m.semilla ? null : { mano: { ...m, semilla: true } }),
  /** One thing at a time, from the top: a floor, and with the last one whatever grew on the house. */
  borrar(m) {
    if (m.que === 'casa' && m.pisos > 1) return { mano: { ...m, pisos: m.pisos - 1 } };
    if (m.que) return { mano: { ...m, que: '', pisos: 0, semilla: false } };
    return m.semilla ? { mano: { ...m, semilla: false } } : { no: T.nothing };
  },
};
