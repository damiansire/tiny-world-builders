/* What stands on each island, from the back to the front. */
import { computed } from '@angular/core';
import { FIJAS, conFuente } from './derivar';
import type { Mundo } from './mundo';
import type { NombreDeObra } from './obras';
import { islaEn } from './suelo';
import type { CasaDePie, NombreDePlanta, Puente } from './tipos';

interface Sitio {
  readonly x: number;
  readonly y: number;
}
type Que =
  | { readonly tipo: 'obra'; readonly id: NombreDeObra }
  | { readonly tipo: 'remache' | 'fuente' | 'poste' }
  | { readonly tipo: 'casa'; readonly casa: CasaDePie; readonly humo: boolean }
  | { readonly tipo: 'planta'; readonly planta: NombreDePlanta; readonly k: number }
  | { readonly tipo: 'luces'; readonly a: Sitio; readonly b: Sitio; readonly k: number }
  | { readonly tipo: 'puente'; readonly p: Puente };
export type Cosa = Que & {
  /** Which one it is: the same thing keeps its key when the world changes around it. */
  readonly clave: string;
  readonly x: number;
  readonly y: number;
  readonly z: number;
};

/** One list for each island, in the order of `mundo.islas()`. */
export function crearCosas(mundo: Mundo) {
  return computed((): readonly (readonly Cosa[])[] => {
    const islas = mundo.islas(),
      porIsla = islas.map((): Cosa[] => []);
    const pon = (o: Cosa): void => {
      const i = islaEn(islas, o.x, o.y);
      if (i >= 0) porIsla[i].push(o);
    };
    for (const { id, x, y } of FIJAS)
      pon({ clave: id, x, y, z: 0, ...(id === 'remache' ? { tipo: id } : { tipo: 'obra', id }) });
    const viven = new Set(mundo.vecinos().map((c) => c.c));
    for (const casa of mundo.casasDePie())
      pon({
        tipo: 'casa',
        casa,
        clave: casa.clave,
        x: casa.x,
        y: casa.y,
        z: casa.z,
        humo: viven.has(casa.c),
      });
    for (const { tipo, ...p } of mundo.plantas()) pon({ ...p, tipo: 'planta', planta: tipo });
    for (const f of mundo.faroles()) pon({ ...f, tipo: 'obra', id: 'farol' });
    for (const p of mundo.plazas().filter(conFuente)) {
      pon({ tipo: 'fuente', clave: 'F' + p.clave, x: p.x, y: p.y, z: p.z });
      for (const s of [-1, 1])
        pon({
          tipo: 'obra',
          id: 'banco',
          clave: 'B' + s + p.clave,
          x: p.x + s * p.r * 0.64,
          y: p.y - p.r * 0.5,
          z: p.z,
        });
    }
    for (const g of mundo.guirnaldas())
      g.palos.forEach((a, k) => {
        if (!a) return;
        pon({ tipo: 'poste', clave: g.clave + k, x: a.x, y: a.y, z: g.z });
        const b = g.palos[(k + 1) % 8] ?? g.palos[(k + 2) % 8];
        if (b)
          pon({
            tipo: 'luces',
            clave: 'L' + g.clave + k,
            x: a.x,
            y: Math.max(a.y, b.y) - 1,
            z: g.z,
            a,
            b,
            k,
          });
      });
    for (const p of mundo.puentes())
      pon({ tipo: 'puente', p, clave: p.clave, x: p.a.x, y: Math.min(p.a.y, p.b.y) - 26, z: p.z });
    for (const suyas of porIsla) suyas.sort((a, b) => a.y - b.y);
    return porIsla;
  });
}
