/* What appeared by itself after a stroke: the world is compared with how it was before. */
import { cercaDeCasa, cercaDePlaza, trozos } from './derivar';
import { cercaDe } from './malla';
import type { Mundo } from './mundo';
import type { Sitio, TipoDePlanta } from './tipos';

/** What can appear, and which plants say why they are there. */
export type Suceso =
  | 'vuelta'
  | 'pico'
  | 'puente'
  | 'muelle'
  | 'escalera'
  | 'plaza'
  | 'agua'
  | 'puerta'
  | 'vecino'
  | 'farol'
  | PlantaQueCuenta;
export type PlantaQueCuenta = Extract<
  TipoDePlanta,
  'sauce' | 'junco' | 'nenufar' | 'cerezo' | 'manzano' | 'flor' | 'pino' | 'pinoNevado'
>;
const CUENTAN: ReadonlySet<TipoDePlanta> = new Set<PlantaQueCuenta>([
  'sauce',
  'junco',
  'nenufar',
  'cerezo',
  'manzano',
  'flor',
  'pino',
  'pinoNevado',
]);

/** Some grow in other places too, and there what is told would not be true. */
const SI_ES_POR: Partial<Record<TipoDePlanta, (c: number, sitio: Sitio) => boolean>> = {
  cerezo: cercaDePlaza,
  manzano: cercaDeCasa,
  pino: (c, { tierra }) => tierra[c] > 0,
};

/** Something that can be told, by what it leaves: another one like it that shares any of that is the same one. */
interface Rastro {
  readonly que: Suceso;
  readonly deja: readonly number[];
  /** Where it looks for the one that was there, when that is wider than what it leaves. */
  readonly busca?: readonly number[];
  /** It is there for another reason: it is not told, neither now nor when the reason comes. */
  readonly calla?: boolean;
}
function* rastros(mundo: Mundo): Generator<Rastro> {
  if (mundo.vuelta()) yield { que: 'vuelta', deja: [0] };
  const picos = new Set(mundo.picos().map(({ c }) => c));
  // A summit that grows, or that joins another one, is not new.
  for (const g of trozos(mundo.nieve())) if (picos.has(g[0])) yield { que: 'pico', deja: g };
  for (const { celdas, muelle } of mundo.puentes())
    yield { que: muelle ? 'muelle' : 'puente', deja: celdas.filter((c) => mundo.agua().has(c)) };
  for (const deja of mundo.escaleras()) yield { que: 'escalera', deja };
  for (const c of mundo.plazas()) yield { que: 'plaza', deja: [c], busca: cercaDe(c, 150) };
  for (const { c } of mundo.faroles()) yield { que: 'farol', deja: [c], busca: cercaDe(c, 150) };
  for (const [c, n] of mundo.tierra().entries()) if (n < 0) yield { que: 'agua', deja: [c] };
  for (const { casa, camino } of mundo.puertas())
    if (camino >= 0) yield { que: 'puerta', deja: [casa.id] };
  for (const { id } of mundo.vecinos()) yield { que: 'vecino', deja: [id] };
  for (const { c, que } of mundo.plantas())
    if (CUENTAN.has(que)) {
      const calla = SI_ES_POR[que]?.(c, mundo.sitio()) === false;
      yield { que: que as PlantaQueCuenta, deja: [c], calla };
    }
}
type Huellas = ReadonlyMap<Suceso, ReadonlySet<number>>;
function huellas(hay: Iterable<Rastro>): Huellas {
  const m = new Map<Suceso, Set<number>>();
  for (const { que, deja } of hay) {
    const s = m.get(que) ?? new Set<number>();
    for (const x of deja) s.add(x);
    m.set(que, s);
  }
  return m;
}

export function crearNovedades(mundo: Mundo, contar: (que: Suceso) => void) {
  let habia = huellas(rastros(mundo));
  const estaba = ({ que, deja, busca = deja }: Rastro): boolean =>
    busca.some((x) => !!habia.get(que)?.has(x)) ||
    // A bridge that lost a shore was already there.
    (que === 'muelle' && deja.some((x) => !!habia.get('puente')?.has(x)));
  return {
    /** After a stroke. */
    comparar(): void {
      const hay = [...rastros(mundo)];
      new Set(hay.filter((r) => !r.calla && !estaba(r)).map(({ que }) => que)).forEach(contar);
      habia = huellas(hay);
    },
    /** Going back is not a discovery, nor is what is left after erasing. */
    callar(): void {
      habia = huellas(rastros(mundo));
    },
  };
}
