/* Ground on its way up or down. What is under it stays low until it arrives, so nothing is seen twice. */
import { computed, signal } from '@angular/core';
import { limitar } from '../../../drawings/azar';
import { salePasado } from '../../../drawings/pincel';
import { cosa, type AlaVista, type Cosa } from './a-la-vista';
import type { Contornos, Lazo } from './contornos';
import { ALZA, C, NU, NV, celda, columna, fila, mod } from './mapa';
import type { Mundo } from './mundo';
import { contornoDe, type Relieve } from './relieve';
import type { Terrazas } from './terrazas';
import type { Tiempos } from './tiempos';
import type { Alturas, Lienzo } from './tipos';

const TARDA = 0.36;
interface Pedazo {
  readonly celdas: readonly number[];
  readonly de: number;
  readonly a: number;
  readonly desde: number;
}
/** Ground that moves: what is behind `v` goes before it, and what it carries goes after. */
export interface Subiendo {
  readonly v: number;
  readonly tapa: number;
  lleva(o: Cosa): boolean;
  pinta(ctx: Lienzo): void;
}
export type Surgir = ReturnType<typeof crearSurgir>;

/** Takes out of `suben` what is painted before `o`: what is behind it, and up to what carries it. */
export function salenAntes(suben: Subiendo[], o: Cosa): Subiendo[] {
  let n = suben.findLastIndex((s) => s.lleva(o)) + 1;
  while (n < suben.length && o.en.v <= suben[n].v) n++;
  return suben.splice(0, n);
}

export function crearSurgir(mundo: Mundo, tiempos: Tiempos, quieto: () => boolean) {
  const pedazos = signal<readonly Pedazo[]>([]);
  return {
    /** The ground as it is drawn: what rises has not arrived yet. */
    tierra: computed((): Alturas => {
      const t = mundo.tierra(),
        suben = pedazos().filter((p) => p.a > p.de);
      if (!suben.length) return t;
      const m = t.slice();
      for (const p of suben) for (const c of p.celdas) m[c] = Math.min(m[c], p.de);
      return m;
    }),
    hay: () => pedazos().length > 0,
    mover(celdas: readonly number[], de: number, a: number): void {
      if (!quieto()) pedazos.update((p) => [...p, { celdas, de, a, desde: tiempos.ahora() }]);
    },
    avanzar(): void {
      const sigue = (p: Pedazo) => tiempos.ahora() - p.desde < TARDA;
      if (!pedazos().every(sigue)) pedazos.update((p) => p.filter(sigue));
    },
    /** Each piece that moves, to be painted among the things that stand, the farthest first. */
    enOrden(g: Relieve, contornos: Contornos, aLaVista: AlaVista, terrazas: Terrazas): Subiendo[] {
      return pedazos()
        .map(({ celdas, de, a, desde }) => {
          const p = limitar((tiempos.ahora() - desde) / TARDA, 0, 1),
            x = a > de ? salePasado(p) : (1 - p) ** 2,
            is = celdas.map((c) => mod(columna(c) - g.i0, NU)),
            j = Math.min(...celdas.map((c) => mod(fila(c) - g.j0, NV))),
            i0 = Math.min(...is),
            i1 = Math.max(...is) + 1;
          // Its nearest edge, as if it was something that stands there.
          const pie = cosa({
            u: (g.i0 + (i0 + i1) / 2) * C,
            v: (g.j0 + j) * C + 1,
            nivel: Math.min(de, a),
            media: ((i1 - i0) / 2) * C,
            alto: ALZA,
            pinta: () => undefined,
          });
          return {
            v: pie.v,
            tapa: aLaVista.tapaDe(pie, g),
            lleva: (o: Cosa) => celdas.includes(celda(Math.floor(o.u / C), Math.floor(o.v / C))),
            pinta(ctx: Lienzo): void {
              if (x <= 0.02) return;
              const borde: readonly Lazo[] = contornoDe(celdas, g, contornos, { vueltas: 4 });
              terrazas.subiendo(ctx, { nivel: Math.max(a, de), borde }, x);
            },
          };
        })
        .sort((a, b) => b.v - a.v);
    },
    olvidar(): void {
      if (pedazos().length) pedazos.set([]);
    },
  };
}
