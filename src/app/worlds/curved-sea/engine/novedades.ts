/* What appeared by itself since the last time somebody asked: it is born then, and somebody may tell about it. */
import { computed } from '@angular/core';
import type { Cosa } from './cosas';
import type { Mundo } from './mundo';
import { nivelEn } from './suelo';
import type { Tiempos } from './tiempos';

export type Suceso =
  | 'puente'
  | 'piedras'
  | 'muelle'
  | 'escalera'
  | 'plaza'
  | 'faro'
  | 'pilotes'
  | 'vecino'
  | 'planta'
  | 'isla'
  | 'hundida';

/** Something that waits to be read, and when it was told. */
interface Dicho {
  readonly what: Suceso;
  readonly since: number;
}
const plazas = (m: ReadonlyMap<string, Suceso>): number =>
  [...m.values()].filter((que) => que === 'plaza').length;
export type Novedades = ReturnType<typeof crearNovedades>;

export function crearNovedades(
  mundo: Mundo,
  cosas: () => readonly Cosa[],
  tiempos: Tiempos,
  contar: (que: Suceso) => void,
  /** Some of what was told is not there any more. */
  olvidar: (cuales: (d: Dicho) => boolean) => void,
) {
  /** Everything that somebody may tell about. A pier that becomes a bridge is another thing. */
  const sucesos = computed(() => {
    const m = new Map<string, Suceso>(),
      hay = (que: Suceso, cosas: readonly { readonly id: string | number }[]) => {
        for (const { id } of cosas) m.set(que + id, que);
      };
    hay('puente', mundo.puentes());
    hay('piedras', mundo.piedras());
    hay('muelle', mundo.muelles());
    hay('escalera', mundo.escaleras());
    hay('plaza', mundo.plazas());
    hay('faro', mundo.faros());
    hay('pilotes', mundo.pilotes());
    hay('vecino', mundo.vecinos());
    hay('planta', mundo.plantas());
    hay(
      'isla',
      mundo.tierra().filter((b) => !b.baja),
    );
    // A hill that is lowered is still land. If the hill goes later, that is not what sank it.
    hay(
      'hundida',
      mundo.tierra().filter((b) => b.baja && !nivelEn(b.p, mundo.islas())),
    );
    return m;
  });
  /** Everything that comes out of the ground when it appears. */
  const claves = computed(
    () => new Set([...cosas().map((c) => c.clave), ...mundo.tramos().sobreAgua.map((o) => o.id)]),
  );
  let habia = claves(),
    sabia = sucesos(),
    suelo = new Set(mundo.tierra());
  /** What appeared of each kind that is still there, and when it was told. */
  const nuevas = new Map<Suceso, { claves: Set<string>; cuando: Set<number> }>();
  function saber(): void {
    sabia = sucesos();
    suelo = new Set(mundo.tierra());
  }
  return {
    /** On every frame, also while the hand is still making something. */
    nacer(): void {
      const hay = claves();
      if (hay === habia) return;
      for (const c of hay) if (!habia.has(c)) tiempos.nace(c);
      habia = hay;
    },
    /** With the hand up: before that, a path that is crossing the water looks like a pier. */
    decir(): void {
      const hay = sucesos();
      if (hay === sabia) return;
      const quietos = new Set(
        mundo.tierra().flatMap((b) => (suelo.has(b) ? 'hundida' + b.id : [])),
      );
      // Without the path that opened it, a square is of another path that ends there: it is the same one.
      const masPlazas = plazas(hay) > plazas(sabia);
      for (const [c, que] of hay) {
        if (sabia.has(c) || quietos.has(c) || (que === 'plaza' && !masPlazas)) continue;
        const n = nuevas.get(que) ?? { claves: new Set(), cuando: new Set() };
        nuevas.set(que, n);
        n.claves.add(c);
        n.cuando.add(tiempos.ahora());
        contar(que);
      }
      for (const [que, { claves, cuando }] of nuevas) {
        for (const c of claves) if (!hay.has(c)) claves.delete(c);
        if (claves.size) continue;
        nuevas.delete(que);
        olvidar(({ what, since }) => what === que && cuando.has(since));
      }
      saber();
    },
    /** Going back is not a discovery. */
    callar(): void {
      habia = claves();
      nuevas.clear();
      saber();
    },
  };
}
