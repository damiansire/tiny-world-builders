/* What appeared by itself: it is born with a little jump, and somebody may tell about it. */
import { computed } from '@angular/core';
import { claveDe, claveDeFuente, claveDePlanta, seMira } from './cosas';
import type { Mundo } from './mundo';
import type { Tiempos } from './tiempos';

/** What can appear. `otra` is a plant that was another one until its place changed. */
export type Suceso =
  'puente' | 'muelle' | 'cascada' | 'escalera' | 'fuente' | 'vecino' | 'otra' | 'planta' | 'farol';

export function crearNovedades(mundo: Mundo, tiempos: Tiempos, contar: (que: Suceso) => void) {
  const hoy = computed(() => {
    const m = new Map<string, Suceso>();
    for (const q of mundo.puentes()) m.set(q.clave, q.tipo === 'muelle' ? 'muelle' : 'puente');
    // Nobody tells about the ones that look away: they are not seen.
    for (const e of mundo.escaleras().filter(seMira)) m.set(claveDe('escalera', e), 'escalera');
    for (const e of mundo.cascadas().filter(seMira)) m.set(claveDe('cascada', e), 'cascada');
    for (const p of mundo.plazas()) m.set(claveDeFuente(p), 'fuente');
    for (const f of mundo.faroles()) m.set(f.clave, 'farol');
    for (const v of mundo.vecinos()) m.set(`vecino${v.id}`, 'vecino');
    const ids = new Set<number>();
    for (const p of mundo.plantas()) {
      m.set(claveDePlanta(p), 'planta');
      ids.add(p.id);
    }
    return { m, ids, plantas: mundo.plantas() };
  });
  let habia = hoy();
  /** As what each one of the new ones is told, while it is there. */
  const contadas = new Map<string, Suceso>();
  /** With `callado`, nobody hears about it: going back is not a discovery. */
  function comparar(callado = false): void {
    if (callado) contadas.clear();
    const ahora = hoy();
    if (ahora === habia) return;
    for (const clave of contadas.keys()) if (!ahora.m.has(clave)) contadas.delete(clave);
    const mudadas = new Set(
      ahora.plantas.filter((p) => habia.ids.has(p.id)).map((p) => claveDePlanta(p)),
    );
    let n = 0;
    for (const [clave, que] of ahora.m) {
      if (habia.m.has(clave)) continue;
      tiempos.nace(clave, que === 'planta' ? Math.min(0.4, 0.03 * n++) : que === 'farol' ? 0.2 : 0);
      if (callado) continue;
      contadas.set(clave, mudadas.has(clave) ? 'otra' : que);
      contar(contadas.get(clave)!);
    }
    habia = ahora;
  }
  return {
    comparar,
    /** Whether any of the new ones is still there: they could be erased before their turn to be told. */
    sigue: (que: Suceso): boolean => [...contadas.values()].includes(que),
  };
}
